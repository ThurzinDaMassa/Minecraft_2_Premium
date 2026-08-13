import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useRemotePlayers, type RemotePlayer } from "./multiplayer";
import { PlayerModel, type PlayerModelHandle } from "./PlayerModel";
import { AnimationController } from "./AnimationController";
import { DEFAULT_STYLE } from "./character";

export function RemotePlayers() {
  const players = useRemotePlayers();
  return (
    <>
      {players.map((p) => (
        <RemoteAvatar key={p.id} player={p} />
      ))}
    </>
  );
}

function RemoteAvatar({ player }: { player: RemotePlayer }) {
  const group = useRef<THREE.Group>(null);
  const speed = useRef(0);
  const lastTarget = useRef({
    x: player.x,
    y: player.y,
    z: player.z,
    yaw: player.yaw,
    t: performance.now(),
  });
  const currentYaw = useRef(player.yaw + Math.PI);
  const phase = useRef(0);
  const lastPhaseAt = useRef(0);
  const modelRef = useRef<PlayerModelHandle>(null);
  const anim = useMemo(() => new AnimationController(), []);
  const style = useMemo(() => ({ ...DEFAULT_STYLE, ...(player.style || {}) }), [player.style]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    // Track target updates so we can extrapolate between sparse network ticks.
    const now = performance.now();
    if (
      player.x !== lastTarget.current.x ||
      player.y !== lastTarget.current.y ||
      player.z !== lastTarget.current.z
    ) {
      lastTarget.current = { x: player.x, y: player.y, z: player.z, yaw: player.yaw, t: now };
    }
    // Smoothly interpolate toward latest target. Higher factor = snappier sync.
    const k = 1 - Math.exp(-dt * 18);
    const prevX = g.position.x,
      prevY = g.position.y,
      prevZ = g.position.z;
    g.position.x += (player.x - g.position.x) * k;
    g.position.y += (player.y - g.position.y) * k;
    g.position.z += (player.z - g.position.z) * k;
    const movedDist = Math.hypot(g.position.x - prevX, g.position.y - prevY, g.position.z - prevZ);
    speed.current = THREE.MathUtils.lerp(speed.current, movedDist / Math.max(dt, 0.001), 0.25);
    // Yaw: shortest-arc interpolation so the avatar never spins the long way.
    const targetYaw = player.yaw + Math.PI;
    let dy = targetYaw - currentYaw.current;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    currentYaw.current += dy * k;
    g.rotation.y = currentYaw.current;

    const moving = speed.current > 0.6;
    const running = speed.current > 5.5;
    const state = player.anim || (running ? "run" : moving ? "walk" : "idle");
    const rate = state === "run" ? 12 : state === "walk" ? 8 : 1.8;
    phase.current += dt * rate;
    // When a fresh phase arrives over the wire, converge using shortest-arc
    // snap. This keeps walk/swing/idle cycles in sync across clients without
    // visible jitter, even though metaInfo is only re-sent every ~2s.
    if (
      player.animPhase !== undefined &&
      player.animPhaseAt &&
      player.animPhaseAt !== lastPhaseAt.current
    ) {
      lastPhaseAt.current = player.animPhaseAt;
      const elapsed = (now - player.animPhaseAt) / 1000;
      const target = player.animPhase + elapsed * rate;
      const TAU = Math.PI * 2;
      const cur = ((phase.current % TAU) + TAU) % TAU;
      const tgt = ((target % TAU) + TAU) % TAU;
      let d = tgt - cur;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      phase.current += d * 0.35;
    }
    if (modelRef.current) {
      anim.apply(
        modelRef.current,
        {
          state,
          phase: phase.current,
          // Camera pitch sign is inverted relative to the head bone (face on +Z),
          // so flip it so looking up makes the head look up.
          pitch: -(player.pitch || 0),
          swing: player.swing ?? 0,
        },
        dt,
      );
    }
  });

  return (
    <group ref={group} position={[player.x, player.y, player.z]}>
      <PlayerModel ref={modelRef} style={style} />
      {/* nameplate */}
      <sprite position={[0, 2.5, 0]} scale={[2, 0.5, 1]}>
        <spriteMaterial map={makeNameTexture(player.name)} depthTest={false} transparent />
      </sprite>
    </group>
  );
}

const nameCache = new Map<string, THREE.CanvasTexture>();
function makeNameTexture(name: string): THREE.CanvasTexture {
  const cached = nameCache.get(name);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 28px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, 128, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  nameCache.set(name, tex);
  return tex;
}
