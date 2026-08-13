import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

type Profile = { user_id: string; display_name: string };
type Friendship = { id: string; requester_id: string; addressee_id: string; status: string };

export function FriendsPanel({ user }: { user: User }) {
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);

  async function reload() {
    const { data: fs } = await supabase
      .from("friendships")
      .select("*")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
    setFriendships(fs || []);
    const ids = new Set<string>();
    (fs || []).forEach((f) => {
      ids.add(f.requester_id);
      ids.add(f.addressee_id);
    });
    if (ids.size) {
      const { data: ps } = await supabase
        .from("profiles")
        .select("user_id, display_name")
        .in("user_id", [...ids]);
      const map: Record<string, Profile> = {};
      (ps || []).forEach((p: any) => {
        map[p.user_id] = p;
      });
      setProfiles(map);
    }
  }

  useEffect(() => {
    reload();
  }, [user.id]);

  async function doSearch() {
    if (!search.trim()) return;
    setLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("user_id, display_name")
      .ilike("display_name", `%${search.trim()}%`)
      .limit(10);
    setResults((data || []).filter((p: any) => p.user_id !== user.id));
    setLoading(false);
  }

  async function addFriend(targetId: string) {
    await supabase
      .from("friendships")
      .insert({ requester_id: user.id, addressee_id: targetId, status: "pending" });
    reload();
  }

  async function accept(f: Friendship) {
    await supabase.from("friendships").update({ status: "accepted" }).eq("id", f.id);
    reload();
  }
  async function remove(f: Friendship) {
    await supabase.from("friendships").delete().eq("id", f.id);
    reload();
  }

  const accepted = friendships.filter((f) => f.status === "accepted");
  const pending = friendships.filter((f) => f.status === "pending" && f.addressee_id === user.id);
  const sent = friendships.filter((f) => f.status === "pending" && f.requester_id === user.id);

  return (
    <div className="w-full max-w-md rounded-lg border border-white/10 bg-black/60 p-5 backdrop-blur-md font-mono">
      <h2 className="mb-3 text-xl font-bold">Amigos</h2>

      <div className="mb-4 flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && doSearch()}
          placeholder="Buscar por nome..."
          className="flex-1 rounded border border-white/15 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-emerald-400"
        />
        <button
          onClick={doSearch}
          className="rounded bg-emerald-700 px-3 py-2 text-sm font-bold hover:bg-emerald-600"
        >
          {loading ? "..." : "Buscar"}
        </button>
      </div>

      {results.length > 0 && (
        <div className="mb-4">
          <div className="mb-1 text-[10px] uppercase text-white/40">Resultados</div>
          {results.map((r) => (
            <div
              key={r.user_id}
              className="flex items-center justify-between rounded bg-zinc-900/60 px-2 py-1.5 mb-1"
            >
              <span className="text-sm">{r.display_name}</span>
              <button
                onClick={() => addFriend(r.user_id)}
                className="rounded bg-emerald-700 px-2 py-0.5 text-[11px] hover:bg-emerald-600"
              >
                + Adicionar
              </button>
            </div>
          ))}
        </div>
      )}

      {pending.length > 0 && (
        <div className="mb-4">
          <div className="mb-1 text-[10px] uppercase text-amber-300/70">Pedidos recebidos</div>
          {pending.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between rounded bg-amber-500/10 px-2 py-1.5 mb-1"
            >
              <span className="text-sm">{profiles[f.requester_id]?.display_name || "?"}</span>
              <div className="flex gap-1">
                <button
                  onClick={() => accept(f)}
                  className="rounded bg-emerald-700 px-2 py-0.5 text-[11px] hover:bg-emerald-600"
                >
                  Aceitar
                </button>
                <button
                  onClick={() => remove(f)}
                  className="rounded bg-red-700 px-2 py-0.5 text-[11px] hover:bg-red-600"
                >
                  Recusar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div>
        <div className="mb-1 text-[10px] uppercase text-white/40">
          Seus amigos ({accepted.length})
        </div>
        {accepted.length === 0 && (
          <div className="text-xs text-white/40 py-2">
            Nenhum amigo ainda. Busque por nome acima.
          </div>
        )}
        {accepted.map((f) => {
          const otherId = f.requester_id === user.id ? f.addressee_id : f.requester_id;
          return (
            <div
              key={f.id}
              className="flex items-center justify-between rounded bg-zinc-900/60 px-2 py-1.5 mb-1"
            >
              <span className="text-sm">🟢 {profiles[otherId]?.display_name || "?"}</span>
              <button
                onClick={() => remove(f)}
                className="rounded bg-red-700/50 px-2 py-0.5 text-[10px] hover:bg-red-600"
              >
                Remover
              </button>
            </div>
          );
        })}
        {sent.length > 0 && (
          <div className="mt-2">
            <div className="mb-1 text-[10px] uppercase text-white/40">Pedidos enviados</div>
            {sent.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between rounded bg-zinc-900/40 px-2 py-1 mb-1"
              >
                <span className="text-xs text-white/70">
                  ⏳ {profiles[f.addressee_id]?.display_name || "?"}
                </span>
                <button
                  onClick={() => remove(f)}
                  className="text-[10px] text-white/50 hover:text-white"
                >
                  cancelar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
