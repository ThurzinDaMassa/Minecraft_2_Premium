import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGame } from "./store";

/**
 * Wireframe outline around the block the player is looking at,
 * plus a "crack" overlay that grows as the block is being broken.
 */
export function Selection() {
  const groupRef = useRef<THREE.Group>(null);
  const outlineRef = useRef<THREE.LineSegments>(null);
  const crackRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const { lookTarget, breaking } = useGame.getState();
    if (!lookTarget) {
      g.visible = false;
      return;
    }
    g.visible = true;
    g.position.set(lookTarget.x + 0.5, lookTarget.y + 0.5, lookTarget.z + 0.5);

    const crack = crackRef.current;
    if (crack) {
      if (
        breaking &&
        breaking.x === lookTarget.x &&
        breaking.y === lookTarget.y &&
        breaking.z === lookTarget.z
      ) {
        crack.visible = true;
        const mat = crack.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.15 + breaking.progress * 0.5;
        const s = 1 + breaking.progress * 0.005;
        crack.scale.setScalar(s);
      } else {
        crack.visible = false;
      }
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      <lineSegments ref={outlineRef}>
        <edgesGeometry args={[new THREE.BoxGeometry(1.002, 1.002, 1.002)]} />
        <lineBasicMaterial color="#000000" linewidth={2} transparent opacity={0.9} />
      </lineSegments>
      <mesh ref={crackRef} visible={false}>
        <boxGeometry args={[1.01, 1.01, 1.01]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.25} depthWrite={false} />
      </mesh>
    </group>
  );
}
