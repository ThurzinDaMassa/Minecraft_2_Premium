import { BLOCKS, type BlockId } from "./blocks";

// Recipe = NxN grid (square). 0/AIR = empty. Result has count.
export type Recipe = {
  size: 1 | 2 | 3;
  pattern: BlockId[]; // length size*size
  result: { id: BlockId; count: number };
  name: string;
  exact?: boolean;
};

const A = BLOCKS.AIR;

export const RECIPES: Recipe[] = [
  { name: "Tábuas (4)", size: 1, pattern: [BLOCKS.WOOD], result: { id: BLOCKS.PLANKS, count: 4 } },
  {
    name: "Bancada",
    size: 2,
    pattern: [BLOCKS.PLANKS, BLOCKS.PLANKS, BLOCKS.PLANKS, BLOCKS.PLANKS],
    result: { id: BLOCKS.CRAFTING_TABLE, count: 1 },
  },
  {
    name: "Fornalha",
    size: 3,
    pattern: [
      BLOCKS.COBBLE,
      BLOCKS.COBBLE,
      BLOCKS.COBBLE,
      BLOCKS.COBBLE,
      BLOCKS.AIR,
      BLOCKS.COBBLE,
      BLOCKS.COBBLE,
      BLOCKS.COBBLE,
      BLOCKS.COBBLE,
    ],
    result: { id: BLOCKS.FURNACE, count: 1 },
  },
  {
    name: "Tijolo (4)",
    size: 2,
    pattern: [BLOCKS.DIRT, BLOCKS.DIRT, BLOCKS.DIRT, BLOCKS.DIRT],
    result: { id: BLOCKS.BRICK, count: 4 },
  },
  {
    name: "Vidro (4)",
    size: 2,
    pattern: [BLOCKS.SAND, BLOCKS.SAND, BLOCKS.SAND, BLOCKS.SAND],
    result: { id: BLOCKS.GLASS, count: 4 },
  },
  {
    name: "Pedregulho fundido → Pedra (4)",
    size: 2,
    pattern: [BLOCKS.COBBLE, BLOCKS.COBBLE, BLOCKS.COBBLE, BLOCKS.COBBLE],
    result: { id: BLOCKS.STONE, count: 4 },
  },
  // Stairs — classic Minecraft staircase pattern (6 in a 3x3 staircase shape → 4 stairs)
  {
    name: "Escada de Tábuas (4)",
    size: 3,
    exact: true,
    pattern: [
      BLOCKS.PLANKS,
      A,
      A,
      BLOCKS.PLANKS,
      BLOCKS.PLANKS,
      A,
      BLOCKS.PLANKS,
      BLOCKS.PLANKS,
      BLOCKS.PLANKS,
    ],
    result: { id: BLOCKS.OAK_STAIRS_0, count: 4 },
  },
  {
    name: "Escada de Pedregulho (4)",
    size: 3,
    exact: true,
    pattern: [
      BLOCKS.COBBLE,
      A,
      A,
      BLOCKS.COBBLE,
      BLOCKS.COBBLE,
      A,
      BLOCKS.COBBLE,
      BLOCKS.COBBLE,
      BLOCKS.COBBLE,
    ],
    result: { id: BLOCKS.COBBLE_STAIRS_0, count: 4 },
  },
  {
    name: "Escada de Pedra (4)",
    size: 3,
    exact: true,
    pattern: [
      BLOCKS.STONE,
      A,
      A,
      BLOCKS.STONE,
      BLOCKS.STONE,
      A,
      BLOCKS.STONE,
      BLOCKS.STONE,
      BLOCKS.STONE,
    ],
    result: { id: BLOCKS.STONE_STAIRS_0, count: 4 },
  },
  {
    name: "Escada de Tijolo (4)",
    size: 3,
    exact: true,
    pattern: [
      BLOCKS.BRICK,
      A,
      A,
      BLOCKS.BRICK,
      BLOCKS.BRICK,
      A,
      BLOCKS.BRICK,
      BLOCKS.BRICK,
      BLOCKS.BRICK,
    ],
    result: { id: BLOCKS.BRICK_STAIRS_0, count: 4 },
  },
  // 3x3 only
  {
    name: "Bloco de Carvão",
    size: 3,
    pattern: [
      BLOCKS.COAL,
      BLOCKS.COAL,
      BLOCKS.COAL,
      BLOCKS.COAL,
      BLOCKS.COAL,
      BLOCKS.COAL,
      BLOCKS.COAL,
      BLOCKS.COAL,
      BLOCKS.COAL,
    ],
    result: { id: BLOCKS.BEDROCK, count: 1 },
  }, // placeholder result block
  {
    name: "Bloco de Ferro",
    size: 3,
    pattern: [
      BLOCKS.IRON,
      BLOCKS.IRON,
      BLOCKS.IRON,
      BLOCKS.IRON,
      BLOCKS.IRON,
      BLOCKS.IRON,
      BLOCKS.IRON,
      BLOCKS.IRON,
      BLOCKS.IRON,
    ],
    result: { id: BLOCKS.IRON, count: 9 },
  },
  ...armorRecipes(
    BLOCKS.IRON,
    "Ferro",
    BLOCKS.IRON_HELMET,
    BLOCKS.IRON_CHEST,
    BLOCKS.IRON_LEGS,
    BLOCKS.IRON_BOOTS,
  ),
  ...armorRecipes(
    BLOCKS.GOLD,
    "Ouro",
    BLOCKS.GOLD_HELMET,
    BLOCKS.GOLD_CHEST,
    BLOCKS.GOLD_LEGS,
    BLOCKS.GOLD_BOOTS,
  ),
  ...armorRecipes(
    BLOCKS.DIAMOND,
    "Diamante",
    BLOCKS.DIAMOND_HELMET,
    BLOCKS.DIAMOND_CHEST,
    BLOCKS.DIAMOND_LEGS,
    BLOCKS.DIAMOND_BOOTS,
  ),
  // Sticks: 2 planks stacked vertically → 4 sticks
  {
    name: "Varas (4)",
    size: 2,
    exact: true,
    pattern: [BLOCKS.PLANKS, A, BLOCKS.PLANKS, A],
    result: { id: BLOCKS.STICK, count: 4 },
  },
  // Tool sets per material (planks counts as WOOD for crafting)
  ...toolRecipes(
    BLOCKS.PLANKS,
    "Madeira",
    BLOCKS.WOOD_SWORD,
    BLOCKS.WOOD_PICKAXE,
    BLOCKS.WOOD_AXE,
    BLOCKS.WOOD_SHOVEL,
  ),
  ...toolRecipes(
    BLOCKS.COBBLE,
    "Pedra",
    BLOCKS.STONE_SWORD,
    BLOCKS.STONE_PICKAXE,
    BLOCKS.STONE_AXE,
    BLOCKS.STONE_SHOVEL,
  ),
  ...toolRecipes(
    BLOCKS.IRON,
    "Ferro",
    BLOCKS.IRON_SWORD,
    BLOCKS.IRON_PICKAXE,
    BLOCKS.IRON_AXE,
    BLOCKS.IRON_SHOVEL,
  ),
  ...toolRecipes(
    BLOCKS.GOLD,
    "Ouro",
    BLOCKS.GOLD_SWORD,
    BLOCKS.GOLD_PICKAXE,
    BLOCKS.GOLD_AXE,
    BLOCKS.GOLD_SHOVEL,
  ),
  ...toolRecipes(
    BLOCKS.DIAMOND,
    "Diamante",
    BLOCKS.DIAMOND_SWORD,
    BLOCKS.DIAMOND_PICKAXE,
    BLOCKS.DIAMOND_AXE,
    BLOCKS.DIAMOND_SHOVEL,
  ),
];

function toolRecipes(
  mat: BlockId,
  name: string,
  sword: BlockId,
  pickaxe: BlockId,
  axe: BlockId,
  shovel: BlockId,
): Recipe[] {
  const S = BLOCKS.STICK;
  return [
    // Sword: mat / mat / stick (vertical column, centered)
    {
      name: `Espada de ${name}`,
      size: 3,
      exact: true,
      pattern: [A, mat, A, A, mat, A, A, S, A],
      result: { id: sword, count: 1 },
    },
    // Pickaxe: 3 mat top, 2 sticks middle/bottom centered
    {
      name: `Picareta de ${name}`,
      size: 3,
      exact: true,
      pattern: [mat, mat, mat, A, S, A, A, S, A],
      result: { id: pickaxe, count: 1 },
    },
    // Axe: L-shape (left side)
    {
      name: `Machado de ${name}`,
      size: 3,
      exact: true,
      pattern: [mat, mat, A, mat, S, A, A, S, A],
      result: { id: axe, count: 1 },
    },
    // Shovel: single mat on top + 2 sticks
    {
      name: `Pá de ${name}`,
      size: 3,
      exact: true,
      pattern: [A, mat, A, A, S, A, A, S, A],
      result: { id: shovel, count: 1 },
    },
  ];
}

function armorRecipes(
  mat: BlockId,
  name: string,
  helmet: BlockId,
  chest: BlockId,
  legs: BlockId,
  boots: BlockId,
): Recipe[] {
  return [
    {
      name: `Capacete de ${name}`,
      size: 3,
      exact: true,
      pattern: [mat, mat, mat, mat, A, mat, A, A, A],
      result: { id: helmet, count: 1 },
    },
    {
      name: `Peitoral de ${name}`,
      size: 3,
      exact: true,
      pattern: [mat, A, mat, mat, mat, mat, mat, mat, mat],
      result: { id: chest, count: 1 },
    },
    {
      name: `Calça de ${name}`,
      size: 3,
      exact: true,
      pattern: [mat, mat, mat, mat, A, mat, mat, A, mat],
      result: { id: legs, count: 1 },
    },
    {
      name: `Botas de ${name}`,
      size: 3,
      exact: true,
      pattern: [A, A, A, mat, A, mat, mat, A, mat],
      result: { id: boots, count: 1 },
    },
  ];
}

// Trim empty borders of an NxN grid, returning the bounding sub-grid.
function trim(grid: BlockId[], n: number): { sub: BlockId[]; w: number; h: number } | null {
  let minR = n,
    minC = n,
    maxR = -1,
    maxC = -1;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (grid[r * n + c] !== A) {
        if (r < minR) minR = r;
        if (c < minC) minC = c;
        if (r > maxR) maxR = r;
        if (c > maxC) maxC = c;
      }
    }
  if (maxR < 0) return null;
  const w = maxC - minC + 1,
    h = maxR - minR + 1;
  const sub: BlockId[] = [];
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) sub.push(grid[(minR + r) * n + (minC + c)]);
  return { sub, w, h };
}

export function findRecipe(grid: BlockId[], gridSize: 2 | 3): Recipe | null {
  for (const r of RECIPES) {
    if (!r.exact || r.size !== gridSize) continue;
    let ok = true;
    for (let i = 0; i < r.pattern.length; i++)
      if (grid[i] !== r.pattern[i]) {
        ok = false;
        break;
      }
    if (ok) return r;
  }
  const t = trim(grid, gridSize);
  if (!t) return null;
  for (const r of RECIPES) {
    if (r.size > gridSize) continue;
    if (t.w !== r.size || t.h !== r.size) continue;
    let ok = true;
    for (let i = 0; i < r.pattern.length; i++)
      if (t.sub[i] !== r.pattern[i]) {
        ok = false;
        break;
      }
    if (ok) return r;
  }
  return null;
}
