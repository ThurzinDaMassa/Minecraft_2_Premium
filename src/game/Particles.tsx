import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BLOCK_DEFS, type BlockId } from "./blocks";
// Particles use flat colored quads (color from broken block face).

// Global emitter accessed via window for easy cross-component access.
type Burst = { x: number; y: number; z: number; id: BlockId };
const queue: Burst[] = [];
export function emitBreakParticles(x: number, y: number, z: number, id: BlockId) {
  queue.push({ x, y, z, id });
}

const MAX = 400;

export function Particles() {
  const { scene } = useThree();
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const dataRef = useRef<{
    age: Float32Array;
    life: Float32Array;
    vel: Float32Array;
    pos: Float32Array;
    color: Float32Array;
  } | null>(null);

  useEffect(() => {
    const geo = new THREE.PlaneGeometry(0.12, 0.12);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, MAX);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    meshRef.current = mesh;
    dataRef.current = {
      age: new Float32Array(MAX),
      life: new Float32Array(MAX),
      vel: new Float32Array(MAX * 3),
      pos: new Float32Array(MAX * 3),
      color: new Float32Array(MAX * 3),
    };
    return () => {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    };
  }, [scene]);

  useFrame((_, dt) => {
    const mesh = meshRef.current;
    const d = dataRef.current;
    if (!mesh || !d) return;
    dt = Math.min(dt, 0.05);

    // Spawn from queue
    while (queue.length > 0) {
      const b = queue.shift()!;
      const def = BLOCK_DEFS[b.id];
      if (!def) continue;
      const hex = def.faces[2];
      const col = new THREE.Color(hex);
      for (let k = 0; k < 12; k++) {
        // find free slot
        let idx = -1;
        for (let i = 0; i < MAX; i++)
          if (d.life[i] <= 0) {
            idx = i;
            break;
          }
        if (idx < 0) break;
        d.life[idx] = 0.6 + Math.random() * 0.4;
        d.age[idx] = 0;
        d.pos[idx * 3 + 0] = b.x + 0.5 + (Math.random() - 0.5) * 0.6;
        d.pos[idx * 3 + 1] = b.y + 0.5 + (Math.random() - 0.5) * 0.6;
        d.pos[idx * 3 + 2] = b.z + 0.5 + (Math.random() - 0.5) * 0.6;
        d.vel[idx * 3 + 0] = (Math.random() - 0.5) * 3;
        d.vel[idx * 3 + 1] = 1 + Math.random() * 3;
        d.vel[idx * 3 + 2] = (Math.random() - 0.5) * 3;
        d.color[idx * 3 + 0] = col.r;
        d.color[idx * 3 + 1] = col.g;
        d.color[idx * 3 + 2] = col.b;
      }
    }

    // Update + write matrices
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    let activeMax = 0;
    for (let i = 0; i < MAX; i++) {
      if (d.life[i] <= 0) continue;
      d.age[i] += dt;
      if (d.age[i] >= d.life[i]) {
        d.life[i] = 0;
        continue;
      }
      d.vel[i * 3 + 1] -= 18 * dt;
      d.pos[i * 3 + 0] += d.vel[i * 3 + 0] * dt;
      d.pos[i * 3 + 1] += d.vel[i * 3 + 1] * dt;
      d.pos[i * 3 + 2] += d.vel[i * 3 + 2] * dt;
      const t = 1 - d.age[i] / d.life[i];
      const s = 0.6 + 0.4 * t;
      m.makeScale(s, s, s);
      m.setPosition(d.pos[i * 3 + 0], d.pos[i * 3 + 1], d.pos[i * 3 + 2]);
      mesh.setMatrixAt(i, m);
      c.setRGB(d.color[i * 3 + 0], d.color[i * 3 + 1], d.color[i * 3 + 2]);
      mesh.setColorAt(i, c);
      activeMax = Math.max(activeMax, i + 1);
    }
    mesh.count = activeMax;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return null;
}
