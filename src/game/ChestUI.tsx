import { useEffect, useState } from "react";
import { BLOCKS, type BlockId } from "./blocks";
import { useGame, type InvSlot, stackLimit } from "./store";
import { BlockIcon } from "./BlockIcon";
import { CHEST_SLOTS, getChest, setChest, subscribeContainers, type ChestSlot } from "./containers";

type Held = InvSlot;

function Slot({
  slot,
  onMouseDown,
  size = 44,
}: {
  slot: InvSlot;
  onMouseDown?: (e: React.MouseEvent) => void;
  size?: number;
}) {
  return (
    <button
      onMouseDown={onMouseDown}
      onContextMenu={(e) => e.preventDefault()}
      className="relative flex items-center justify-center bg-[#8b8b8b] shadow-[inset_2px_2px_0_#3f3f46,inset_-2px_-2px_0_#18181b] hover:brightness-125"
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

type Area = "chest" | "inv" | "hot";
type Loc = { area: Area; index: number };

function readSlot(loc: Loc, chestSlots: ChestSlot[]): InvSlot {
  const s = useGame.getState();
  if (loc.area === "chest") return chestSlots[loc.index] ?? null;
  if (loc.area === "inv") return s.inventory[loc.index] ?? null;
  return s.hotbarCounts[loc.index] > 0
    ? { id: s.hotbar[loc.index], count: s.hotbarCounts[loc.index] }
    : null;
}

function writeSlot(loc: Loc, val: InvSlot, chestSlots: ChestSlot[]): { chest: ChestSlot[] } {
  if (loc.area === "chest") {
    const next = chestSlots.slice();
    next[loc.index] = val ? { ...val } : null;
    return { chest: next };
  }
  const s = useGame.getState();
  if (loc.area === "inv") {
    const inv = s.inventory.slice();
    inv[loc.index] = val ? { ...val } : null;
    useGame.setState({ inventory: inv });
  } else {
    const hb = s.hotbar.slice();
    const hc = s.hotbarCounts.slice();
    hb[loc.index] = val ? val.id : s.hotbar[loc.index] || BLOCKS.GRASS;
    hc[loc.index] = val ? val.count : 0;
    useGame.setState({ hotbar: hb, hotbarCounts: hc });
  }
  return { chest: chestSlots };
}

/** Try to merge `from` into `to` (same id). Returns leftover. */
function mergeInto(to: InvSlot, from: NonNullable<InvSlot>): { to: InvSlot; rest: InvSlot } {
  const max = stackLimit(from.id);
  if (!to) return { to: { ...from }, rest: null };
  if (to.id !== from.id) return { to, rest: from };
  const space = max - to.count;
  if (space <= 0) return { to, rest: from };
  const moved = Math.min(space, from.count);
  return {
    to: { id: to.id, count: to.count + moved },
    rest: from.count - moved > 0 ? { id: from.id, count: from.count - moved } : null,
  };
}

/** Shift-move a slot to a list of target areas. Returns leftover. */
function shiftTransfer(
  src: NonNullable<InvSlot>,
  targets: Loc[],
  chestSlots: ChestSlot[],
): { rest: InvSlot; chest: ChestSlot[] } {
  let remaining: InvSlot = { ...src };
  let chest = chestSlots;
  // First pass: stack onto matching ids
  for (const t of targets) {
    if (!remaining) break;
    const cur = readSlot(t, chest);
    if (!cur || cur.id !== remaining.id) continue;
    const { to, rest } = mergeInto(cur, remaining);
    ({ chest } = writeSlot(t, to, chest));
    remaining = rest;
  }
  // Second pass: empty slots
  for (const t of targets) {
    if (!remaining) break;
    const cur = readSlot(t, chest);
    if (cur) continue;
    ({ chest } = writeSlot(t, remaining, chest));
    remaining = null;
  }
  return { rest: remaining, chest };
}

export function ChestUI() {
  const open = useGame((s) => s.chestOpen);
  const [held, setHeld] = useState<Held>(null);
  const [, setTick] = useState(0);
  useEffect(() => subscribeContainers(() => setTick((t) => t + 1)), []);

  // Sync chest state lookup
  if (!open) return null;
  const { x, y, z } = open;
  const state = getChest(x, y, z);
  const chestSlots = state.slots;

  const flushChest = (next: ChestSlot[]) => {
    if (next === chestSlots) return;
    setChest(x, y, z, next);
  };

  const handleClick = (loc: Loc, shift: boolean, right: boolean) => {
    const s = useGame.getState();
    const cur = readSlot(loc, chestSlots);

    // Shift-click: move stack between chest and player
    if (shift && cur) {
      const targets: Loc[] = [];
      if (loc.area === "chest") {
        for (let i = 0; i < 9; i++) targets.push({ area: "hot", index: i });
        for (let i = 0; i < s.inventory.length; i++) targets.push({ area: "inv", index: i });
      } else {
        for (let i = 0; i < CHEST_SLOTS; i++) targets.push({ area: "chest", index: i });
      }
      const { rest, chest } = shiftTransfer(cur, targets, chestSlots);
      const { chest: c2 } = writeSlot(loc, rest, chest);
      flushChest(c2);
      return;
    }

    // Right-click: pick up half / place one
    if (right) {
      if (held) {
        // place one
        if (!cur) {
          const one = { id: held.id, count: 1 };
          const next = { id: held.id, count: held.count - 1 };
          const { chest } = writeSlot(loc, one, chestSlots);
          flushChest(chest);
          setHeld(next.count > 0 ? next : null);
        } else if (cur.id === held.id && cur.count < stackLimit(cur.id)) {
          const merged = { id: cur.id, count: cur.count + 1 };
          const next = { id: held.id, count: held.count - 1 };
          const { chest } = writeSlot(loc, merged, chestSlots);
          flushChest(chest);
          setHeld(next.count > 0 ? next : null);
        }
      } else if (cur) {
        // pick up half
        const half = Math.ceil(cur.count / 2);
        const left = cur.count - half;
        const { chest } = writeSlot(loc, left > 0 ? { id: cur.id, count: left } : null, chestSlots);
        flushChest(chest);
        setHeld({ id: cur.id, count: half });
      }
      return;
    }

    // Left-click: pick up / drop / swap / stack
    if (!held) {
      if (cur) {
        const { chest } = writeSlot(loc, null, chestSlots);
        flushChest(chest);
        setHeld(cur);
      }
    } else {
      if (!cur) {
        const { chest } = writeSlot(loc, held, chestSlots);
        flushChest(chest);
        setHeld(null);
      } else if (cur.id === held.id) {
        const { to, rest } = mergeInto(cur, held);
        const { chest } = writeSlot(loc, to, chestSlots);
        flushChest(chest);
        setHeld(rest);
      } else {
        // swap
        const { chest } = writeSlot(loc, held, chestSlots);
        flushChest(chest);
        setHeld(cur);
      }
    }
  };

  const close = () => {
    // Drop held back into player inventory if possible
    if (held) {
      const targets: Loc[] = [];
      for (let i = 0; i < 9; i++) targets.push({ area: "hot", index: i });
      for (let i = 0; i < useGame.getState().inventory.length; i++)
        targets.push({ area: "inv", index: i });
      const { chest } = (() => {
        const { rest, chest } = shiftTransfer(held, targets, chestSlots);
        if (rest) {
          // last resort: try chest
          const ct: Loc[] = [];
          for (let i = 0; i < CHEST_SLOTS; i++) ct.push({ area: "chest", index: i });
          const r2 = shiftTransfer(rest, ct, chest);
          return { chest: r2.chest };
        }
        return { chest };
      })();
      flushChest(chest);
      setHeld(null);
    }
    useGame.getState().setChestOpen(null);
  };

  const inv = useGame.getState().inventory;
  const hotbar = useGame.getState().hotbar;
  const hbCounts = useGame.getState().hotbarCounts;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="rounded border-2 border-zinc-900 bg-[#c6c6c6] p-4 shadow-[8px_8px_0_#000]">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-mono text-sm font-bold text-zinc-900">Baú</h3>
          <button
            onClick={close}
            className="rounded bg-red-700 px-2 py-1 font-mono text-xs text-white hover:bg-red-600"
          >
            ✕
          </button>
        </div>
        {/* Chest 3x9 */}
        <div className="grid grid-cols-9 gap-1 border-2 border-zinc-700 bg-[#8b8b8b] p-2">
          {chestSlots.map((s, i) => (
            <Slot
              key={i}
              slot={s}
              onMouseDown={(e) =>
                handleClick({ area: "chest", index: i }, e.shiftKey, e.button === 2)
              }
            />
          ))}
        </div>
        <div className="mt-3 h-2" />
        {/* Player inventory 3x9 */}
        <div className="grid grid-cols-9 gap-1 border-2 border-zinc-700 bg-[#8b8b8b] p-2">
          {inv.map((s, i) => (
            <Slot
              key={i}
              slot={s}
              onMouseDown={(e) =>
                handleClick({ area: "inv", index: i }, e.shiftKey, e.button === 2)
              }
            />
          ))}
        </div>
        <div className="mt-2" />
        {/* Hotbar */}
        <div className="grid grid-cols-9 gap-1 border-2 border-amber-700 bg-[#8b8b8b] p-2">
          {hotbar.slice(0, 9).map((id, i) => (
            <Slot
              key={i}
              slot={hbCounts[i] > 0 ? { id: id as BlockId, count: hbCounts[i] } : null}
              onMouseDown={(e) =>
                handleClick({ area: "hot", index: i }, e.shiftKey, e.button === 2)
              }
            />
          ))}
        </div>
        <p className="mt-3 text-center font-mono text-[10px] text-zinc-700">
          Clique: pegar/soltar · Botão direito: dividir · Shift+clique: mover
        </p>
      </div>
      {/* Held item follows cursor */}
      {held && <HeldCursor held={held} />}
    </div>
  );
}

function HeldCursor({ held }: { held: NonNullable<InvSlot> }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const move = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);
  return (
    <div
      className="pointer-events-none fixed z-50"
      style={{ left: pos.x - 18, top: pos.y - 18, imageRendering: "pixelated" }}
    >
      <div className="relative">
        <BlockIcon id={held.id} size={36} />
        {held.count > 1 && (
          <span className="absolute bottom-0 right-0 font-mono text-[12px] font-bold text-white drop-shadow-[2px_2px_0_#000]">
            {held.count}
          </span>
        )}
      </div>
    </div>
  );
}
