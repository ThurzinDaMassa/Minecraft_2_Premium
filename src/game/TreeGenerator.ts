// Tree variants — placed by world generator after surface terrain.
// All callbacks are local-chunk safe: they no-op when out of vertical bounds.
import { BLOCKS, type BlockId } from "./blocks";

export type TreeKind = "oak" | "birch" | "pine" | "acacia" | "dead";

type Setter = (dx: number, dy: number, dz: number, id: BlockId) => void;

/** Plot a tree of `kind` at column-local (x,z) starting at trunk base y. */
export function generateTree(
  kind: TreeKind,
  x: number,
  baseY: number,
  z: number,
  set: Setter,
  rand: () => number,
) {
  switch (kind) {
    case "oak":
      return oak(x, baseY, z, set, rand);
    case "birch":
      return birch(x, baseY, z, set, rand);
    case "pine":
      return pine(x, baseY, z, set, rand);
    case "acacia":
      return acacia(x, baseY, z, set, rand);
    case "dead":
      return dead(x, baseY, z, set, rand);
  }
}

/**
 * Minecraft-style oak/birch canopy:
 *  - Bottom 2 layers: full 5x5 disc, corners trimmed
 *  - Top 2 layers: 3x3 cross/plus
 * Deterministic shape, no random gaps → leaves nunca ficam tortas.
 */
function classicCanopy(x: number, topY: number, z: number, set: Setter, leaf: BlockId) {
  // Layer 0 (lowest of canopy) — 5x5 minus corners
  // Layer 1 — 5x5 minus corners
  for (let l = 0; l < 2; l++) {
    const ly = topY - 3 + l;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        const corner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
        if (corner) continue;
        // Hide leaves at trunk position on lower layer to avoid replacing log
        if (dx === 0 && dz === 0) continue;
        set(x + dx, ly, z + dz, leaf);
      }
    }
  }
  // Layer 2 — 3x3 full
  const y2 = topY - 1;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      if (dx === 0 && dz === 0) continue;
      set(x + dx, y2, z + dz, leaf);
    }
  }
  // Layer 3 (top) — plus shape + center
  set(x, topY, z, leaf);
  set(x + 1, topY, z, leaf);
  set(x - 1, topY, z, leaf);
  set(x, topY, z + 1, leaf);
  set(x, topY, z - 1, leaf);
}

function oak(x: number, y: number, z: number, set: Setter, rand: () => number) {
  const h = 5 + Math.floor(rand() * 2); // 5 or 6
  for (let i = 0; i < h; i++) set(x, y + i, z, BLOCKS.WOOD);
  classicCanopy(x, y + h, z, set, BLOCKS.LEAVES);
}

function birch(x: number, y: number, z: number, set: Setter, rand: () => number) {
  const h = 6 + Math.floor(rand() * 2); // 6 or 7
  for (let i = 0; i < h; i++) set(x, y + i, z, BLOCKS.BIRCH_LOG);
  classicCanopy(x, y + h, z, set, BLOCKS.BIRCH_LEAVES);
}

function pine(x: number, y: number, z: number, set: Setter, rand: () => number) {
  const h = 7 + Math.floor(rand() * 4);
  for (let i = 0; i < h; i++) set(x, y + i, z, BLOCKS.PINE_LOG);
  // Cone: layers shrink from bottom-of-canopy to tip
  const layers = 4;
  const startY = y + h - layers + 1;
  for (let l = 0; l < layers; l++) {
    const r = Math.max(1, layers - l - 1);
    const ly = startY + l;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) + Math.abs(dz) > r + 1) continue;
        if (dx === 0 && dz === 0 && l < layers - 1) continue;
        set(x + dx, ly, z + dz, BLOCKS.PINE_LEAVES);
      }
    }
  }
  set(x, y + h, z, BLOCKS.PINE_LEAVES);
}

function acacia(x: number, y: number, z: number, set: Setter, rand: () => number) {
  const h = 4 + Math.floor(rand() * 2);
  for (let i = 0; i < h; i++) set(x, y + i, z, BLOCKS.WOOD);
  // Diagonal branch
  const dir = rand() > 0.5 ? 1 : -1;
  for (let i = 0; i < 2; i++) set(x + dir * (i + 1), y + h - i, z, BLOCKS.WOOD);
  // Flat canopy
  const canopyY = y + h + 1;
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) + Math.abs(dz) > 3) continue;
      set(x + dx, canopyY, z + dz, BLOCKS.LEAVES);
    }
  }
}

function dead(x: number, y: number, z: number, set: Setter, rand: () => number) {
  const h = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < h; i++) set(x, y + i, z, BLOCKS.WOOD);
  // Few sparse branches
  if (rand() > 0.5) set(x + 1, y + h - 1, z, BLOCKS.WOOD);
  if (rand() > 0.5) set(x - 1, y + h, z, BLOCKS.WOOD);
}
