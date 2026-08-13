import { useEffect, useState } from "react";
import { useGame } from "./store";
import { getNetStats, isConnected } from "./multiplayer";

function fmtBytes(n: number) {
  if (n < 1024) return `${n.toFixed(0)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

/**
 * F3-style overlay: FPS, multiplayer latency, average payload size and
 * packet rate (in/out). Toggle with F3. Always on top, never captures
 * pointer events so the canvas keeps focus.
 */
export function DebugOverlay() {
  const fps = useGame((s) => s.fps);
  const code = useGame((s) => s.multiplayerCode);
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "F3") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = setInterval(() => setTick((t) => t + 1), 250);
    return () => clearInterval(id);
  }, [open]);

  if (!open) return null;
  const s = getNetStats();
  const connected = isConnected();

  return (
    <div className="pointer-events-none absolute left-2 top-2 z-30 min-w-[240px] rounded bg-black/70 px-3 py-2 font-mono text-[11px] leading-snug text-emerald-200 shadow-lg">
      <div className="mb-1 flex items-center justify-between text-emerald-100">
        <span className="font-bold">DEBUG (F3)</span>
        <span className="text-emerald-400">{fps} FPS</span>
      </div>
      <Row label="Sala" value={code ?? "—"} />
      <Row label="Conexão" value={connected ? "online" : "offline"} />
      <Row label="Ping" value={s.pingMs > 0 ? `${s.pingMs.toFixed(0)} ms` : "—"} />
      <div className="mt-1 border-t border-white/10 pt-1">
        <Row label="Pacotes ↑" value={`${s.rateOut.toFixed(1)}/s`} />
        <Row label="Pacotes ↓" value={`${s.rateIn.toFixed(1)}/s`} />
        <Row label="Payload ↑" value={`${s.avgPayloadOut.toFixed(0)} B`} />
        <Row label="Payload ↓" value={`${s.avgPayloadIn.toFixed(0)} B`} />
        <Row label="Tráfego ↑" value={`${fmtBytes(s.bpsOut)}/s`} />
        <Row label="Tráfego ↓" value={`${fmtBytes(s.bpsIn)}/s`} />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-white/60">{label}</span>
      <span>{value}</span>
    </div>
  );
}
