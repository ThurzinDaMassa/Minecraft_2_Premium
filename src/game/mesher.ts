import * as THREE from "three";
import { BLOCK_DEFS, BLOCKS, isOpaque } from "./blocks";
import { Chunk, CHUNK_HEIGHT, CHUNK_SIZE, World } from "./world";
import { tileUV } from "./textures";

// Build a single BufferGeometry per chunk. Two passes: opaque & transparent.
export function buildChunkGeometry(world: World, chunk: Chunk, transparentPass: boolean) {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const baseX = chunk.cx * CHUNK_SIZE;
  const baseZ = chunk.cz * CHUNK_SIZE;

  const addFace = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    tileIdx: number,
  ) => {
    const verts: number[][] = [];
    if (nx === 1) verts.push([1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]);
    else if (nx === -1) verts.push([0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]);
    else if (ny === 1) verts.push([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]);
    else if (ny === -1) verts.push([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]);
    else if (nz === 1) verts.push([1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]);
    else if (nz === -1) verts.push([0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]);

    const start = positions.length / 3;
    // Face shading acts as ambient occlusion multiplier on the texture.
    const shade = ny === 1 ? 1.0 : ny === -1 ? 0.55 : Math.abs(nx) === 1 ? 0.78 : 0.88;
    const [u0, v0, u1, v1] = tileUV(tileIdx);
    const faceUV = [
      [u0, v1],
      [u0, v0],
      [u1, v0],
      [u1, v1],
    ];
    for (let i = 0; i < verts.length; i++) {
      const v = verts[i];
      positions.push(x + v[0], y + v[1], z + v[2]);
      normals.push(nx, ny, nz);
      colors.push(shade, shade, shade);
      uvs.push(faceUV[i][0], faceUV[i][1]);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  };

  /** Render a block as two crossed billboard quads (Minecraft flower/grass). */
  const addCrossSprite = (x: number, y: number, z: number, tileIdx: number) => {
    const [u0, v0, u1, v1] = tileUV(tileIdx);
    const faceUV = [
      [u0, v1],
      [u0, v0],
      [u1, v0],
      [u1, v1],
    ];
    // Two diagonal quads, double-sided (we emit both winding orders).
    const quads: number[][][] = [
      // SW->NE diagonal
      [
        [0, 0, 0],
        [0, 1, 0],
        [1, 1, 1],
        [1, 0, 1],
      ],
      // NW->SE diagonal
      [
        [0, 0, 1],
        [0, 1, 1],
        [1, 1, 0],
        [1, 0, 0],
      ],
    ];
    for (const q of quads) {
      // front face
      const start = positions.length / 3;
      for (let i = 0; i < 4; i++) {
        const v = q[i];
        positions.push(x + v[0], y + v[1], z + v[2]);
        normals.push(0, 1, 0);
        colors.push(1, 1, 1);
        uvs.push(faceUV[i][0], faceUV[i][1]);
      }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
      // back face — reversed winding so it's visible from the other side
      const start2 = positions.length / 3;
      for (let i = 0; i < 4; i++) {
        const v = q[i];
        positions.push(x + v[0], y + v[1], z + v[2]);
        normals.push(0, 1, 0);
        colors.push(1, 1, 1);
        uvs.push(faceUV[i][0], faceUV[i][1]);
      }
      indices.push(start2, start2 + 2, start2 + 1, start2, start2 + 3, start2 + 2);
    }
  };

  /** Render an axis-aligned sub-box of a block as 6 textured faces. */
  const addBox = (
    bx: number,
    by: number,
    bz: number,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    tileIdx: number,
  ) => {
    const [u0, v0, u1, v1] = tileUV(tileIdx);
    const pushQuad = (verts: number[][], n: [number, number, number]) => {
      const start = positions.length / 3;
      const shade = n[1] === 1 ? 1.0 : n[1] === -1 ? 0.55 : Math.abs(n[0]) === 1 ? 0.78 : 0.88;
      const faceUV = [
        [u0, v1],
        [u0, v0],
        [u1, v0],
        [u1, v1],
      ];
      for (let i = 0; i < 4; i++) {
        positions.push(bx + verts[i][0], by + verts[i][1], bz + verts[i][2]);
        normals.push(n[0], n[1], n[2]);
        colors.push(shade, shade, shade);
        uvs.push(faceUV[i][0], faceUV[i][1]);
      }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    };
    // +X
    pushQuad(
      [
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x1, y0, z1],
      ],
      [1, 0, 0],
    );
    // -X
    pushQuad(
      [
        [x0, y0, z1],
        [x0, y1, z1],
        [x0, y1, z0],
        [x0, y0, z0],
      ],
      [-1, 0, 0],
    );
    // +Y
    pushQuad(
      [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
      ],
      [0, 1, 0],
    );
    // -Y
    pushQuad(
      [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
      [0, -1, 0],
    );
    // +Z
    pushQuad(
      [
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
        [x0, y0, z1],
      ],
      [0, 0, 1],
    );
    // -Z
    pushQuad(
      [
        [x0, y0, z0],
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y0, z0],
      ],
      [0, 0, -1],
    );
  };

  /** Like addBox but with per-face tile indices [+X,-X,+Y,-Y,+Z,-Z]. */
  const addBoxFaces = (
    bx: number,
    by: number,
    bz: number,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    tiles: [number, number, number, number, number, number],
  ) => {
    const pushQuad = (verts: number[][], n: [number, number, number], tileIdx: number) => {
      const [u0, v0, u1, v1] = tileUV(tileIdx);
      const start = positions.length / 3;
      const shade = n[1] === 1 ? 1.0 : n[1] === -1 ? 0.55 : Math.abs(n[0]) === 1 ? 0.78 : 0.88;
      const faceUV = [
        [u0, v1],
        [u0, v0],
        [u1, v0],
        [u1, v1],
      ];
      for (let i = 0; i < 4; i++) {
        positions.push(bx + verts[i][0], by + verts[i][1], bz + verts[i][2]);
        normals.push(n[0], n[1], n[2]);
        colors.push(shade, shade, shade);
        uvs.push(faceUV[i][0], faceUV[i][1]);
      }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    };
    pushQuad(
      [
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x1, y0, z1],
      ],
      [1, 0, 0],
      tiles[0],
    );
    pushQuad(
      [
        [x0, y0, z1],
        [x0, y1, z1],
        [x0, y1, z0],
        [x0, y0, z0],
      ],
      [-1, 0, 0],
      tiles[1],
    );
    pushQuad(
      [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
      ],
      [0, 1, 0],
      tiles[2],
    );
    pushQuad(
      [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
      [0, -1, 0],
      tiles[3],
    );
    pushQuad(
      [
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
        [x0, y0, z1],
      ],
      [0, 0, 1],
      tiles[4],
    );
    pushQuad(
      [
        [x0, y0, z0],
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y0, z0],
      ],
      [0, 0, -1],
      tiles[5],
    );
  };

  const addStair = (x: number, y: number, z: number, dir: 0 | 1 | 2 | 3, tileIdx: number) => {
    // Bottom slab — full footprint, lower half height
    addBox(x, y, z, 0, 0, 0, 1, 0.5, 1, tileIdx);
    // Upper step — half footprint on the "high" side, full upper-half height
    if (dir === 0)
      addBox(x, y, z, 0.5, 0.5, 0, 1, 1, 1, tileIdx); // high on +X
    else if (dir === 1)
      addBox(x, y, z, 0, 0.5, 0, 0.5, 1, 1, tileIdx); // high on -X
    else if (dir === 2)
      addBox(x, y, z, 0, 0.5, 0.5, 1, 1, 1, tileIdx); // high on +Z
    else addBox(x, y, z, 0, 0.5, 0, 1, 1, 0.5, tileIdx); // high on -Z
  };

  const sample = (lx: number, ly: number, lz: number) => {
    if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE && ly >= 0 && ly < CHUNK_HEIGHT) {
      return chunk.get(lx, ly, lz);
    }
    return world.getBlock(baseX + lx, ly, baseZ + lz);
  };

  for (let y = 0; y < CHUNK_HEIGHT; y++) {
    for (let z = 0; z < CHUNK_SIZE; z++) {
      for (let x = 0; x < CHUNK_SIZE; x++) {
        const id = chunk.get(x, y, z);
        if (id === BLOCKS.AIR) continue;
        const def = BLOCK_DEFS[id];
        if (!def) continue;
        // Slabs are marked transparent so neighboring blocks still render
        // their adjacent faces, but the geometry itself is drawn in the
        // OPAQUE pass (no alpha, depth writes needed). Handle before the
        // pass gate so we don't skip them.
        if (def.slabHalf) {
          if (!transparentPass) {
            const y0 = def.slabHalf === "top" ? 0.5 : 0;
            const y1 = def.slabHalf === "top" ? 1 : 0.5;
            addBoxFaces(x, y, z, 0, y0, 0, 1, y1, 1, def.tiles);
          }
          continue;
        }
        const isTrans = !!def.transparent;
        if (transparentPass !== isTrans) continue;

        // Cross-sprite blocks (flowers, tall grass, dead bush) only render in
        // the transparent pass and use two crossed quads instead of cube faces.
        if (def.crossSprite) {
          if (transparentPass) addCrossSprite(x, y, z, def.tiles[0]);
          continue;
        }
        if (def.stairDir !== undefined) {
          // Stairs render in the opaque pass — they have no actual transparent
          // pixels and rendering them in the transparent pass disables depth
          // writes, which causes neighbouring geometry to bleed through them.
          if (!transparentPass) addStair(x, y, z, def.stairDir, def.tiles[0]);
          continue;
        }
        if (def.doorBox) {
          if (transparentPass) {
            const b = def.doorBox;
            addBox(x, y, z, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, def.tiles[0]);
          }
          continue;
        }
        if (def.bedBox) {
          if (transparentPass) {
            // tiles in def: [side, side, top, bottom, end, end]
            // Map according to facing so end tiles point along the bed length.
            const sideT = def.tiles[0];
            const topT = def.tiles[2];
            const botT = def.tiles[3];
            const endT = def.tiles[4];
            const f = def.bedBox.facing;
            // For facings 0/1 (X axis), the +X / -X faces are "ends" and Z faces are "sides"
            // For facings 2/3 (Z axis), the +Z / -Z faces are "ends" and X faces are "sides"
            const t: [number, number, number, number, number, number] =
              f === 0 || f === 1
                ? [endT, endT, topT, botT, sideT, sideT]
                : [sideT, sideT, topT, botT, endT, endT];
            addBoxFaces(x, y, z, 0, 0, 0, 1, 0.5625, 1, t);
          }
          continue;
        }

        const shouldRender = (nid: number, nx = 0, ny = 0, nz = 0) => {
          if (nid === BLOCKS.AIR) return true;
          if (id === BLOCKS.WATER && nid === BLOCKS.WATER) return false;
          if (id === BLOCKS.WATER && ny < 0) return false;
          if (isOpaque(nid)) return false;
          return nid !== id;
        };

        if (shouldRender(sample(x + 1, y, z), 1, 0, 0)) addFace(x, y, z, 1, 0, 0, def.tiles[0]);
        if (shouldRender(sample(x - 1, y, z), -1, 0, 0)) addFace(x, y, z, -1, 0, 0, def.tiles[1]);
        if (shouldRender(sample(x, y + 1, z), 0, 1, 0)) addFace(x, y, z, 0, 1, 0, def.tiles[2]);
        if (shouldRender(sample(x, y - 1, z), 0, -1, 0)) addFace(x, y, z, 0, -1, 0, def.tiles[3]);
        if (shouldRender(sample(x, y, z + 1), 0, 0, 1)) addFace(x, y, z, 0, 0, 1, def.tiles[4]);
        if (shouldRender(sample(x, y, z - 1), 0, 0, -1)) addFace(x, y, z, 0, 0, -1, def.tiles[5]);
      }
    }
  }

  if (positions.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}
