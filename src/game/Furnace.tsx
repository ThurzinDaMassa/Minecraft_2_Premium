import { useEffect, useRef, useState } from "react";
import { useGame } from "./store";
import { BLOCKS, BLOCK_DEFS, type BlockId } from "./blocks";
import { BlockIcon } from "./BlockIcon";

// Smelting recipes: input → output
const SMELT: Record<number, BlockId> = {
  [BLOCKS.COBBLE]: BLOCKS.STONE,
  [BLOCKS.SAND]: BLOCKS.GLASS,
  [BLOCKS.STONE]: BLOCKS.STONE_SMOOTH,
  [BLOCKS.BEEF]: BLOCKS.COOKED_BEEF,
  [BLOCKS.PORK]: BLOCKS.COOKED_PORK,
  [BLOCKS.MUTTON]: BLOCKS.COOKED_MUTTON,
  [BLOCKS.CHICKEN]: BLOCKS.COOKED_CHICKEN,
};

// Fuel values (in seconds of smelt time)
const FUEL: Record<number, number> = {
  [BLOCKS.COAL]: 8,
  [BLOCKS.WOOD]: 4,
  [BLOCKS.PLANKS]: 3,
  [BLOCKS.LEAVES]: 1,
};

const SMELT_TIME = 4; // seconds per item

type Slot = { id: BlockId; count: number } | null;

export function FurnaceUI() {
  const open = useGame((s) => s.furnaceOpen);
  const close = () => useGame.getState().setFurnaceOpen(null);

  // Furnace state lives here (per-session, not per-block — simplified)
  const [input, setInput] = useState<Slot>(null);
  const [fuel, setFuel] = useState<Slot>(null);
  const [output, setOutput] = useState<Slot>(null);
  const [fuelLeft, setFuelLeft] = useState(0); // seconds
  const [progress, setProgress] = useState(0); // 0..1

  const last = useRef(performance.now());
  useEffect(() => {
    if (!open) return;
    last.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last.current) / 1000;
      last.current = now;

      setFuelLeft((fl) => {
        let nf = fl;
        let p = progress;
        // need fuel?
        const canSmelt =
          input &&
          SMELT[input.id] !== undefined &&
          (!output || (output.id === SMELT[input.id] && output.count < 64));
        if (nf <= 0 && canSmelt && fuel && FUEL[fuel.id]) {
          nf = FUEL[fuel.id];
          setFuel((f) => (f && f.count > 1 ? { ...f, count: f.count - 1 } : null));
        }
        if (nf > 0 && canSmelt) {
          nf -= dt;
          p += dt / SMELT_TIME;
          if (p >= 1) {
            p = 0;
            // produce
            setInput((inp) => (inp && inp.count > 1 ? { ...inp, count: inp.count - 1 } : null));
            setOutput((out) => {
              const rid = SMELT[input!.id];
              if (out && out.id === rid) return { ...out, count: out.count + 1 };
              return { id: rid, count: 1 };
            });
          }
          setProgress(p);
        } else if (nf <= 0) {
          setProgress(0);
        }
        return Math.max(0, nf);
      });
    }, 100);
    return () => clearInterval(id);
  }, [open, input, fuel, output, progress]);

  if (!open) return null;

  const takeFromInventory = (id: BlockId, target: "input" | "fuel") => {
    const s = useGame.getState();
    // Look in hotbar first
    for (let i = 0; i < s.hotbar.length; i++) {
      if (s.hotbar[i] === id && s.hotbarCounts[i] > 0) {
        s.takeFromHotbar(i, 1);
        if (target === "input")
          setInput((sl) =>
            sl && sl.id === id ? { ...sl, count: sl.count + 1 } : { id, count: 1 },
          );
        else
          setFuel((sl) => (sl && sl.id === id ? { ...sl, count: sl.count + 1 } : { id, count: 1 }));
        return;
      }
    }
  };

  const collectOutput = () => {
    if (!output) return;
    const ok = useGame.getState().addToInventory(output.id, output.count);
    if (ok) setOutput(null);
  };

  // Available items from hotbar
  const s = useGame.getState();
  const available: { id: BlockId; count: number }[] = [];
  for (let i = 0; i < s.hotbar.length; i++) {
    if (s.hotbarCounts[i] > 0) available.push({ id: s.hotbar[i], count: s.hotbarCounts[i] });
  }

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-[640px] rounded-2xl border-2 border-orange-500/40 bg-gradient-to-br from-zinc-900 to-zinc-800 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-mono text-2xl font-bold text-orange-300">🔥 FORNALHA</h2>
          <button
            onClick={close}
            className="rounded bg-white/10 px-3 py-1 font-mono hover:bg-white/20"
          >
            ×
          </button>
        </div>

        <div className="flex items-center justify-center gap-6">
          {/* Input + Fuel column */}
          <div className="flex flex-col items-center gap-3">
            <FurnaceSlot label="Item" slot={input} onClick={() => setInput(null)} />
            <div className="text-2xl text-orange-400">{fuelLeft > 0 ? "🔥" : "·"}</div>
            <FurnaceSlot label="Combustível" slot={fuel} onClick={() => setFuel(null)} />
          </div>

          {/* Arrow / Progress */}
          <div className="flex flex-col items-center">
            <div className="relative h-3 w-24 overflow-hidden rounded bg-zinc-700">
              <div
                className="absolute inset-y-0 left-0 bg-orange-500"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <div className="mt-2 text-3xl text-white/70">→</div>
            <div className="mt-2 h-3 w-24 overflow-hidden rounded bg-zinc-700">
              <div
                className="h-full bg-yellow-500"
                style={{ width: `${Math.min(100, (fuelLeft / 8) * 100)}%` }}
              />
            </div>
          </div>

          {/* Output */}
          <div className="flex flex-col items-center gap-3">
            <div className="text-xs uppercase text-white/50">Resultado</div>
            <button
              onClick={collectOutput}
              className="flex h-20 w-20 flex-col items-center justify-center rounded-lg border-2 border-emerald-400/50 bg-zinc-800 hover:bg-zinc-700"
            >
              {output ? (
                <>
                  <BlockIcon id={output.id} size={42} />
                  <span className="text-xs text-white">{output.count}</span>
                </>
              ) : (
                <span className="text-xs text-white/30">vazio</span>
              )}
            </button>
            <div className="text-[10px] text-white/40">clique p/ pegar</div>
          </div>
        </div>

        {/* Available inventory items, click to load */}
        <div className="mt-6 border-t border-white/10 pt-4">
          <div className="mb-2 text-xs uppercase text-white/50">
            Carregar do hotbar (clique no slot acima depois aqui):
          </div>
          <div className="flex flex-wrap gap-2">
            {available.map((it, i) => {
              const isFuel = FUEL[it.id] !== undefined;
              const isSmelt = SMELT[it.id] !== undefined;
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className="relative flex h-12 w-12 items-center justify-center rounded border border-white/15 bg-zinc-800">
                    <BlockIcon id={it.id} size={32} />
                    <span className="absolute bottom-0 right-1 text-[10px] text-white drop-shadow-[1px_1px_0_#000]">
                      {it.count}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    {isSmelt && (
                      <button
                        onClick={() => takeFromInventory(it.id, "input")}
                        className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] hover:bg-emerald-500"
                      >
                        → Item
                      </button>
                    )}
                    {isFuel && (
                      <button
                        onClick={() => takeFromInventory(it.id, "fuel")}
                        className="rounded bg-orange-600 px-2 py-0.5 text-[10px] hover:bg-orange-500"
                      >
                        🔥
                      </button>
                    )}
                    <span className="text-[9px] text-white/50">{BLOCK_DEFS[it.id]?.name}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 text-[10px] text-white/40">
            Combustíveis: Carvão (8s), Tronco (4s), Tábuas (3s), Folhas (1s) · Smelt:
            Pedregulho→Pedra, Areia→Vidro
          </div>
        </div>
      </div>
    </div>
  );
}

function FurnaceSlot({ label, slot, onClick }: { label: string; slot: Slot; onClick: () => void }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-[10px] uppercase text-white/50">{label}</div>
      <button
        onClick={onClick}
        className="relative flex h-16 w-16 items-center justify-center rounded-lg border-2 border-orange-400/30 bg-zinc-800 hover:bg-zinc-700"
        title="Clique para esvaziar"
      >
        {slot ? (
          <>
            <BlockIcon id={slot.id} size={36} />
            <span className="absolute bottom-0 right-1 text-[10px] text-white drop-shadow-[1px_1px_0_#000]">
              {slot.count}
            </span>
          </>
        ) : (
          <span className="text-[10px] text-white/30">vazio</span>
        )}
      </button>
    </div>
  );
}
