import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BLOCK_DEFS, isSolid, type BlockId } from "./blocks";
import { World } from "./world";
import { useGame } from "./store";
import { sfx } from "./sounds";
import { getAtlasTexture, tileUV } from "./textures";

// Build a 0.3-cube with proper atlas UVs per face — order: [R, L, T, B, F, Bk]
function makeTexturedBoxGeometry(tiles: number[]): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z, each 4 vertices
  for (let f = 0; f < 6; f++) {
    const [u0, v0, u1, v1] = tileUV(tiles[f]);
    // three.js uv winding for boxgeometry vertices: (0,1)(1,1)(0,0)(1,0)
    const corners = [
      [u0, v1],
      [u1, v1],
      [u0, v0],
      [u1, v0],
    ];
    for (let i = 0; i < 4; i++) {
      uv.setXY(f * 4 + i, corners[i][0], corners[i][1]);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

type Drop = {
  id: BlockId;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  mesh: THREE.Mesh;
};

const drops: Drop[] = [];
const pending: { x: number; y: number; z: number; id: BlockId }[] = [];

export function dropBlock(x: number, y: number, z: number, id: BlockId) {
  pending.push({ x, y, z, id });
}

export function Drops({ world }: { world: World }) {
  const { scene, camera } = useThree();
  const groupRef = useRef<THREE.Group>(new THREE.Group());

  useEffect(() => {
    const g = groupRef.current;
    scene.add(g);
    return () => {
      for (const d of drops) {
        g.remove(d.mesh);
        d.mesh.geometry.dispose();
        if (Array.isArray(d.mesh.material)) d.mesh.material.forEach((m) => m.dispose());
        else (d.mesh.material as THREE.Material).dispose();
      }
      drops.length = 0;
      scene.remove(g);
    };
  }, [scene]);

  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05);
    const g = groupRef.current;

    // Spawn pending
    while (pending.length > 0) {
      const p = pending.shift()!;
      const def = BLOCK_DEFS[p.id];
      if (!def) continue;
      const geo = makeTexturedBoxGeometry(def.tiles);
      const mat = new THREE.MeshLambertMaterial({
        map: getAtlasTexture(),
        transparent: true,
        alphaTest: 0.1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.x + 0.5, p.y + 0.5, p.z + 0.5);
      g.add(mesh);
      drops.push({
        id: p.id,
        pos: mesh.position,
        vel: new THREE.Vector3((Math.random() - 0.5) * 2, 3, (Math.random() - 0.5) * 2),
        age: 0,
        mesh,
      });
    }

    // Update
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.age += dt;
      d.vel.y -= 18 * dt;
      d.pos.x += d.vel.x * dt;
      d.pos.y += d.vel.y * dt;
      d.pos.z += d.vel.z * dt;
      // Floor check
      const below = world.getBlock(
        Math.floor(d.pos.x),
        Math.floor(d.pos.y - 0.2),
        Math.floor(d.pos.z),
      );
      if (isSolid(below) && d.vel.y < 0) {
        d.vel.y = 0;
        d.vel.x *= 0.5;
        d.vel.z *= 0.5;
        d.pos.y = Math.floor(d.pos.y - 0.2) + 1.05;
      }
      d.mesh.rotation.y += dt * 1.5;
      d.mesh.position.y = d.pos.y + Math.sin(d.age * 3) * 0.05;

      // Pickup
      const dx = d.pos.x - camera.position.x;
      const dy = d.pos.y - (camera.position.y - 0.5);
      const dz = d.pos.z - camera.position.z;
      const dist2 = dx * dx + dy * dy + dz * dz;
      if (d.age > 0.4 && dist2 < 4) {
        // attract
        const f = 12 * dt;
        d.pos.x -= dx * f;
        d.pos.y -= dy * f;
        d.pos.z -= dz * f;
      }
      if (d.age > 0.4 && dist2 < 0.6) {
        const ok = useGame.getState().addToInventory(d.id, 1);
        if (ok) {
          sfx.pickup();
          g.remove(d.mesh);
          d.mesh.geometry.dispose();
          if (Array.isArray(d.mesh.material)) d.mesh.material.forEach((m) => m.dispose());
          drops.splice(i, 1);
          continue;
        }
      }
      if (d.age > 60) {
        g.remove(d.mesh);
        d.mesh.geometry.dispose();
        if (Array.isArray(d.mesh.material)) d.mesh.material.forEach((m) => m.dispose());
        drops.splice(i, 1);
      }
    }
  });

  return null;
}
