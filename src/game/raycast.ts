import { BLOCKS, isSolid, BLOCK_DEFS } from "./blocks";
import { World } from "./world";

export type Hit = { x: number; y: number; z: number; nx: number; ny: number; nz: number };

// DDA voxel raycast
export function raycast(
  world: World,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
): Hit | null {
  let x = Math.floor(ox),
    y = Math.floor(oy),
    z = Math.floor(oz);
  const stepX = dx > 0 ? 1 : -1;
  const stepY = dy > 0 ? 1 : -1;
  const stepZ = dz > 0 ? 1 : -1;
  const tDeltaX = Math.abs(1 / dx);
  const tDeltaY = Math.abs(1 / dy);
  const tDeltaZ = Math.abs(1 / dz);
  const xOffset = dx > 0 ? x + 1 - ox : ox - x;
  const yOffset = dy > 0 ? y + 1 - oy : oy - y;
  const zOffset = dz > 0 ? z + 1 - oz : oz - z;
  let tMaxX = isFinite(tDeltaX) ? tDeltaX * xOffset : Infinity;
  let tMaxY = isFinite(tDeltaY) ? tDeltaY * yOffset : Infinity;
  let tMaxZ = isFinite(tDeltaZ) ? tDeltaZ * zOffset : Infinity;
  let nx = 0,
    ny = 0,
    nz = 0;
  let t = 0;
  while (t <= maxDist) {
    const id = world.getBlock(x, y, z);
    if (id !== BLOCKS.AIR && id !== BLOCKS.WATER) {
      const def = BLOCK_DEFS[id];
      // Targetable: solid blocks OR cross-sprite decorations (flowers, grass)
      if (isSolid(id) || def?.crossSprite) {
        return { x, y, z, nx, ny, nz };
      }
    }
    if (tMaxX < tMaxY && tMaxX < tMaxZ) {
      x += stepX;
      t = tMaxX;
      tMaxX += tDeltaX;
      nx = -stepX;
      ny = 0;
      nz = 0;
    } else if (tMaxY < tMaxZ) {
      y += stepY;
      t = tMaxY;
      tMaxY += tDeltaY;
      nx = 0;
      ny = -stepY;
      nz = 0;
    } else {
      z += stepZ;
      t = tMaxZ;
      tMaxZ += tDeltaZ;
      nx = 0;
      ny = 0;
      nz = -stepZ;
    }
  }
  return null;
}
