import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGame } from "./store";
import { BLOCK_DEFS, BLOCKS, isDoor, isBed, FOOD_RESTORE } from "./blocks";
import { isTool } from "./tools";
import { getAtlasTexture, tileUV, tileDataURL } from "./textures";

/** Mirror of BlockIcon.isItemLike — flat 2D sprite in hand instead of cube. */
function isItemLike(id: number): boolean {
  if (isTool(id)) return true;
  if (id === BLOCKS.STICK || id === BLOCKS.ENDER_PEARL) return true;
  if (FOOD_RESTORE[id] !== undefined) return true;
  if (isDoor(id) || isBed(id)) return true;
  const def = BLOCK_DEFS[id];
  if (!def) return false;
  if (def.crossSprite) return true;
  if (!def.solid && /Capacete|Peitoral|Calça|Botas/.test(def.name)) return true;
  return false;
}

function shade(hex: string, amt: number): string {
  const m = hex.replace("#", "");
  const r = Math.max(0, Math.min(255, parseInt(m.slice(0, 2), 16) + amt));
  const g = Math.max(0, Math.min(255, parseInt(m.slice(2, 4), 16) + amt));
  const b = Math.max(0, Math.min(255, parseInt(m.slice(4, 6), 16) + amt));
  return `rgb(${r},${g},${b})`;
}

/**
 * First-person hand / held item, attached to camera.
 * Plays a swing animation whenever store.swingAt updates.
 */
export function Hand() {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);

  // Skin texture for arm — generate a tiny canvas texture (Steve-ish)
  const characterStyle = useGame((s) => s.characterStyle);
  const armMaterial = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const g = c.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    // base skin
    g.fillStyle = characterStyle.skin;
    g.fillRect(0, 0, 16, 16);
    // shading pixels
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const r = Math.random();
        if (r > 0.92) g.fillStyle = shade(characterStyle.skin, -25);
        else if (r > 0.85) g.fillStyle = shade(characterStyle.skin, 20);
        else continue;
        g.fillRect(x, y, 1, 1);
      }
    // sleeve (shirt color) on top
    g.fillStyle = characterStyle.shirt;
    g.fillRect(0, 0, 16, 5);
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 16; x++) {
        if (Math.random() > 0.7) {
          g.fillStyle = shade(characterStyle.shirt, -25);
          g.fillRect(x, y, 1, 1);
        }
      }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshLambertMaterial({ map: t });
  }, [characterStyle.skin, characterStyle.shirt]);

  // Block-in-hand material (uses atlas, but we recreate UVs per held block)
  const atlas = useMemo(() => getAtlasTexture(), []);
  const blockMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const blockGeomRef = useRef<THREE.BoxGeometry>(null);

  const lastHeld = useRef<number>(-1);
  const blockMeshRef = useRef<THREE.Mesh>(null);
  const itemMeshRef = useRef<THREE.Mesh>(null);
  const itemMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const itemTexCache = useRef<Map<number, THREE.Texture>>(new Map());

  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;

    // Continuously trigger swing while breaking
    const breaking = useGame.getState().breaking;
    if (breaking) {
      const now = performance.now();
      if (now - useGame.getState().swingAt > 240) useGame.getState().triggerSwing();
    }

    // Position held at camera local space: lower-right corner.
    // We make hand a child of camera by syncing to its world matrix.
    g.position.copy(camera.position);
    g.quaternion.copy(camera.quaternion);
    // Local offset
    const offset = new THREE.Vector3(0.55, -0.45, -0.85);
    offset.applyQuaternion(camera.quaternion);
    g.position.add(offset);

    // Swing animation
    const now = performance.now();
    const t = (now - useGame.getState().swingAt) / 250; // 250ms
    let swing = 0;
    if (t >= 0 && t <= 1) {
      // sine swing 0->1->0
      swing = Math.sin(t * Math.PI);
    }
    // Apply rotation around local X (pitch up/down) and Z (twist)
    const swingQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(-swing * 0.9, swing * 0.3, swing * 0.6, "XYZ"),
    );
    g.quaternion.multiply(swingQuat);
    // Push a bit forward during swing
    const forwardOff = new THREE.Vector3(-swing * 0.1, -swing * 0.15, swing * 0.1);
    forwardOff.applyQuaternion(g.quaternion);
    g.position.add(forwardOff);

    // Update held block UVs if changed
    const state = useGame.getState();
    const heldId = state.hotbar[state.selected];
    const heldCount = state.hotbarCounts[state.selected];
    const hasItem = heldCount > 0 || state.mode === "creative";
    const itemLike = hasItem && isItemLike(heldId);
    const showBlock = hasItem && !itemLike;
    if (blockMeshRef.current) blockMeshRef.current.visible = showBlock;
    if (itemMeshRef.current) itemMeshRef.current.visible = itemLike;
    if (heldId !== lastHeld.current) {
      lastHeld.current = heldId;
      const def = BLOCK_DEFS[heldId];
      if (def && !itemLike && blockGeomRef.current) {
        const geom = blockGeomRef.current;
        // BoxGeometry face order matches our tiles array [right,left,top,bottom,front,back]
        const uvAttr = geom.attributes.uv as THREE.BufferAttribute;
        for (let f = 0; f < 6; f++) {
          const [u0, v0, u1, v1] = tileUV(def.tiles[f]);
          // Each face has 4 vertices, 2 triangles
          const base = f * 4;
          uvAttr.setXY(base + 0, u0, v1);
          uvAttr.setXY(base + 1, u1, v1);
          uvAttr.setXY(base + 2, u0, v0);
          uvAttr.setXY(base + 3, u1, v0);
        }
        uvAttr.needsUpdate = true;
      }
      if (def && itemLike && itemMatRef.current) {
        let tex = itemTexCache.current.get(def.tiles[0]);
        if (!tex) {
          const url = tileDataURL(def.tiles[0], 64);
          const img = new Image();
          img.src = url;
          tex = new THREE.Texture(img);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.colorSpace = THREE.SRGBColorSpace;
          img.onload = () => {
            tex!.needsUpdate = true;
          };
          itemTexCache.current.set(def.tiles[0], tex);
        }
        itemMatRef.current.map = tex;
        itemMatRef.current.needsUpdate = true;
      }
    }
  });

  return (
    <group ref={groupRef}>
      {/* Arm */}
      <mesh position={[0, 0, 0]} material={armMaterial}>
        <boxGeometry args={[0.22, 0.65, 0.22]} />
      </mesh>
      {/* Held block sitting on the hand */}
      <mesh ref={blockMeshRef} position={[-0.05, 0.18, -0.15]} rotation={[0.3, -0.4, 0.2]}>
        <boxGeometry ref={blockGeomRef} args={[0.32, 0.32, 0.32]} />
        <meshLambertMaterial ref={blockMatRef} map={atlas} />
      </mesh>
      {/* Held item — flat sprite (tools, food, torch, flowers, doors, …) */}
      <mesh
        ref={itemMeshRef}
        position={[-0.02, 0.16, -0.18]}
        rotation={[-0.25, -0.55, -0.55]}
        visible={false}
      >
        <planeGeometry args={[0.42, 0.42]} />
        <meshBasicMaterial ref={itemMatRef} transparent alphaTest={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
