import { createNoise2D } from "simplex-noise";
import { BLOCKS, type BlockId, isOpaque } from "./blocks";
import {
  getActiveSession,
  applyPatchToChunk,
  loadChunkPatch,
  localIdxFromWorld,
} from "./save/WorldSaveSystem";
import { classify, type BiomeDef } from "./biomes";
import { generateTree } from "./TreeGenerator";

export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 64; // reduced from 256 for performance
export const SEA_LEVEL = 22;

export type ChunkKey = string;
export const chunkKey = (cx: number, cz: number): ChunkKey => `${cx},${cz}`;

export class Chunk {
  cx: number;
  cz: number;
  data: Uint8Array;
  dirty = true;
  constructor(cx: number, cz: number) {
    this.cx = cx;
    this.cz = cz;
    this.data = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
  }
  idx(x: number, y: number, z: number) {
    return (y * CHUNK_SIZE + z) * CHUNK_SIZE + x;
  }
  get(x: number, y: number, z: number): BlockId {
    if (x < 0 || x >= CHUNK_SIZE || z < 0 || z >= CHUNK_SIZE) return BLOCKS.AIR;
    if (y < 0 || y >= CHUNK_HEIGHT) return BLOCKS.AIR;
    return this.data[this.idx(x, y, z)];
  }
  set(x: number, y: number, z: number, v: BlockId) {
    if (x < 0 || x >= CHUNK_SIZE || z < 0 || z >= CHUNK_SIZE) return;
    if (y < 0 || y >= CHUNK_HEIGHT) return;
    this.data[this.idx(x, y, z)] = v;
    this.dirty = true;
  }
}

export class World {
  chunks = new Map<ChunkKey, Chunk>();
  noise2D: (x: number, y: number) => number;
  ridgeNoise: (x: number, y: number) => number;
  treeNoise: (x: number, y: number) => number;
  oreNoise: (x: number, y: number) => number;
  tempNoise: (x: number, y: number) => number;
  humidNoise: (x: number, y: number) => number;
  decoNoise: (x: number, y: number) => number;
  // Pending chunks (patch is loaded async) — entries flagged here re-mesh once applied.
  pendingPatchChunks = new Set<ChunkKey>();
  onChunkPatched?: (cx: number, cz: number) => void;
  constructor(seed = 1337) {
    // Tiny seeded PRNG to feed simplex
    let s = seed >>> 0;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 0xffffffff;
    };
    this.noise2D = createNoise2D(rand);
    this.ridgeNoise = createNoise2D(rand);
    this.treeNoise = createNoise2D(rand);
    this.oreNoise = createNoise2D(rand);
    this.tempNoise = createNoise2D(rand);
    this.humidNoise = createNoise2D(rand);
    this.decoNoise = createNoise2D(rand);
  }

  getChunk(cx: number, cz: number): Chunk {
    const k = chunkKey(cx, cz);
    let c = this.chunks.get(k);
    if (!c) {
      c = new Chunk(cx, cz);
      this.generate(c);
      this.chunks.set(k, c);
      // Apply persisted patch async if a save session is active
      const sess = getActiveSession();
      if (sess) {
        this.pendingPatchChunks.add(k);
        loadChunkPatch(sess.worldId, cx, cz)
          .then((p) => {
            if (p) {
              applyPatchToChunk(c!, p);
              c!.dirty = true;
              this.onChunkPatched?.(cx, cz);
            }
            this.pendingPatchChunks.delete(k);
          })
          .catch(() => {
            this.pendingPatchChunks.delete(k);
          });
      }
    }
    return c;
  }

  hasChunk(cx: number, cz: number) {
    return this.chunks.has(chunkKey(cx, cz));
  }

  removeChunk(cx: number, cz: number) {
    this.chunks.delete(chunkKey(cx, cz));
  }

  heightAt(wx: number, wz: number): number {
    const continent = this.noise2D(wx * 0.006, wz * 0.006);
    const hills = this.noise2D(wx * 0.032, wz * 0.032);
    const detail = this.noise2D(wx * 0.095, wz * 0.095);
    const ridges = 1 - Math.abs(this.ridgeNoise(wx * 0.018, wz * 0.018));
    const biome = this.biomeAt(wx, wz);
    const n = continent * 0.72 + hills * 0.34 + detail * 0.12 + ridges * 0.42 - 0.2;
    return Math.max(
      5,
      Math.min(CHUNK_HEIGHT - 8, Math.floor(SEA_LEVEL + n * 16 + biome.heightBoost)),
    );
  }

  biomeAt(wx: number, wz: number): BiomeDef {
    // Lower-frequency noise → biomes much larger / smoother transitions.
    const t = this.tempNoise(wx * 0.0014, wz * 0.0014);
    const h = this.humidNoise(wx * 0.0016, wz * 0.0016);
    // Independent flower-field noise — controls where flower biomes appear.
    const f = this.decoNoise(wx * 0.0022, wz * 0.0022);
    return classify(t, h, f);
  }

  private generate(c: Chunk) {
    const baseX = c.cx * CHUNK_SIZE;
    const baseZ = c.cz * CHUNK_SIZE;
    // Per-chunk deterministic RNG for decorations.
    let s = (c.cx * 73856093) ^ (c.cz * 19349663);
    const crand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return (s & 0xffffffff) / 0xffffffff;
    };

    const setLocal = (lx: number, ly: number, lz: number, id: BlockId) => {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return;
      if (ly < 0 || ly >= CHUNK_HEIGHT) return;
      c.set(lx, ly, lz, id);
    };

    // Spacing: keep track of placed trunk positions in this chunk; reject
    // candidates closer than MIN_TREE_DIST so canopies do not overlap.
    const treeXZ: Array<[number, number]> = [];
    const MIN_TREE_DIST = 4;

    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const wx = baseX + x;
        const wz = baseZ + z;
        const biome = this.biomeAt(wx, wz);
        const h = this.heightAt(wx, wz);
        for (let y = 0; y <= h; y++) {
          let block: BlockId = BLOCKS.STONE;
          if (y === 0) block = BLOCKS.BEDROCK;
          else if (y === h) block = h <= SEA_LEVEL ? biome.beach : biome.surface;
          else if (y >= h - 3) block = h <= SEA_LEVEL ? biome.beach : biome.subsurface;
          else {
            // ore distribution
            const o = this.oreNoise(wx * 0.3 + y * 0.1, wz * 0.3);
            if (y < 8 && o > 0.85) block = BLOCKS.DIAMOND;
            else if (y < 16 && o > 0.8) block = BLOCKS.GOLD;
            else if (y < 32 && o > 0.7) block = BLOCKS.IRON;
            else if (o > 0.6) block = BLOCKS.COAL;
          }
          c.set(x, y, z, block);
        }
        // Water (or ice for snow biomes)
        for (let y = h + 1; y <= SEA_LEVEL; y++) {
          const fluid = biome.type === "snow" && y === SEA_LEVEL ? BLOCKS.ICE : BLOCKS.WATER;
          c.set(x, y, z, fluid);
        }

        // Decorations + trees on land
        if (h > SEA_LEVEL) {
          const dn = this.treeNoise(wx * 0.7, wz * 0.7) * 0.5 + 0.5; // 0..1
          // Trees: must have margin so canopy stays in chunk (3 blocks)
          let placedTree = false;
          if (
            biome.treeType !== "none" &&
            dn < biome.treeChance * 8 &&
            x > 2 &&
            x < CHUNK_SIZE - 3 &&
            z > 2 &&
            z < CHUNK_SIZE - 3
          ) {
            // Spacing check
            let tooClose = false;
            for (const [tx, tz] of treeXZ) {
              const dxx = tx - x,
                dzz = tz - z;
              if (dxx * dxx + dzz * dzz < MIN_TREE_DIST * MIN_TREE_DIST) {
                tooClose = true;
                break;
              }
            }
            if (!tooClose) {
              generateTree(biome.treeType, x, h + 1, z, setLocal, crand);
              treeXZ.push([x, z]);
              placedTree = true;
            }
          }
          if (placedTree) {
            // skip decorations on trunk column
          } else if (
            biome.type === "desert" &&
            crand() < 0.004 &&
            x > 0 &&
            x < CHUNK_SIZE - 1 &&
            z > 0 &&
            z < CHUNK_SIZE - 1
          ) {
            // Cactus column
            const ch2 = 2 + Math.floor(crand() * 3);
            for (let i = 0; i < ch2; i++) c.set(x, h + 1 + i, z, BLOCKS.CACTUS);
          } else if (biome.type === "desert" && crand() < 0.02) {
            c.set(x, h + 1, z, BLOCKS.DEAD_BUSH);
          } else if (biome.type === "savanna" && crand() < 0.005) {
            // No flower / tall-grass decoration anywhere — only occasional pumpkins in savanna.
            c.set(x, h + 1, z, BLOCKS.PUMPKIN);
          }
        }
      }
    }
  }

  // World-coordinate accessors
  getBlock(wx: number, wy: number, wz: number): BlockId {
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const c = this.chunks.get(chunkKey(cx, cz));
    if (!c) return BLOCKS.AIR;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return c.get(lx, wy, lz);
  }

  setBlock(wx: number, wy: number, wz: number, v: BlockId): Chunk | null {
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const c = this.chunks.get(chunkKey(cx, cz));
    if (!c) return null;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    c.set(lx, wy, lz, v);
    // Persist edit
    const sess = getActiveSession();
    if (sess) sess.recordEdit(cx, cz, localIdxFromWorld(wx, wy, wz), v);
    return c;
  }

  // Mark neighbor chunks dirty when editing on border
  markNeighborsDirty(wx: number, wz: number) {
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const mark = (c?: Chunk) => {
      if (c) c.dirty = true;
    };
    if (lx === 0) mark(this.chunks.get(chunkKey(cx - 1, cz)));
    if (lx === CHUNK_SIZE - 1) mark(this.chunks.get(chunkKey(cx + 1, cz)));
    if (lz === 0) mark(this.chunks.get(chunkKey(cx, cz - 1)));
    if (lz === CHUNK_SIZE - 1) mark(this.chunks.get(chunkKey(cx, cz + 1)));
  }
}

export { isOpaque };
