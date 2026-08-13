// Shared voxel character model — single source of truth for player appearance.
// Used by RemotePlayers, the in-game customize panel and the /customize editor.
import { useMemo, forwardRef, useImperativeHandle, useRef, useEffect } from "react";
import * as THREE from "three";
import {
  type CharacterStyle,
  buildFaceTexture,
  buildSkinTexture,
  buildHairBoxes,
  buildBeardBoxes,
} from "./character";

export type PlayerModelHandle = {
  group: THREE.Group | null;
  head: THREE.Group | null;
  body: THREE.Group | null;
  armL: THREE.Group | null;
  armR: THREE.Group | null;
  legL: THREE.Group | null;
  legR: THREE.Group | null;
};

type Props = { style: CharacterStyle };

/**
 * Voxel humanoid. Pivots:
 *  - shoulders at y ≈ 1.5
 *  - hips at y ≈ 0.9
 *  - head pivot at y ≈ 1.6 (head bottom)
 * Face (eyes/mouth) is drawn ONLY on the +Z face of the head.
 * Left arm sits at x = -0.32 ALWAYS, right at +0.32 — never mirrored.
 */
export const PlayerModel = forwardRef<PlayerModelHandle, Props>(function PlayerModel(
  { style },
  ref,
) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);

  useImperativeHandle(
    ref,
    () => ({
      get group() {
        return root.current;
      },
      get head() {
        return head.current;
      },
      get body() {
        return body.current;
      },
      get armL() {
        return armL.current;
      },
      get armR() {
        return armR.current;
      },
      get legL() {
        return legL.current;
      },
      get legR() {
        return legR.current;
      },
    }),
    [],
  );

  // Six head materials — face is +Z only; the other five faces use plain skin.
  const headMaterials = useMemo(() => {
    const skinTex = buildSkinTexture(style.skin);
    const faceTex = buildFaceTexture(style);
    // BoxGeometry face order: [+x, -x, +y, -y, +z, -z]
    const skinMat = new THREE.MeshLambertMaterial({ map: skinTex });
    const faceMat = new THREE.MeshLambertMaterial({ map: faceTex });
    return [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [style.skin, style.eyes, style.mouth, style.eyeColor]);

  // Blink animation — swap face texture briefly every 3-6s.
  useEffect(() => {
    const faceMat = headMaterials[4] as THREE.MeshLambertMaterial;
    const open = buildFaceTexture(style);
    const closed = buildFaceTexture(style, { blink: true });
    faceMat.map = open;
    let cancelled = false;
    let t: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const wait = 3000 + Math.random() * 3000;
      t = setTimeout(() => {
        if (cancelled) return;
        faceMat.map = closed;
        faceMat.needsUpdate = true;
        setTimeout(() => {
          if (cancelled) return;
          faceMat.map = open;
          faceMat.needsUpdate = true;
          schedule();
        }, 130);
      }, wait);
    };
    schedule();
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [headMaterials, style]);

  const hairBoxes = useMemo(() => buildHairBoxes(style), [style.hair, style.hairColor]);
  const beardBoxes = useMemo(() => buildBeardBoxes(style), [style.beard, style.beardColor]);

  return (
    <group ref={root}>
      {/* legs — pivot at top (hips) */}
      <group ref={legL} position={[-0.13, 0.9, 0]}>
        <mesh position={[0, -0.45, 0]} castShadow>
          <boxGeometry args={[0.25, 0.9, 0.25]} />
          <meshLambertMaterial color={style.pants} />
        </mesh>
        <mesh position={[0, -0.85, 0.04]} castShadow>
          <boxGeometry args={[0.27, 0.1, 0.32]} />
          <meshLambertMaterial color={style.shoes} />
        </mesh>
      </group>
      <group ref={legR} position={[0.13, 0.9, 0]}>
        <mesh position={[0, -0.45, 0]} castShadow>
          <boxGeometry args={[0.25, 0.9, 0.25]} />
          <meshLambertMaterial color={style.pants} />
        </mesh>
        <mesh position={[0, -0.85, 0.04]} castShadow>
          <boxGeometry args={[0.27, 0.1, 0.32]} />
          <meshLambertMaterial color={style.shoes} />
        </mesh>
      </group>

      {/* body */}
      <group ref={body} position={[0, 1.2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.55, 0.7, 0.3]} />
          <meshLambertMaterial color={style.shirt} />
        </mesh>
      </group>

      {/* arms — pivot at shoulder; meshes hang DOWN. Never mirrored. */}
      <group ref={armL} position={[-0.4, 1.5, 0]}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <boxGeometry args={[0.25, 0.7, 0.25]} />
          <meshLambertMaterial color={style.skin} />
        </mesh>
        {/* sleeve cuff so left/right look identical */}
        <mesh position={[0, -0.05, 0]} castShadow>
          <boxGeometry args={[0.27, 0.18, 0.27]} />
          <meshLambertMaterial color={style.shirt} />
        </mesh>
      </group>
      <group ref={armR} position={[0.4, 1.5, 0]}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <boxGeometry args={[0.25, 0.7, 0.25]} />
          <meshLambertMaterial color={style.skin} />
        </mesh>
        <mesh position={[0, -0.05, 0]} castShadow>
          <boxGeometry args={[0.27, 0.18, 0.27]} />
          <meshLambertMaterial color={style.shirt} />
        </mesh>
      </group>

      {/* head — pivot at neck base */}
      <group ref={head} position={[0, 1.6, 0]}>
        <mesh position={[0, 0.25, 0]} material={headMaterials} castShadow>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
        </mesh>
        {/* ears */}
        <mesh position={[-0.26, 0.22, 0]} castShadow>
          <boxGeometry args={[0.04, 0.14, 0.14]} />
          <meshLambertMaterial color={style.skin} />
        </mesh>
        <mesh position={[0.26, 0.22, 0]} castShadow>
          <boxGeometry args={[0.04, 0.14, 0.14]} />
          <meshLambertMaterial color={style.skin} />
        </mesh>
        {/* neck */}
        <mesh position={[0, -0.05, 0]} castShadow>
          <boxGeometry args={[0.22, 0.12, 0.22]} />
          <meshLambertMaterial color={style.skin} />
        </mesh>
        {/* hair voxel boxes */}
        {hairBoxes.map((b, i) => (
          <mesh key={`h${i}`} position={[b.pos[0], b.pos[1] + 0.25, b.pos[2]]}>
            <boxGeometry args={b.size} />
            <meshLambertMaterial color={b.color} />
          </mesh>
        ))}
        {/* beard voxel boxes */}
        {beardBoxes.map((b, i) => (
          <mesh key={`b${i}`} position={[b.pos[0], b.pos[1] + 0.25, b.pos[2]]}>
            <boxGeometry args={b.size} />
            <meshLambertMaterial color={b.color} />
          </mesh>
        ))}
        {/* hat — crown + brim */}
        {style.hat && (
          <group position={[0, 0.55, 0]}>
            <mesh position={[0, 0.08, 0]} castShadow>
              <boxGeometry args={[0.52, 0.2, 0.52]} />
              <meshLambertMaterial color={style.hat} />
            </mesh>
            <mesh position={[0, -0.02, 0]} castShadow>
              <boxGeometry args={[0.7, 0.04, 0.7]} />
              <meshLambertMaterial color={style.hat} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
});
