import { kv } from "./storage";
import type { Chunk } from "../world";
import { CHUNK_SIZE, CHUNK_HEIGHT } from "../world";
import type { BlockId } from "../blocks";
import { BLOCKS } from "../blocks";
import type { InvSlot, ArmorSlot } from "../store";

export type WorldMeta = {
  id: string;
  name: string;
  seed: number;
  mode: "survival" | "creative";
  createdAt: number;
  updatedAt: number;
  spawn?: { x: number; y: number; z: number };
};

export type SavedPlayer = {
  pos: [number, number, number];
  yaw: number;
  pitch: number;
  health: number;
  hunger: number;
  inventory: (InvSlot | null)[];
  hotbar: BlockId[];
  hotbarCounts: number[];
  armor: Record<ArmorSlot, InvSlot | null>;
};

export type FurnaceSaved = {
  input: { id: BlockId; count: number } | null;
  fuel: { id: BlockId; count: number } | null;
  output: { id: BlockId; count: number } | null;
  fuelLeft: number;
  progress: number;
};

export type ChestSaved = {
  slots: ({ id: BlockId; count: number } | null)[];
};

export type ChunkPatch = {
  // Sparse map of localIdx -> blockId. Stored as Record because JSON friendly.
  edits: Record<number, BlockId>;
};

const META_INDEX = "worlds:index";
const metaKey = (id: string) => `world:${id}:meta`;
const playerKey = (id: string) => `world:${id}:player`;
const chunkKey = (id: string, cx: number, cz: number) => `world:${id}:chunk:${cx},${cz}`;
const furnaceKey = (id: string, x: number, y: number, z: number) =>
  `world:${id}:furnace:${x},${y},${z}`;
const furnaceListKey = (id: string) => `world:${id}:furnace:list`;
const chestKey = (id: string, x: number, y: number, z: number) =>
  `world:${id}:chest:${x},${y},${z}`;
const chestListKey = (id: string) => `world:${id}:chest:list`;

export async function listWorlds(): Promise<WorldMeta[]> {
  const idx = (await kv.get<string[]>(META_INDEX)) ?? [];
  const out: WorldMeta[] = [];
  for (const id of idx) {
    const m = await kv.get<WorldMeta>(metaKey(id));
    if (m) out.push(m);
  }
  out.sort((a, b) => b.updatedAt - a.updatedAt);
  return out;
}

export async function createWorld(meta: Omit<WorldMeta, "createdAt" | "updatedAt">) {
  const full: WorldMeta = { ...meta, createdAt: Date.now(), updatedAt: Date.now() };
  await kv.set(metaKey(full.id), full);
  const idx = (await kv.get<string[]>(META_INDEX)) ?? [];
  if (!idx.includes(full.id)) {
    idx.push(full.id);
    await kv.set(META_INDEX, idx);
  }
  return full;
}

export async function getWorldMeta(id: string) {
  return (await kv.get<WorldMeta>(metaKey(id))) ?? null;
}

export async function touchWorld(id: string) {
  const m = await getWorldMeta(id);
  if (!m) return;
  m.updatedAt = Date.now();
  await kv.set(metaKey(id), m);
}

export async function deleteWorld(id: string) {
  // wipe all keys for this world by listing
  const all = await kv.keys();
  for (const k of all) if (k.startsWith(`world:${id}:`)) await kv.del(k);
  const idx = (await kv.get<string[]>(META_INDEX)) ?? [];
  await kv.set(
    META_INDEX,
    idx.filter((x) => x !== id),
  );
}

/* ---------------- Chunks ---------------- */

export async function loadChunkPatch(
  id: string,
  cx: number,
  cz: number,
): Promise<ChunkPatch | null> {
  return (await kv.get<ChunkPatch>(chunkKey(id, cx, cz))) ?? null;
}

export function applyPatchToChunk(c: Chunk, patch: ChunkPatch) {
  for (const k in patch.edits) {
    const idx = Number(k);
    if (idx >= 0 && idx < c.data.length) {
      c.data[idx] = patch.edits[k];
    }
  }
}

/**
 * Per-world dirty queue with debounced flush.
 */
class SaveSession {
  worldId: string;
  dirtyChunks = new Map<string, ChunkPatch>(); // key "cx,cz"
  flushTimer: ReturnType<typeof setTimeout> | null = null;
  constructor(id: string) {
    this.worldId = id;
  }

  recordEdit(cx: number, cz: number, localIdx: number, value: BlockId) {
    const k = `${cx},${cz}`;
    let p = this.dirtyChunks.get(k);
    if (!p) {
      p = { edits: {} };
      this.dirtyChunks.set(k, p);
    }
    p.edits[localIdx] = value;
    this.scheduleFlush();
  }

  scheduleFlush() {
    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flush();
    }, 600);
  }

  async flush() {
    this.flushTimer = null;
    const dirty = this.dirtyChunks;
    this.dirtyChunks = new Map();
    for (const [k, patch] of dirty) {
      const [cxs, czs] = k.split(",");
      const cx = Number(cxs),
        cz = Number(czs);
      // merge with existing patch
      const existing = await loadChunkPatch(this.worldId, cx, cz);
      const merged: ChunkPatch = { edits: { ...(existing?.edits ?? {}), ...patch.edits } };
      await kv.set(chunkKey(this.worldId, cx, cz), merged);
    }
    await touchWorld(this.worldId);
  }

  async savePlayer(p: SavedPlayer) {
    await kv.set(playerKey(this.worldId), p);
  }

  async loadPlayer(): Promise<SavedPlayer | null> {
    return (await kv.get<SavedPlayer>(playerKey(this.worldId))) ?? null;
  }

  /* furnace ops */
  async saveFurnace(x: number, y: number, z: number, data: FurnaceSaved) {
    await kv.set(furnaceKey(this.worldId, x, y, z), data);
    const list = (await kv.get<string[]>(furnaceListKey(this.worldId))) ?? [];
    const k = `${x},${y},${z}`;
    if (!list.includes(k)) {
      list.push(k);
      await kv.set(furnaceListKey(this.worldId), list);
    }
  }
  async loadFurnace(x: number, y: number, z: number): Promise<FurnaceSaved | null> {
    return (await kv.get<FurnaceSaved>(furnaceKey(this.worldId, x, y, z))) ?? null;
  }
  async removeFurnace(x: number, y: number, z: number) {
    await kv.del(furnaceKey(this.worldId, x, y, z));
    const list = (await kv.get<string[]>(furnaceListKey(this.worldId))) ?? [];
    const k = `${x},${y},${z}`;
    await kv.set(
      furnaceListKey(this.worldId),
      list.filter((s) => s !== k),
    );
  }
  async listFurnaces(): Promise<{ x: number; y: number; z: number; data: FurnaceSaved }[]> {
    const list = (await kv.get<string[]>(furnaceListKey(this.worldId))) ?? [];
    const out: { x: number; y: number; z: number; data: FurnaceSaved }[] = [];
    for (const k of list) {
      const [xs, ys, zs] = k.split(",");
      const x = Number(xs),
        y = Number(ys),
        z = Number(zs);
      const d = await this.loadFurnace(x, y, z);
      if (d) out.push({ x, y, z, data: d });
    }
    return out;
  }

  /* chest ops */
  async saveChest(x: number, y: number, z: number, data: ChestSaved) {
    await kv.set(chestKey(this.worldId, x, y, z), data);
    const list = (await kv.get<string[]>(chestListKey(this.worldId))) ?? [];
    const k = `${x},${y},${z}`;
    if (!list.includes(k)) {
      list.push(k);
      await kv.set(chestListKey(this.worldId), list);
    }
  }
  async loadChest(x: number, y: number, z: number): Promise<ChestSaved | null> {
    return (await kv.get<ChestSaved>(chestKey(this.worldId, x, y, z))) ?? null;
  }
  async removeChest(x: number, y: number, z: number) {
    await kv.del(chestKey(this.worldId, x, y, z));
    const list = (await kv.get<string[]>(chestListKey(this.worldId))) ?? [];
    const k = `${x},${y},${z}`;
    await kv.set(
      chestListKey(this.worldId),
      list.filter((s) => s !== k),
    );
  }
  async listChests(): Promise<{ x: number; y: number; z: number; data: ChestSaved }[]> {
    const list = (await kv.get<string[]>(chestListKey(this.worldId))) ?? [];
    const out: { x: number; y: number; z: number; data: ChestSaved }[] = [];
    for (const k of list) {
      const [xs, ys, zs] = k.split(",");
      const x = Number(xs),
        y = Number(ys),
        z = Number(zs);
      const d = await this.loadChest(x, y, z);
      if (d) out.push({ x, y, z, data: d });
    }
    return out;
  }
}

let active: SaveSession | null = null;

export function openSaveSession(worldId: string): SaveSession {
  active = new SaveSession(worldId);
  return active;
}

export function getActiveSession(): SaveSession | null {
  return active;
}

export async function closeSaveSession() {
  if (!active) return;
  await active.flush();
  active = null;
}

// Helper to compute local index inside a chunk (matches Chunk.idx)
export function localIdxFromWorld(wx: number, wy: number, wz: number) {
  const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  return (wy * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
}

export function chunkCoordsFromWorld(wx: number, wz: number) {
  return { cx: Math.floor(wx / CHUNK_SIZE), cz: Math.floor(wz / CHUNK_SIZE) };
}

// Re-export to avoid cycles in callers
export { CHUNK_HEIGHT, CHUNK_SIZE };

// AIR re-export so consumers can record removals without importing blocks
export const AIR_BLOCK: BlockId = BLOCKS.AIR;
