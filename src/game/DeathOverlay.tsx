import { useEffect } from "react";
import { useGame } from "./store";

export function DeathOverlay() {
  const dead = useGame((s) => s.dead);
  useEffect(() => {
    if (!dead) return;
    // Make sure the cursor is freed so the player can click "Respawn".
    try {
      document.exitPointerLock?.();
    } catch {
      /* noop */
    }
  }, [dead]);
  if (!dead) return null;
  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-red-950/70 backdrop-blur-sm"
      style={{ cursor: "default" }}
    >
      <h1
        className="font-mono text-6xl font-black text-red-400"
        style={{ textShadow: "4px 4px 0 #000" }}
      >
        VOCÊ MORREU
      </h1>
      <p className="mt-4 font-mono text-sm text-white/70">Você não resistiu aos perigos do mundo</p>
      <button
        onClick={() => useGame.getState().requestRespawn()}
        className="mt-8 rounded-sm border-2 border-emerald-300/40 bg-emerald-700 px-10 py-4 font-mono text-xl font-bold shadow-[4px_4px_0_#000] hover:bg-emerald-600"
      >
        ▶ Respawnar
      </button>
    </div>
  );
}
