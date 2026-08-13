import type { BlockId } from "./blocks";
import { getActiveSession } from "./save/WorldSaveSystem";
import { mp } from "./multiplayer";

export const CHEST_SLOTS = 27;

export type ChestSlot = { id: BlockId; count: number } | null;
export type ChestState = { slots: ChestSlot[] };

const chests = new Map<string, ChestState>();
const listeners = new Set<() => void>();

function key(x: number, y: number, z: number) {
  return `${x},${y},${z}`;
}
function emptySlots(): ChestSlot[] {
  return new Array(CHEST_SLOTS).fill(null);
}

function notify() {
  listeners.forEach((l) => {
    try {
      l();
    } catch {
      /* noop */
    }
  });
}
export function subscribeContainers(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getChest(x: number, y: number, z: number): ChestState {
  const k = key(x, y, z);
  let c = chests.get(k);
  if (!c) {
    c = { slots: emptySlots() };
    chests.set(k, c);
  }
  return c;
}

export function setChest(
  x: number,
  y: number,
  z: number,
  slots: ChestSlot[],
  opts?: { broadcast?: boolean; persist?: boolean },
) {
  const c = { slots: slots.map((s) => (s ? { ...s } : null)) };
  chests.set(key(x, y, z), c);
  notify();
  if (opts?.persist !== false) {
    const sess = getActiveSession();
    if (sess) sess.saveChest(x, y, z, { slots: c.slots });
  }
  if (opts?.broadcast !== false) broadcastChest(x, y, z, c.slots);
}

export function removeChest(x: number, y: number, z: number) {
  chests.delete(key(x, y, z));
  notify();
  const sess = getActiveSession();
  if (sess) sess.removeChest(x, y, z);
  if (mp.channel) {
    try {
      mp.channel.send({ type: "broadcast", event: "chest_remove", payload: { x, y, z } });
    } catch {
      /* noop */
    }
  }
}

export function broadcastChest(x: number, y: number, z: number, slots: ChestSlot[]) {
  if (!mp.channel) return;
  try {
    mp.channel.send({ type: "broadcast", event: "chest_update", payload: { x, y, z, slots } });
  } catch {
    /* noop */
  }
}

/** Wire up a multiplayer channel for chest sync. Call after joinRoom. */
export function attachContainerChannel() {
  if (!mp.channel) return;
  mp.channel.on("broadcast", { event: "chest_update" }, ({ payload }: any) => {
    const { x, y, z, slots } = payload || {};
    if (typeof x !== "number" || !Array.isArray(slots)) return;
    chests.set(key(x, y, z), {
      slots: slots.map((s: any) => (s ? { id: s.id, count: s.count } : null)),
    });
    notify();
  });
  mp.channel.on("broadcast", { event: "chest_remove" }, ({ payload }: any) => {
    const { x, y, z } = payload || {};
    if (typeof x !== "number") return;
    chests.delete(key(x, y, z));
    notify();
  });
}

/** Load all persisted chests from the active save session into memory. */
export async function loadAllChests() {
  const sess = getActiveSession();
  if (!sess) return;
  const all = await sess.listChests();
  for (const c of all) {
    chests.set(key(c.x, c.y, c.z), { slots: c.data.slots ?? emptySlots() });
  }
  notify();
}

export function clearAllChestsLocal() {
  chests.clear();
  notify();
}
