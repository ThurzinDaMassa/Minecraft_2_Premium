import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { World } from "./world";
import { BLOCKS } from "./blocks";
import { useGame } from "./store";

const MAX_LIGHTS = 32;
const SCAN_RADIUS = 18;
const SCAN_INTERVAL_MS = 350;

/**
 * Scans loaded blocks around the player for TORCH placements and maintains a
 * pool of point lights at those positions so torches actually illuminate the
 * world. Cheap: scans every ~350ms with a small radius, re-uses light objects.
 */
export function TorchLights({ world }: { world: World }) {
  const group = useRef<THREE.Group>(null);
  const lights = useMemo(() => {
    const arr: THREE.PointLight[] = [];
    for (let i = 0; i < MAX_LIGHTS; i++) {
      const l = new THREE.PointLight(0xffc98a, 0, 18, 1.1);
      l.visible = false;
      arr.push(l);
    }
    return arr;
  }, []);
  const lastScan = useRef(0);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    if (g.children.length === 0) lights.forEach((l) => g.add(l));
    const now = performance.now();
    if (now - lastScan.current < SCAN_INTERVAL_MS) return;
    lastScan.current = now;

    const p = useGame.getState().playerPos;
    if (!p) return;
    const [pxf, pyf, pzf] = p;
    const px = Math.floor(pxf);
    const py = Math.floor(pyf);
    const pz = Math.floor(pzf);

    const found: { x: number; y: number; z: number; d2: number }[] = [];
    const r = SCAN_RADIUS;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dy = -6; dy <= 6; dy++) {
          const x = px + dx,
            y = py + dy,
            z = pz + dz;
          if (world.getBlock(x, y, z) === BLOCKS.TORCH) {
            const ddx = x + 0.5 - pxf,
              ddy = y + 0.5 - pyf,
              ddz = z + 0.5 - pzf;
            found.push({ x, y, z, d2: ddx * ddx + ddy * ddy + ddz * ddz });
          }
        }
      }
    }
    found.sort((a, b) => a.d2 - b.d2);
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      const f = found[i];
      if (!f) {
        l.visible = false;
        l.intensity = 0;
        continue;
      }
      l.position.set(f.x + 0.5, f.y + 0.7, f.z + 0.5);
      l.intensity = 4.5;
      l.distance = 18;
      l.decay = 1.1;
      l.visible = true;
    }
  });

  return <group ref={group} />;
}
