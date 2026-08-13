import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { World } from "./world";
import { BLOCKS, BLOCK_DEFS } from "./blocks";
import { broadcastEdit, broadcastTNTPrime, onRemoteTNTPrime } from "./multiplayer";
import { tntSfx } from "./sounds";
import { emitBreakParticles } from "./Particles";
import { useGame } from "./store";

type Primed = {
  id: number;
  x: number;
  y: number;
  z: number;
  ignitedAt: number;
  fuseMs: number;
  local: boolean;
};

const FUSE_MS = 3000;
const RADIUS = 4;

const primed: Primed[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((l) => l());
}

/**
 * Ignite a TNT block at (x,y,z). Removes the underlying block immediately
 * so the explosion's own edits can place AIR cleanly, and spawns a primed
 * entity that renders the visual fuse and detonates after `fuseMs`.
 *
 * When `local` is true (default), the local client owns the explosion: it
 * applies block edits + broadcasts them. Remote-originated prime events
 * arrive with `local=false`; those clients only render the visual and let
 * the originator's `broadcastEdit` calls update their world.
 */
export function primeTNT(
  world: World | null,
  x: number,
  y: number,
  z: number,
  opts: { local?: boolean; fuseMs?: number; sync?: boolean } = {},
) {
  const local = opts.local ?? true;
  const fuseMs = opts.fuseMs ?? FUSE_MS;
  if (local && world) {
    // Remove the placed TNT block immediately and broadcast that removal.
    if (world.getBlock(x, y, z) === BLOCKS.TNT) {
      world.setBlock(x, y, z, BLOCKS.AIR);
      world.markNeighborsDirty(x, z);
      try {
        broadcastEdit(x, y, z, BLOCKS.AIR);
      } catch {
        /* noop */
      }
    }
    if (opts.sync !== false) {
      try {
        broadcastTNTPrime(x, y, z, fuseMs);
      } catch {
        /* noop */
      }
    }
  }
  primed.push({ id: nextId++, x, y, z, ignitedAt: performance.now(), fuseMs, local });
  try {
    tntSfx.ignite();
  } catch {
    /* noop */
  }
  notify();
}

function explode(
  world: World,
  onEdit: (x: number, y: number, z: number) => void,
  cx: number,
  cy: number,
  cz: number,
) {
  const r = RADIUS;
  const r2 = r * r;
  try {
    tntSfx.boom();
  } catch {
    /* noop */
  }
  // Chain into other TNTs hit by the blast.
  const chains: Array<[number, number, number]> = [];
  for (let dx = -r; dx <= r; dx++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dz = -r; dz <= r; dz++) {
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > r2) continue;
        const x = cx + dx,
          y = cy + dy,
          z = cz + dz;
        const id = world.getBlock(x, y, z);
        if (id === BLOCKS.AIR || id === BLOCKS.BEDROCK) continue;
        if (id === BLOCKS.TNT) {
          chains.push([x, y, z]);
          continue;
        }
        // Skip very hard blocks at the edge so the crater looks natural.
        const hard = BLOCK_DEFS[id]?.hardness ?? 1;
        if (hard >= 8 && d2 > (r - 1) * (r - 1)) continue;
        world.setBlock(x, y, z, BLOCKS.AIR);
        world.markNeighborsDirty(x, z);
        onEdit(x, y, z);
        try {
          broadcastEdit(x, y, z, BLOCKS.AIR);
        } catch {
          /* noop */
        }
        // Sparse particles to avoid hitching on big blasts.
        if (((dx + dy + dz) & 1) === 0) emitBreakParticles(x, y, z, id);
      }
    }
  }
  // Player damage / shove (local game state).
  const st = useGame.getState();
  const [px, py, pz] = st.playerPos;
  const ddx = px - (cx + 0.5),
    ddy = py + 1.0 - (cy + 0.5),
    ddz = pz - (cz + 0.5);
  const dist = Math.hypot(ddx, ddy, ddz);
  if (dist < r + 2) {
    const falloff = Math.max(0, 1 - dist / (r + 2));
    const dmg = Math.floor(falloff * 14);
    if (dmg > 0 && st.mode === "survival") st.damage(dmg);
  }
  // Chain reactions with a short staggered fuse.
  for (const [x, y, z] of chains) {
    primeTNT(world, x, y, z, { fuseMs: 200 + Math.random() * 200, local: true });
  }
}

export function PrimedTNT({
  world,
  onEdit,
}: {
  world: World;
  onEdit: (x: number, y: number, z: number) => void;
}) {
  const [, setTick] = useState(0);
  // Re-render when entries are added/removed.
  useEffect(() => {
    const cb = () => setTick((t) => t + 1);
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  }, []);

  // Subscribe to remote prime events.
  useEffect(() => {
    const off = onRemoteTNTPrime((x, y, z, f) => {
      primeTNT(null, x, y, z, { local: false, fuseMs: f, sync: false });
    });
    return off;
  }, []);

  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<Map<number, THREE.Mesh>>(new Map());
  const lastFuseAt = useRef(0);

  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: 0xb53121, emissive: 0xffffff, emissiveIntensity: 0 }),
    [],
  );
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  useFrame(() => {
    const now = performance.now();
    // Animate + detonate.
    for (let i = primed.length - 1; i >= 0; i--) {
      const p = primed[i];
      const elapsed = now - p.ignitedAt;
      const k = Math.min(1, elapsed / p.fuseMs);
      const mesh = meshRefs.current.get(p.id);
      if (mesh) {
        // Pulse faster as the fuse runs out.
        const pulse = 1 + Math.sin(elapsed * (0.012 + k * 0.04)) * 0.08;
        mesh.scale.setScalar(pulse);
        const flash = (Math.sin(elapsed * (0.015 + k * 0.06)) + 1) * 0.5;
        (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = flash * (0.3 + k * 0.7);
      }
      if (elapsed >= p.fuseMs) {
        if (p.local) {
          try {
            explode(world, onEdit, p.x, p.y, p.z);
          } catch (e) {
            console.warn("[TNT] explode failed", e);
          }
        }
        meshRefs.current.delete(p.id);
        primed.splice(i, 1);
        notify();
      }
    }
    // Periodic fuse tick sound.
    if (primed.length > 0 && now - lastFuseAt.current > 220) {
      lastFuseAt.current = now;
      try {
        tntSfx.fuse();
      } catch {
        /* noop */
      }
    }
  });

  return (
    <group ref={groupRef}>
      {primed.map((p) => (
        <mesh
          key={p.id}
          ref={(m) => {
            if (m) meshRefs.current.set(p.id, m);
            else meshRefs.current.delete(p.id);
          }}
          position={[p.x + 0.5, p.y + 0.5, p.z + 0.5]}
          geometry={geo}
          material={mat}
        />
      ))}
    </group>
  );
}
