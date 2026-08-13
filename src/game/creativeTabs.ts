import {
  BLOCK_DEFS,
  BLOCKS,
  isDoor,
  isBed,
  isStair,
  isStairBase,
  isSlab,
  isSlabBase,
  type BlockId,
} from "./blocks";
import { isTool, toolStats } from "./tools";
import { FOOD_RESTORE } from "./blocks";

export type CreativeTab = "build" | "decoration" | "tools" | "combat" | "food" | "misc" | "search";

export const TAB_LABELS: Record<CreativeTab, string> = {
  build: "Construção",
  decoration: "Decoração",
  tools: "Ferramentas",
  combat: "Combate",
  food: "Comida",
  misc: "Diversos",
  search: "Buscar",
};

/** Icon block id used to represent each tab in the tab strip. */
export const TAB_ICONS: Record<CreativeTab, BlockId> = {
  build: BLOCKS.STONE,
  decoration: BLOCKS.FLOWER_RED,
  tools: BLOCKS.IRON_PICKAXE,
  combat: BLOCKS.DIAMOND_SWORD,
  food: BLOCKS.APPLE,
  misc: BLOCKS.STICK,
  search: BLOCKS.GLASS,
};

function tabFor(id: BlockId): CreativeTab | null {
  if (id === BLOCKS.AIR) return null;
  const def = BLOCK_DEFS[id];
  if (!def) return null;

  // Skip placed door variants — we expose only DOOR_BASE
  if (isDoor(id) && id !== BLOCKS.DOOR_BASE) return null;
  // Skip placed bed variants — we expose only BED_BASE
  if (isBed(id) && id !== BLOCKS.BED_BASE) return null;
  // Skip non-base stair facings — keep only one icon per stair material
  if (isStair(id) && !isStairBase(id)) return null;
  // Skip the "top" variant of slabs — keep only the bottom in inventory.
  if (isSlab(id) && !isSlabBase(id)) return null;

  // Food
  if (FOOD_RESTORE[id] !== undefined) return "food";

  // Tools / weapons
  const ts = toolStats(id);
  if (ts) return ts.kind === "sword" ? "combat" : "tools";

  // Flint & Steel — tools tab.
  if (id === BLOCKS.FLINT_AND_STEEL) return "tools";

  // Armor pieces — combat
  if (/Capacete|Peitoral|Calça|Botas/.test(def.name)) return "combat";

  // Sticks / arrows / pearls / misc
  if (id === BLOCKS.STICK || id === BLOCKS.ENDER_PEARL) return "misc";

  // Decoration: flowers, tall grass, dead bush, glass, ice, doors, pumpkin, leaves
  if (def.crossSprite) return "decoration";
  if (
    id === BLOCKS.GLASS ||
    id === BLOCKS.ICE ||
    id === BLOCKS.DOOR_BASE ||
    id === BLOCKS.PUMPKIN ||
    id === BLOCKS.LEAVES ||
    id === BLOCKS.BIRCH_LEAVES ||
    id === BLOCKS.PINE_LEAVES ||
    id === BLOCKS.CRAFTING_TABLE ||
    id === BLOCKS.FURNACE ||
    id === BLOCKS.BED_BASE ||
    id === BLOCKS.CHEST
  )
    return "decoration";

  // Stairs treated as build
  if (def.stairDir !== undefined) return "build";

  // Default: building blocks
  return "build";
}

/** Returns sorted list of block ids for a given tab, optionally filtered by a search term. */
export function blocksForTab(tab: CreativeTab, search = ""): BlockId[] {
  const all = Object.keys(BLOCK_DEFS).map((k) => Number(k) as BlockId);
  const term = search.trim().toLowerCase();
  if (tab === "search") {
    if (!term) return [];
    return all.filter((id) => {
      if (isDoor(id) && id !== BLOCKS.DOOR_BASE) return false;
      if (isBed(id) && id !== BLOCKS.BED_BASE) return false;
      if (isStair(id) && !isStairBase(id)) return false;
      if (isSlab(id) && !isSlabBase(id)) return false;
      const n = BLOCK_DEFS[id]?.name.toLowerCase() ?? "";
      return n.includes(term);
    });
  }
  return all.filter((id) => tabFor(id) === tab);
}
