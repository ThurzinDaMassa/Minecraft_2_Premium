import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({
    meta: [
      { title: "Entrar — Minecraft 2" },
      {
        name: "description",
        content: "Entre na sua conta Minecraft 2 para jogar online com amigos.",
      },
    ],
  }),
});

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.user && name) {
          await supabase.from("profiles").upsert({ user_id: data.user.id, display_name: name });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate({ to: "/" });
    } catch (e: any) {
      setErr(e?.message || "Erro");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setErr("");
    const r = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (r.error) {
      setErr(String((r.error as any)?.message || r.error));
      setBusy(false);
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center text-white"
      style={{ background: "linear-gradient(180deg, #1a2e10 0%, #0a0f06 100%)" }}
    >
      <div className="w-full max-w-sm rounded-lg border border-white/10 bg-black/60 p-6 backdrop-blur-md font-mono">
        <h1 className="text-3xl font-black tracking-tight" style={{ textShadow: "3px 3px 0 #000" }}>
          {mode === "login" ? "ENTRAR" : "CRIAR CONTA"}
        </h1>
        <p className="mt-1 text-xs text-white/60">Sincroniza seu personagem e amigos.</p>

        <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
          {mode === "signup" && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome de jogador"
              maxLength={16}
              className="rounded border border-white/15 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@exemplo.com"
            className="rounded border border-white/15 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-emerald-400"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="senha (mín. 6)"
            className="rounded border border-white/15 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-emerald-400"
          />
          {err && <div className="rounded bg-red-500/20 px-2 py-1 text-xs text-red-300">{err}</div>}
          <button
            disabled={busy}
            className="rounded border-2 border-emerald-300/40 bg-emerald-700 px-4 py-2 font-bold shadow-[3px_3px_0_#000] hover:bg-emerald-600 disabled:opacity-50"
          >
            {busy ? "..." : mode === "login" ? "Entrar" : "Criar conta"}
          </button>
        </form>

        <div className="my-4 flex items-center gap-2 text-[10px] text-white/40">
          <div className="h-px flex-1 bg-white/10" /> OU <div className="h-px flex-1 bg-white/10" />
        </div>

        <button
          onClick={google}
          disabled={busy}
          className="w-full rounded border-2 border-white/20 bg-white text-black px-4 py-2 font-bold shadow-[3px_3px_0_#000] hover:bg-zinc-100 disabled:opacity-50"
        >
          Entrar com Google
        </button>

        <div className="mt-4 flex justify-between text-xs text-white/60">
          <button
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="hover:text-white"
          >
            {mode === "login" ? "Criar nova conta →" : "← Já tenho conta"}
          </button>
          <Link to="/" className="hover:text-white">
            Voltar
          </Link>
        </div>
      </div>
    </div>
  );
}
