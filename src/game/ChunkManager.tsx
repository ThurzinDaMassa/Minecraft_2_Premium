import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CHUNK_SIZE, World, chunkKey } from "./world";
import { buildChunkGeometry } from "./mesher";
import { getAtlasTexture } from "./textures";

type Props = { world: World; renderDistance?: number; editTick: number };

type Entry = {
  cx: number;
  cz: number;
  opaque?: THREE.Mesh;
  trans?: THREE.Mesh;
};

export function ChunkManager({ world, renderDistance = 6, editTick }: Props) {
  const { camera, scene } = useThree();
  const entries = useRef(new Map<string, Entry>());
  const [, force] = useState(0);

  const opaqueMat = useMemo(
    () => new THREE.MeshLambertMaterial({ vertexColors: true, map: getAtlasTexture() }),
    [],
  );
  const transMat = useMemo(
    () =>
      new THREE.MeshLambertMaterial({
        vertexColors: true,
        map: getAtlasTexture(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: THREE.DoubleSide,
        alphaTest: 0.05,
      }),
    [],
  );

  const rebuild = (cx: number, cz: number) => {
    try {
      const chunk = world.getChunk(cx, cz);
      const k = chunkKey(cx, cz);
      let entry = entries.current.get(k);
      if (!entry) {
        entry = { cx, cz };
        entries.current.set(k, entry);
      }

      const opaqueGeo = buildChunkGeometry(world, chunk, false);
      if (entry.opaque) {
        scene.remove(entry.opaque);
        entry.opaque.geometry.dispose();
        entry.opaque = undefined;
      }
      if (opaqueGeo) {
        const m = new THREE.Mesh(opaqueGeo, opaqueMat);
        m.position.set(cx * CHUNK_SIZE, 0, cz * CHUNK_SIZE);
        m.frustumCulled = true;
        scene.add(m);
        entry.opaque = m;
      }

      const transGeo = buildChunkGeometry(world, chunk, true);
      if (entry.trans) {
        scene.remove(entry.trans);
        entry.trans.geometry.dispose();
        entry.trans = undefined;
      }
      if (transGeo) {
        const m = new THREE.Mesh(transGeo, transMat);
        m.position.set(cx * CHUNK_SIZE, 0, cz * CHUNK_SIZE);
        m.frustumCulled = true;
        scene.add(m);
        entry.trans = m;
      }
      chunk.dirty = false;
    } catch (err) {
      console.warn("[ChunkManager] rebuild failed", cx, cz, err);
    }
  };

  // Bootstrap chunks and fully reset meshes when a new seed/world is loaded.
  useEffect(() => {
    const activeEntries = entries.current;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) rebuild(dx, dz);
    force((n) => n + 1);
    return () => {
      for (const e of activeEntries.values()) {
        if (e.opaque) {
          scene.remove(e.opaque);
          e.opaque.geometry.dispose();
        }
        if (e.trans) {
          scene.remove(e.trans);
          e.trans.geometry.dispose();
        }
      }
      activeEntries.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world]);

  // Streaming + dirty rebuilds
  const frameCount = useRef(0);
  useFrame(() => {
    frameCount.current++;
    if (frameCount.current % 10 !== 0) return; // throttle

    const pcx = Math.floor(camera.position.x / CHUNK_SIZE);
    const pcz = Math.floor(camera.position.z / CHUNK_SIZE);

    // Limit work per frame
    let budget = 2;
    for (let r = 0; r <= renderDistance && budget > 0; r++) {
      for (let dx = -r; dx <= r && budget > 0; dx++) {
        for (let dz = -r; dz <= r && budget > 0; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const cx = pcx + dx,
            cz = pcz + dz;
          const k = chunkKey(cx, cz);
          if (!entries.current.has(k)) {
            rebuild(cx, cz);
            budget--;
          }
        }
      }
    }

    // Rebuild dirty chunks (e.g. from edits)
    for (const [k, e] of entries.current) {
      const c = world.chunks.get(k);
      if (c && c.dirty) {
        if (budget <= 0) break;
        rebuild(e.cx, e.cz);
        budget--;
      }
    }

    // Unload far chunks
    for (const [k, e] of Array.from(entries.current.entries())) {
      const dx = e.cx - pcx,
        dz = e.cz - pcz;
      if (Math.max(Math.abs(dx), Math.abs(dz)) > renderDistance + 2) {
        if (e.opaque) {
          scene.remove(e.opaque);
          e.opaque.geometry.dispose();
        }
        if (e.trans) {
          scene.remove(e.trans);
          e.trans.geometry.dispose();
        }
        entries.current.delete(k);
        world.removeChunk(e.cx, e.cz);
      }
    }
  });

  // React to external edit ticks (force a check next frame)
  useEffect(() => {
    void editTick;
  }, [editTick]);

  return null;
}
