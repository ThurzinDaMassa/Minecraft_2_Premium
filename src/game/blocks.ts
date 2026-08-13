// Block type definitions with procedural pixel-art-ish colors per face.
// No external textures => no missing/magenta textures, ever.
import { TILES } from "./textures";

export type BlockId = number;

export const BLOCKS = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  WOOD: 5,
  LEAVES: 6,
  WATER: 7,
  BEDROCK: 8,
  COAL: 9,
  IRON: 10,
  GOLD: 11,
  DIAMOND: 12,
  SNOW: 13,
  PLANKS: 14,
  GLASS: 15,
  BRICK: 16,
  COBBLE: 17,
  CRAFTING_TABLE: 18,
  FURNACE: 19,
  IRON_HELMET: 30,
  IRON_CHEST: 31,
  IRON_LEGS: 32,
  IRON_BOOTS: 33,
  GOLD_HELMET: 34,
  GOLD_CHEST: 35,
  GOLD_LEGS: 36,
  GOLD_BOOTS: 37,
  DIAMOND_HELMET: 38,
  DIAMOND_CHEST: 39,
  DIAMOND_LEGS: 40,
  DIAMOND_BOOTS: 41,
  BEEF: 50,
  PORK: 51,
  MUTTON: 52,
  CHICKEN: 53,
  COOKED_BEEF: 54,
  COOKED_PORK: 55,
  COOKED_MUTTON: 56,
  COOKED_CHICKEN: 57,
  APPLE: 58,
  BREAD: 59,
  STONE_SMOOTH: 60,
  STONE_CRACKED: 61,
  // Phase 2 expansion
  SANDSTONE: 70,
  RED_SAND: 71,
  CACTUS: 72,
  ICE: 73,
  BIRCH_LOG: 74,
  BIRCH_PLANKS: 75,
  BIRCH_LEAVES: 76,
  PINE_LOG: 77,
  PINE_PLANKS: 78,
  PINE_LEAVES: 79,
  FLOWER_RED: 80,
  FLOWER_YELLOW: 81,
  TALL_GRASS: 82,
  DEAD_BUSH: 83,
  PUMPKIN: 84,
  FLOWER_BLUE: 85,
  FLOWER_PINK: 86,
  FLOWER_WHITE: 87,
  // Stairs — 4 IDs per material, one per facing direction (0:+X 1:-X 2:+Z 3:-Z high side)
  OAK_STAIRS_0: 90,
  OAK_STAIRS_1: 91,
  OAK_STAIRS_2: 92,
  OAK_STAIRS_3: 93,
  COBBLE_STAIRS_0: 94,
  COBBLE_STAIRS_1: 95,
  COBBLE_STAIRS_2: 96,
  COBBLE_STAIRS_3: 97,
  STONE_STAIRS_0: 100,
  STONE_STAIRS_1: 101,
  STONE_STAIRS_2: 102,
  STONE_STAIRS_3: 103,
  BRICK_STAIRS_0: 104,
  BRICK_STAIRS_1: 105,
  BRICK_STAIRS_2: 106,
  BRICK_STAIRS_3: 107,
  // Tools (items, not placeable)
  WOOD_SWORD: 110,
  STONE_SWORD: 111,
  IRON_SWORD: 112,
  GOLD_SWORD: 113,
  DIAMOND_SWORD: 114,
  WOOD_PICKAXE: 115,
  STONE_PICKAXE: 116,
  IRON_PICKAXE: 117,
  GOLD_PICKAXE: 118,
  DIAMOND_PICKAXE: 119,
  WOOD_AXE: 120,
  STONE_AXE: 121,
  IRON_AXE: 122,
  GOLD_AXE: 123,
  DIAMOND_AXE: 124,
  WOOD_SHOVEL: 125,
  STONE_SHOVEL: 126,
  IRON_SHOVEL: 127,
  GOLD_SHOVEL: 128,
  DIAMOND_SHOVEL: 129,
  STICK: 130,
  // Fluids/special
  LAVA: 140,
  OBSIDIAN: 141,
  ENDER_PEARL: 142,
  // Doors — 16 IDs encoding (half × open × facing). Use doorFromParts() helpers.
  // Layout: 150 + facing(0..3) + (open?4:0) + (top?8:0)
  DOOR_BASE: 150,
  // Beds — 8 IDs encoding (facing 0..3) + (footHalf?0:headHalf?4)
  // Layout: 170 + facing + (head?4:0). "head" half holds the pillow.
  BED_BASE: 170,
  // Chest — single block with 27-slot inventory
  CHEST: 180,
  // Wool — 16 colors (200..215)
  WOOL_WHITE: 200,
  WOOL_ORANGE: 201,
  WOOL_MAGENTA: 202,
  WOOL_LIGHT_BLUE: 203,
  WOOL_YELLOW: 204,
  WOOL_LIME: 205,
  WOOL_PINK: 206,
  WOOL_GRAY: 207,
  WOOL_LIGHT_GRAY: 208,
  WOOL_CYAN: 209,
  WOOL_PURPLE: 210,
  WOOL_BLUE: 211,
  WOOL_BROWN: 212,
  WOOL_GREEN: 213,
  WOOL_RED: 214,
  WOOL_BLACK: 215,
  // Phase 3 building blocks
  MOSSY_COBBLE: 220,
  STONE_BRICK: 221,
  DARK_PLANKS: 222,
  QUARTZ: 223,
  NETHERRACK: 224,
  NETHER_BRICK: 225,
  BOOKSHELF: 226,
  CLAY: 227,
  TORCH: 230,
  // ---- TNT + igniter ----
  TNT: 240,
  FLINT_AND_STEEL: 241,
  // ---- Slabs (each base + top variant)
  // 250..251 oak, 252..253 cobble, 254..255 stone, 256..257 brick,
  // 258..259 sandstone, 260..261 quartz, 262..263 stone brick
  OAK_SLAB: 250,
  OAK_SLAB_TOP: 251,
  COBBLE_SLAB: 252,
  COBBLE_SLAB_TOP: 253,
  STONE_SLAB: 254,
  STONE_SLAB_TOP: 255,
  BRICK_SLAB: 256,
  BRICK_SLAB_TOP: 257,
  SANDSTONE_SLAB: 258,
  SANDSTONE_SLAB_TOP: 259,
  QUARTZ_SLAB: 260,
  QUARTZ_SLAB_TOP: 261,
  STONE_BRICK_SLAB: 262,
  STONE_BRICK_SLAB_TOP: 263,
  // Extra stair materials
  SANDSTONE_STAIRS_0: 270,
  SANDSTONE_STAIRS_1: 271,
  SANDSTONE_STAIRS_2: 272,
  SANDSTONE_STAIRS_3: 273,
  QUARTZ_STAIRS_0: 274,
  QUARTZ_STAIRS_1: 275,
  QUARTZ_STAIRS_2: 276,
  QUARTZ_STAIRS_3: 277,
  STONE_BRICK_STAIRS_0: 278,
  STONE_BRICK_STAIRS_1: 279,
  STONE_BRICK_STAIRS_2: 280,
  STONE_BRICK_STAIRS_3: 281,
} as const;

export type BlockDef = {
  id: BlockId;
  name: string;
  // [right, left, top, bottom, front, back] hex colors
  faces: [string, string, string, string, string, string];
  // Atlas tile indices per face (same order)
  tiles: [number, number, number, number, number, number];
  transparent?: boolean;
  solid?: boolean;
  /** Render as 2 crossed quads (Minecraft-style flower/grass sprite). */
  crossSprite?: boolean;
  /** Render as a Minecraft-style stair (bottom slab + half upper step). 0..3 = facing of high side (0:+X 1:-X 2:+Z 3:-Z). */
  stairDir?: 0 | 1 | 2 | 3;
  /** Render as a thin door panel sub-box. */
  doorBox?: {
    x0: number;
    y0: number;
    z0: number;
    x1: number;
    y1: number;
    z1: number;
    topHalf: boolean;
  };
  /** Render as a half-height bed with per-face tiles. facing: head→ direction. headHalf: pillow side. */
  bedBox?: { facing: 0 | 1 | 2 | 3; headHalf: boolean };
  /** Render as a half-height slab. "bottom" sits on y=[0,0.5], "top" on y=[0.5,1]. */
  slabHalf?: "bottom" | "top";
  hardness: number;
};

const all = (c: string): [string, string, string, string, string, string] => [c, c, c, c, c, c];
const allT = (i: number): [number, number, number, number, number, number] => [i, i, i, i, i, i];

export const BLOCK_DEFS: Record<number, BlockDef> = {
  [BLOCKS.GRASS]: {
    id: BLOCKS.GRASS,
    name: "Grama",
    faces: ["#7cb342", "#7cb342", "#558b2f", "#8d6e63", "#7cb342", "#7cb342"],
    tiles: [
      TILES.GRASS_SIDE,
      TILES.GRASS_SIDE,
      TILES.GRASS_TOP,
      TILES.DIRT,
      TILES.GRASS_SIDE,
      TILES.GRASS_SIDE,
    ],
    solid: true,
    hardness: 1,
  },
  [BLOCKS.DIRT]: {
    id: BLOCKS.DIRT,
    name: "Terra",
    faces: all("#8d6e63"),
    tiles: allT(TILES.DIRT),
    solid: true,
    hardness: 1,
  },
  [BLOCKS.STONE]: {
    id: BLOCKS.STONE,
    name: "Pedra",
    faces: all("#9e9e9e"),
    tiles: allT(TILES.STONE),
    solid: true,
    hardness: 2,
  },
  [BLOCKS.SAND]: {
    id: BLOCKS.SAND,
    name: "Areia",
    faces: all("#f4e4a1"),
    tiles: allT(TILES.SAND),
    solid: true,
    hardness: 1,
  },
  [BLOCKS.WOOD]: {
    id: BLOCKS.WOOD,
    name: "Tronco",
    faces: ["#6d4c2a", "#6d4c2a", "#3e2a14", "#3e2a14", "#6d4c2a", "#6d4c2a"],
    tiles: [
      TILES.WOOD_SIDE,
      TILES.WOOD_SIDE,
      TILES.WOOD_TOP,
      TILES.WOOD_TOP,
      TILES.WOOD_SIDE,
      TILES.WOOD_SIDE,
    ],
    solid: true,
    hardness: 2,
  },
  [BLOCKS.LEAVES]: {
    id: BLOCKS.LEAVES,
    name: "Folhas",
    faces: all("#2e7d32"),
    tiles: allT(TILES.LEAVES),
    solid: true,
    hardness: 1,
    transparent: true,
  },
  [BLOCKS.WATER]: {
    id: BLOCKS.WATER,
    name: "Água",
    faces: all("#1976d2"),
    tiles: allT(TILES.WATER),
    solid: false,
    hardness: 100,
    transparent: true,
  },
  [BLOCKS.BEDROCK]: {
    id: BLOCKS.BEDROCK,
    name: "Bedrock",
    faces: all("#212121"),
    tiles: allT(TILES.BEDROCK),
    solid: true,
    hardness: 9999,
  },
  [BLOCKS.COAL]: {
    id: BLOCKS.COAL,
    name: "Carvão",
    faces: all("#424242"),
    tiles: allT(TILES.COAL),
    solid: true,
    hardness: 3,
  },
  [BLOCKS.IRON]: {
    id: BLOCKS.IRON,
    name: "Ferro",
    faces: all("#bcaaa4"),
    tiles: allT(TILES.IRON),
    solid: true,
    hardness: 4,
  },
  [BLOCKS.GOLD]: {
    id: BLOCKS.GOLD,
    name: "Ouro",
    faces: all("#fdd835"),
    tiles: allT(TILES.GOLD),
    solid: true,
    hardness: 3,
  },
  [BLOCKS.DIAMOND]: {
    id: BLOCKS.DIAMOND,
    name: "Diamante",
    faces: all("#4dd0e1"),
    tiles: allT(TILES.DIAMOND),
    solid: true,
    hardness: 5,
  },
  [BLOCKS.SNOW]: {
    id: BLOCKS.SNOW,
    name: "Neve",
    faces: all("#eceff1"),
    tiles: allT(TILES.SNOW),
    solid: true,
    hardness: 1,
  },
  [BLOCKS.PLANKS]: {
    id: BLOCKS.PLANKS,
    name: "Tábuas",
    faces: all("#a1887f"),
    tiles: allT(TILES.PLANKS),
    solid: true,
    hardness: 2,
  },
  [BLOCKS.GLASS]: {
    id: BLOCKS.GLASS,
    name: "Vidro",
    faces: all("#b3e5fc"),
    tiles: allT(TILES.GLASS),
    solid: true,
    hardness: 1,
    transparent: true,
  },
  [BLOCKS.BRICK]: {
    id: BLOCKS.BRICK,
    name: "Tijolo",
    faces: all("#bf360c"),
    tiles: allT(TILES.BRICK),
    solid: true,
    hardness: 2,
  },
  [BLOCKS.COBBLE]: {
    id: BLOCKS.COBBLE,
    name: "Pedregulho",
    faces: all("#7a7a7a"),
    tiles: allT(TILES.COBBLE),
    solid: true,
    hardness: 2,
  },
  [BLOCKS.CRAFTING_TABLE]: {
    id: BLOCKS.CRAFTING_TABLE,
    name: "Bancada",
    faces: all("#7a5a30"),
    tiles: [
      TILES.CRAFTING_SIDE,
      TILES.CRAFTING_SIDE,
      TILES.CRAFTING_TOP,
      TILES.PLANKS,
      TILES.CRAFTING_SIDE,
      TILES.CRAFTING_SIDE,
    ],
    solid: true,
    hardness: 2,
  },
  [BLOCKS.FURNACE]: {
    id: BLOCKS.FURNACE,
    name: "Fornalha",
    faces: all("#5a5a5a"),
    tiles: [
      TILES.FURNACE_SIDE,
      TILES.FURNACE_SIDE,
      TILES.FURNACE_TOP,
      TILES.FURNACE_TOP,
      TILES.FURNACE_FRONT,
      TILES.FURNACE_SIDE,
    ],
    solid: true,
    hardness: 3,
  },
  [BLOCKS.IRON_HELMET]: {
    id: BLOCKS.IRON_HELMET,
    name: "Capacete de Ferro",
    faces: all("#c8c8c8"),
    tiles: allT(TILES.IRON),
    hardness: 1,
  },
  [BLOCKS.IRON_CHEST]: {
    id: BLOCKS.IRON_CHEST,
    name: "Peitoral de Ferro",
    faces: all("#c8c8c8"),
    tiles: allT(TILES.IRON),
    hardness: 1,
  },
  [BLOCKS.IRON_LEGS]: {
    id: BLOCKS.IRON_LEGS,
    name: "Calça de Ferro",
    faces: all("#c8c8c8"),
    tiles: allT(TILES.IRON),
    hardness: 1,
  },
  [BLOCKS.IRON_BOOTS]: {
    id: BLOCKS.IRON_BOOTS,
    name: "Botas de Ferro",
    faces: all("#c8c8c8"),
    tiles: allT(TILES.IRON),
    hardness: 1,
  },
  [BLOCKS.GOLD_HELMET]: {
    id: BLOCKS.GOLD_HELMET,
    name: "Capacete de Ouro",
    faces: all("#f5c542"),
    tiles: allT(TILES.GOLD),
    hardness: 1,
  },
  [BLOCKS.GOLD_CHEST]: {
    id: BLOCKS.GOLD_CHEST,
    name: "Peitoral de Ouro",
    faces: all("#f5c542"),
    tiles: allT(TILES.GOLD),
    hardness: 1,
  },
  [BLOCKS.GOLD_LEGS]: {
    id: BLOCKS.GOLD_LEGS,
    name: "Calça de Ouro",
    faces: all("#f5c542"),
    tiles: allT(TILES.GOLD),
    hardness: 1,
  },
  [BLOCKS.GOLD_BOOTS]: {
    id: BLOCKS.GOLD_BOOTS,
    name: "Botas de Ouro",
    faces: all("#f5c542"),
    tiles: allT(TILES.GOLD),
    hardness: 1,
  },
  [BLOCKS.DIAMOND_HELMET]: {
    id: BLOCKS.DIAMOND_HELMET,
    name: "Capacete de Diamante",
    faces: all("#5fe3d8"),
    tiles: allT(TILES.DIAMOND),
    hardness: 1,
  },
  [BLOCKS.DIAMOND_CHEST]: {
    id: BLOCKS.DIAMOND_CHEST,
    name: "Peitoral de Diamante",
    faces: all("#5fe3d8"),
    tiles: allT(TILES.DIAMOND),
    hardness: 1,
  },
  [BLOCKS.DIAMOND_LEGS]: {
    id: BLOCKS.DIAMOND_LEGS,
    name: "Calça de Diamante",
    faces: all("#5fe3d8"),
    tiles: allT(TILES.DIAMOND),
    hardness: 1,
  },
  [BLOCKS.DIAMOND_BOOTS]: {
    id: BLOCKS.DIAMOND_BOOTS,
    name: "Botas de Diamante",
    faces: all("#5fe3d8"),
    tiles: allT(TILES.DIAMOND),
    hardness: 1,
  },
  [BLOCKS.BEEF]: {
    id: BLOCKS.BEEF,
    name: "Carne Bovina",
    faces: all("#c0392b"),
    tiles: allT(TILES.BEEF),
    hardness: 0,
  },
  [BLOCKS.PORK]: {
    id: BLOCKS.PORK,
    name: "Porco",
    faces: all("#f0a3a3"),
    tiles: allT(TILES.PORK),
    hardness: 0,
  },
  [BLOCKS.MUTTON]: {
    id: BLOCKS.MUTTON,
    name: "Carneiro",
    faces: all("#a0522d"),
    tiles: allT(TILES.MUTTON),
    hardness: 0,
  },
  [BLOCKS.CHICKEN]: {
    id: BLOCKS.CHICKEN,
    name: "Frango",
    faces: all("#f5deb3"),
    tiles: allT(TILES.CHICKEN),
    hardness: 0,
  },
  [BLOCKS.COOKED_BEEF]: {
    id: BLOCKS.COOKED_BEEF,
    name: "Bife Cozido",
    faces: all("#7a3a1a"),
    tiles: allT(TILES.COOKED_BEEF),
    hardness: 0,
  },
  [BLOCKS.COOKED_PORK]: {
    id: BLOCKS.COOKED_PORK,
    name: "Porco Cozido",
    faces: all("#b86a4a"),
    tiles: allT(TILES.COOKED_PORK),
    hardness: 0,
  },
  [BLOCKS.COOKED_MUTTON]: {
    id: BLOCKS.COOKED_MUTTON,
    name: "Carneiro Cozido",
    faces: all("#6b3a1a"),
    tiles: allT(TILES.COOKED_MUTTON),
    hardness: 0,
  },
  [BLOCKS.COOKED_CHICKEN]: {
    id: BLOCKS.COOKED_CHICKEN,
    name: "Frango Cozido",
    faces: all("#c69b54"),
    tiles: allT(TILES.COOKED_CHICKEN),
    hardness: 0,
  },
  [BLOCKS.APPLE]: {
    id: BLOCKS.APPLE,
    name: "Maçã",
    faces: all("#d62828"),
    tiles: allT(TILES.APPLE),
    hardness: 0,
  },
  [BLOCKS.BREAD]: {
    id: BLOCKS.BREAD,
    name: "Pão",
    faces: all("#caa472"),
    tiles: allT(TILES.BREAD),
    hardness: 0,
  },
  [BLOCKS.STONE_SMOOTH]: {
    id: BLOCKS.STONE_SMOOTH,
    name: "Pedra Lisa",
    faces: all("#b0b0b0"),
    tiles: allT(TILES.STONE_SMOOTH),
    solid: true,
    hardness: 2,
  },
  [BLOCKS.STONE_CRACKED]: {
    id: BLOCKS.STONE_CRACKED,
    name: "Pedra Rachada",
    faces: all("#888888"),
    tiles: allT(TILES.STONE_CRACKED),
    solid: true,
    hardness: 2,
  },
  // ---- Phase 2 expansion ----
  [BLOCKS.SANDSTONE]: {
    id: BLOCKS.SANDSTONE,
    name: "Arenito",
    faces: all("#e6cf8a"),
    tiles: allT(TILES.SANDSTONE),
    solid: true,
    hardness: 2,
  },
  [BLOCKS.RED_SAND]: {
    id: BLOCKS.RED_SAND,
    name: "Areia Vermelha",
    faces: all("#c97044"),
    tiles: allT(TILES.RED_SAND),
    solid: true,
    hardness: 1,
  },
  [BLOCKS.CACTUS]: {
    id: BLOCKS.CACTUS,
    name: "Cacto",
    faces: all("#3a7d2e"),
    tiles: [
      TILES.CACTUS_SIDE,
      TILES.CACTUS_SIDE,
      TILES.CACTUS_TOP,
      TILES.CACTUS_TOP,
      TILES.CACTUS_SIDE,
      TILES.CACTUS_SIDE,
    ],
    solid: true,
    hardness: 1,
  },
  [BLOCKS.ICE]: {
    id: BLOCKS.ICE,
    name: "Gelo",
    faces: all("#a8d8f0"),
    tiles: allT(TILES.ICE),
    solid: true,
    hardness: 1,
    transparent: true,
  },
  [BLOCKS.BIRCH_LOG]: {
    id: BLOCKS.BIRCH_LOG,
    name: "Tronco Bétula",
    faces: ["#e8e2d4", "#e8e2d4", "#d8d2c4", "#d8d2c4", "#e8e2d4", "#e8e2d4"],
    tiles: [
      TILES.BIRCH_SIDE,
      TILES.BIRCH_SIDE,
      TILES.BIRCH_TOP,
      TILES.BIRCH_TOP,
      TILES.BIRCH_SIDE,
      TILES.BIRCH_SIDE,
    ],
    solid: true,
    hardness: 2,
  },
  [BLOCKS.BIRCH_PLANKS]: {
    id: BLOCKS.BIRCH_PLANKS,
    name: "Tábuas Bétula",
    faces: all("#d8c8a0"),
    tiles: allT(TILES.BIRCH_PLANKS),
    solid: true,
    hardness: 2,
  },
  [BLOCKS.BIRCH_LEAVES]: {
    id: BLOCKS.BIRCH_LEAVES,
    name: "Folhas Bétula",
    faces: all("#7eb56a"),
    tiles: allT(TILES.BIRCH_LEAVES),
    solid: true,
    hardness: 1,
    transparent: true,
  },
  [BLOCKS.PINE_LOG]: {
    id: BLOCKS.PINE_LOG,
    name: "Tronco Pinho",
    faces: ["#3e2a14", "#3e2a14", "#7a5a30", "#7a5a30", "#3e2a14", "#3e2a14"],
    tiles: [
      TILES.PINE_SIDE,
      TILES.PINE_SIDE,
      TILES.PINE_TOP,
      TILES.PINE_TOP,
      TILES.PINE_SIDE,
      TILES.PINE_SIDE,
    ],
    solid: true,
    hardness: 2,
  },
  [BLOCKS.PINE_PLANKS]: {
    id: BLOCKS.PINE_PLANKS,
    name: "Tábuas Pinho",
    faces: all("#8a6a3a"),
    tiles: allT(TILES.PINE_PLANKS),
    solid: true,
    hardness: 2,
  },
  [BLOCKS.PINE_LEAVES]: {
    id: BLOCKS.PINE_LEAVES,
    name: "Folhas Pinho",
    faces: all("#1f4e1a"),
    tiles: allT(TILES.PINE_LEAVES),
    solid: true,
    hardness: 1,
    transparent: true,
  },
  [BLOCKS.FLOWER_RED]: {
    id: BLOCKS.FLOWER_RED,
    name: "Papoula",
    faces: all("#d62828"),
    tiles: allT(TILES.FLOWER_RED),
    solid: false,
    hardness: 0,
    transparent: true,
    crossSprite: true,
  },
  [BLOCKS.FLOWER_YELLOW]: {
    id: BLOCKS.FLOWER_YELLOW,
    name: "Dente-de-Leão",
    faces: all("#fcd43d"),
    tiles: allT(TILES.FLOWER_YELLOW),
    solid: false,
    hardness: 0,
    transparent: true,
    crossSprite: true,
  },
  [BLOCKS.FLOWER_BLUE]: {
    id: BLOCKS.FLOWER_BLUE,
    name: "Centáurea",
    faces: all("#3a7adf"),
    tiles: allT(TILES.FLOWER_BLUE),
    solid: false,
    hardness: 0,
    transparent: true,
    crossSprite: true,
  },
  [BLOCKS.FLOWER_PINK]: {
    id: BLOCKS.FLOWER_PINK,
    name: "Tulipa Rosa",
    faces: all("#e89bd6"),
    tiles: allT(TILES.FLOWER_PINK),
    solid: false,
    hardness: 0,
    transparent: true,
    crossSprite: true,
  },
  [BLOCKS.FLOWER_WHITE]: {
    id: BLOCKS.FLOWER_WHITE,
    name: "Margarida",
    faces: all("#f0f0f0"),
    tiles: allT(TILES.FLOWER_WHITE),
    solid: false,
    hardness: 0,
    transparent: true,
    crossSprite: true,
  },
  [BLOCKS.TALL_GRASS]: {
    id: BLOCKS.TALL_GRASS,
    name: "Grama Alta",
    faces: all("#5fa83a"),
    tiles: allT(TILES.TALL_GRASS),
    solid: false,
    hardness: 0,
    transparent: true,
    crossSprite: true,
  },
  [BLOCKS.DEAD_BUSH]: {
    id: BLOCKS.DEAD_BUSH,
    name: "Arbusto Seco",
    faces: all("#7a5a30"),
    tiles: allT(TILES.DEAD_BUSH),
    solid: false,
    hardness: 0,
    transparent: true,
    crossSprite: true,
  },
  [BLOCKS.PUMPKIN]: {
    id: BLOCKS.PUMPKIN,
    name: "Abóbora",
    faces: ["#d97a18", "#d97a18", "#9c5410", "#9c5410", "#d97a18", "#d97a18"],
    tiles: [
      TILES.PUMPKIN_SIDE,
      TILES.PUMPKIN_SIDE,
      TILES.PUMPKIN_TOP,
      TILES.PUMPKIN_TOP,
      TILES.PUMPKIN_FRONT,
      TILES.PUMPKIN_SIDE,
    ],
    solid: true,
    hardness: 1,
  },
};

// Register tool & stick item defs (non-placeable).
function toolDef(id: BlockId, name: string, tile: number): BlockDef {
  return { id, name, faces: all("#9e9e9e"), tiles: allT(tile), hardness: 0 };
}
const TOOL_NAMES: Record<string, string> = {
  WOOD: "Madeira",
  STONE: "Pedra",
  IRON: "Ferro",
  GOLD: "Ouro",
  DIAMOND: "Diamante",
};
const TOOL_TILE_BASES = {
  sword: TILES.WOOD_SWORD,
  pickaxe: TILES.WOOD_PICKAXE,
  axe: TILES.WOOD_AXE,
  shovel: TILES.WOOD_SHOVEL,
} as const;
const TOOL_LABEL = { sword: "Espada", pickaxe: "Picareta", axe: "Machado", shovel: "Pá" } as const;
(["sword", "pickaxe", "axe", "shovel"] as const).forEach((kind) => {
  (["WOOD", "STONE", "IRON", "GOLD", "DIAMOND"] as const).forEach((mat, i) => {
    const id = (BLOCKS as Record<string, number>)[`${mat}_${kind.toUpperCase()}`];
    BLOCK_DEFS[id] = toolDef(
      id,
      `${TOOL_LABEL[kind]} de ${TOOL_NAMES[mat]}`,
      TOOL_TILE_BASES[kind] + i,
    );
  });
});
BLOCK_DEFS[BLOCKS.STICK] = {
  id: BLOCKS.STICK,
  name: "Vara",
  faces: all("#7a5a30"),
  tiles: allT(TILES.STICK_ITEM),
  hardness: 0,
};

// Fluids / special
BLOCK_DEFS[BLOCKS.LAVA] = {
  id: BLOCKS.LAVA,
  name: "Lava",
  faces: all("#d83a00"),
  tiles: allT(TILES.LAVA),
  solid: false,
  transparent: true,
  hardness: 100,
};
BLOCK_DEFS[BLOCKS.OBSIDIAN] = {
  id: BLOCKS.OBSIDIAN,
  name: "Obsidiana",
  faces: all("#16101e"),
  tiles: allT(TILES.OBSIDIAN),
  solid: true,
  hardness: 8,
};
BLOCK_DEFS[BLOCKS.ENDER_PEARL] = {
  id: BLOCKS.ENDER_PEARL,
  name: "Pérola do Fim",
  faces: all("#1f7a5a"),
  tiles: allT(TILES.ENDER_PEARL),
  hardness: 0,
};

// Door "item" form (placeable inventory entry — actual placed blocks are the 16 variants below)
BLOCK_DEFS[BLOCKS.DOOR_BASE] = {
  id: BLOCKS.DOOR_BASE,
  name: "Porta",
  faces: all("#a07644"),
  tiles: [
    TILES.DOOR_BOTTOM,
    TILES.DOOR_BOTTOM,
    TILES.PLANKS,
    TILES.PLANKS,
    TILES.DOOR_BOTTOM,
    TILES.DOOR_BOTTOM,
  ],
  hardness: 2,
};

// Doors — generate 16 variants. Encoding: 150 + facing + (open?4:0) + (top?8:0)
// Facing = wall the door is mounted on:
//   0 = -Z wall (panel z=[0, T]),  1 = +Z wall (panel z=[1-T, 1])
//   2 = -X wall (panel x=[0, T]),  3 = +X wall (panel x=[1-T, 1])
// Open = panel rotates 90° around its hinge (perpendicular wall on +side).
const DOOR_T = 0.18;
function doorBoxFor(facing: 0 | 1 | 2 | 3, open: boolean, topHalf: boolean) {
  const T = DOOR_T;
  let x0 = 0,
    x1 = 1,
    z0 = 0,
    z1 = 1;
  if (!open) {
    if (facing === 0) {
      z0 = 0;
      z1 = T;
    } else if (facing === 1) {
      z0 = 1 - T;
      z1 = 1;
    } else if (facing === 2) {
      x0 = 0;
      x1 = T;
    } else {
      x0 = 1 - T;
      x1 = 1;
    }
  } else {
    // open: rotated 90° toward +X for facings 0/2, +Z for facings 1/3
    if (facing === 0) {
      x0 = 0;
      x1 = T;
    } else if (facing === 1) {
      x0 = 1 - T;
      x1 = 1;
    } else if (facing === 2) {
      z0 = 1 - T;
      z1 = 1;
    } else {
      z0 = 0;
      z1 = T;
    }
  }
  const y0 = 0,
    y1 = 1;
  return { x0, y0, z0, x1, y1, z1, topHalf };
}
export function doorId(facing: 0 | 1 | 2 | 3, open: boolean, topHalf: boolean): BlockId {
  return BLOCKS.DOOR_BASE + facing + (open ? 4 : 0) + (topHalf ? 8 : 0);
}
export function isDoor(id: BlockId): boolean {
  return id >= BLOCKS.DOOR_BASE && id < BLOCKS.DOOR_BASE + 16;
}
export function doorMeta(
  id: BlockId,
): { facing: 0 | 1 | 2 | 3; open: boolean; topHalf: boolean } | null {
  if (!isDoor(id)) return null;
  const k = id - BLOCKS.DOOR_BASE;
  const facing = (k & 3) as 0 | 1 | 2 | 3;
  const open = (k & 4) !== 0;
  const topHalf = (k & 8) !== 0;
  return { facing, open, topHalf };
}
for (let f = 0 as 0 | 1 | 2 | 3; f < 4; f = (f + 1) as 0 | 1 | 2 | 3) {
  for (const open of [false, true]) {
    for (const topHalf of [false, true]) {
      const id = doorId(f, open, topHalf);
      const tile = topHalf ? TILES.DOOR_TOP : TILES.DOOR_BOTTOM;
      BLOCK_DEFS[id] = {
        id,
        name: topHalf ? "Porta (topo)" : "Porta",
        faces: all("#a07644"),
        tiles: [tile, tile, TILES.PLANKS, TILES.PLANKS, tile, tile],
        solid: !open,
        transparent: true,
        hardness: 2,
        doorBox: doorBoxFor(f, open, topHalf),
      };
    }
  }
}

// Register stair variants programmatically (4 facings × 4 materials).
function makeStair(
  id: BlockId,
  name: string,
  tile: number,
  dir: 0 | 1 | 2 | 3,
  hardness: number,
): BlockDef {
  return {
    id,
    name,
    faces: ["#a1887f", "#a1887f", "#a1887f", "#a1887f", "#a1887f", "#a1887f"],
    tiles: [tile, tile, tile, tile, tile, tile],
    // Stairs are opaque blocks rendered with custom geometry; keeping
    // transparent=false ensures the chunk material writes depth correctly so
    // we never see through them from oblique angles.
    solid: true,
    transparent: false,
    stairDir: dir,
    hardness,
  };
}
for (let d = 0 as 0 | 1 | 2 | 3; d < 4; d = (d + 1) as 0 | 1 | 2 | 3) {
  BLOCK_DEFS[BLOCKS.OAK_STAIRS_0 + d] = makeStair(
    BLOCKS.OAK_STAIRS_0 + d,
    "Escada de Tábuas",
    TILES.PLANKS,
    d,
    2,
  );
  BLOCK_DEFS[BLOCKS.COBBLE_STAIRS_0 + d] = makeStair(
    BLOCKS.COBBLE_STAIRS_0 + d,
    "Escada de Pedregulho",
    TILES.COBBLE,
    d,
    2,
  );
  BLOCK_DEFS[BLOCKS.STONE_STAIRS_0 + d] = makeStair(
    BLOCKS.STONE_STAIRS_0 + d,
    "Escada de Pedra",
    TILES.STONE,
    d,
    2,
  );
  BLOCK_DEFS[BLOCKS.BRICK_STAIRS_0 + d] = makeStair(
    BLOCKS.BRICK_STAIRS_0 + d,
    "Escada de Tijolo",
    TILES.BRICK,
    d,
    2,
  );
}

// ============= BEDS (170..177) =============
// Encoding: 170 + facing(0..3) + (headHalf ? 4 : 0)
// Facing = direction the head end points (0:+X 1:-X 2:+Z 3:-Z)
export function bedId(facing: 0 | 1 | 2 | 3, headHalf: boolean): BlockId {
  return BLOCKS.BED_BASE + facing + (headHalf ? 4 : 0);
}
export function isBed(id: BlockId): boolean {
  return id >= BLOCKS.BED_BASE && id < BLOCKS.BED_BASE + 8;
}
export function bedMeta(id: BlockId): { facing: 0 | 1 | 2 | 3; headHalf: boolean } | null {
  if (!isBed(id)) return null;
  const k = id - BLOCKS.BED_BASE;
  return { facing: (k & 3) as 0 | 1 | 2 | 3, headHalf: (k & 4) !== 0 };
}
/** Returns the offset to the OTHER half (foot if this is head, head if this is foot). */
export function bedOtherOffset(facing: 0 | 1 | 2 | 3, headHalf: boolean): [number, number] {
  // head end points to facing direction. So foot is opposite of head.
  const dx = facing === 0 ? 1 : facing === 1 ? -1 : 0;
  const dz = facing === 2 ? 1 : facing === 3 ? -1 : 0;
  // From head→foot is -facing; from foot→head is +facing
  return headHalf ? [-dx, -dz] : [dx, dz];
}
// Bed item (placeable inventory entry). Picked up as BED_BASE.
BLOCK_DEFS[BLOCKS.BED_BASE + 0] = {
  // placeholder will be overwritten by loop, but ensure base exists
  id: BLOCKS.BED_BASE,
  name: "Cama",
  faces: all("#c0392b"),
  tiles: [
    TILES.BED_SIDE_FOOT,
    TILES.BED_SIDE_FOOT,
    TILES.BED_TOP_FOOT,
    TILES.PLANKS,
    TILES.BED_END_FOOT,
    TILES.BED_END_FOOT,
  ],
  hardness: 1,
  solid: true,
  transparent: true,
};
for (let f = 0 as 0 | 1 | 2 | 3; f < 4; f = (f + 1) as 0 | 1 | 2 | 3) {
  for (const headHalf of [false, true]) {
    const id = bedId(f, headHalf);
    const sideTile = headHalf ? TILES.BED_SIDE_HEAD : TILES.BED_SIDE_FOOT;
    const topTile = headHalf ? TILES.BED_TOP_HEAD : TILES.BED_TOP_FOOT;
    const endTile = headHalf ? TILES.BED_END_HEAD : TILES.BED_END_FOOT;
    BLOCK_DEFS[id] = {
      id,
      name: headHalf ? "Cama (cabeceira)" : "Cama",
      faces: all("#c0392b"),
      // tiles are reordered in the mesher based on facing; we store generic [side,side,top,bottom,end,end]
      tiles: [sideTile, sideTile, topTile, TILES.PLANKS, endTile, endTile],
      solid: true,
      transparent: true,
      hardness: 1,
      bedBox: { facing: f, headHalf },
    };
  }
}

// ============= CHEST =============
BLOCK_DEFS[BLOCKS.CHEST] = {
  id: BLOCKS.CHEST,
  name: "Baú",
  faces: all("#7a5a30"),
  tiles: [
    TILES.CHEST_SIDE,
    TILES.CHEST_SIDE,
    TILES.CHEST_TOP,
    TILES.CHEST_TOP,
    TILES.CHEST_FRONT,
    TILES.CHEST_SIDE,
  ],
  solid: true,
  hardness: 2,
};

// ============= WOOL (200..215) =============
const WOOL_LIST: Array<{ id: BlockId; name: string; tile: number; color: string }> = [
  { id: BLOCKS.WOOL_WHITE, name: "Lã Branca", tile: TILES.WOOL_WHITE, color: "#e9ecec" },
  { id: BLOCKS.WOOL_ORANGE, name: "Lã Laranja", tile: TILES.WOOL_ORANGE, color: "#f07613" },
  { id: BLOCKS.WOOL_MAGENTA, name: "Lã Magenta", tile: TILES.WOOL_MAGENTA, color: "#bd44b3" },
  {
    id: BLOCKS.WOOL_LIGHT_BLUE,
    name: "Lã Azul Clara",
    tile: TILES.WOOL_LIGHT_BLUE,
    color: "#3aafd9",
  },
  { id: BLOCKS.WOOL_YELLOW, name: "Lã Amarela", tile: TILES.WOOL_YELLOW, color: "#f8c627" },
  { id: BLOCKS.WOOL_LIME, name: "Lã Verde-Lima", tile: TILES.WOOL_LIME, color: "#70b919" },
  { id: BLOCKS.WOOL_PINK, name: "Lã Rosa", tile: TILES.WOOL_PINK, color: "#ed8da9" },
  { id: BLOCKS.WOOL_GRAY, name: "Lã Cinza", tile: TILES.WOOL_GRAY, color: "#3e4447" },
  {
    id: BLOCKS.WOOL_LIGHT_GRAY,
    name: "Lã Cinza Clara",
    tile: TILES.WOOL_LIGHT_GRAY,
    color: "#8e8e86",
  },
  { id: BLOCKS.WOOL_CYAN, name: "Lã Ciano", tile: TILES.WOOL_CYAN, color: "#158991" },
  { id: BLOCKS.WOOL_PURPLE, name: "Lã Roxa", tile: TILES.WOOL_PURPLE, color: "#792aac" },
  { id: BLOCKS.WOOL_BLUE, name: "Lã Azul", tile: TILES.WOOL_BLUE, color: "#35399d" },
  { id: BLOCKS.WOOL_BROWN, name: "Lã Marrom", tile: TILES.WOOL_BROWN, color: "#724728" },
  { id: BLOCKS.WOOL_GREEN, name: "Lã Verde", tile: TILES.WOOL_GREEN, color: "#546d1b" },
  { id: BLOCKS.WOOL_RED, name: "Lã Vermelha", tile: TILES.WOOL_RED, color: "#a32c28" },
  { id: BLOCKS.WOOL_BLACK, name: "Lã Preta", tile: TILES.WOOL_BLACK, color: "#1a1a1e" },
];
for (const w of WOOL_LIST) {
  BLOCK_DEFS[w.id] = {
    id: w.id,
    name: w.name,
    faces: all(w.color),
    tiles: allT(w.tile),
    solid: true,
    hardness: 1,
  };
}
export function isWool(id: BlockId): boolean {
  return id >= BLOCKS.WOOL_WHITE && id <= BLOCKS.WOOL_BLACK;
}

// ============= Phase 3 building blocks =============
BLOCK_DEFS[BLOCKS.MOSSY_COBBLE] = {
  id: BLOCKS.MOSSY_COBBLE,
  name: "Pedregulho Musgoso",
  faces: all("#6a7a5a"),
  tiles: allT(TILES.MOSSY_COBBLE),
  solid: true,
  hardness: 2,
};
BLOCK_DEFS[BLOCKS.STONE_BRICK] = {
  id: BLOCKS.STONE_BRICK,
  name: "Tijolo de Pedra",
  faces: all("#9a9a9a"),
  tiles: allT(TILES.STONE_BRICK),
  solid: true,
  hardness: 2,
};
BLOCK_DEFS[BLOCKS.DARK_PLANKS] = {
  id: BLOCKS.DARK_PLANKS,
  name: "Tábuas Escuras",
  faces: all("#4a2e16"),
  tiles: allT(TILES.DARK_PLANKS),
  solid: true,
  hardness: 2,
};
BLOCK_DEFS[BLOCKS.QUARTZ] = {
  id: BLOCKS.QUARTZ,
  name: "Quartzo",
  faces: all("#ece6dd"),
  tiles: allT(TILES.QUARTZ),
  solid: true,
  hardness: 2,
};
BLOCK_DEFS[BLOCKS.NETHERRACK] = {
  id: BLOCKS.NETHERRACK,
  name: "Netherrack",
  faces: all("#6a1414"),
  tiles: allT(TILES.NETHERRACK),
  solid: true,
  hardness: 1,
};
BLOCK_DEFS[BLOCKS.NETHER_BRICK] = {
  id: BLOCKS.NETHER_BRICK,
  name: "Tijolo do Nether",
  faces: all("#2a0808"),
  tiles: allT(TILES.NETHER_BRICK),
  solid: true,
  hardness: 2,
};
BLOCK_DEFS[BLOCKS.BOOKSHELF] = {
  id: BLOCKS.BOOKSHELF,
  name: "Estante",
  faces: all("#a1887f"),
  tiles: [
    TILES.BOOKSHELF_SIDE,
    TILES.BOOKSHELF_SIDE,
    TILES.BOOKSHELF_TOP,
    TILES.BOOKSHELF_TOP,
    TILES.BOOKSHELF_SIDE,
    TILES.BOOKSHELF_SIDE,
  ],
  solid: true,
  hardness: 2,
};
BLOCK_DEFS[BLOCKS.CLAY] = {
  id: BLOCKS.CLAY,
  name: "Argila",
  faces: all("#a6b0bf"),
  tiles: allT(TILES.CLAY),
  solid: true,
  hardness: 1,
};
BLOCK_DEFS[BLOCKS.TORCH] = {
  id: BLOCKS.TORCH,
  name: "Tocha",
  faces: all("#ffc83a"),
  tiles: allT(TILES.TORCH),
  solid: false,
  transparent: true,
  crossSprite: true,
  hardness: 0,
};

// ============= TNT + Flint & Steel =============
BLOCK_DEFS[BLOCKS.TNT] = {
  id: BLOCKS.TNT,
  name: "TNT",
  faces: ["#b53121", "#b53121", "#b53121", "#8a2515", "#b53121", "#b53121"],
  tiles: [
    TILES.TNT_SIDE,
    TILES.TNT_SIDE,
    TILES.TNT_TOP,
    TILES.TNT_BOTTOM,
    TILES.TNT_SIDE,
    TILES.TNT_SIDE,
  ],
  solid: true,
  hardness: 0,
};
BLOCK_DEFS[BLOCKS.FLINT_AND_STEEL] = {
  id: BLOCKS.FLINT_AND_STEEL,
  name: "Isqueiro",
  faces: all("#c0c0c0"),
  tiles: allT(TILES.FLINT_AND_STEEL),
  hardness: 0,
};

// ============= Slabs (half-blocks) =============
// 14 slab variants (7 materials × bottom/top). Each renders as a half-height
// box; the mesher honors `slabHalf` to draw at y=[0,0.5] or y=[0.5,1].
type SlabMaterial = {
  bottomId: BlockId;
  topId: BlockId;
  name: string;
  tiles: [number, number]; // [side, top/bottom]
};
const SLAB_MATERIALS: SlabMaterial[] = [
  {
    bottomId: BLOCKS.OAK_SLAB,
    topId: BLOCKS.OAK_SLAB_TOP,
    name: "Laje de Tábuas",
    tiles: [TILES.PLANKS, TILES.PLANKS],
  },
  {
    bottomId: BLOCKS.COBBLE_SLAB,
    topId: BLOCKS.COBBLE_SLAB_TOP,
    name: "Laje de Pedregulho",
    tiles: [TILES.COBBLE, TILES.COBBLE],
  },
  {
    bottomId: BLOCKS.STONE_SLAB,
    topId: BLOCKS.STONE_SLAB_TOP,
    name: "Laje de Pedra",
    tiles: [TILES.STONE, TILES.STONE],
  },
  {
    bottomId: BLOCKS.BRICK_SLAB,
    topId: BLOCKS.BRICK_SLAB_TOP,
    name: "Laje de Tijolo",
    tiles: [TILES.BRICK, TILES.BRICK],
  },
  {
    bottomId: BLOCKS.SANDSTONE_SLAB,
    topId: BLOCKS.SANDSTONE_SLAB_TOP,
    name: "Laje de Arenito",
    tiles: [TILES.SANDSTONE, TILES.SANDSTONE],
  },
  {
    bottomId: BLOCKS.QUARTZ_SLAB,
    topId: BLOCKS.QUARTZ_SLAB_TOP,
    name: "Laje de Quartzo",
    tiles: [TILES.QUARTZ, TILES.QUARTZ],
  },
  {
    bottomId: BLOCKS.STONE_BRICK_SLAB,
    topId: BLOCKS.STONE_BRICK_SLAB_TOP,
    name: "Laje de Tijolo de Pedra",
    tiles: [TILES.STONE_BRICK, TILES.STONE_BRICK],
  },
];
for (const m of SLAB_MATERIALS) {
  for (const half of ["bottom", "top"] as const) {
    const id = half === "bottom" ? m.bottomId : m.topId;
    BLOCK_DEFS[id] = {
      id,
      name: half === "top" ? `${m.name} (topo)` : m.name,
      faces: all("#a1887f"),
      tiles: [m.tiles[0], m.tiles[0], m.tiles[1], m.tiles[1], m.tiles[0], m.tiles[0]],
      solid: true,
      transparent: true,
      slabHalf: half,
      hardness: 2,
    };
  }
}

/** True if `id` is any slab variant. */
export function isSlab(id: BlockId): boolean {
  return !!BLOCK_DEFS[id]?.slabHalf;
}
/** Returns the "bottom" canonical id of a slab pair (used for inventory). */
export function isSlabBase(id: BlockId): boolean {
  return (
    id === BLOCKS.OAK_SLAB ||
    id === BLOCKS.COBBLE_SLAB ||
    id === BLOCKS.STONE_SLAB ||
    id === BLOCKS.BRICK_SLAB ||
    id === BLOCKS.SANDSTONE_SLAB ||
    id === BLOCKS.QUARTZ_SLAB ||
    id === BLOCKS.STONE_BRICK_SLAB
  );
}

// Extra stair materials (sandstone, quartz, stone brick) — 4 facings each.
for (let d = 0 as 0 | 1 | 2 | 3; d < 4; d = (d + 1) as 0 | 1 | 2 | 3) {
  BLOCK_DEFS[BLOCKS.SANDSTONE_STAIRS_0 + d] = makeStair(
    BLOCKS.SANDSTONE_STAIRS_0 + d,
    "Escada de Arenito",
    TILES.SANDSTONE,
    d,
    2,
  );
  BLOCK_DEFS[BLOCKS.QUARTZ_STAIRS_0 + d] = makeStair(
    BLOCKS.QUARTZ_STAIRS_0 + d,
    "Escada de Quartzo",
    TILES.QUARTZ,
    d,
    2,
  );
  BLOCK_DEFS[BLOCKS.STONE_BRICK_STAIRS_0 + d] = makeStair(
    BLOCKS.STONE_BRICK_STAIRS_0 + d,
    "Escada de Tijolo de Pedra",
    TILES.STONE_BRICK,
    d,
    2,
  );
}

/** True if `id` is a torch (light source). */
export function isTorch(id: BlockId): boolean {
  return id === BLOCKS.TORCH;
}

/** Returns the 4 directional variants for a given stair "base" id, or null. */
export function stairFamily(id: BlockId): [BlockId, BlockId, BlockId, BlockId] | null {
  const bases = [
    BLOCKS.OAK_STAIRS_0,
    BLOCKS.COBBLE_STAIRS_0,
    BLOCKS.STONE_STAIRS_0,
    BLOCKS.BRICK_STAIRS_0,
    BLOCKS.SANDSTONE_STAIRS_0,
    BLOCKS.QUARTZ_STAIRS_0,
    BLOCKS.STONE_BRICK_STAIRS_0,
  ];
  for (const b of bases) {
    if (id >= b && id <= b + 3)
      return [b, b + 1, b + 2, b + 3] as [BlockId, BlockId, BlockId, BlockId];
  }
  return null;
}

/** True if `id` is any stair variant (any material, any facing). */
export function isStair(id: BlockId): boolean {
  return stairFamily(id) !== null;
}

/** True if `id` is the canonical "base" (facing 0) stair entry — used to
 *  expose a single inventory icon per stair material. */
export function isStairBase(id: BlockId): boolean {
  return (
    id === BLOCKS.OAK_STAIRS_0 ||
    id === BLOCKS.COBBLE_STAIRS_0 ||
    id === BLOCKS.STONE_STAIRS_0 ||
    id === BLOCKS.BRICK_STAIRS_0 ||
    id === BLOCKS.SANDSTONE_STAIRS_0 ||
    id === BLOCKS.QUARTZ_STAIRS_0 ||
    id === BLOCKS.STONE_BRICK_STAIRS_0
  );
}

export const HOTBAR_BLOCKS: BlockId[] = [
  BLOCKS.GRASS,
  BLOCKS.DIRT,
  BLOCKS.STONE,
  BLOCKS.COBBLE,
  BLOCKS.WOOD,
  BLOCKS.PLANKS,
  BLOCKS.CRAFTING_TABLE,
  BLOCKS.SAND,
  BLOCKS.FURNACE,
  BLOCKS.SANDSTONE,
  BLOCKS.BIRCH_LOG,
  BLOCKS.PINE_LOG,
  BLOCKS.GLASS,
  BLOCKS.BRICK,
  BLOCKS.ICE,
  BLOCKS.PUMPKIN,
  BLOCKS.CACTUS,
  BLOCKS.OAK_STAIRS_0,
  BLOCKS.COBBLE_STAIRS_0,
  BLOCKS.STONE_STAIRS_0,
  BLOCKS.BRICK_STAIRS_0,
  BLOCKS.LAVA,
  BLOCKS.OBSIDIAN,
  BLOCKS.ENDER_PEARL,
  BLOCKS.DOOR_BASE,
  BLOCKS.BED_BASE,
  BLOCKS.CHEST,
  BLOCKS.MOSSY_COBBLE,
  BLOCKS.STONE_BRICK,
  BLOCKS.DARK_PLANKS,
  BLOCKS.QUARTZ,
  BLOCKS.NETHERRACK,
  BLOCKS.NETHER_BRICK,
  BLOCKS.BOOKSHELF,
  BLOCKS.CLAY,
  BLOCKS.TORCH,
];

export function isSolid(id: BlockId): boolean {
  if (id === BLOCKS.AIR) return false;
  const def = BLOCK_DEFS[id];
  return !!def?.solid;
}

export function isOpaque(id: BlockId): boolean {
  if (id === BLOCKS.AIR) return false;
  const def = BLOCK_DEFS[id];
  return !!def && !def.transparent;
}

/** Blocks affected by gravity (fall when no support below). */
export function isFalling(id: BlockId): boolean {
  return id === BLOCKS.SAND || id === BLOCKS.RED_SAND;
}

/** XP awarded when this block is mined (0 if none). */
export function xpForBreak(id: BlockId): number {
  switch (id) {
    case BLOCKS.COAL:
      return 1;
    case BLOCKS.IRON:
      return 2;
    case BLOCKS.GOLD:
      return 3;
    case BLOCKS.DIAMOND:
      return 5;
    case BLOCKS.OBSIDIAN:
      return 4;
    default:
      return 0;
  }
}

// What a block drops when broken (defaults to itself, except stone -> cobble, leaves -> air sometimes)
export function blockDrop(id: BlockId): BlockId {
  if (id === BLOCKS.STONE) return BLOCKS.COBBLE;
  if (id === BLOCKS.GRASS) return BLOCKS.DIRT;
  if (id === BLOCKS.LEAVES) return BLOCKS.AIR; // sometimes drops sapling, simplified
  if (isDoor(id)) return BLOCKS.DOOR_BASE;
  if (isBed(id)) return BLOCKS.BED_BASE;
  return id;
}

export const FOOD_RESTORE: Partial<Record<BlockId, number>> = {
  [BLOCKS.BEEF]: 6,
  [BLOCKS.PORK]: 6,
  [BLOCKS.MUTTON]: 5,
  [BLOCKS.CHICKEN]: 4,
  [BLOCKS.COOKED_BEEF]: 10,
  [BLOCKS.COOKED_PORK]: 10,
  [BLOCKS.COOKED_MUTTON]: 9,
  [BLOCKS.COOKED_CHICKEN]: 8,
  [BLOCKS.APPLE]: 4,
  [BLOCKS.BREAD]: 6,
};

// Heal granted on eating (used by FoodSystem).
export const FOOD_HEAL: Partial<Record<BlockId, number>> = {
  [BLOCKS.COOKED_BEEF]: 4,
  [BLOCKS.COOKED_PORK]: 4,
  [BLOCKS.COOKED_MUTTON]: 4,
  [BLOCKS.COOKED_CHICKEN]: 3,
  [BLOCKS.APPLE]: 2,
  [BLOCKS.BREAD]: 3,
};
