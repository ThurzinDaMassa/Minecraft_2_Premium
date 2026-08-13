import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useGame } from "@/game/store";
import { CharacterEditor } from "@/game/CharacterEditor";
import { PlayerModel } from "@/game/PlayerModel";
import { supabase } from "@/integrations/supabase/client";
import type { CharacterStyle } from "@/game/character";

export const Route = createFileRoute("/customize")({
  component: CustomizePage,
  head: () => ({
    meta: [
      { title: "Personalizar — Minecraft 2" },
      {
        name: "description",
        content: "Customize rosto, cabelo, barba e roupas do seu personagem voxel.",
      },
    ],
  }),
});

function CustomizePage() {
  const style = useGame((s) => s.characterStyle);
  const setStyle = useGame((s) => s.setCharacterStyle);
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUser({ id: data.user.id });
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("character_style")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.character_style && typeof data.character_style === "object") {
          setStyle(data.character_style as Partial<CharacterStyle>);
        }
      });
  }, [user, setStyle]);

  async function save() {
    if (!user) return;
    await supabase.from("profiles").upsert({ user_id: user.id, character_style: style as never });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-2 bg-gradient-to-b from-[#1a2e10] to-[#0a0f06] text-white font-mono">
      <div className="relative">
        <Canvas camera={{ position: [0, 1.4, 3.6], fov: 35 }} shadows>
          <ambientLight intensity={0.7} />
          <directionalLight position={[3, 5, 2]} intensity={1.1} castShadow />
          <PlayerModel style={style} />
          <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[8, 8]} />
            <meshLambertMaterial color="#1a2615" />
          </mesh>
          <OrbitControls
            enablePan={false}
            target={[0, 1.1, 0]}
            minDistance={2}
            maxDistance={6}
            autoRotate
            autoRotateSpeed={1}
          />
        </Canvas>
        <Link
          to="/"
          className="absolute left-3 top-3 rounded bg-black/60 px-3 py-1 text-xs hover:bg-black/80"
        >
          ← Voltar
        </Link>
      </div>

      <div className="flex flex-col p-6 overflow-y-auto max-h-screen">
        <h1 className="text-3xl font-black tracking-tight" style={{ textShadow: "3px 3px 0 #000" }}>
          PERSONALIZAR
        </h1>
        <p className="mt-1 text-xs text-white/60">
          Rosto, cabelo, barba e roupas. Arraste o personagem para girar.
        </p>

        <div className="mt-4">
          <CharacterEditor style={style} onChange={(p) => setStyle(p)} />
        </div>

        <div className="mt-6">
          {user ? (
            <button
              onClick={save}
              className="w-full rounded border-2 border-emerald-300/40 bg-emerald-700 px-4 py-3 font-bold shadow-[3px_3px_0_#000] hover:bg-emerald-600"
            >
              {saved ? "✓ Salvo!" : "💾 Salvar personagem"}
            </button>
          ) : (
            <Link
              to="/login"
              className="block w-full rounded border-2 border-amber-400/40 bg-amber-600 px-4 py-3 text-center font-bold shadow-[3px_3px_0_#000] hover:bg-amber-500"
            >
              Entrar para salvar
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
