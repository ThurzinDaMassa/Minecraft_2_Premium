import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { World } from "./world";
import { ChunkManager } from "./ChunkManager";
import { Player } from "./Player";
import { HUD } from "./HUD";
import { useGame } from "./store";
import { Particles } from "./Particles";
import { Drops } from "./Drops";
import { Inventory } from "./Inventory";
import { InventoryBoundary } from "./InventoryBoundary";
import { Hand } from "./Hand";
import { Mobs } from "./Mobs";
import { FurnaceUI } from "./Furnace";
import { ChestUI } from "./ChestUI";
import { loadAllChests, attachContainerChannel, clearAllChestsLocal } from "./containers";
import { Selection } from "./Selection";
import { RemotePlayers } from "./RemotePlayers";
import { useMultiplayerBridge, setSelfStyle } from "./multiplayer";
import { loadPlayerForWorld, startInventoryAutosave } from "./persistence";
import { openSaveSession, closeSaveSession, getActiveSession } from "./save/WorldSaveSystem";
import { startFurnaceTick } from "./FurnaceManager";
import { DeathOverlay } from "./DeathOverlay";
import { CustomizePanel } from "./CustomizePanel";
import { TorchLights } from "./TorchLights";
import { DebugOverlay } from "./DebugOverlay";
import { PrimedTNT } from "./PrimedTNT";

function FpsTracker() {
  const last = useRef(performance.now());
  const acc = useRef(0);
  const frames = useRef(0);
  useFrame(() => {
    const now = performance.now();
    acc.current += now - last.current;
    last.current = now;
    frames.current++;
    if (acc.current > 500) {
      const fps = Math.round((frames.current * 1000) / acc.current);
      useGame.getState().setFps(fps);
      acc.current = 0;
      frames.current = 0;
    }
  });
  return null;
}

const DAY_LENGTH_SECONDS = 20 * 60;

function DayNight() {
  const { scene } = useThree();
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const fog = useMemo(() => new THREE.Fog(0x9ec7ff, 60, 140), []);
  const bg = useMemo(() => new THREE.Color(0x9ec7ff), []);
  useEffect(() => {
    scene.fog = fog;
    scene.background = bg;
  }, [scene, fog, bg]);

  // Reusable color slots
  const skyDay = useMemo(() => new THREE.Color(0x9ec7ff), []);
  const skyDusk = useMemo(() => new THREE.Color(0xf2a06a), []);
  const skyNight = useMemo(() => new THREE.Color(0x141a2e), []);
  const sunDay = useMemo(() => new THREE.Color(0xffeec8), []);
  const sunDusk = useMemo(() => new THREE.Color(0xff9a55), []);
  const sunNight = useMemo(() => new THREE.Color(0x8fb0e8), []);

  useFrame((_, dt) => {
    // Speed night up dramatically so the world spends most of the cycle in
    // daylight (player request: "night should last very little").
    const tPrev = useGame.getState().worldTime;
    const sunYPrev = Math.sin(tPrev * Math.PI * 2 - Math.PI / 2);
    const speed = sunYPrev < 0 ? 8 : 1;
    useGame.getState().advanceWorldTime((dt * speed) / DAY_LENGTH_SECONDS);
    const t = useGame.getState().worldTime; // 0..1
    // Sun angle: 0 = sunrise (east), 0.25 = noon, 0.5 = sunset, 0.75 = midnight
    const angle = t * Math.PI * 2 - Math.PI / 2;
    const sunY = Math.sin(angle);
    const sunX = Math.cos(angle);
    // Smoothstep-based day curve so transitions feel natural instead of linear.
    const smoothstep = (e0: number, e1: number, x: number) => {
      const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
      return k * k * (3 - 2 * k);
    };
    // Day factor: 0 below horizon, smoothly ramps to 1 when sun is well above.
    const day = smoothstep(-0.05, 0.35, sunY);
    // Twilight peaks near the horizon (sunrise/sunset).
    const dusk = Math.max(0, 1 - Math.abs(sunY) * 3);
    // Night factor: 1 deep night, 0 during day.
    const night = 1 - smoothstep(-0.2, 0.1, sunY);
    if (dirRef.current) {
      // Sun above horizon casts strong directional light; at night swap to a
      // soft "moonlight" direction so the world stays readable.
      if (sunY >= 0) {
        dirRef.current.position.set(sunX * 100, sunY * 100 + 5, 30);
        dirRef.current.intensity = 0.15 + day * 1.0;
      } else {
        // Moon = opposite of sun, lower intensity, cool tint via sunNight.
        dirRef.current.position.set(-sunX * 100, -sunY * 100 + 5, 30);
        dirRef.current.intensity = 0.18 * night;
      }
    }
    // Ambient never drops below ~0.38 so night is visible without being flat-bright.
    if (ambientRef.current) ambientRef.current.intensity = 0.38 + day * 0.35 + dusk * 0.05;
    if (hemiRef.current) hemiRef.current.intensity = 0.22 + day * 0.25;
    // Blend sky color
    const tmp = skyNight.clone().lerp(skyDay, day);
    tmp.lerp(skyDusk, dusk * 0.55);
    bg.copy(tmp);
    fog.color.copy(tmp);
    if (dirRef.current) {
      const sc = sunNight.clone().lerp(sunDay, day);
      sc.lerp(sunDusk, dusk * 0.7);
      dirRef.current.color.copy(sc);
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.55} />
      <directionalLight ref={dirRef} position={[60, 100, 30]} intensity={1.0} color={0xffeec8} />
      <hemisphereLight ref={hemiRef} args={[0xbfe3ff, 0x6b4f2c, 0.3]} />
    </>
  );
}

function hashCode(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function Game() {
  const seed = useGame((s) => s.seed);
  const code = useGame((s) => s.multiplayerCode);
  // In multiplayer, derive seed from room code so every player gets the SAME world
  const effectiveSeed = code ? hashCode(code) : seed;
  const world = useMemo(() => new World(effectiveSeed), [effectiveSeed]);
  const [editTick, setEditTick] = useState(0);
  const paused = useGame((s) => s.paused);
  const inventoryOpen = useGame((s) => s.inventoryOpen);
  const characterStyle = useGame((s) => s.characterStyle);
  const inWater = useGame((s) => s.inWater);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  useEffect(() => {
    setSelfStyle(characterStyle);
  }, [characterStyle]);

  const worldId = useGame((s) => s.worldId);
  useEffect(() => {
    if (!worldId) return;
    openSaveSession(worldId);
    loadPlayerForWorld().catch(() => {});
    clearAllChestsLocal();
    loadAllChests().catch(() => {});
    const stopAuto = startInventoryAutosave();
    const stopFurnace = startFurnaceTick();
    return () => {
      stopAuto();
      stopFurnace?.();
      closeSaveSession();
      clearAllChestsLocal();
    };
  }, [worldId]);

  useEffect(() => {
    const onCtx = (e: Event) => e.preventDefault();
    window.addEventListener("contextmenu", onCtx);
    return () => window.removeEventListener("contextmenu", onCtx);
  }, []);

  // While playing, ask the browser to confirm before closing the tab and
  // swallow Ctrl+W / Ctrl+Shift+W key combos so they don't pause / unfocus
  // the canvas mid-game. (Browsers may still close the tab — this is the
  // most a web app is allowed to do — but the confirm dialog gives the
  // player a chance to cancel.)
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
      return "";
    };
    const swallowCloseShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyW") {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    window.addEventListener("keydown", swallowCloseShortcut, { capture: true });
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      window.removeEventListener("keydown", swallowCloseShortcut, {
        capture: true,
      } as EventListenerOptions);
    };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-sky-300">
      <Canvas
        shadows={false}
        camera={{ fov: 75, near: 0.1, far: 500, position: [0, 40, 0] }}
        gl={{ antialias: false, powerPreference: "high-performance" }}
        dpr={[1, 1.5]}
      >
        <DayNight />
        <FpsTracker />
        <ChunkManager world={world} renderDistance={5} editTick={editTick} />
        <Player world={world} onEdit={() => setEditTick((t) => t + 1)} />
        <MPBridge world={world} bump={() => setEditTick((t) => t + 1)} />
        <Particles />
        <Drops world={world} />
        <Mobs world={world} />
        <Selection />
        <RemotePlayers />
        <TorchLights world={world} />
        <PrimedTNT
          world={world}
          onEdit={(x, y, z) => {
            setEditTick((t) => t + 1);
            void x;
            void y;
            void z;
          }}
        />
        <Hand />
      </Canvas>
      <HUD />
      <DebugOverlay />
      {code && (
        <div className="pointer-events-none absolute right-2 top-2 z-20 rounded bg-black/60 px-3 py-1 font-mono text-xs text-emerald-300">
          🌐 Sala: <span className="font-bold">{code}</span>
        </div>
      )}
      <InventoryBoundary>
        <Inventory />
      </InventoryBoundary>
      <InventoryBoundary>
        <FurnaceUI />
      </InventoryBoundary>
      <InventoryBoundary>
        <ChestUI />
      </InventoryBoundary>
      <DeathOverlay />
      {inWater && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: "linear-gradient(180deg, rgba(40,90,160,0.25), rgba(20,50,110,0.45))",
            mixBlendMode: "multiply",
          }}
        />
      )}
      {paused && !inventoryOpen && (
        <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center bg-black/60 text-white backdrop-blur-sm">
          <h2 className="font-mono text-4xl tracking-widest">PAUSADO</h2>
          <p className="mt-2 text-sm text-white/70">Clique para continuar</p>
          <button
            className="mt-6 rounded bg-emerald-600 px-6 py-3 font-mono text-lg shadow-lg hover:bg-emerald-500"
            onClick={() => useGame.getState().setPaused(false)}
          >
            Continuar
          </button>
          <button
            className="mt-3 rounded bg-indigo-600 px-6 py-2 font-mono text-sm hover:bg-indigo-500"
            onClick={() => setCustomizeOpen(true)}
          >
            🎨 Personalizar Personagem
          </button>
          <button
            className="mt-3 rounded bg-white/10 px-6 py-2 font-mono text-sm hover:bg-white/20"
            onClick={() => {
              useGame.getState().setStarted(false);
              useGame.getState().setPaused(false);
            }}
          >
            Voltar ao Menu
          </button>
        </div>
      )}
      {customizeOpen && <CustomizePanel onClose={() => setCustomizeOpen(false)} />}
    </div>
  );
}

function MPBridge({ world, bump }: { world: World; bump: () => void }) {
  useMultiplayerBridge(world, () => bump());
  // Attach container sync after the main mp channel is up.
  // Use a microtask delay so joinRoom finishes wiring first.
  useEffect(() => {
    const id = setTimeout(() => attachContainerChannel(), 200);
    return () => clearTimeout(id);
  });
  return null;
}
