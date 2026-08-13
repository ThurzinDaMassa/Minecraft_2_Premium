import { BLOCKS, type BlockId } from "./blocks";

export type ToolKind = "sword" | "pickaxe" | "axe" | "shovel";
export type ToolMat = "WOOD" | "STONE" | "IRON" | "GOLD" | "DIAMOND";

export type ToolStats = {
  kind: ToolKind;
  mat: ToolMat;
  /** Damage per hit (sword has the highest values). */
  damage: number;
  /** Multiplier applied to mining time on the matching block class (lower = faster). */
  speed: number;
  /** Mining tier. Pickaxes need >= block tier to drop the block. */
  tier: number;
};

const MAT_INDEX: ToolMat[] = ["WOOD", "STONE", "IRON", "GOLD", "DIAMOND"];
const TIER: Record<ToolMat, number> = { WOOD: 1, STONE: 2, IRON: 3, GOLD: 1, DIAMOND: 4 };
const SPEED: Record<ToolMat, number> = {
  WOOD: 0.55,
  STONE: 0.4,
  IRON: 0.28,
  GOLD: 0.2,
  DIAMOND: 0.18,
};
const SWORD_DMG: Record<ToolMat, number> = { WOOD: 4, STONE: 5, IRON: 6, GOLD: 4, DIAMOND: 7 };
const TOOL_DMG: Record<ToolMat, number> = { WOOD: 2, STONE: 3, IRON: 4, GOLD: 2, DIAMOND: 5 };

export const TOOLS: Record<BlockId, ToolStats> = {};
(["sword", "pickaxe", "axe", "shovel"] as const).forEach((kind) => {
  MAT_INDEX.forEach((mat) => {
    const id = (BLOCKS as Record<string, number>)[`${mat}_${kind.toUpperCase()}`];
    TOOLS[id] = {
      kind,
      mat,
      damage: kind === "sword" ? SWORD_DMG[mat] : TOOL_DMG[mat],
      speed: SPEED[mat],
      tier: TIER[mat],
    };
  });
});

export function toolStats(id: BlockId): ToolStats | null {
  return TOOLS[id] ?? null;
}

export function isTool(id: BlockId): boolean {
  return TOOLS[id] !== undefined;
}

export function isStickOrTool(id: BlockId): boolean {
  return id === BLOCKS.STICK || isTool(id);
}

/** What tool kind is preferred for a given block, plus required tier (0=any). */
export function blockToolReq(id: BlockId): { kind: ToolKind | null; tier: number } {
  switch (id) {
    case BLOCKS.STONE:
    case BLOCKS.COBBLE:
    case BLOCKS.STONE_SMOOTH:
    case BLOCKS.STONE_CRACKED:
    case BLOCKS.SANDSTONE:
    case BLOCKS.BRICK:
    case BLOCKS.COAL:
      return { kind: "pickaxe", tier: 1 };
    case BLOCKS.IRON:
    case BLOCKS.GOLD:
      return { kind: "pickaxe", tier: 2 };
    case BLOCKS.DIAMOND:
      return { kind: "pickaxe", tier: 3 };
    case BLOCKS.WOOD:
    case BLOCKS.PLANKS:
    case BLOCKS.BIRCH_LOG:
    case BLOCKS.BIRCH_PLANKS:
    case BLOCKS.PINE_LOG:
    case BLOCKS.PINE_PLANKS:
    case BLOCKS.CRAFTING_TABLE:
    case BLOCKS.PUMPKIN:
      return { kind: "axe", tier: 0 };
    case BLOCKS.DIRT:
    case BLOCKS.GRASS:
    case BLOCKS.SAND:
    case BLOCKS.RED_SAND:
    case BLOCKS.SNOW:
    case BLOCKS.ICE:
      return { kind: "shovel", tier: 0 };
    default:
      return { kind: null, tier: 0 };
  }
}

/** Returns mining-time multiplier for a held tool against a target block id.
 * Result is also a "drops" boolean (false = no drop because tier too low). */
export function miningFactor(blockId: BlockId, heldId: BlockId): { mult: number; drops: boolean } {
  const req = blockToolReq(blockId);
  const t = toolStats(heldId);
  if (!t) return { mult: 1, drops: req.tier === 0 };
  // Sword is slow on blocks but doesn't speed mining; only matching kind speeds it up.
  if (req.kind && t.kind === req.kind) {
    const drops = t.tier >= req.tier;
    return { mult: t.speed, drops };
  }
  // Wrong tool kind: normal speed, drops only if no tier requirement.
  return { mult: 1, drops: req.tier === 0 };
}
