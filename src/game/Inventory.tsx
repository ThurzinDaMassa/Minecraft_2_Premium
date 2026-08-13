import { useEffect, useMemo, useRef, useState } from "react";
import { BLOCK_DEFS, BLOCKS, type BlockId } from "./blocks";
import { useGame, type ArmorSlot, type InvSlot, stackLimit } from "./store";
import { BlockIcon } from "./BlockIcon";
import { findRecipe } from "./recipes";
import { dropBlock } from "./Drops";
import { sfx } from "./sounds";
import { blocksForTab, TAB_LABELS, TAB_ICONS, type CreativeTab } from "./creativeTabs";
import { Canvas } from "@react-three/fiber";
import { PlayerModel } from "./PlayerModel";
import { Suspense } from "react";

function InventoryPlayerPreview() {
  const style = useGame((s) => s.characterStyle);
  const [yaw, setYaw] = useState(0.4);
  return (
    <div
      className="relative h-[205px] w-full border-4 border-black bg-gradient-to-b from-[#2a3a5e] to-[#101626]"
      onMouseMove={(e) => {
        const r = (e.target as HTMLElement).getBoundingClientRect();
        const cx = r.left + r.width / 2;
        setYaw(((e.clientX - cx) / r.width) * Math.PI);
      }}
    >
      <Canvas
        orthographic
        camera={{ position: [0, 1.1, 4], zoom: 70 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.85} />
        <directionalLight position={[3, 5, 4]} intensity={0.9} />
        <Suspense fallback={null}>
          <group rotation={[0, yaw, 0]} position={[0, -1.05, 0]}>
            <PlayerModel style={style} />
          </group>
        </Suspense>
      </Canvas>
      <div className="pointer-events-none absolute left-2 top-2 text-[9px] text-white/50">Você</div>
    </div>
  );
}

/* ============================================================================
 * Unified Inventory + Crafting System
 * ----------------------------------------------------------------------------
 * Single source of truth: zustand store. UI never mutates slot data directly —
 * every operation goes through small pure helpers that read/write store state.
 *
 * Slot areas:
 *   "hot"   - hotbar    (9 slots)   index 0..8
 *   "inv"   - main inv  (27 slots)  index 0..26
 *   "armor" - 4 armor slots         index "helmet"|"chest"|"legs"|"boots"
 *   "craft" - 9 craft cells         index 0..8 (3x3 layout, 2x2 uses 0,1,3,4)
 *   "out"   - crafting result       virtual; reads from active recipe
 * ==========================================================================*/

type Area = "inv" | "hot" | "craft" | "armor" | "out";
type Loc = { area: Area; index: number | ArmorSlot };
type Held = InvSlot;

const armorOrder: ArmorSlot[] = ["helmet", "chest", "legs", "boots"];
const armorLabel: Record<ArmorSlot, string> = {
  helmet: "Capacete",
  chest: "Peitoral",
  legs: "Calça",
  boots: "Botas",
};

function fitsArmor(slot: ArmorSlot, id: BlockId) {
  const name = BLOCK_DEFS[id]?.name.toLowerCase() ?? "";
  if (slot === "helmet") return name.includes("capacete");
  if (slot === "chest") return name.includes("peitoral");
  if (slot === "legs") return name.includes("calça");
  return name.includes("botas");
}

/* --------- Slot accessors (pure: derive from store snapshot) -------------- */
type Snap = ReturnType<typeof useGame.getState>;

function readSlot(s: Snap, loc: Loc, craft: BlockId[]): InvSlot {
  if (loc.area === "inv") return s.inventory[loc.index as number] ?? null;
  if (loc.area === "hot") {
    const i = loc.index as number;
    return s.hotbarCounts[i] > 0 ? { id: s.hotbar[i], count: s.hotbarCounts[i] } : null;
  }
  if (loc.area === "armor") return s.armor[loc.index as ArmorSlot];
  if (loc.area === "craft") {
    const id = craft[loc.index as number];
    return id !== BLOCKS.AIR ? { id, count: 1 } : null;
  }
  return null;
}

/* --------- Mutators: return next snapshot diff to apply ------------------- */
function writeSlot(
  s: Snap,
  loc: Loc,
  val: InvSlot,
  craft: BlockId[],
): {
  patch: Partial<Snap>;
  craft: BlockId[];
} {
  const patch: Partial<Snap> = {};
  let nextCraft = craft;
  if (loc.area === "inv") {
    const inv = s.inventory.slice();
    inv[loc.index as number] = val ? { ...val } : null;
    patch.inventory = inv;
  } else if (loc.area === "hot") {
    const i = loc.index as number;
    const hotbar = s.hotbar.slice();
    const counts = s.hotbarCounts.slice();
    hotbar[i] = val ? val.id : s.hotbar[i] || BLOCKS.GRASS;
    counts[i] = val ? val.count : 0;
    patch.hotbar = hotbar;
    patch.hotbarCounts = counts;
  } else if (loc.area === "armor") {
    patch.armor = { ...s.armor, [loc.index as ArmorSlot]: val };
  } else if (loc.area === "craft") {
    nextCraft = craft.slice();
    nextCraft[loc.index as number] = val ? val.id : BLOCKS.AIR;
  }
  return { patch, craft: nextCraft };
}

/* ---------------------------- React UI ----------------------------------- */

function Slot({
  slot,
  onMouseDown,
  onMouseEnter,
  highlighted,
  size = 44,
}: {
  slot: InvSlot;
  onMouseDown?: (e: React.MouseEvent) => void;
  onMouseEnter?: (e: React.MouseEvent) => void;
  highlighted?: boolean;
  size?: number;
}) {
  return (
    <button
      onMouseDown={onMouseDown}
      onMouseEnter={onMouseEnter}
      onContextMenu={(e) => e.preventDefault()}
      className={
        "relative flex items-center justify-center transition-all " +
        (highlighted
          ? "shadow-[0_0_14px_rgba(252,211,77,0.7),inset_2px_2px_0_#fde68a,inset_-2px_-2px_0_#854d0e] bg-amber-300/10"
          : "shadow-[inset_2px_2px_0_#3f3f46,inset_-2px_-2px_0_#18181b] bg-[#8b8b8b] hover:brightness-125")
      }
      style={{ width: size, height: size, imageRendering: "pixelated" }}
    >
      {slot && (
        <>
          <BlockIcon id={slot.id} size={size - 8} />
          {slot.count > 1 && (
            <span className="absolute bottom-0.5 right-1 font-mono text-[12px] font-bold text-white drop-shadow-[2px_2px_0_#000]">
              {slot.count}
            </span>
          )}
        </>
      )}
    </button>
  );
}

export function Inventory() {
  const open = useGame((s) => s.inventoryOpen);
  const inventory = useGame((s) => s.inventory);
  const hotbar = useGame((s) => s.hotbar);
  const hotbarCounts = useGame((s) => s.hotbarCounts);
  const armor = useGame((s) => s.armor);
  const mode = useGame((s) => s.mode);
  const craftingTableOpen = useGame((s) => s.craftingTableOpen);

  const [held, setHeld] = useState<Held>(null);
  const heldRef = useRef<Held>(null);
  useEffect(() => {
    heldRef.current = held;
  }, [held]);
  const [craft, setCraft] = useState<BlockId[]>(() => Array(9).fill(BLOCKS.AIR));
  const [hover, setHover] = useState<{ loc: Loc; x: number; y: number } | null>(null);
  const lockRef = useRef(false); // prevent rapid double-clicks creating dupes
  // Drag-distribute state — like real Minecraft
  const [tab, setTab] = useState<CreativeTab>("build");
  const [search, setSearch] = useState("");
  const dragRef = useRef<{
    button: "left" | "right";
    visited: Set<string>;
    sourceCount: number; // count held when drag started
    sourceId: BlockId;
  } | null>(null);

  const gridSize: 2 | 3 = craftingTableOpen ? 3 : 2;
  const craftTrimmed = useMemo(
    () => (gridSize === 2 ? [craft[0], craft[1], craft[3], craft[4]] : craft),
    [craft, gridSize],
  );
  const recipe = useMemo(() => findRecipe(craftTrimmed, gridSize), [craftTrimmed, gridSize]);

  // Indexes in the 3x3 craft grid that are actually used by the active recipe
  // (so we consume only those, not stray cells).
  const usedCraftIdx = useMemo(() => {
    const idx: number[] = [];
    for (let i = 0; i < 9; i++) if (craft[i] !== BLOCKS.AIR) idx.push(i);
    return idx;
  }, [craft]);

  // Close handler: return held + crafting cells to inventory so nothing is lost.
  const closeAndReturn = () => {
    const s = useGame.getState();
    if (held) s.addToInventory(held.id, held.count);
    for (const id of craft) if (id !== BLOCKS.AIR) s.addToInventory(id, 1);
    setHeld(null);
    setCraft(Array(9).fill(BLOCKS.AIR));
    setHover(null);
    s.setInventoryOpen(false);
  };

  // ESC / E to close — but escape during pointer-lock is handled by Player.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key.toLowerCase() === "e") {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeAndReturn();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, held, craft]);

  /* ------------------------------------------------------------------ *
   * Click handling — left/right/shift, all routed through one function *
   * ------------------------------------------------------------------ */
  const performClick = (loc: Loc, button: "left" | "right", shift: boolean) => {
    if (lockRef.current) return;
    lockRef.current = true;
    queueMicrotask(() => {
      lockRef.current = false;
    });

    const s = useGame.getState();

    /* ---- Crafting result slot ---- */
    if (loc.area === "out") {
      if (!recipe) return;
      const result = { id: recipe.result.id, count: recipe.result.count };
      const max = stackLimit(result.id);

      if (shift) {
        // Each crafting cell currently holds at most 1 unit (recipes consume 1
        // per cell). Without re-stocking from inventory we can craft exactly
        // once per shift-click — but we honor the player's intent by trying.
        const ok = useGame.getState().addToInventory(result.id, result.count);
        if (!ok) return;
        const next = craft.slice();
        for (const i of usedCraftIdx) next[i] = BLOCKS.AIR;
        setCraft(next);
        sfx.craft();
        return;
      }

      // Single craft: pick up result with cursor (or stack onto held).
      if (held && held.id !== result.id) return;
      if (held && held.count + result.count > max) return;
      const newHeld: InvSlot = held ? { id: held.id, count: held.count + result.count } : result;
      const next = craft.slice();
      for (const i of usedCraftIdx) next[i] = BLOCKS.AIR;
      setCraft(next);
      setHeld(newHeld);
      sfx.craft();
      return;
    }

    /* ---- Armor type-check ---- */
    if (loc.area === "armor" && held && !fitsArmor(loc.index as ArmorSlot, held.id)) return;

    const cur = readSlot(s, loc, craft);

    /* ---- Shift-click: quick-move ---- */
    if (shift && cur && !held) {
      // craft → inv, inv ↔ hot, armor → inv
      if (loc.area === "armor") {
        s.setArmorSlot(loc.index as ArmorSlot, null);
        s.addToInventory(cur.id, cur.count);
        sfx.click();
        return;
      }
      if (loc.area === "craft") {
        const next = craft.slice();
        next[loc.index as number] = BLOCKS.AIR;
        setCraft(next);
        s.addToInventory(cur.id, cur.count);
        sfx.click();
        return;
      }
      // For inv/hot: try moving into the OTHER side, respecting stacking.
      const targetArea: Area = loc.area === "inv" ? "hot" : "inv";
      moveStackInto(s, loc, targetArea, cur);
      sfx.click();
      return;
    }

    /* ---- Right click ---- */
    if (button === "right") {
      if (!held && cur) {
        // Take half (round up)
        const take = Math.ceil(cur.count / 2);
        const left = cur.count - take;
        const { patch, craft: nc } = writeSlot(
          s,
          loc,
          left > 0 ? { id: cur.id, count: left } : null,
          craft,
        );
        useGame.setState(patch as never);
        if (nc !== craft) setCraft(nc);
        setHeld({ id: cur.id, count: take });
        sfx.click();
        return;
      }
      if (held) {
        // Place one
        if (!cur) {
          const { patch, craft: nc } = writeSlot(s, loc, { id: held.id, count: 1 }, craft);
          useGame.setState(patch as never);
          if (nc !== craft) setCraft(nc);
          const remain = held.count - 1;
          setHeld(remain > 0 ? { id: held.id, count: remain } : null);
          sfx.click();
          return;
        }
        if (cur.id === held.id && cur.count < stackLimit(cur.id)) {
          const { patch, craft: nc } = writeSlot(
            s,
            loc,
            { id: cur.id, count: cur.count + 1 },
            craft,
          );
          useGame.setState(patch as never);
          if (nc !== craft) setCraft(nc);
          const remain = held.count - 1;
          setHeld(remain > 0 ? { id: held.id, count: remain } : null);
          sfx.click();
          return;
        }
      }
      return;
    }

    /* ---- Left click ---- */
    if (!held) {
      if (cur) {
        const { patch, craft: nc } = writeSlot(s, loc, null, craft);
        useGame.setState(patch as never);
        if (nc !== craft) setCraft(nc);
        setHeld(cur);
        sfx.click();
      }
      return;
    }
    // held is non-null
    if (!cur) {
      const { patch, craft: nc } = writeSlot(s, loc, held, craft);
      useGame.setState(patch as never);
      if (nc !== craft) setCraft(nc);
      setHeld(null);
      sfx.click();
      return;
    }
    if (cur.id === held.id) {
      const max = stackLimit(cur.id);
      if (cur.count < max) {
        const total = cur.count + held.count;
        const placed = Math.min(max, total);
        const remain = total - placed;
        const { patch, craft: nc } = writeSlot(s, loc, { id: cur.id, count: placed }, craft);
        useGame.setState(patch as never);
        if (nc !== craft) setCraft(nc);
        setHeld(remain > 0 ? { id: held.id, count: remain } : null);
        sfx.click();
        return;
      }
    }
    // swap
    const { patch, craft: nc } = writeSlot(s, loc, held, craft);
    useGame.setState(patch as never);
    if (nc !== craft) setCraft(nc);
    setHeld(cur);
    sfx.click();
  };

  /* ---------------- Helpers used above ---------------- */

  // Move a stack into all matching/empty slots of an entire area.
  function moveStackInto(
    s: Snap,
    from: Loc,
    targetArea: Area,
    stack: { id: BlockId; count: number },
  ) {
    // Clear source first
    const { patch: clearPatch, craft: nc1 } = writeSlot(s, from, null, craft);
    useGame.setState(clearPatch as never);
    if (nc1 !== craft) setCraft(nc1);
    // Now add normally
    useGame.getState().addToInventory(stack.id, stack.count);
  }

  /* ---------------- Cursor-drop outside = drop to world ---------------- */
  const dropHeldToWorld = () => {
    if (!held) return;
    const s = useGame.getState();
    const [px, py, pz] = s.playerPos;
    for (let i = 0; i < held.count; i++) {
      dropBlock(Math.floor(px), Math.floor(py + 1), Math.floor(pz), held.id);
    }
    setHeld(null);
  };

  /* ---------------- Drag distribute (Minecraft-style) ----------------- */
  const locKey = (l: Loc) => `${l.area}:${String(l.index)}`;
  const startDrag = (button: "left" | "right", l: Loc) => {
    if (!held) return;
    if (l.area === "out" || l.area === "armor" || l.area === "craft") return;
    dragRef.current = {
      button,
      visited: new Set([locKey(l)]),
      sourceCount: held.count,
      sourceId: held.id,
    };
    if (button === "right") {
      // place 1 immediately on the start slot
      placeOneViaDrag(l);
    }
  };
  const continueDrag = (l: Loc) => {
    const d = dragRef.current;
    if (!d || !held) return;
    if (l.area === "out" || l.area === "armor" || l.area === "craft") return;
    const k = locKey(l);
    if (d.visited.has(k)) return;
    d.visited.add(k);
    if (d.button === "right") {
      placeOneViaDrag(l);
    }
    // Left drag: only register slots; redistribution happens on mouseup.
  };
  const endDrag = () => {
    if (dragRef.current?.button === "left") redistributeLeftDrag(true);
    dragRef.current = null;
  };
  const placeOneViaDrag = (l: Loc) => {
    const d = dragRef.current;
    const h = heldRef.current;
    if (!d || !h) return;
    const s = useGame.getState();
    const cur = readSlot(s, l, craft);
    const max = stackLimit(h.id);
    if (cur && cur.id !== h.id) return;
    if (cur && cur.count >= max) return;
    const next: InvSlot = cur ? { id: cur.id, count: cur.count + 1 } : { id: h.id, count: 1 };
    const { patch, craft: nc } = writeSlot(s, l, next, craft);
    useGame.setState(patch as never);
    if (nc !== craft) setCraft(nc);
    const remain = h.count - 1;
    const newHeld: Held = remain > 0 ? { id: h.id, count: remain } : null;
    heldRef.current = newHeld;
    setHeld(newHeld);
  };
  const redistributeLeftDrag = (final = false) => {
    const d = dragRef.current;
    if (!d) return;
    const s = useGame.getState();
    const slots = Array.from(d.visited).map((k) => {
      const [area, idx] = k.split(":");
      return { area: area as Area, index: isNaN(Number(idx)) ? idx : Number(idx) } as Loc;
    });
    const max = stackLimit(d.sourceId);
    const total = d.sourceCount;
    const per = Math.max(1, Math.floor(total / slots.length));
    let leftover = total;
    let craftLocal = craft;
    let snap = s;
    for (const l of slots) {
      const cur = readSlot(snap, l, craftLocal);
      if (cur && cur.id !== d.sourceId) continue;
      const room = max - (cur?.count ?? 0);
      const give = Math.min(per, room, leftover);
      if (give <= 0) continue;
      const newSlot: InvSlot = { id: d.sourceId, count: (cur?.count ?? 0) + give };
      const { patch, craft: nc } = writeSlot(snap, l, newSlot, craftLocal);
      useGame.setState(patch as never);
      snap = useGame.getState();
      if (nc !== craftLocal) {
        setCraft(nc);
        craftLocal = nc;
      }
      leftover -= give;
    }
    if (final) setHeld(leftover > 0 ? { id: d.sourceId, count: leftover } : null);
  };

  // global mouseup ends drag
  useEffect(() => {
    if (!open) return;
    const up = () => endDrag();
    window.addEventListener("mouseup", up);
    return () => window.removeEventListener("mouseup", up);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, held, craft]);

  /* -------------------- Render -------------------- */
  const paletteBlocks: BlockId[] = mode === "creative" ? blocksForTab(tab, search) : [];
  const tabs: CreativeTab[] = ["build", "decoration", "tools", "combat", "food", "misc", "search"];

  // Keep every hook above this guard. Returning before the global mouse-up
  // effect changed the hook order whenever the inventory was opened.
  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/80 text-white"
      style={{ fontFamily: '"Press Start 2P", monospace' }}
      onMouseDown={(e) => {
        // Click outside the panel → drop held to world
        if (e.target === e.currentTarget && held) {
          if (e.button === 2) {
            // right click: drop just one
            const s = useGame.getState();
            const [px, py, pz] = s.playerPos;
            dropBlock(Math.floor(px), Math.floor(py + 1), Math.floor(pz), held.id);
            const r = held.count - 1;
            setHeld(r > 0 ? { id: held.id, count: r } : null);
          } else {
            dropHeldToWorld();
          }
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="flex max-w-[98vw] gap-3" onMouseDown={(e) => e.stopPropagation()}>
        <div
          className="relative w-[760px] max-w-[95vw] p-5"
          style={{
            background: "#c6c6c6",
            boxShadow: "inset 4px 4px 0 #ffffff, inset -4px -4px 0 #555555, 0 0 0 4px #000",
            imageRendering: "pixelated",
          }}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[14px] tracking-wide text-[#3f3f3f]">
              {mode === "creative" ? "Inventário Criativo" : "Inventário"}
            </h2>
            <div className="flex items-center gap-2">
              <span
                className="px-3 py-1 text-[9px] text-white"
                style={{
                  background: "#6b6b6b",
                  boxShadow: "inset 2px 2px 0 #9a9a9a, inset -2px -2px 0 #2a2a2a",
                }}
                title="Use uma bancada para liberar o crafting 3×3"
              >
                {gridSize}×{gridSize} {craftingTableOpen ? "(Bancada)" : "(2×2)"}
              </span>
              <button
                onClick={closeAndReturn}
                className="px-3 py-1 text-[9px] text-white"
                style={{
                  background: "#c0392b",
                  boxShadow: "inset 2px 2px 0 #ef6a5b, inset -2px -2px 0 #6a1a13",
                }}
              >
                ✕ Fechar (E)
              </button>
            </div>
          </div>

          {/* Top row: Armor + Player + Crafting */}
          <div className="mb-4 grid gap-5 rounded-md bg-zinc-800/50 p-4 md:grid-cols-[220px_1fr]">
            <div className="grid grid-cols-[58px_1fr] gap-3">
              <div className="flex flex-col gap-1">
                {armorOrder.map((slot) => (
                  <Slot
                    key={slot}
                    slot={armor[slot]}
                    size={50}
                    onMouseDown={(e) =>
                      performClick(
                        { area: "armor", index: slot },
                        e.button === 2 ? "right" : "left",
                        e.shiftKey,
                      )
                    }
                    onMouseEnter={(e) =>
                      setHover({ loc: { area: "armor", index: slot }, x: e.clientX, y: e.clientY })
                    }
                  />
                ))}
              </div>
              <InventoryPlayerPreview />
              <div className="col-span-2 grid grid-cols-4 gap-1 text-center text-[9px] text-white/40">
                {armorOrder.map((slot) => (
                  <span key={slot}>{armorLabel[slot]}</span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div>
                <div className="mb-2 text-xs uppercase tracking-wider text-white/60">
                  Crafting {gridSize}×{gridSize}
                </div>
                <div
                  className="grid gap-1"
                  style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: gridSize * gridSize }).map((_, i) => {
                    const idx3 = gridSize === 3 ? i : i < 2 ? i : i + 1;
                    const slot = readSlot(
                      useGame.getState(),
                      { area: "craft", index: idx3 },
                      craft,
                    );
                    return (
                      <Slot
                        key={i}
                        slot={slot}
                        onMouseDown={(e) =>
                          performClick(
                            { area: "craft", index: idx3 },
                            e.button === 2 ? "right" : "left",
                            e.shiftKey,
                          )
                        }
                        onMouseEnter={(e) =>
                          setHover({
                            loc: { area: "craft", index: idx3 },
                            x: e.clientX,
                            y: e.clientY,
                          })
                        }
                      />
                    );
                  })}
                </div>
              </div>
              <div className="text-3xl text-white/40">→</div>
              <div>
                <div className="mb-2 text-xs uppercase tracking-wider text-white/60">Resultado</div>
                <Slot
                  slot={recipe ? { id: recipe.result.id, count: recipe.result.count } : null}
                  size={56}
                  highlighted={!!recipe}
                  onMouseDown={(e) =>
                    performClick(
                      { area: "out", index: 0 },
                      e.button === 2 ? "right" : "left",
                      e.shiftKey,
                    )
                  }
                  onMouseEnter={(e) =>
                    setHover({ loc: { area: "out", index: 0 }, x: e.clientX, y: e.clientY })
                  }
                />
                {recipe && <div className="mt-1 text-[10px] text-amber-300">{recipe.name}</div>}
                <div className="mt-1 text-[8px] text-white/40">Shift+clique: max</div>
              </div>
            </div>
          </div>

          {/* Inventory */}
          <div className="mb-3 text-xs uppercase tracking-wider text-white/60">Inventário</div>
          <div className="grid grid-cols-9 gap-1">
            {inventory.map((s, i) => (
              <Slot
                key={i}
                slot={s}
                onMouseDown={(e) => {
                  const loc: Loc = { area: "inv", index: i };
                  if (held && !e.shiftKey) {
                    startDrag(e.button === 2 ? "right" : "left", loc);
                  } else {
                    performClick(loc, e.button === 2 ? "right" : "left", e.shiftKey);
                  }
                }}
                onMouseEnter={(e) => {
                  setHover({ loc: { area: "inv", index: i }, x: e.clientX, y: e.clientY });
                  if (dragRef.current) continueDrag({ area: "inv", index: i });
                }}
              />
            ))}
          </div>

          {/* Hotbar */}
          <div className="mt-4 mb-2 text-xs uppercase tracking-wider text-white/60">Hotbar</div>
          <div className="grid grid-cols-9 gap-1 rounded border border-white/10 bg-black/40 p-1">
            {hotbar.map((id, i) => (
              <Slot
                key={i}
                slot={hotbarCounts[i] > 0 ? { id, count: hotbarCounts[i] } : null}
                onMouseDown={(e) => {
                  const loc: Loc = { area: "hot", index: i };
                  if (held && !e.shiftKey) {
                    startDrag(e.button === 2 ? "right" : "left", loc);
                  } else {
                    performClick(loc, e.button === 2 ? "right" : "left", e.shiftKey);
                  }
                }}
                onMouseEnter={(e) => {
                  setHover({ loc: { area: "hot", index: i }, x: e.clientX, y: e.clientY });
                  if (dragRef.current) continueDrag({ area: "hot", index: i });
                }}
              />
            ))}
          </div>

          <div className="mt-4 text-center text-[8px] text-[#3f3f3f]">
            Esquerdo: pegar/soltar · Direito: dividir/colocar 1 · Shift+clique: mover rápido ·
            Clique fora: dropar
          </div>
        </div>

        {/* Side palette — Creative only, with category tabs */}
        {mode === "creative" && (
          <div
            className="relative w-[300px] p-3"
            style={{
              background: "#c6c6c6",
              boxShadow: "inset 4px 4px 0 #ffffff, inset -4px -4px 0 #555555, 0 0 0 4px #000",
              imageRendering: "pixelated",
            }}
          >
            {/* Tab strip */}
            <div className="mb-2 flex flex-wrap gap-1">
              {tabs.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setTab(t);
                    sfx.click();
                  }}
                  title={TAB_LABELS[t]}
                  className={
                    "flex h-9 w-9 items-center justify-center transition-all " +
                    (tab === t
                      ? "shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#555555] bg-[#a8a8a8]"
                      : "shadow-[inset_2px_2px_0_#dcdcdc,inset_-2px_-2px_0_#7a7a7a] bg-[#bdbdbd] hover:brightness-110")
                  }
                >
                  <BlockIcon id={TAB_ICONS[t]} size={22} />
                </button>
              ))}
            </div>
            {tab === "search" && (
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar item…"
                className="mb-2 w-full px-2 py-1 text-[10px] text-black"
                style={{
                  background: "#ffffff",
                  boxShadow: "inset 2px 2px 0 #888, inset -2px -2px 0 #fff",
                }}
              />
            )}
            <div className="text-[9px] uppercase tracking-wider text-[#3f3f3f] mb-1">
              {TAB_LABELS[tab]} ({paletteBlocks.length})
            </div>
            <div
              className="grid grid-cols-6 gap-1 overflow-y-auto pr-1"
              style={{ maxHeight: "min(70vh, 540px)" }}
            >
              {paletteBlocks.map((id) => (
                <Slot
                  key={id}
                  slot={{ id, count: stackLimit(id) }}
                  size={40}
                  onMouseDown={(e) => {
                    if (e.shiftKey) {
                      useGame.getState().addToInventory(id, stackLimit(id));
                      sfx.click();
                      return;
                    }
                    if (e.button === 2) {
                      setHeld({ id, count: 1 });
                    } else {
                      setHeld({ id, count: stackLimit(id) });
                    }
                    sfx.click();
                  }}
                  onMouseEnter={(e) =>
                    setHover({ loc: { area: "inv", index: -1 }, x: e.clientX, y: e.clientY })
                  }
                />
              ))}
              {paletteBlocks.length === 0 && tab === "search" && (
                <div className="col-span-6 text-center text-[9px] text-[#3f3f3f] py-3">
                  Digite para buscar…
                </div>
              )}
            </div>
            <div className="mt-2 text-[8px] text-[#3f3f3f] leading-relaxed">
              Click: pegar 64 · Right: 1 · Shift: + inventário
            </div>
          </div>
        )}
      </div>

      {/* Tooltip */}
      {hover &&
        !held &&
        (() => {
          const s = useGame.getState();
          const slot = readSlot(s, hover.loc, craft);
          if (!slot) return null;
          const def = BLOCK_DEFS[slot.id];
          if (!def) return null;
          return (
            <div
              className="pointer-events-none fixed z-50 rounded border border-white/30 bg-black/90 px-2 py-1 text-[10px] text-white shadow-lg"
              style={{
                left: hover.x + 14,
                top: hover.y + 14,
                fontFamily: '"Press Start 2P", monospace',
              }}
            >
              <div className="text-amber-300">{def.name}</div>
              {slot.count > 1 && <div className="text-white/60">×{slot.count}</div>}
            </div>
          );
        })()}

      {held && <HeldCursor held={held} />}
    </div>
  );
}

function HeldCursor({ held }: { held: NonNullable<Held> }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);
  return (
    <div className="pointer-events-none fixed z-50" style={{ left: pos.x - 18, top: pos.y - 18 }}>
      <div className="relative">
        <BlockIcon id={held.id} size={36} />
        {held.count > 1 && (
          <span className="absolute bottom-0 right-1 font-mono text-[11px] font-bold text-white drop-shadow-[1px_1px_0_#000]">
            {held.count}
          </span>
        )}
      </div>
    </div>
  );
}
