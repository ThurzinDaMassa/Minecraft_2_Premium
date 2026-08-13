import { create } from "zustand";
import { BLOCKS, HOTBAR_BLOCKS, type BlockId } from "./blocks";
import { BLOCK_DEFS } from "./blocks";
import {
  DEFAULT_STYLE as DEFAULT_CHAR_STYLE,
  type CharacterStyle as CharacterStyleFull,
} from "./character";
import { sfx } from "./sounds";

export type GameMode = "survival" | "creative";
export type InvSlot = { id: BlockId; count: number } | null;
export type ArmorSlot = "helmet" | "chest" | "legs" | "boots";
export const INV_SIZE = 27;
export const HOTBAR_SIZE = 9;
export const STACK_MAX = 64;

export function stackLimit(id: BlockId): number {
  const def = BLOCK_DEFS[id];
  if (!def) return STACK_MAX;
  // Ender pearls stack to 16
  if (id === BLOCKS.ENDER_PEARL) return 16;
  // Armor & tools are not stackable
  if (/Capacete|Peitoral|Calça|Botas|Espada|Picareta|Machado|Pá/.test(def.name)) return 1;
  return STACK_MAX;
}

// Armor points per (material, slot). Total max = 20.
const ARMOR_POINTS: Record<string, { helmet: number; chest: number; legs: number; boots: number }> =
  {
    IRON: { helmet: 2, chest: 6, legs: 5, boots: 2 },
    GOLD: { helmet: 2, chest: 5, legs: 3, boots: 1 },
    DIAMOND: { helmet: 3, chest: 8, legs: 6, boots: 3 },
  };

function pieceMaterial(id: BlockId): "IRON" | "GOLD" | "DIAMOND" | null {
  // ids: 30-33 iron, 34-37 gold, 38-41 diamond
  if (id >= 30 && id <= 33) return "IRON";
  if (id >= 34 && id <= 37) return "GOLD";
  if (id >= 38 && id <= 41) return "DIAMOND";
  return null;
}

export function armorPointsFor(armor: Record<ArmorSlot, InvSlot>): number {
  let total = 0;
  (Object.keys(armor) as ArmorSlot[]).forEach((slot) => {
    const it = armor[slot];
    if (!it) return;
    const mat = pieceMaterial(it.id);
    if (!mat) return;
    total += ARMOR_POINTS[mat][slot];
  });
  return Math.min(20, total);
}

export type CharacterStyle = CharacterStyleFull;
export const DEFAULT_STYLE: CharacterStyle = { ...DEFAULT_CHAR_STYLE };

// Load any previously-saved character appearance from localStorage so the
// player's customization survives reloads and world switches.
function loadSavedStyle(): CharacterStyle {
  try {
    const raw =
      typeof localStorage !== "undefined" ? localStorage.getItem("mc.character.v2") : null;
    if (!raw) return { ...DEFAULT_STYLE };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_STYLE, ...parsed };
  } catch {
    return { ...DEFAULT_STYLE };
  }
}
function persistStyle(s: CharacterStyle) {
  try {
    localStorage.setItem("mc.character.v2", JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

function emptyInv(): InvSlot[] {
  return new Array(INV_SIZE).fill(null);
}

type GameState = {
  started: boolean;
  paused: boolean;
  inventoryOpen: boolean;
  craftingTableOpen: boolean;
  mode: GameMode;
  seed: number;
  worldId: string | null;
  worldName: string | null;
  multiplayerCode: string | null;
  hotbar: BlockId[];
  hotbarCounts: number[];
  inventory: InvSlot[];
  armor: Record<ArmorSlot, InvSlot>;
  selected: number;
  health: number;
  hunger: number;
  lastHungerTick: number;
  fps: number;
  swingAt: number;
  furnaceOpen: { x: number; y: number; z: number } | null;
  chestOpen: { x: number; y: number; z: number } | null;
  playerPos: [number, number, number];
  inWater: boolean;
  worldTime: number; // 0..1, 0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight
  lookTarget: { x: number; y: number; z: number; nx: number; ny: number; nz: number } | null;
  breaking: { x: number; y: number; z: number; progress: number } | null;
  lastDamageAt: number;
  dead: boolean;
  eating: { id: BlockId; startedAt: number } | null;
  respawnRequest: number;
  characterStyle: CharacterStyle;
  flying: boolean;
  xp: number; // total XP points (resets to 0 on death)
  xpLevel: number; // derived integer level
  toggleFly: () => void;
  setFlying: (v: boolean) => void;
  setCharacterStyle: (s: Partial<CharacterStyle>) => void;
  setStarted: (v: boolean) => void;
  setPaused: (v: boolean) => void;
  setInventoryOpen: (v: boolean) => void;
  setCraftingTableOpen: (v: boolean) => void;
  setMode: (m: GameMode) => void;
  setSeed: (s: number) => void;
  setWorldId: (id: string | null, name?: string | null) => void;
  setMultiplayerCode: (c: string | null) => void;
  setSelected: (i: number) => void;
  setFps: (v: number) => void;
  triggerSwing: () => void;
  setFurnaceOpen: (p: { x: number; y: number; z: number } | null) => void;
  setChestOpen: (p: { x: number; y: number; z: number } | null) => void;
  setPlayerPos: (p: [number, number, number]) => void;
  setInWater: (v: boolean) => void;
  setWorldTime: (t: number) => void;
  advanceWorldTime: (dt: number) => void;
  setLookTarget: (t: GameState["lookTarget"]) => void;
  setBreaking: (b: GameState["breaking"]) => void;
  damage: (n: number) => void;
  heal: (n: number) => void;
  setHunger: (n: number) => void;
  setHealth: (n: number) => void;
  startEat: (id: BlockId) => void;
  cancelEat: () => void;
  addXp: (n: number) => void;
  requestRespawn: () => void;
  setDead: (v: boolean) => void;
  tickSurvival: (moving: boolean, inWater: boolean) => void;
  addToInventory: (id: BlockId, count?: number) => boolean;
  takeFromHotbar: (slot: number, count?: number) => boolean;
  resetInventory: (opts?: { empty?: boolean }) => void;
  setHotbarSlot: (slot: number, id: BlockId, count: number) => void;
  setArmorSlot: (slot: ArmorSlot, item: InvSlot) => void;
  swapInventory: (
    from: { area: "inv" | "hot"; index: number },
    to: { area: "inv" | "hot"; index: number },
  ) => void;
};

export const useGame = create<GameState>((set, get) => ({
  started: false,
  paused: false,
  inventoryOpen: false,
  craftingTableOpen: false,
  mode: "creative",
  seed: 42,
  worldId: null,
  worldName: null,
  multiplayerCode: null,
  hotbar: HOTBAR_BLOCKS.slice(0, HOTBAR_SIZE),
  hotbarCounts: new Array(HOTBAR_SIZE).fill(64),
  inventory: emptyInv(),
  armor: { helmet: null, chest: null, legs: null, boots: null },
  selected: 0,
  health: 20,
  hunger: 20,
  lastHungerTick: performance.now(),
  fps: 0,
  swingAt: 0,
  furnaceOpen: null,
  chestOpen: null,
  playerPos: [0, 0, 0],
  inWater: false,
  worldTime: 0.25,
  lookTarget: null,
  breaking: null,
  lastDamageAt: 0,
  dead: false,
  eating: null,
  respawnRequest: 0,
  characterStyle: loadSavedStyle(),
  flying: false,
  xp: 0,
  xpLevel: 0,
  toggleFly: () => set((s) => ({ flying: s.mode === "creative" ? !s.flying : false })),
  setFlying: (v) => set((s) => ({ flying: s.mode === "creative" ? v : false })),
  setCharacterStyle: (s) =>
    set((st) => {
      const next = { ...st.characterStyle, ...s };
      persistStyle(next);
      return { characterStyle: next };
    }),
  setStarted: (v) => set(v ? { started: v, worldTime: 0.25 } : { started: v }),
  setPaused: (v) => set({ paused: v }),
  setInventoryOpen: (v) => {
    const prev = get().inventoryOpen;
    set({ inventoryOpen: v, paused: v, craftingTableOpen: v ? get().craftingTableOpen : false });
    if (prev !== v) {
      try {
        if (v) sfx.open();
        else sfx.close();
      } catch {
        /* noop */
      }
    }
  },
  setCraftingTableOpen: (v) => set({ craftingTableOpen: v }),
  setMode: (m) => set({ mode: m }),
  setSeed: (s) => set({ seed: s }),
  setWorldId: (id, name = null) => set({ worldId: id, worldName: name }),
  setMultiplayerCode: (c) => set({ multiplayerCode: c }),
  setSelected: (i) => set({ selected: Math.max(0, Math.min(8, i)) }),
  setFps: (v) => set({ fps: v }),
  triggerSwing: () => set({ swingAt: performance.now() }),
  setFurnaceOpen: (p) => {
    const prev = get().furnaceOpen;
    set({ furnaceOpen: p, paused: !!p });
    if (!!prev !== !!p) {
      try {
        if (p) sfx.open();
        else sfx.close();
      } catch {
        /* noop */
      }
    }
  },
  setChestOpen: (p) => {
    const prev = get().chestOpen;
    set({ chestOpen: p, paused: !!p });
    if (!!prev !== !!p) {
      try {
        if (p) sfx.open();
        else sfx.close();
      } catch {
        /* noop */
      }
    }
  },
  setPlayerPos: (p) => set({ playerPos: p }),
  setWorldTime: (t) => set({ worldTime: ((t % 1) + 1) % 1 }),
  advanceWorldTime: (dt) => set((s) => ({ worldTime: (((s.worldTime + dt) % 1) + 1) % 1 })),
  setInWater: (v) => set({ inWater: v }),
  setLookTarget: (t) => set({ lookTarget: t }),
  setBreaking: (b) => set({ breaking: b }),
  damage: (n) =>
    set((s) => {
      if (s.dead) return {} as never;
      if (s.mode === "creative") return {} as never;
      // Armor reduces incoming damage by 4% per point, capped at 80%.
      const ap = armorPointsFor(s.armor);
      const reduction = Math.min(0.8, ap * 0.04);
      let dmg = Math.max(0, n) * (1 - reduction);
      if (n > 0) dmg = Math.max(dmg, 1); // always at least 1 if hit
      const h = Math.max(0, s.health - dmg);
      if (h <= 0 && !s.dead) {
        try {
          sfx.death();
        } catch {
          /* noop */
        }
      } else {
        try {
          sfx.hurt();
        } catch {
          /* noop */
        }
      }
      return { health: h, lastDamageAt: performance.now(), dead: h <= 0 ? true : s.dead };
    }),
  heal: (n) => set((s) => ({ health: Math.min(20, s.health + n) })),
  setHunger: (n) => set({ hunger: Math.max(0, Math.min(20, n)) }),
  setHealth: (n) => set({ health: Math.max(0, Math.min(20, n)) }),
  startEat: (id) => set({ eating: { id, startedAt: performance.now() } }),
  cancelEat: () => set({ eating: null }),
  addXp: (n) =>
    set((s) => {
      if (n <= 0) return {} as never;
      const xp = s.xp + n;
      // Simple curve: 10 XP per level for the first 10 levels, then +5 per level after.
      let level = 0,
        remaining = xp;
      while (true) {
        const need = level < 10 ? 10 : 10 + (level - 9) * 5;
        if (remaining < need) break;
        remaining -= need;
        level += 1;
      }
      if (level > s.xpLevel) {
        try {
          sfx.pickup();
        } catch {
          /* noop */
        }
      }
      return { xp, xpLevel: level };
    }),
  requestRespawn: () => {
    try {
      sfx.pickup();
    } catch {
      /* noop */
    }
    set({
      respawnRequest: performance.now(),
      dead: false,
      health: 20,
      hunger: Math.max(14, 14),
      xp: 0,
      xpLevel: 0,
    });
  },
  setDead: (v) => set({ dead: v }),
  tickSurvival: (moving, inWater) => {
    const s = get();
    if (s.mode !== "survival" || s.dead) return;
    const now = performance.now();
    const drainMs = inWater ? 4500 : moving ? 8000 : 14000;
    if (now - s.lastHungerTick < drainMs) return;
    const hunger = Math.max(0, s.hunger - 1);
    const next: Partial<GameState> = { hunger, lastHungerTick: now };
    if (hunger <= 0) next.health = Math.max(0, s.health - 1);
    else if (hunger >= 18 && s.health < 20) next.health = Math.min(20, s.health + 1);
    set(next);
  },
  addToInventory: (id, count = 1) => {
    if (id === BLOCKS.AIR) return false;
    if (count <= 0) return false;
    const s = get();
    const max = stackLimit(id);
    const hb = [...s.hotbarCounts];
    const hotbar = [...s.hotbar];
    let remaining = count;
    for (let i = 0; i < hotbar.length; i++) {
      if (hotbar[i] === id && hb[i] < max) {
        const can = Math.min(max - hb[i], remaining);
        hb[i] += can;
        remaining -= can;
        if (remaining <= 0) {
          set({ hotbarCounts: hb });
          return true;
        }
      }
    }
    const inv = s.inventory.map((x) => (x ? { ...x } : null));
    for (let i = 0; i < inv.length; i++) {
      const slot = inv[i];
      if (slot && slot.id === id && slot.count < max) {
        const can = Math.min(max - slot.count, remaining);
        slot.count += can;
        remaining -= can;
        if (remaining <= 0) {
          set({ inventory: inv, hotbarCounts: hb });
          return true;
        }
      }
    }
    for (let i = 0; i < inv.length; i++) {
      if (!inv[i]) {
        const can = Math.min(max, remaining);
        inv[i] = { id, count: can };
        remaining -= can;
        if (remaining <= 0) {
          set({ inventory: inv, hotbarCounts: hb });
          return true;
        }
      }
    }
    for (let i = 0; i < hotbar.length; i++) {
      if (hb[i] === 0) {
        const can = Math.min(max, remaining);
        hotbar[i] = id;
        hb[i] = can;
        remaining -= can;
        if (remaining <= 0) {
          set({ hotbar, hotbarCounts: hb, inventory: inv });
          return true;
        }
      }
    }
    set({ hotbar, hotbarCounts: hb, inventory: inv });
    return false;
  },
  takeFromHotbar: (slot, count = 1) => {
    const s = get();
    if (s.mode === "creative") return true;
    const hb = [...s.hotbarCounts];
    if (hb[slot] >= count) {
      hb[slot] -= count;
      set({ hotbarCounts: hb });
      return true;
    }
    return false;
  },
  resetInventory: (opts) =>
    set({
      inventory: emptyInv(),
      armor: { helmet: null, chest: null, legs: null, boots: null },
      health: 20,
      hunger: 20,
      lastHungerTick: performance.now(),
      hotbar: HOTBAR_BLOCKS.slice(0, HOTBAR_SIZE),
      hotbarCounts: new Array(HOTBAR_SIZE).fill(opts?.empty ? 0 : 64),
    }),
  setHotbarSlot: (slot, id, count) =>
    set((s) => {
      const hotbar = [...s.hotbar];
      const hb = [...s.hotbarCounts];
      hotbar[slot] = id;
      hb[slot] = count;
      return { hotbar, hotbarCounts: hb };
    }),
  setArmorSlot: (slot, item) => set((s) => ({ armor: { ...s.armor, [slot]: item } })),
  swapInventory: (from, to) => {
    const s = get();
    const getSlot = (a: "inv" | "hot", i: number): InvSlot => {
      if (a === "inv") return s.inventory[i] ? { ...s.inventory[i]! } : null;
      const id = s.hotbar[i];
      const c = s.hotbarCounts[i];
      return c > 0 ? { id, count: c } : null;
    };
    const A = getSlot(from.area, from.index);
    const B = getSlot(to.area, to.index);
    const inv = s.inventory.map((x) => (x ? { ...x } : null));
    const hotbar = [...s.hotbar];
    const hb = [...s.hotbarCounts];
    const setSlot = (a: "inv" | "hot", i: number, val: InvSlot) => {
      if (a === "inv") {
        inv[i] = val;
        return;
      }
      hotbar[i] = val ? val.id : BLOCKS.GRASS;
      hb[i] = val ? val.count : 0;
    };
    setSlot(from.area, from.index, B);
    setSlot(to.area, to.index, A);
    set({ inventory: inv, hotbar, hotbarCounts: hb });
  },
}));

export { BLOCKS };
