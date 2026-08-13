// In-game character customization overlay (opened from pause menu).
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useGame } from "./store";
import { CharacterEditor } from "./CharacterEditor";
import { PlayerModel } from "./PlayerModel";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";

export function CustomizePanel({ onClose }: { onClose: () => void }) {
  const style = useGame((s) => s.characterStyle);
  const setStyle = useGame((s) => s.setCharacterStyle);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function persist() {
    setSaving(true);
    try {
      try {
        localStorage.setItem("mc.character.v2", JSON.stringify(style));
      } catch {
        /* ignore */
      }
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        await supabase
          .from("profiles")
          .upsert({ user_id: data.user.id, character_style: style as never });
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 1200);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm font-mono text-white">
      <div className="grid h-[88vh] w-full max-w-5xl grid-cols-1 overflow-hidden rounded-xl border-2 border-white/10 bg-zinc-900 shadow-2xl md:grid-cols-2">
        <div className="relative bg-gradient-to-b from-[#1a2e10] to-[#0a0f06]">
          <Canvas camera={{ position: [0, 1.4, 3.6], fov: 35 }} shadows>
            <ambientLight intensity={0.7} />
            <directionalLight position={[3, 5, 2]} intensity={1.1} castShadow />
            <PlayerModel style={style} />
            <OrbitControls
              enablePan={false}
              target={[0, 1.1, 0]}
              minDistance={2}
              maxDistance={6}
              autoRotate
              autoRotateSpeed={1.2}
            />
          </Canvas>
        </div>
        <div className="flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
            <h2 className="text-xl font-black tracking-wider">PERSONALIZAR</h2>
            <button
              onClick={onClose}
              className="rounded bg-white/10 px-3 py-1 text-xs hover:bg-white/20"
            >
              ✕ Fechar
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-5">
            <CharacterEditor style={style} onChange={(p) => setStyle(p)} />
          </div>
          <div className="border-t border-white/10 p-4">
            <button
              onClick={persist}
              disabled={saving}
              className="w-full rounded border-2 border-emerald-300/40 bg-emerald-700 px-4 py-3 font-bold shadow-[3px_3px_0_#000] hover:bg-emerald-600 disabled:opacity-60"
            >
              {saved ? "✓ Salvo!" : saving ? "Salvando..." : "💾 Salvar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
