import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect as useEffectReact, useState } from "react";
import { useGame } from "@/game/store";
import { sfx } from "@/game/sounds";
import { setSelfName, setSelfStyle, mp } from "@/game/multiplayer";
import { useAuth } from "@/lib/useAuth";
import { FriendsPanel } from "@/game/FriendsPanel";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { listWorlds, createWorld, deleteWorld, type WorldMeta } from "@/game/save/WorldSaveSystem";

const Game = lazy(() => import("@/game/Game").then((m) => ({ default: m.Game })));

// ---------- Saved multiplayer rooms (localStorage) ----------
type SavedRoom = { code: string; name: string; lastPlayed: number };
const ROOMS_KEY = "mc.mp.rooms.v1";
function readSavedRooms(): SavedRoom[] {
  try {
    const raw = localStorage.getItem(ROOMS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((r) => r && typeof r.code === "string");
  } catch {
    return [];
  }
}
function rememberRoom(code: string, name?: string) {
  const list = readSavedRooms();
  const existing = list.find((r) => r.code === code);
  if (existing) {
    existing.lastPlayed = Date.now();
    if (name) existing.name = name;
  } else {
    list.unshift({ code, name: name || `Sala ${code}`, lastPlayed: Date.now() });
  }
  list.sort((a, b) => b.lastPlayed - a.lastPlayed);
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(list.slice(0, 12)));
  } catch {
    /* ignore */
  }
}
function forgetRoom(code: string) {
  const list = readSavedRooms().filter((r) => r.code !== code);
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Minecraft 2 — Voxel Sandbox" },
      {
        name: "description",
        content:
          "Sandbox voxel inspirado no Minecraft com texturas, crafting e modos criativo/sobrevivência.",
      },
    ],
  }),
});

type Tab = "home" | "single" | "multi" | "friends" | "worlds";

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
function hashSeed(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

function TitleScreen() {
  const [tab, setTab] = useState<Tab>("home");
  const [seedText, setSeedText] = useState("");
  const [mode, setMode] = useState<"survival" | "creative">("creative");
  const [joinCode, setJoinCode] = useState("");
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState(mp.selfName);
  const { user, signOut } = useAuth();
  const setCharacterStyle = useGame((s) => s.setCharacterStyle);
  const [worlds, setWorlds] = useState<WorldMeta[]>([]);
  const [worldName, setWorldName] = useState("");
  const [savedRooms, setSavedRooms] = useState<SavedRoom[]>([]);
  const [roomNameDraft, setRoomNameDraft] = useState("");

  useEffectReact(() => {
    if (tab === "multi") setSavedRooms(readSavedRooms());
  }, [tab, pendingCode]);

  useEffectReact(() => {
    if (tab === "worlds" || tab === "single")
      listWorlds()
        .then(setWorlds)
        .catch(() => {});
  }, [tab]);

  // When auth user is known, sync display_name + character_style into game/mp
  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("display_name, character_style")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          if (data.display_name) {
            setPlayerName(data.display_name);
            setSelfName(data.display_name);
          }
          if (data.character_style && typeof data.character_style === "object") {
            setCharacterStyle(data.character_style as any);
            setSelfStyle(data.character_style as any);
          }
        } else {
          // create empty profile
          supabase
            .from("profiles")
            .insert({
              user_id: user.id,
              display_name: user.email?.split("@")[0]?.slice(0, 16) || "Player",
            });
        }
      });
  }, [user, setCharacterStyle]);

  const startGame = async (
    multiplayerCode: string | null,
    opts?: { worldId?: string; worldName?: string; seed?: number; mode?: "survival" | "creative" },
  ) => {
    sfx.click();
    if (multiplayerCode) setSelfName(playerName);
    const s = useGame.getState();
    const seed =
      opts?.seed ??
      (seedText.trim()
        ? Number.isFinite(Number(seedText))
          ? Number(seedText)
          : hashSeed(seedText)
        : Math.floor(Math.random() * 1e9));
    const finalMode = opts?.mode ?? mode;
    s.setSeed(seed);
    s.setMode(finalMode);
    s.setMultiplayerCode(multiplayerCode);
    if (multiplayerCode) {
      s.setWorldId(`mp-${multiplayerCode}`, `Sala ${multiplayerCode}`);
      s.resetInventory({ empty: finalMode === "survival" });
      rememberRoom(multiplayerCode, opts?.worldName);
    } else {
      let id = opts?.worldId;
      let name = opts?.worldName;
      if (!id) {
        id = `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
        name = name || `Mundo ${new Date().toLocaleDateString()}`;
        try {
          await createWorld({ id, name, seed, mode: finalMode });
        } catch {
          /* noop */
        }
        s.resetInventory({ empty: finalMode === "survival" });
      }
      s.setWorldId(id, name ?? null);
    }
    s.setStarted(true);
  };

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center text-white"
      style={{
        background:
          "radial-gradient(ellipse at 30% 20%, #5fa83a22 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, #2a6cd622 0%, transparent 50%), linear-gradient(180deg, #1a2e10 0%, #0a0f06 100%)",
      }}
    >
      <div
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.6) 0 1px, transparent 1px 16px), repeating-linear-gradient(90deg, rgba(255,255,255,0.6) 0 1px, transparent 1px 16px)",
        }}
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-6 px-6">
        <div className="flex flex-col items-center">
          <h1
            className="font-mono text-6xl font-black tracking-tighter md:text-7xl"
            style={{ textShadow: "4px 4px 0 #000, 0 0 20px #5fa83a, 0 0 40px #2a6cd6" }}
          >
            MINECRAFT <span className="text-emerald-400">2</span>
          </h1>
          <p className="mt-1 font-mono text-xs text-white/60">
            Edição Voxel · v2 · Texturas + Crafting
          </p>
        </div>

        {tab === "home" && (
          <div className="flex flex-col items-stretch gap-3 w-72">
            <MenuButton
              onClick={() => {
                sfx.click();
                setTab("single");
              }}
              primary
            >
              ▶ Singleplayer
            </MenuButton>
            <MenuButton
              onClick={() => {
                sfx.click();
                setTab("worlds");
              }}
            >
              📂 Mundos Salvos
            </MenuButton>
            <MenuButton
              onClick={() => {
                sfx.click();
                setTab("multi");
              }}
            >
              🌐 Multiplayer
            </MenuButton>
            <MenuButton
              onClick={() => {
                sfx.click();
                setSeedText("");
                setMode("creative");
                startGame(null);
              }}
            >
              ⚡ Jogar Rápido
            </MenuButton>
            {user && (
              <MenuButton
                onClick={() => {
                  sfx.click();
                  setTab("friends");
                }}
              >
                👥 Amigos
              </MenuButton>
            )}
            <Link
              to="/customize"
              className="rounded-sm border-2 border-purple-300/40 bg-purple-700 px-8 py-3 text-center font-mono text-lg shadow-[4px_4px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#000] hover:bg-purple-600"
            >
              🎨 Personalizar
            </Link>
            {!user ? (
              <Link
                to="/login"
                className="rounded-sm border-2 border-amber-300/40 bg-amber-700 px-8 py-3 text-center font-mono text-base shadow-[4px_4px_0_#000] hover:bg-amber-600"
              >
                🔐 Entrar
              </Link>
            ) : (
              <button
                onClick={() => signOut()}
                className="rounded-sm border-2 border-white/20 bg-zinc-700 px-8 py-2 font-mono text-xs text-white/70 hover:bg-zinc-600"
              >
                Sair ({user.email?.split("@")[0]})
              </button>
            )}
          </div>
        )}

        {tab === "friends" && user && (
          <div className="w-full flex flex-col items-center gap-3">
            <FriendsPanel user={user} />
            <button
              onClick={() => setTab("home")}
              className="text-xs text-white/60 hover:text-white"
            >
              ← voltar
            </button>
          </div>
        )}

        {tab === "single" && (
          <div className="w-full max-w-md rounded-lg border border-white/10 bg-black/50 p-5 backdrop-blur-md">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-mono text-xl font-bold">Criar Mundo</h2>
              <button
                onClick={() => setTab("home")}
                className="text-xs text-white/60 hover:text-white"
              >
                ← voltar
              </button>
            </div>
            <div className="mb-3">
              <label className="mb-1 block text-xs uppercase tracking-wider text-white/60">
                Nome do mundo
              </label>
              <input
                value={worldName}
                onChange={(e) => setWorldName(e.target.value.slice(0, 24))}
                placeholder={`Mundo ${new Date().toLocaleDateString()}`}
                className="w-full rounded border border-white/15 bg-zinc-900 px-3 py-2 font-mono text-sm outline-none focus:border-emerald-400"
              />
            </div>
            <WorldForm
              embedded
              seedText={seedText}
              setSeedText={setSeedText}
              mode={mode}
              setMode={setMode}
              onPlay={() => startGame(null, { worldName: worldName.trim() || undefined })}
              playLabel="Criar e Jogar"
            />
          </div>
        )}

        {tab === "worlds" && (
          <div className="w-full max-w-md rounded-lg border border-white/10 bg-black/50 p-5 backdrop-blur-md">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-mono text-xl font-bold">Mundos Salvos</h2>
              <button
                onClick={() => setTab("home")}
                className="text-xs text-white/60 hover:text-white"
              >
                ← voltar
              </button>
            </div>
            {worlds.length === 0 ? (
              <div className="rounded border border-white/10 bg-zinc-900/60 p-4 text-center text-xs text-white/60">
                Nenhum mundo salvo ainda. Crie um em "Singleplayer".
              </div>
            ) : (
              <div className="flex max-h-96 flex-col gap-2 overflow-y-auto">
                {worlds.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-2 rounded border border-white/10 bg-zinc-900/60 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-mono text-sm font-bold text-emerald-300">
                        {w.name}
                      </div>
                      <div className="text-[10px] text-white/50">
                        seed {w.seed} · {w.mode} · {new Date(w.updatedAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        startGame(null, {
                          worldId: w.id,
                          worldName: w.name,
                          seed: w.seed,
                          mode: w.mode,
                        })
                      }
                      className="rounded bg-emerald-600 px-3 py-1.5 font-mono text-xs font-bold hover:bg-emerald-500"
                    >
                      ▶ Jogar
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm(`Deletar "${w.name}"?`)) return;
                        await deleteWorld(w.id);
                        setWorlds(await listWorlds());
                      }}
                      className="rounded bg-red-700/70 px-2 py-1.5 font-mono text-xs hover:bg-red-600"
                    >
                      🗑
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "multi" && (
          <div className="w-full max-w-md rounded-lg border border-white/10 bg-black/50 p-5 backdrop-blur-md">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-mono text-xl font-bold">Multiplayer</h2>
              <button
                onClick={() => {
                  sfx.click();
                  setTab("home");
                }}
                className="text-xs text-white/60 hover:text-white"
              >
                ← voltar
              </button>
            </div>

            <div className="mb-4 rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-[11px] leading-relaxed text-emerald-200">
              ✓ Multiplayer em tempo real ativo via Lovable Cloud. Crie uma sala ou entre com um
              código para jogar com seus amigos no mesmo mundo.
            </div>

            <div className="mb-4">
              <label className="mb-1 block text-xs uppercase tracking-wider text-white/60">
                Seu nome
              </label>
              <input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value.slice(0, 16))}
                className="w-full rounded border border-white/15 bg-zinc-900 px-3 py-2 font-mono text-sm outline-none focus:border-emerald-400"
              />
            </div>

            {!pendingCode ? (
              <>
                <div className="mb-4">
                  <div className="mb-2 text-xs uppercase tracking-wider text-white/60">
                    Criar sala
                  </div>
                  <input
                    value={roomNameDraft}
                    onChange={(e) => setRoomNameDraft(e.target.value.slice(0, 24))}
                    placeholder="Nome do mundo (opcional)"
                    className="mb-2 w-full rounded border border-white/15 bg-zinc-900 px-3 py-2 font-mono text-xs outline-none focus:border-emerald-400"
                  />
                  <WorldForm
                    embedded
                    seedText={seedText}
                    setSeedText={setSeedText}
                    mode={mode}
                    setMode={setMode}
                    onPlay={() => {
                      const code = generateCode();
                      setPendingCode(code);
                      const name = roomNameDraft.trim() || `Sala ${code}`;
                      setTimeout(() => startGame(code, { worldName: name }), 600);
                    }}
                    playLabel="Criar Sala"
                  />
                </div>
                <div className="my-4 h-px bg-white/10" />
                <div>
                  <div className="mb-2 text-xs uppercase tracking-wider text-white/60">
                    Entrar em sala
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Código de 6 dígitos"
                      className="flex-1 rounded border border-white/15 bg-zinc-900 px-3 py-2 font-mono text-sm tracking-widest outline-none focus:border-emerald-400"
                    />
                    <button
                      disabled={joinCode.length !== 6}
                      onClick={() => {
                        // For deterministic worlds, use code as seed.
                        setSeedText(joinCode);
                        setMode("survival");
                        startGame(joinCode);
                      }}
                      className="rounded bg-purple-600 px-4 py-2 font-mono text-sm font-bold disabled:opacity-40 hover:bg-purple-500"
                    >
                      Entrar
                    </button>
                  </div>
                  <div className="mt-2 text-[10px] text-white/40">
                    A seed do mundo será derivada do código, então todos os jogadores que entrarem
                    com o mesmo código verão o mesmo mundo.
                  </div>
                </div>

                {savedRooms.length > 0 && (
                  <>
                    <div className="my-4 h-px bg-white/10" />
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <div className="text-xs uppercase tracking-wider text-white/60">
                          Salas salvas
                        </div>
                        <div className="text-[10px] text-white/40">
                          Edições ficam salvas na nuvem por código
                        </div>
                      </div>
                      <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                        {savedRooms.map((r) => (
                          <div
                            key={r.code}
                            className="flex items-center gap-2 rounded border border-white/10 bg-zinc-900/70 px-2 py-1.5"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="truncate font-mono text-xs text-white">{r.name}</div>
                              <div className="font-mono text-[10px] text-emerald-300/80">
                                #{r.code} · {new Date(r.lastPlayed).toLocaleDateString()}
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                setSeedText(r.code);
                                setMode("survival");
                                startGame(r.code, { worldName: r.name });
                              }}
                              className="rounded bg-emerald-600 px-2.5 py-1 font-mono text-[11px] font-bold hover:bg-emerald-500"
                            >
                              Continuar
                            </button>
                            <button
                              onClick={() => {
                                forgetRoom(r.code);
                                setSavedRooms(readSavedRooms());
                              }}
                              title="Remover da lista"
                              className="rounded bg-white/10 px-2 py-1 text-xs text-white/70 hover:bg-white/20"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="text-center">
                <div className="text-xs uppercase tracking-wider text-white/60">Sala criada</div>
                <div className="my-3 font-mono text-4xl font-black tracking-widest text-emerald-300">
                  {pendingCode}
                </div>
                <div className="text-xs text-white/60">
                  Compartilhe esse código com seus amigos. Carregando mundo...
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-2 max-w-md rounded border border-white/10 bg-black/40 p-3 font-mono text-[10px] leading-relaxed text-white/70">
          <div className="mb-1 font-bold text-emerald-300">Controles</div>
          <div>WASD — Mover · Espaço — Pular · Shift — Correr</div>
          <div>Mouse — Olhar · Esq. — Quebrar · Dir. — Colocar</div>
          <div>1-9 / Roda — Hotbar · E — Inventário · ESC — Pausar</div>
        </div>
      </div>

      <footer className="absolute bottom-3 z-10 font-mono text-[10px] text-white/40">
        Inspirado no Minecraft. Projeto não oficial.
      </footer>
    </div>
  );
}

function MenuButton({
  children,
  onClick,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "rounded-sm border-2 px-8 py-3 font-mono text-lg shadow-[4px_4px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#000] " +
        (primary
          ? "border-emerald-300/40 bg-emerald-700 hover:bg-emerald-600"
          : "border-white/30 bg-zinc-700 hover:bg-zinc-600")
      }
    >
      {children}
    </button>
  );
}

function WorldForm({
  title,
  seedText,
  setSeedText,
  mode,
  setMode,
  onBack,
  onPlay,
  playLabel,
  embedded,
}: {
  title?: string;
  seedText: string;
  setSeedText: (s: string) => void;
  mode: "survival" | "creative";
  setMode: (m: "survival" | "creative") => void;
  onBack?: () => void;
  onPlay: () => void;
  playLabel: string;
  embedded?: boolean;
}) {
  return (
    <div
      className={
        embedded
          ? ""
          : "w-full max-w-md rounded-lg border border-white/10 bg-black/50 p-5 backdrop-blur-md"
      }
    >
      {title && (
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-mono text-xl font-bold">{title}</h2>
          {onBack && (
            <button onClick={onBack} className="text-xs text-white/60 hover:text-white">
              ← voltar
            </button>
          )}
        </div>
      )}

      <div className="mb-3">
        <label className="mb-1 block text-xs uppercase tracking-wider text-white/60">
          Seed do mundo
        </label>
        <input
          value={seedText}
          onChange={(e) => setSeedText(e.target.value)}
          placeholder="(deixe vazio para aleatório)"
          className="w-full rounded border border-white/15 bg-zinc-900 px-3 py-2 font-mono text-sm outline-none focus:border-emerald-400"
        />
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-xs uppercase tracking-wider text-white/60">
          Modo de jogo
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setMode("survival")}
            className={
              "rounded border-2 px-3 py-2 font-mono text-sm transition " +
              (mode === "survival"
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-white/10 bg-zinc-800 text-white/70 hover:bg-zinc-700")
            }
          >
            ⚔ Sobrevivência
          </button>
          <button
            onClick={() => setMode("creative")}
            className={
              "rounded border-2 px-3 py-2 font-mono text-sm transition " +
              (mode === "creative"
                ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                : "border-white/10 bg-zinc-800 text-white/70 hover:bg-zinc-700")
            }
          >
            ✨ Criativo
          </button>
        </div>
      </div>

      <button
        onClick={onPlay}
        className="w-full rounded border-2 border-emerald-300/40 bg-emerald-700 px-4 py-3 font-mono text-base font-bold shadow-[3px_3px_0_#000] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#000] hover:bg-emerald-600"
      >
        ▶ {playLabel}
      </button>
    </div>
  );
}

function Index() {
  const started = useGame((s: ReturnType<typeof useGame.getState>) => s.started);
  if (!started) return <TitleScreen />;
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-black font-mono text-white">
          Carregando mundo…
        </div>
      }
    >
      <Game />
    </Suspense>
  );
}
