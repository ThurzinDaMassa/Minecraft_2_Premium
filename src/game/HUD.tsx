import { useEffect, useState } from "react";
import { useGame, armorPointsFor } from "./store";
import { BLOCK_DEFS } from "./blocks";
import { BlockIcon } from "./BlockIcon";

export function HUD() {
  const hotbar = useGame((s) => s.hotbar);
  const hotbarCounts = useGame((s) => s.hotbarCounts);
  const selected = useGame((s) => s.selected);
  const health = useGame((s) => s.health);
  const hunger = useGame((s) => s.hunger);
  const armor = useGame((s) => s.armor);
  const armorPts = armorPointsFor(armor);
  const fps = useGame((s) => s.fps);
  const mode = useGame((s) => s.mode);
  const flying = useGame((s) => s.flying);
  const code = useGame((s) => s.multiplayerCode);
  const pos = useGame((s) => s.playerPos);
  const inWater = useGame((s) => s.inWater);
  const breaking = useGame((s) => s.breaking);
  const lastDamageAt = useGame((s) => s.lastDamageAt);
  const [damageFlash, setDamageFlash] = useState(0);
  const eating = useGame((s) => s.eating);
  const [eatProgress, setEatProgress] = useState(0);
  const xp = useGame((s) => s.xp);
  const xpLevel = useGame((s) => s.xpLevel);
  // Recompute XP-into-current-level for bar fill
  const xpBar = (() => {
    let remaining = xp;
    let lvl = 0;
    while (true) {
      const need = lvl < 10 ? 10 : 10 + (lvl - 9) * 5;
      if (remaining < need) return { fill: remaining / need, need, into: remaining };
      remaining -= need;
      lvl += 1;
    }
  })();
  useEffect(() => {
    if (!eating) {
      setEatProgress(0);
      return;
    }
    const id = setInterval(() => {
      const e = useGame.getState().eating;
      if (!e) {
        setEatProgress(0);
        return;
      }
      setEatProgress(Math.min(1, (performance.now() - e.startedAt) / 1500));
    }, 50);
    return () => clearInterval(id);
  }, [eating]);

  useEffect(() => {
    if (!lastDamageAt) return;
    setDamageFlash(1);
    const id = setInterval(() => {
      setDamageFlash((v) => {
        const n = v - 0.06;
        if (n <= 0) {
          clearInterval(id);
          return 0;
        }
        return n;
      });
    }, 30);
    return () => clearInterval(id);
  }, [lastDamageAt]);

  const heldBlock = BLOCK_DEFS[hotbar[selected]];
  const heldCount = hotbarCounts[selected];
  const showHeld = heldCount > 0 || mode === "creative";

  return (
    <div
      className="pointer-events-none fixed inset-0 select-none text-white"
      style={{ fontFamily: '"Press Start 2P", monospace', fontSize: 10 }}
    >
      {eating && (
        <div className="absolute left-1/2 top-1/2 z-30 -translate-x-1/2 translate-y-16">
          <div className="rounded border border-white/20 bg-black/60 px-3 py-1 text-center font-mono text-[9px] uppercase text-amber-200">
            Comendo…
          </div>
          <div className="mt-1 h-1.5 w-32 overflow-hidden rounded bg-zinc-800">
            <div
              className="h-full bg-amber-400 transition-all"
              style={{ width: `${eatProgress * 100}%` }}
            />
          </div>
        </div>
      )}
      {/* Damage red vignette */}
      {damageFlash > 0 && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, transparent 40%, rgba(180,0,0,0.55) 100%)",
            opacity: damageFlash,
            transition: "opacity 30ms linear",
          }}
        />
      )}
      {/* Crosshair */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="relative h-6 w-6">
          <div className="absolute left-1/2 top-0 h-6 w-[2px] -translate-x-1/2 bg-white mix-blend-difference" />
          <div className="absolute top-1/2 left-0 h-[2px] w-6 -translate-y-1/2 bg-white mix-blend-difference" />
        </div>
      </div>

      {/* Top-left status bar */}
      <div className="absolute left-3 top-3 flex flex-col gap-1 text-xs">
        <div className="flex items-center gap-2 rounded-md border border-white/10 bg-black/50 px-3 py-1.5 backdrop-blur-sm">
          <span className="font-bold text-emerald-300">M2</span>
          <span className="text-white/60">·</span>
          <span className="text-white/80">{fps} FPS</span>
          <span className="text-white/60">·</span>
          <span className={mode === "creative" ? "text-cyan-300" : "text-amber-300"}>
            {mode === "creative" ? "CRIATIVO" : "SOBREVIVÊNCIA"}
          </span>
          {flying && <span className="text-sky-300">· ✈ VOO</span>}
          {code && (
            <>
              <span className="text-white/60">·</span>
              <span className="text-purple-300">Sala #{code}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-3 rounded-md border border-white/10 bg-black/50 px-3 py-1 font-mono text-[11px] text-white/80 backdrop-blur-sm">
          <span>
            X <span className="text-emerald-300">{pos[0].toFixed(1)}</span>
          </span>
          <span>
            Y <span className="text-emerald-300">{pos[1].toFixed(1)}</span>
          </span>
          <span>
            Z <span className="text-emerald-300">{pos[2].toFixed(1)}</span>
          </span>
          {inWater && <span className="text-cyan-300">💧 Água</span>}
        </div>
      </div>

      {/* Selected block label */}
      {heldBlock && showHeld && (
        <div className="absolute left-1/2 top-[55%] -translate-x-1/2 rounded bg-black/40 px-3 py-1 text-xs text-white/80 backdrop-blur-sm">
          {heldBlock.name}
        </div>
      )}

      {/* Breaking progress bar */}
      {breaking && (
        <div className="absolute left-1/2 top-[60%] -translate-x-1/2 w-40">
          <div className="h-1.5 w-full rounded-full border border-white/30 bg-black/60 overflow-hidden">
            <div
              className="h-full bg-amber-300 transition-[width] duration-75"
              style={{ width: `${Math.round(breaking.progress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Minecraft-style status bars (hearts on left, hunger on right) */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex w-[360px] items-end justify-between">
        {/* Hearts */}
        <div className="flex gap-[2px]">
          {Array.from({ length: 10 }).map((_, i) => {
            const v = health - i * 2; // 2, 1, 0
            return (
              <Heart
                key={i}
                state={v >= 2 ? "full" : v === 1 ? "half" : "empty"}
                pulse={damageFlash > 0.4}
              />
            );
          })}
        </div>
        {/* Hunger */}
        <div className="flex flex-row-reverse gap-[2px]">
          {Array.from({ length: 10 }).map((_, i) => {
            const v = hunger - i * 2;
            return <Drumstick key={i} state={v >= 2 ? "full" : v === 1 ? "half" : "empty"} />;
          })}
        </div>
      </div>

      {/* Armor bar (above hearts), only visible if equipped */}
      {armorPts > 0 && (
        <div className="absolute bottom-[120px] left-1/2 -translate-x-1/2 flex w-[360px] justify-start">
          <div className="flex gap-[2px]">
            {Array.from({ length: 10 }).map((_, i) => {
              const v = armorPts - i * 2;
              return <ChestIcon key={i} state={v >= 2 ? "full" : v === 1 ? "half" : "empty"} />;
            })}
          </div>
        </div>
      )}

      {/* Hotbar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
        {mode === "survival" && (
          <div className="mb-1 flex flex-col items-center">
            <div className="relative h-1.5 w-[360px] overflow-hidden rounded-sm border border-black/60 bg-black/70">
              <div
                className="h-full bg-emerald-400 transition-[width] duration-150"
                style={{ width: `${Math.round(xpBar.fill * 100)}%` }}
              />
            </div>
            {xpLevel > 0 && (
              <div className="-mt-3 text-[11px] font-bold text-emerald-300 drop-shadow-[1px_1px_0_#000]">
                {xpLevel}
              </div>
            )}
          </div>
        )}
        <div className="flex gap-1 rounded-lg border border-white/10 bg-black/60 p-1.5 shadow-2xl backdrop-blur-md">
          {hotbar.map((id, i) => {
            const sel = i === selected;
            const count = hotbarCounts[i];
            const empty = count <= 0 && mode === "survival";
            return (
              <div
                key={i}
                className={
                  "relative flex items-center justify-center rounded transition-all " +
                  (sel
                    ? "h-14 w-14 border-2 border-amber-300 bg-amber-400/10 shadow-[0_0_16px_rgba(252,211,77,0.5)]"
                    : "h-12 w-12 border border-white/15 bg-zinc-800/60")
                }
              >
                {!empty && <BlockIcon id={id} size={sel ? 38 : 32} />}
                <span className="absolute bottom-0.5 left-1 text-[9px] text-white/50">{i + 1}</span>
                {count > 0 && (mode === "survival" || count !== 64) && (
                  <span className="absolute bottom-0.5 right-1 font-bold text-[10px] text-white drop-shadow-[1px_1px_0_#000]">
                    {count}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="absolute bottom-20 right-3 rounded bg-black/40 px-2 py-1 text-[10px] text-white/60">
        E — Inventário · ESC — Pausar
      </div>
    </div>
  );
}

function Heart({ state, pulse }: { state: "full" | "half" | "empty"; pulse: boolean }) {
  // 9x9 pixel heart (Minecraft style)
  return (
    <svg
      viewBox="0 0 9 9"
      width={18}
      height={18}
      shapeRendering="crispEdges"
      style={pulse ? { filter: "drop-shadow(0 0 3px #fff)" } : undefined}
    >
      {/* black outline */}
      <Pixels
        color="#000"
        cells={[
          "1,1",
          "2,1",
          "6,1",
          "7,1",
          "0,2",
          "3,2",
          "5,2",
          "8,2",
          "0,3",
          "8,3",
          "0,4",
          "8,4",
          "1,5",
          "7,5",
          "2,6",
          "6,6",
          "3,7",
          "5,7",
          "4,8",
        ]}
      />
      {/* empty background */}
      <Pixels
        color="#3a0808"
        cells={[
          "1,2",
          "2,2",
          "6,2",
          "7,2",
          "1,3",
          "2,3",
          "3,3",
          "4,3",
          "5,3",
          "6,3",
          "7,3",
          "1,4",
          "2,4",
          "3,4",
          "4,4",
          "5,4",
          "6,4",
          "7,4",
          "2,5",
          "3,5",
          "4,5",
          "5,5",
          "6,5",
          "3,6",
          "4,6",
          "5,6",
          "4,7",
        ]}
      />
      {state !== "empty" && (
        <>
          {/* full red */}
          <Pixels
            color="#ff2020"
            cells={
              state === "full"
                ? [
                    "1,2",
                    "2,2",
                    "6,2",
                    "7,2",
                    "1,3",
                    "2,3",
                    "3,3",
                    "4,3",
                    "5,3",
                    "6,3",
                    "7,3",
                    "1,4",
                    "2,4",
                    "3,4",
                    "4,4",
                    "5,4",
                    "6,4",
                    "7,4",
                    "2,5",
                    "3,5",
                    "4,5",
                    "5,5",
                    "6,5",
                    "3,6",
                    "4,6",
                    "5,6",
                    "4,7",
                  ]
                : [
                    "1,2",
                    "2,2",
                    "1,3",
                    "2,3",
                    "3,3",
                    "4,3",
                    "1,4",
                    "2,4",
                    "3,4",
                    "4,4",
                    "2,5",
                    "3,5",
                    "4,5",
                    "3,6",
                    "4,6",
                    "4,7",
                  ]
            }
          />
          {/* highlight */}
          <Pixels color="#ff8a8a" cells={["2,2", "1,3", "2,3"]} />
        </>
      )}
    </svg>
  );
}

function Drumstick({ state }: { state: "full" | "half" | "empty" }) {
  const meat = state === "empty" ? "#2a1804" : "#b87333";
  const meatHi = state === "empty" ? "#1a0e02" : "#e0a060";
  return (
    <svg viewBox="0 0 9 9" width={18} height={18} shapeRendering="crispEdges">
      <Pixels
        color="#000"
        cells={[
          "3,0",
          "4,0",
          "2,1",
          "5,1",
          "1,2",
          "6,2",
          "1,3",
          "6,3",
          "2,4",
          "5,4",
          "2,5",
          "6,5",
          "3,6",
          "7,6",
          "4,7",
          "8,7",
          "5,8",
          "6,8",
          "7,8",
          "8,8",
        ]}
      />
      <Pixels
        color={meat}
        cells={[
          "3,1",
          "4,1",
          "2,2",
          "3,2",
          "4,2",
          "5,2",
          "2,3",
          "3,3",
          "4,3",
          "5,3",
          "3,4",
          "4,4",
          "3,5",
          "4,5",
          "5,5",
          "4,6",
          "5,6",
          "6,6",
          "5,7",
          "6,7",
          "7,7",
        ]}
      />
      {state === "half" && (
        <Pixels
          color="#3a1808"
          cells={[
            "4,1",
            "4,2",
            "5,2",
            "4,3",
            "5,3",
            "4,4",
            "4,5",
            "5,5",
            "5,6",
            "6,6",
            "6,7",
            "7,7",
          ]}
        />
      )}
      <Pixels color={meatHi} cells={state === "empty" ? [] : ["3,1", "2,2", "3,2"]} />
    </svg>
  );
}

function Pixels({ color, cells }: { color: string; cells: string[] }) {
  return (
    <>
      {cells.map((c) => {
        const [x, y] = c.split(",");
        return <rect key={c} x={x} y={y} width={1} height={1} fill={color} />;
      })}
    </>
  );
}

function ChestIcon({ state }: { state: "full" | "half" | "empty" }) {
  // 9x9 pixel chestplate icon, MC-style armor bar
  const outline = [
    "3,0",
    "4,0",
    "5,0",
    "2,1",
    "6,1",
    "2,2",
    "6,2",
    "1,3",
    "7,3",
    "1,4",
    "7,4",
    "1,5",
    "7,5",
    "1,6",
    "7,6",
    "1,7",
    "7,7",
    "2,8",
    "3,8",
    "4,8",
    "5,8",
    "6,8",
  ];
  const dark = [
    "3,1",
    "4,1",
    "5,1",
    "3,2",
    "4,2",
    "5,2",
    "2,3",
    "3,3",
    "4,3",
    "5,3",
    "6,3",
    "2,4",
    "3,4",
    "4,4",
    "5,4",
    "6,4",
    "2,5",
    "3,5",
    "4,5",
    "5,5",
    "6,5",
    "2,6",
    "3,6",
    "4,6",
    "5,6",
    "6,6",
    "2,7",
    "3,7",
    "4,7",
    "5,7",
    "6,7",
  ];
  const fillFull = dark;
  const fillHalf = [
    "3,1",
    "4,1",
    "2,3",
    "3,3",
    "4,3",
    "2,4",
    "3,4",
    "4,4",
    "2,5",
    "3,5",
    "4,5",
    "2,6",
    "3,6",
    "4,6",
    "2,7",
    "3,7",
    "4,7",
  ];
  return (
    <svg viewBox="0 0 9 9" width={18} height={18} shapeRendering="crispEdges">
      <Pixels color="#000" cells={outline} />
      <Pixels color="#3a3a3a" cells={dark} />
      {state === "full" && <Pixels color="#dcdcdc" cells={fillFull} />}
      {state === "half" && <Pixels color="#dcdcdc" cells={fillHalf} />}
      {state !== "empty" && <Pixels color="#ffffff" cells={["3,1", "2,3", "3,3"]} />}
    </svg>
  );
}
