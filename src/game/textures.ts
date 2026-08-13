import * as THREE from "three";

// Tile indices in the 16x16-tile atlas (256x256 px). Each face references a tile.
export const TILES = {
  GRASS_TOP: 0,
  GRASS_SIDE: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  WOOD_TOP: 5,
  WOOD_SIDE: 6,
  LEAVES: 7,
  WATER: 8,
  BEDROCK: 9,
  COAL: 10,
  IRON: 11,
  GOLD: 12,
  DIAMOND: 13,
  SNOW: 14,
  PLANKS: 15,
  GLASS: 16,
  BRICK: 17,
  COBBLE: 18,
  STICK: 19,
  CRAFTING_TOP: 20,
  CRAFTING_SIDE: 21,
  FURNACE_TOP: 22,
  FURNACE_SIDE: 23,
  FURNACE_FRONT: 24,
  BEEF: 25,
  PORK: 26,
  MUTTON: 27,
  CHICKEN: 28,
  COOKED_BEEF: 29,
  COOKED_PORK: 30,
  COOKED_MUTTON: 31,
  COOKED_CHICKEN: 32,
  APPLE: 33,
  BREAD: 34,
  STONE_SMOOTH: 35,
  STONE_CRACKED: 36,
  // Phase 2 expansion
  SANDSTONE: 37,
  RED_SAND: 38,
  CACTUS_SIDE: 39,
  CACTUS_TOP: 40,
  ICE: 41,
  BIRCH_SIDE: 42,
  BIRCH_TOP: 43,
  BIRCH_PLANKS: 44,
  PINE_SIDE: 45,
  PINE_TOP: 46,
  PINE_PLANKS: 47,
  PINE_LEAVES: 48,
  BIRCH_LEAVES: 49,
  FLOWER_RED: 50,
  FLOWER_YELLOW: 51,
  TALL_GRASS: 52,
  PUMPKIN_SIDE: 53,
  PUMPKIN_TOP: 54,
  PUMPKIN_FRONT: 55,
  DEAD_BUSH: 56,
  FLOWER_BLUE: 57,
  FLOWER_PINK: 58,
  FLOWER_WHITE: 59,
  // Tools (4 kinds × 5 materials = 20)
  WOOD_SWORD: 60,
  STONE_SWORD: 61,
  IRON_SWORD: 62,
  GOLD_SWORD: 63,
  DIAMOND_SWORD: 64,
  WOOD_PICKAXE: 65,
  STONE_PICKAXE: 66,
  IRON_PICKAXE: 67,
  GOLD_PICKAXE: 68,
  DIAMOND_PICKAXE: 69,
  WOOD_AXE: 70,
  STONE_AXE: 71,
  IRON_AXE: 72,
  GOLD_AXE: 73,
  DIAMOND_AXE: 74,
  WOOD_SHOVEL: 75,
  STONE_SHOVEL: 76,
  IRON_SHOVEL: 77,
  GOLD_SHOVEL: 78,
  DIAMOND_SHOVEL: 79,
  STICK_ITEM: 80,
  ARROW: 81,
  LAVA: 82,
  OBSIDIAN: 83,
  ENDER_PEARL: 84,
  DOOR_TOP: 85,
  DOOR_BOTTOM: 86,
  BED_TOP_HEAD: 87,
  BED_TOP_FOOT: 88,
  BED_SIDE_HEAD: 89,
  BED_SIDE_FOOT: 90,
  BED_END_HEAD: 91,
  BED_END_FOOT: 92,
  CHEST_TOP: 93,
  CHEST_FRONT: 94,
  CHEST_SIDE: 95,
  // Wool — 16 colors, tiles 96..111
  WOOL_WHITE: 96,
  WOOL_ORANGE: 97,
  WOOL_MAGENTA: 98,
  WOOL_LIGHT_BLUE: 99,
  WOOL_YELLOW: 100,
  WOOL_LIME: 101,
  WOOL_PINK: 102,
  WOOL_GRAY: 103,
  WOOL_LIGHT_GRAY: 104,
  WOOL_CYAN: 105,
  WOOL_PURPLE: 106,
  WOOL_BLUE: 107,
  WOOL_BROWN: 108,
  WOOL_GREEN: 109,
  WOOL_RED: 110,
  WOOL_BLACK: 111,
  // ---- Phase 3 building blocks ----
  MOSSY_COBBLE: 112,
  STONE_BRICK: 113,
  DARK_PLANKS: 114,
  QUARTZ: 115,
  NETHERRACK: 116,
  NETHER_BRICK: 117,
  BOOKSHELF_SIDE: 118,
  BOOKSHELF_TOP: 119,
  CLAY: 120,
  TORCH: 121,
  TNT_SIDE: 122,
  TNT_TOP: 123,
  TNT_BOTTOM: 124,
  FLINT_AND_STEEL: 125,
} as const;

const TILE = 16;
const COLS = 16;
const SIZE = TILE * COLS; // 256

// Tiny seedable PRNG so textures are deterministic.
function mulberry(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hex(c: string) {
  return c.startsWith("#") ? c : `#${c}`;
}

function fillTile(
  ctx: CanvasRenderingContext2D,
  idx: number,
  base: string,
  draw: (px: (x: number, y: number, color: string) => void, rng: () => number) => void,
) {
  const cx = (idx % COLS) * TILE;
  const cy = Math.floor(idx / COLS) * TILE;
  // Sprite-style tiles pass a transparent base ("#00000000") — we must CLEAR
  // instead of fill, otherwise transparent fills composite over whatever
  // happens to be on the canvas (no opaque background = fully transparent tile).
  const transparentBase = base === "#00000000" || base === "00000000" || base === "transparent";
  if (transparentBase) {
    ctx.clearRect(cx, cy, TILE, TILE);
  } else {
    ctx.fillStyle = hex(base);
    ctx.fillRect(cx, cy, TILE, TILE);
  }
  const rng = mulberry(idx * 9173 + 7);
  const px = (x: number, y: number, color: string) => {
    ctx.fillStyle = hex(color);
    ctx.fillRect(cx + x, cy + y, 1, 1);
  };
  draw(px, rng);
}

// Helper: shade a hex by factor
function shade(c: string, f: number): string {
  const n = parseInt(c.replace("#", ""), 16);
  let r = (n >> 16) & 0xff,
    g = (n >> 8) & 0xff,
    b = n & 0xff;
  r = Math.max(0, Math.min(255, Math.round(r * f)));
  g = Math.max(0, Math.min(255, Math.round(g * f)));
  b = Math.max(0, Math.min(255, Math.round(b * f)));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

let _atlas: THREE.Texture | null = null;

export function getAtlasTexture(): THREE.Texture {
  if (_atlas) return _atlas;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  // Atlas starts fully transparent — tiles draw their own background.
  // No pink/magenta bleed for tiles that are sprite-only (flowers, foods, etc).
  ctx.clearRect(0, 0, SIZE, SIZE);

  // GRASS TOP
  fillTile(ctx, TILES.GRASS_TOP, "#5fa83a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#7cc04a");
        else if (r > 0.7) px(x, y, "#4d8a2c");
        else if (r > 0.6) px(x, y, "#3e6f22");
      }
  });
  // GRASS SIDE: top 4 rows green, rest dirt
  fillTile(ctx, TILES.GRASS_SIDE, "#8d6e63", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (y < 4) {
          px(x, y, r > 0.5 ? "#5fa83a" : "#4d8a2c");
        } else if (y === 4) {
          if (r > 0.5) px(x, y, "#5fa83a");
          else if (r > 0.3) px(x, y, "#6b4f3a");
        } else {
          if (r > 0.85) px(x, y, "#a0826d");
          else if (r > 0.6) px(x, y, "#6b4f3a");
          else if (r > 0.4) px(x, y, "#7a5b48");
        }
      }
  });
  // DIRT
  fillTile(ctx, TILES.DIRT, "#8d6e63", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.8) px(x, y, "#a0826d");
        else if (r > 0.55) px(x, y, "#6b4f3a");
        else if (r > 0.45) px(x, y, "#5a3f2c");
      }
  });
  // STONE
  fillTile(ctx, TILES.STONE, "#9a9a9a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#bababa");
        else if (r > 0.6) px(x, y, "#7d7d7d");
        else if (r > 0.5) px(x, y, "#6a6a6a");
      }
  });
  // COBBLESTONE
  fillTile(ctx, TILES.COBBLE, "#7a7a7a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const block = (Math.floor(x / 4) + Math.floor(y / 4)) % 2;
        const base = block ? "#8a8a8a" : "#6f6f6f";
        const r = rng();
        if (x % 4 === 0 || y % 4 === 0) px(x, y, "#3d3d3d");
        else if (r > 0.7) px(x, y, "#a5a5a5");
        else px(x, y, base);
      }
  });
  // SAND
  fillTile(ctx, TILES.SAND, "#f0d99b", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#fff0bb");
        else if (r > 0.65) px(x, y, "#d9bf80");
      }
  });
  // WOOD TOP (rings)
  fillTile(ctx, TILES.WOOD_TOP, "#b08a5a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const dx = x - 7.5,
          dy = y - 7.5;
        const d = Math.sqrt(dx * dx + dy * dy);
        const ring = Math.floor(d * 1.2) % 2;
        const r = rng();
        px(x, y, ring ? "#7a5a30" : "#a07644");
        if (r > 0.9) px(x, y, "#5a3e1c");
      }
  });
  // WOOD SIDE (vertical bark)
  fillTile(ctx, TILES.WOOD_SIDE, "#6b4a26", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const stripe = (x + Math.floor(rng() * 2)) % 4;
        if (stripe === 0) px(x, y, "#3a2410");
        else if (stripe === 1) px(x, y, "#7a5a30");
        else px(x, y, rng() > 0.7 ? "#8a6b3c" : "#6b4a26");
      }
  });
  // LEAVES
  fillTile(ctx, TILES.LEAVES, "#2f6e2a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#4ea63c");
        else if (r > 0.6) px(x, y, "#1f4e1a");
        else if (r > 0.4) px(x, y, "#3a8030");
        if (r > 0.95) px(x, y, "#0f2c0c");
      }
  });
  // WATER
  fillTile(ctx, TILES.WATER, "#2a6cd6", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const w = Math.sin((x + y * 0.5) * 0.6) * 0.5 + 0.5;
        if (w > 0.7) px(x, y, "#3f8ce6");
        else if (w < 0.3) px(x, y, "#1d57bf");
        if (rng() > 0.9) px(x, y, "#5fa3ee");
      }
  });
  // BEDROCK
  fillTile(ctx, TILES.BEDROCK, "#2a2a2a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.7) px(x, y, "#3d3d3d");
        else if (r > 0.5) px(x, y, "#1a1a1a");
        else if (r > 0.4) px(x, y, "#5a5a5a");
      }
  });
  // COAL ORE
  fillTile(ctx, TILES.COAL, "#9a9a9a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#bababa");
        else if (r > 0.6) px(x, y, "#7d7d7d");
      }
    // black blobs
    const blobs = [
      [3, 4],
      [10, 5],
      [5, 11],
      [12, 12],
    ];
    for (const [bx, by] of blobs) {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (rng() > 0.3) px(bx + dx, by + dy, "#1a1a1a");
        }
    }
  });
  // IRON ORE
  fillTile(ctx, TILES.IRON, "#9a9a9a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#bababa");
        else if (r > 0.6) px(x, y, "#7d7d7d");
      }
    const blobs = [
      [4, 5],
      [11, 6],
      [6, 12],
    ];
    for (const [bx, by] of blobs) {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (rng() > 0.4) px(bx + dx, by + dy, "#d6a878");
        }
    }
  });
  // GOLD ORE
  fillTile(ctx, TILES.GOLD, "#9a9a9a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#bababa");
        else if (r > 0.6) px(x, y, "#7d7d7d");
      }
    const blobs = [
      [3, 4],
      [10, 5],
      [5, 11],
      [12, 12],
    ];
    for (const [bx, by] of blobs) {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (rng() > 0.3) px(bx + dx, by + dy, "#fcd43d");
        }
    }
  });
  // DIAMOND ORE
  fillTile(ctx, TILES.DIAMOND, "#9a9a9a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#bababa");
        else if (r > 0.6) px(x, y, "#7d7d7d");
      }
    const blobs = [
      [4, 3],
      [11, 6],
      [6, 11],
      [12, 12],
    ];
    for (const [bx, by] of blobs) {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (rng() > 0.3) px(bx + dx, by + dy, "#5fe3d8");
        }
    }
  });
  // SNOW
  fillTile(ctx, TILES.SNOW, "#f0f4f8", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.9) px(x, y, "#ffffff");
        else if (r > 0.7) px(x, y, "#dfe7ee");
      }
  });
  // PLANKS (horizontal stripes)
  fillTile(ctx, TILES.PLANKS, "#a17854", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const row = Math.floor(y / 4);
        const r = rng();
        const base = row % 2 ? "#a17854" : "#8b6442";
        px(x, y, base);
        if (y % 4 === 0) px(x, y, "#5a3e26");
        if (
          (row === 0 && x === 6) ||
          (row === 1 && x === 11) ||
          (row === 2 && x === 3) ||
          (row === 3 && x === 9)
        )
          px(x, y, "#5a3e26");
        if (r > 0.92) px(x, y, "#6b4a2c");
      }
  });
  // GLASS (border + faint shine)
  fillTile(ctx, TILES.GLASS, "#cfeaff", (px) => {
    for (let i = 0; i < TILE; i++) {
      px(i, 0, "#a8d1e8");
      px(i, TILE - 1, "#a8d1e8");
      px(0, i, "#a8d1e8");
      px(TILE - 1, i, "#a8d1e8");
    }
    for (let i = 1; i < TILE - 1; i++) for (let j = 1; j < TILE - 1; j++) px(i, j, "#e6f4ff");
    // diagonal shine
    for (let i = 2; i < 6; i++) px(i, i, "#ffffff");
  });
  // BRICK
  fillTile(ctx, TILES.BRICK, "#a23a18", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const row = Math.floor(y / 4);
        const offset = row % 2 ? 4 : 0;
        const inX = (x + offset) % 8;
        if (y % 4 === 0 || inX === 0) px(x, y, "#d6d6d6");
        else {
          const r = rng();
          if (r > 0.85) px(x, y, "#c14a25");
          else if (r > 0.6) px(x, y, "#7a2810");
          else px(x, y, "#a23a18");
        }
      }
  });
  // STICK (item icon)
  fillTile(ctx, TILES.STICK, "#00000000", (px) => {
    // diagonal stick shape
    for (let i = 2; i < 14; i++) {
      px(i, 15 - i, "#7a5a30");
      px(i, 15 - i + 1, "#a07644");
      px(i, 15 - i - 1, "#5a3e1c");
    }
  });
  // CRAFTING TABLE TOP
  fillTile(ctx, TILES.CRAFTING_TOP, "#6b4a26", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        const grid = x % 5 === 0 || y % 5 === 0;
        if (grid) px(x, y, "#3a2410");
        else if (r > 0.8) px(x, y, "#a07644");
        else if (r > 0.5) px(x, y, "#7a5a30");
        else px(x, y, "#6b4a26");
      }
  });
  // CRAFTING TABLE SIDE
  fillTile(ctx, TILES.CRAFTING_SIDE, "#7a5a30", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.7 ? "#a07644" : r > 0.4 ? "#7a5a30" : "#5a3e1c");
      }
    // tool overlay (simple cross)
    for (let i = 4; i < 12; i++) {
      px(i, 8, "#cfcfcf");
      px(8, i, "#cfcfcf");
    }
  });

  // FURNACE TOP
  fillTile(ctx, TILES.FURNACE_TOP, "#4a4a4a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.7 ? "#6a6a6a" : r > 0.4 ? "#4a4a4a" : "#2e2e2e");
      }
    for (let i = 2; i < 14; i++) {
      px(i, 2, "#1a1a1a");
      px(i, 13, "#1a1a1a");
      px(2, i, "#1a1a1a");
      px(13, i, "#1a1a1a");
    }
  });
  // FURNACE SIDE (rough stone)
  fillTile(ctx, TILES.FURNACE_SIDE, "#5a5a5a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#7a7a7a");
        else if (r > 0.6) px(x, y, "#404040");
        else if (r > 0.45) px(x, y, "#5a5a5a");
        else px(x, y, "#2e2e2e");
      }
  });
  // FURNACE FRONT (opening + glow)
  fillTile(ctx, TILES.FURNACE_FRONT, "#5a5a5a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        px(x, y, rng() > 0.6 ? "#404040" : "#5a5a5a");
      }
    // door frame
    for (let y = 4; y <= 13; y++)
      for (let x = 3; x <= 12; x++) {
        const inX = x >= 4 && x <= 11,
          inY = y >= 5 && y <= 12;
        if (!inX || !inY) px(x, y, "#1a1a1a");
        else {
          // glow gradient
          const cy = (y - 5) / 7;
          if (cy < 0.3) px(x, y, "#ffd24a");
          else if (cy < 0.6) px(x, y, "#ff8a1f");
          else px(x, y, "#a02810");
        }
      }
    // hinges
    px(2, 6, "#2a2a2a");
    px(2, 11, "#2a2a2a");
    px(13, 6, "#2a2a2a");
    px(13, 11, "#2a2a2a");
  });

  // FOODS — chunky pixel meat / drumstick
  const meat = (idx: number, base: string, dark: string, light: string) => {
    fillTile(ctx, idx, "#00000000", (px, rng) => {
      // transparent corners
      for (let y = 0; y < TILE; y++)
        for (let x = 0; x < TILE; x++) {
          const dx = x - 7.5,
            dy = y - 7.5;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d > 7) continue;
          const r = rng();
          if (d > 6) px(x, y, dark);
          else if (r > 0.8) px(x, y, light);
          else if (r > 0.3) px(x, y, base);
          else px(x, y, dark);
        }
      // bone end
      px(2, 7, "#f0e6c8");
      px(3, 7, "#f0e6c8");
      px(2, 8, "#f0e6c8");
      px(3, 8, "#f0e6c8");
      px(1, 6, "#cfc4a4");
      px(1, 9, "#cfc4a4");
    });
  };
  meat(TILES.BEEF, "#c0392b", "#7b1f17", "#e57363");
  meat(TILES.PORK, "#f0a3a3", "#a85050", "#ffd0d0");
  meat(TILES.MUTTON, "#a0522d", "#5e2c10", "#d08a5a");
  meat(TILES.CHICKEN, "#f5deb3", "#a07840", "#fff2c8");
  meat(TILES.COOKED_BEEF, "#7a3a1a", "#3a1a08", "#a85a30");
  meat(TILES.COOKED_PORK, "#b86a4a", "#6a3a20", "#e09a78");
  meat(TILES.COOKED_MUTTON, "#6b3a1a", "#3a1a08", "#9a5a30");
  meat(TILES.COOKED_CHICKEN, "#c69b54", "#7a5424", "#e8c486");

  // APPLE
  fillTile(ctx, TILES.APPLE, "#00000000", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const dx = x - 7.5,
          dy = y - 7;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 6.5) continue;
        const r = rng();
        if (d > 5.5) px(x, y, "#7a1010");
        else if (r > 0.85) px(x, y, "#ff6a6a");
        else if (r > 0.5) px(x, y, "#d62828");
        else px(x, y, "#a01818");
      }
    // stem + leaf
    px(8, 1, "#5a3a18");
    px(8, 2, "#5a3a18");
    px(9, 2, "#3a8030");
    px(10, 2, "#3a8030");
    px(10, 3, "#2a6020");
  });

  // BREAD
  fillTile(ctx, TILES.BREAD, "#00000000", (px, rng) => {
    for (let y = 3; y < 13; y++)
      for (let x = 2; x < 14; x++) {
        const r = rng();
        const edge = x === 2 || x === 13 || y === 3 || y === 12;
        if (edge) px(x, y, "#7a4f24");
        else if (r > 0.85) px(x, y, "#e6c084");
        else if (r > 0.5) px(x, y, "#caa472");
        else px(x, y, "#a47a48");
      }
    // slashes
    for (let i = 4; i < 12; i++) {
      px(i, 6, "#7a4f24");
      px(i, 9, "#7a4f24");
    }
  });

  // STONE SMOOTH
  fillTile(ctx, TILES.STONE_SMOOTH, "#b5b5b5", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.92) px(x, y, "#c8c8c8");
        else if (r > 0.85) px(x, y, "#a8a8a8");
      }
    // border line
    for (let i = 0; i < TILE; i++) {
      px(i, 0, "#909090");
      px(i, TILE - 1, "#909090");
    }
  });

  // STONE CRACKED
  fillTile(ctx, TILES.STONE_CRACKED, "#8a8a8a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#a5a5a5");
        else if (r > 0.6) px(x, y, "#6a6a6a");
      }
    // cracks
    const cracks: [number, number][] = [
      [3, 2],
      [4, 3],
      [5, 4],
      [5, 5],
      [6, 6],
      [7, 6],
      [8, 7],
      [9, 8],
      [10, 9],
      [11, 10],
      [11, 11],
      [12, 12],
      [2, 11],
      [3, 12],
      [13, 4],
    ];
    for (const [cx, cy] of cracks) px(cx, cy, "#2a2a2a");
  });

  // ---- Phase 2 expansion tiles ----
  // SANDSTONE
  fillTile(ctx, TILES.SANDSTONE, "#e6cf8a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (y < 2 || y > 13) px(x, y, "#c9b070");
        else if (r > 0.85) px(x, y, "#f3e3a8");
        else if (r > 0.6) px(x, y, "#d4bb78");
      }
  });
  // RED SAND
  fillTile(ctx, TILES.RED_SAND, "#c97044", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#e08a5c");
        else if (r > 0.6) px(x, y, "#a85a30");
      }
  });
  // CACTUS
  fillTile(ctx, TILES.CACTUS_SIDE, "#3a7d2e", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const edge = x < 2 || x > 13;
        px(x, y, edge ? "#26521e" : rng() > 0.85 ? "#4ea33e" : "#3a7d2e");
      }
    for (let y = 1; y < TILE; y += 3) {
      px(2, y, "#f0eed0");
      px(13, y, "#f0eed0");
    }
  });
  fillTile(ctx, TILES.CACTUS_TOP, "#4ea33e", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const edge = x < 2 || x > 13 || y < 2 || y > 13;
        px(x, y, edge ? "#26521e" : rng() > 0.7 ? "#5cb84a" : "#4ea33e");
      }
  });
  // ICE
  fillTile(ctx, TILES.ICE, "#a8d8f0", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#e0f4ff");
        else if (r > 0.55) px(x, y, "#80c0e0");
      }
    for (let i = 2; i < 6; i++) px(i, i, "#ffffff");
  });
  // BIRCH
  fillTile(ctx, TILES.BIRCH_SIDE, "#e8e2d4", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        px(x, y, rng() > 0.9 ? "#2a2a2a" : rng() > 0.5 ? "#f4f0e2" : "#dcd6c8");
      }
    for (let y = 0; y < TILE; y++) {
      if (rng() > 0.7) px(2, y, "#1a1a1a");
      if (rng() > 0.7) px(11, y, "#1a1a1a");
    }
  });
  fillTile(ctx, TILES.BIRCH_TOP, "#d8d2c4", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const dx = x - 7.5,
          dy = y - 7.5;
        const d = Math.sqrt(dx * dx + dy * dy);
        const ring = Math.floor(d * 1.2) % 2;
        px(x, y, ring ? "#a89e8a" : "#d8d2c4");
        if (rng() > 0.92) px(x, y, "#7a6e5a");
      }
  });
  fillTile(ctx, TILES.BIRCH_PLANKS, "#d8c8a0", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const row = Math.floor(y / 4);
        const base = row % 2 ? "#d8c8a0" : "#bfa878";
        px(x, y, base);
        if (y % 4 === 0) px(x, y, "#7a6438");
        if (rng() > 0.92) px(x, y, "#9e8a5c");
      }
  });
  // PINE
  fillTile(ctx, TILES.PINE_SIDE, "#3e2a14", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const stripe = (x + Math.floor(rng() * 2)) % 4;
        if (stripe === 0) px(x, y, "#1a1006");
        else if (stripe === 1) px(x, y, "#5a3a1c");
        else px(x, y, rng() > 0.7 ? "#6a4a2c" : "#3e2a14");
      }
  });
  fillTile(ctx, TILES.PINE_TOP, "#7a5a30", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const dx = x - 7.5,
          dy = y - 7.5;
        const d = Math.sqrt(dx * dx + dy * dy);
        const ring = Math.floor(d * 1.5) % 2;
        px(x, y, ring ? "#4a3a1c" : "#7a5a30");
        if (rng() > 0.9) px(x, y, "#2a1a08");
      }
  });
  fillTile(ctx, TILES.PINE_PLANKS, "#8a6a3a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const row = Math.floor(y / 4);
        const base = row % 2 ? "#8a6a3a" : "#6a4a26";
        px(x, y, base);
        if (y % 4 === 0) px(x, y, "#3a2410");
        if (rng() > 0.92) px(x, y, "#a07644");
      }
  });
  // PINE_LEAVES (darker)
  fillTile(ctx, TILES.PINE_LEAVES, "#1f4e1a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#2f6e2a");
        else if (r > 0.6) px(x, y, "#0f2c0c");
        else if (r > 0.4) px(x, y, "#26581f");
      }
  });
  // BIRCH_LEAVES (lighter)
  fillTile(ctx, TILES.BIRCH_LEAVES, "#7eb56a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#a8d68a");
        else if (r > 0.6) px(x, y, "#5a8a48");
        else if (r > 0.4) px(x, y, "#7eb56a");
      }
  });
  // ---- Flowers — Minecraft-style centered sprites on transparent tile ----
  // Each is a small bloom that lives in the middle-bottom of the 16x16 tile,
  // intended to be rendered as TWO crossed quads (X-shape) by the mesher.
  function drawFlower(tile: number, petal: string, petal2: string, center: string) {
    fillTile(ctx, tile, "#00000000", (px) => {
      // stem
      for (let y = 9; y < 14; y++) px(7, y, "#2f6b22");
      for (let y = 9; y < 14; y++) px(8, y, "#3a8030");
      // leaf
      px(6, 11, "#3a8030");
      px(9, 10, "#3a8030");
      // bloom — 4-petal cross around center
      const petals: [number, number][] = [
        [7, 6],
        [8, 6],
        [6, 7],
        [9, 7],
        [7, 8],
        [8, 8],
      ];
      for (const [x, y] of petals) px(x, y, petal);
      // petal highlights
      px(6, 6, petal2);
      px(9, 6, petal2);
      px(6, 8, petal2);
      px(9, 8, petal2);
      // pistil center
      px(7, 7, center);
      px(8, 7, center);
    });
  }
  drawFlower(TILES.FLOWER_RED, "#d62828", "#a01818", "#fcd43d");
  drawFlower(TILES.FLOWER_YELLOW, "#fcd43d", "#caa410", "#a85a10");
  drawFlower(TILES.FLOWER_BLUE, "#3a7adf", "#1f4ea8", "#fcd43d");
  drawFlower(TILES.FLOWER_PINK, "#e89bd6", "#b86a9e", "#fcd43d");
  drawFlower(TILES.FLOWER_WHITE, "#f0f0f0", "#bdbdbd", "#fcd43d");
  // TALL GRASS
  fillTile(ctx, TILES.TALL_GRASS, "#00000000", (px, rng) => {
    for (let x = 2; x < 14; x++) {
      const h = 6 + Math.floor(rng() * 6);
      for (let y = 15; y >= 15 - h; y--) {
        if (rng() > 0.3) px(x, y, rng() > 0.5 ? "#5fa83a" : "#3a8030");
      }
    }
  });
  // DEAD BUSH
  fillTile(ctx, TILES.DEAD_BUSH, "#00000000", (px, rng) => {
    for (let x = 3; x < 13; x++) {
      const h = 4 + Math.floor(rng() * 5);
      for (let y = 15; y >= 15 - h; y--) {
        if (rng() > 0.4) px(x, y, rng() > 0.5 ? "#7a5a30" : "#5a3e1c");
      }
    }
  });
  // PUMPKIN
  fillTile(ctx, TILES.PUMPKIN_SIDE, "#d97a18", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const stripe = x % 4;
        if (stripe === 0) px(x, y, "#9c5410");
        else px(x, y, rng() > 0.85 ? "#f0a040" : rng() > 0.5 ? "#d97a18" : "#b86214");
      }
  });
  fillTile(ctx, TILES.PUMPKIN_TOP, "#9c5410", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        px(x, y, rng() > 0.7 ? "#7a4010" : "#9c5410");
      }
    // stem
    for (let y = 5; y < 11; y++) for (let x = 5; x < 11; x++) px(x, y, "#3a8030");
    px(7, 6, "#5fa83a");
    px(8, 8, "#5fa83a");
  });
  fillTile(ctx, TILES.PUMPKIN_FRONT, "#d97a18", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const stripe = x % 4;
        if (stripe === 0) px(x, y, "#9c5410");
        else px(x, y, rng() > 0.85 ? "#f0a040" : "#d97a18");
      }
    // jack-o-lantern face
    const tri1: [number, number][] = [
      [4, 5],
      [5, 5],
      [5, 6],
      [3, 6],
      [4, 6],
    ];
    const tri2: [number, number][] = [
      [10, 5],
      [11, 5],
      [10, 6],
      [11, 6],
      [12, 6],
    ];
    for (const [x, y] of [...tri1, ...tri2]) px(x, y, "#1a0a04");
    // mouth
    for (let x = 4; x < 12; x++) px(x, 10, "#1a0a04");
    px(5, 9, "#1a0a04");
    px(8, 9, "#1a0a04");
    px(11, 9, "#1a0a04");
    px(6, 11, "#1a0a04");
    px(10, 11, "#1a0a04");
  });

  void shade;

  // ---------- Tool icons ----------
  // Each tool is a small pixel sprite on transparent background.
  // Handle = brown stick going from bottom-left toward top-right;
  // Head = colored shape at the top-right depending on the tool kind.
  type ToolKindLocal = "sword" | "pickaxe" | "axe" | "shovel";
  const matColors: Record<string, [string, string, string]> = {
    // [base, light, dark]
    wood: ["#a07644", "#caa472", "#6b4f2c"],
    stone: ["#8a8a8a", "#bababa", "#5a5a5a"],
    iron: ["#d4d4d4", "#f0f0f0", "#888888"],
    gold: ["#fcd43d", "#fff09c", "#a87a10"],
    diamond: ["#5fe3d8", "#a8f4ee", "#1f8b86"],
  };
  function drawTool(tile: number, kind: ToolKindLocal, mat: keyof typeof matColors) {
    const [base, light, dark] = matColors[mat];
    fillTile(ctx, tile, "#00000000", (px) => {
      // Minecraft-style diagonal handle from bottom-left to upper-right.
      // Handle pixels: (3,15) → (10,8). Two-pixel-wide for body.
      const stickBase = "#a07644",
        stickHi = "#caa472",
        stickLo = "#3e2a14";
      for (let i = 0; i < 8; i++) {
        const x = 3 + i,
          y = 15 - i;
        px(x, y, stickLo);
        px(x + 1, y, stickBase);
        px(x + 1, y - 1, stickHi);
      }
      if (kind === "sword") {
        // Vertical-ish blade along upper-right diagonal, pointed tip.
        const blade: [number, number][] = [
          [9, 7],
          [10, 6],
          [11, 5],
          [12, 4],
          [13, 3],
          [14, 2],
          [15, 1],
          [10, 7],
          [11, 6],
          [12, 5],
          [13, 4],
          [14, 3],
        ];
        for (const [x, y] of blade) px(x, y, base);
        // bright edge
        px(15, 1, light);
        px(14, 1, light);
        px(13, 2, light);
        px(12, 3, light);
        px(11, 4, light);
        // dark spine
        px(9, 8, dark);
        px(10, 8, dark);
        px(11, 7, dark);
        px(12, 6, dark);
        px(13, 5, dark);
        px(14, 4, dark);
        // crossguard
        px(7, 9, dark);
        px(8, 8, dark);
        px(9, 9, dark);
        px(8, 9, base);
      } else if (kind === "pickaxe") {
        // Wide horizontal pick head with two slanted points.
        for (let x = 4; x <= 13; x++) px(x, 3, base);
        for (let x = 5; x <= 12; x++) px(x, 4, dark);
        for (let x = 6; x <= 11; x++) px(x, 5, base);
        // Top highlight
        for (let x = 5; x <= 12; x++) px(x, 2, light);
        // Pointed spikes
        px(3, 4, base);
        px(2, 5, base);
        px(2, 4, light);
        px(14, 4, base);
        px(15, 5, base);
        px(15, 4, light);
        // Connector to handle
        px(8, 6, dark);
        px(9, 6, dark);
        px(8, 7, stickLo);
      } else if (kind === "axe") {
        // Asymmetric axe head: broad on the right, taper on the left.
        for (let y = 2; y <= 7; y++) for (let x = 9; x <= 13; x++) px(x, y, base);
        // Cutting edge — slanted on right
        px(14, 3, base);
        px(14, 4, base);
        px(14, 5, base);
        px(14, 6, base);
        px(15, 4, base);
        px(15, 5, base);
        // Edge highlight
        px(15, 4, light);
        px(15, 5, light);
        px(14, 3, light);
        // Top + left dark outline
        for (let x = 9; x <= 13; x++) px(x, 1, dark);
        for (let x = 9; x <= 13; x++) px(x, 8, dark);
        for (let y = 2; y <= 7; y++) px(8, y, dark);
        // Connector to handle
        px(10, 8, stickLo);
        px(11, 9, stickBase);
      } else {
        // shovel
        // Narrow tapered blade, ~3 pixels wide.
        const blade: [number, number][] = [
          [10, 6],
          [11, 5],
          [12, 4],
          [13, 3],
          [11, 6],
          [12, 5],
          [13, 4],
          [14, 3],
          [12, 6],
          [13, 5],
          [14, 4],
        ];
        for (const [x, y] of blade) px(x, y, base);
        // Edge highlight
        px(13, 3, light);
        px(14, 3, light);
        px(14, 4, light);
        // Dark side
        px(10, 7, dark);
        px(11, 7, dark);
        px(12, 7, dark);
        px(13, 6, dark);
        // Tip
        px(15, 3, light);
      }
    });
  }
  // Generate all 20 tool tiles
  const toolMats: Array<keyof typeof matColors> = ["wood", "stone", "iron", "gold", "diamond"];
  toolMats.forEach((mat, i) => {
    drawTool(TILES.WOOD_SWORD + i, "sword", mat);
    drawTool(TILES.WOOD_PICKAXE + i, "pickaxe", mat);
    drawTool(TILES.WOOD_AXE + i, "axe", mat);
    drawTool(TILES.WOOD_SHOVEL + i, "shovel", mat);
  });
  // Stick item — simple diagonal brown line
  fillTile(ctx, TILES.STICK_ITEM, "#00000000", (px) => {
    for (let i = 0; i < 10; i++) {
      px(3 + i, 12 - i, "#6b4f2c");
      px(4 + i, 12 - i, "#a07644");
      if (12 - i + 1 < 16) px(3 + i, 13 - i, "#3e2a14");
    }
  });
  // Arrow — for skeleton projectile (HUD only)
  fillTile(ctx, TILES.ARROW, "#00000000", (px) => {
    for (let i = 0; i < 10; i++) px(2 + i, 8 - Math.floor(i / 4), "#a07644");
    px(13, 7, "#d4d4d4");
    px(14, 7, "#f0f0f0");
    px(15, 7, "#888");
    px(2, 6, "#fff");
    px(2, 9, "#fff");
  });
  // LAVA — bright orange with bubbling hotspots
  fillTile(ctx, TILES.LAVA, "#d83a00", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const w = Math.sin(x * 0.7 + y * 0.4) * 0.5 + 0.5;
        if (w > 0.75) px(x, y, "#ffb200");
        else if (w < 0.25) px(x, y, "#9a1a00");
        if (rng() > 0.93) px(x, y, "#ffe066");
        else if (rng() > 0.9) px(x, y, "#5a0a00");
      }
  });
  // OBSIDIAN — dark purple-black with subtle violet sparks
  fillTile(ctx, TILES.OBSIDIAN, "#16101e", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.92) px(x, y, "#3a2a55");
        else if (r > 0.78) px(x, y, "#231832");
        else if (r > 0.7) px(x, y, "#0a0610");
      }
  });
  // ENDER PEARL — turquoise sphere with shine
  fillTile(ctx, TILES.ENDER_PEARL, "#00000000", (px) => {
    const cx = 8,
      cy = 8,
      R = 5;
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const dx = x - cx,
          dy = y - cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= R) {
          if (d < 2) px(x, y, "#bff5e2");
          else if (d < 3.5) px(x, y, "#5fd1a4");
          else if (d < 4.5) px(x, y, "#1f7a5a");
          else px(x, y, "#0a3a2c");
        }
      }
    px(6, 6, "#eafff4");
    px(7, 6, "#eafff4");
    px(6, 7, "#bff5e2");
  });
  // DOOR BOTTOM — wooden plank panel with handle
  fillTile(ctx, TILES.DOOR_BOTTOM, "#a07644", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const stripe = (x + Math.floor(rng() * 2)) % 4;
        if (x === 0 || x === TILE - 1 || y === TILE - 1) px(x, y, "#3a2410");
        else if (stripe === 0) px(x, y, "#7a5a30");
        else if (stripe === 1) px(x, y, "#a07644");
        else px(x, y, rng() > 0.7 ? "#b88a55" : "#8a6635");
      }
    // handle
    px(13, 8, "#222");
    px(13, 9, "#222");
    px(12, 8, "#444");
  });
  // DOOR TOP — same wood, with horizontal divider + small window
  fillTile(ctx, TILES.DOOR_TOP, "#a07644", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const stripe = (x + Math.floor(rng() * 2)) % 4;
        if (x === 0 || x === TILE - 1 || y === 0) px(x, y, "#3a2410");
        else if (stripe === 0) px(x, y, "#7a5a30");
        else if (stripe === 1) px(x, y, "#a07644");
        else px(x, y, rng() > 0.7 ? "#b88a55" : "#8a6635");
      }
    // small window (4x4)
    for (let y = 4; y < 8; y++) for (let x = 6; x < 10; x++) px(x, y, "#3a2410");
    for (let y = 5; y < 7; y++) for (let x = 7; x < 9; x++) px(x, y, "#7fb8d8");
    px(13, 9, "#222");
  });

  // ===== BED TILES =====
  // BED top — head half: red sheet + white pillow
  fillTile(ctx, TILES.BED_TOP_HEAD, "#c0392b", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.85 ? "#e0594b" : r > 0.6 ? "#a02a1e" : "#c0392b");
      }
    // Pillow at head end (y=1..6, x=2..13)
    for (let y = 1; y < 7; y++)
      for (let x = 2; x < 14; x++) {
        const r = rng();
        px(x, y, r > 0.7 ? "#ffffff" : "#e8e8e8");
      }
    // pillow shadow border
    for (let x = 2; x < 14; x++) px(x, 7, "#9c9c9c");
    px(1, 1, "#7a1e15");
    px(14, 1, "#7a1e15");
  });
  // BED top — foot half: just red sheet
  fillTile(ctx, TILES.BED_TOP_FOOT, "#c0392b", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.85 ? "#e0594b" : r > 0.6 ? "#a02a1e" : "#c0392b");
      }
    // foot bump (white blanket fold)
    for (let x = 1; x < 15; x++) {
      px(x, 14, "#e8e8e8");
      px(x, 15, "#cfcfcf");
    }
  });
  // BED side — head half (long side, includes upper red mattress + lower wood frame)
  fillTile(ctx, TILES.BED_SIDE_HEAD, "#7a5a30", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        if (y < 9) {
          const r = rng();
          px(x, y, r > 0.85 ? "#e0594b" : r > 0.6 ? "#a02a1e" : "#c0392b");
        } else {
          const r = rng();
          px(x, y, r > 0.7 ? "#a07644" : r > 0.4 ? "#7a5a30" : "#5a3f1c");
        }
      }
    // pillow stripe near top
    for (let x = 2; x < 14; x++) px(x, 0, "#ffffff");
  });
  // BED side — foot half
  fillTile(ctx, TILES.BED_SIDE_FOOT, "#7a5a30", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        if (y < 9) {
          const r = rng();
          px(x, y, r > 0.85 ? "#e0594b" : r > 0.6 ? "#a02a1e" : "#c0392b");
        } else {
          const r = rng();
          px(x, y, r > 0.7 ? "#a07644" : r > 0.4 ? "#7a5a30" : "#5a3f1c");
        }
      }
    // foot legs (small dark verticals)
    for (let y = 12; y < 16; y++) {
      px(1, y, "#3a2410");
      px(14, y, "#3a2410");
    }
  });
  // BED end — head end (the wall behind pillow)
  fillTile(ctx, TILES.BED_END_HEAD, "#7a5a30", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        if (y < 9) {
          const r = rng();
          px(x, y, r > 0.7 ? "#ffffff" : "#e8e8e8");
        } else {
          const r = rng();
          px(x, y, r > 0.7 ? "#a07644" : "#7a5a30");
        }
      }
  });
  // BED end — foot end (footboard)
  fillTile(ctx, TILES.BED_END_FOOT, "#7a5a30", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        if (y < 9) {
          const r = rng();
          px(x, y, r > 0.85 ? "#e0594b" : r > 0.6 ? "#a02a1e" : "#c0392b");
        } else {
          const r = rng();
          px(x, y, r > 0.7 ? "#a07644" : "#7a5a30");
        }
      }
    for (let y = 12; y < 16; y++) {
      px(1, y, "#3a2410");
      px(14, y, "#3a2410");
    }
  });

  // ===== CHEST TILES =====
  fillTile(ctx, TILES.CHEST_TOP, "#7a5a30", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        if (x === 0 || x === TILE - 1 || y === 0 || y === TILE - 1) px(x, y, "#3a2410");
        else {
          const r = rng();
          px(x, y, r > 0.7 ? "#a07644" : r > 0.4 ? "#7a5a30" : "#5a3f1c");
        }
      }
    // metal hinge band
    for (let x = 6; x < 10; x++) {
      px(x, 0, "#3a3a3a");
      px(x, 1, "#5a5a5a");
    }
  });
  fillTile(ctx, TILES.CHEST_FRONT, "#7a5a30", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        if (x === 0 || x === TILE - 1 || y === 0 || y === TILE - 1) px(x, y, "#3a2410");
        else {
          const r = rng();
          px(x, y, r > 0.7 ? "#a07644" : r > 0.4 ? "#7a5a30" : "#5a3f1c");
        }
      }
    // horizontal divider (lid line)
    for (let x = 1; x < TILE - 1; x++) px(x, 6, "#3a2410");
    // lock plate
    for (let y = 5; y < 9; y++) for (let x = 7; x < 10; x++) px(x, y, "#444");
    px(8, 6, "#bba657");
    px(8, 7, "#000");
  });
  fillTile(ctx, TILES.CHEST_SIDE, "#7a5a30", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        if (x === 0 || x === TILE - 1 || y === 0 || y === TILE - 1) px(x, y, "#3a2410");
        else {
          const r = rng();
          px(x, y, r > 0.7 ? "#a07644" : r > 0.4 ? "#7a5a30" : "#5a3f1c");
        }
      }
    for (let x = 1; x < TILE - 1; x++) px(x, 6, "#3a2410");
  });

  // ===== WOOL TILES (16 colors) =====
  const WOOL_TILES: Array<[number, string]> = [
    [TILES.WOOL_WHITE, "#e9ecec"],
    [TILES.WOOL_ORANGE, "#f07613"],
    [TILES.WOOL_MAGENTA, "#bd44b3"],
    [TILES.WOOL_LIGHT_BLUE, "#3aafd9"],
    [TILES.WOOL_YELLOW, "#f8c627"],
    [TILES.WOOL_LIME, "#70b919"],
    [TILES.WOOL_PINK, "#ed8da9"],
    [TILES.WOOL_GRAY, "#3e4447"],
    [TILES.WOOL_LIGHT_GRAY, "#8e8e86"],
    [TILES.WOOL_CYAN, "#158991"],
    [TILES.WOOL_PURPLE, "#792aac"],
    [TILES.WOOL_BLUE, "#35399d"],
    [TILES.WOOL_BROWN, "#724728"],
    [TILES.WOOL_GREEN, "#546d1b"],
    [TILES.WOOL_RED, "#a32c28"],
    [TILES.WOOL_BLACK, "#1a1a1e"],
  ];
  for (const [idx, base] of WOOL_TILES) {
    fillTile(ctx, idx, base, (px, rng) => {
      for (let y = 0; y < TILE; y++)
        for (let x = 0; x < TILE; x++) {
          const r = rng();
          if (r > 0.85) px(x, y, shade(base, 1.15));
          else if (r > 0.55) px(x, y, shade(base, 0.92));
          else if (r > 0.45) px(x, y, shade(base, 0.78));
        }
    });
  }

  // ===== Phase 3 building blocks =====
  // Mossy cobblestone — cobble base with green moss patches
  fillTile(ctx, TILES.MOSSY_COBBLE, "#7a7a7a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.85) px(x, y, "#5a5a5a");
        else if (r > 0.55) px(x, y, "#6e6e6e");
        else px(x, y, "#8a8a8a");
      }
    // moss splotches
    for (let i = 0; i < 22; i++) {
      const x = Math.floor(rng() * TILE),
        y = Math.floor(rng() * TILE);
      px(x, y, rng() > 0.5 ? "#3f6a2a" : "#558b2f");
    }
    // crack outlines
    for (let x = 0; x < TILE; x++) px(x, 7, "#3a3a3a");
    for (let y = 0; y < TILE; y++) px(7, y, "#3a3a3a");
  });
  // Stone bricks — neat rectangular grid
  fillTile(ctx, TILES.STONE_BRICK, "#9a9a9a", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.7 ? "#888" : r > 0.3 ? "#9a9a9a" : "#aaa");
      }
    // mortar lines
    for (let x = 0; x < TILE; x++) {
      px(x, 0, "#5a5a5a");
      px(x, 8, "#5a5a5a");
    }
    for (let y = 0; y < 8; y++) px(0, y, "#5a5a5a");
    for (let y = 8; y < TILE; y++) px(8, y, "#5a5a5a");
  });
  // Dark oak planks — deep brown with horizontal grain
  fillTile(ctx, TILES.DARK_PLANKS, "#4a2e16", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.7 ? "#3a230f" : r > 0.3 ? "#4a2e16" : "#5a3a1d");
      }
    for (let x = 0; x < TILE; x++) {
      px(x, 4, "#2e1a08");
      px(x, 11, "#2e1a08");
    }
  });
  // Quartz block — pure white with faint vertical lines
  fillTile(ctx, TILES.QUARTZ, "#ece6dd", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.85 ? "#fff" : r > 0.5 ? "#ece6dd" : "#dcd4c8");
      }
    for (let y = 1; y < TILE - 1; y++) px(0, y, "#c0b8aa");
  });
  // Netherrack — dark red mottled
  fillTile(ctx, TILES.NETHERRACK, "#6a1414", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        if (r > 0.8) px(x, y, "#3a0a0a");
        else if (r > 0.45) px(x, y, "#5a1010");
        else if (r > 0.2) px(x, y, "#6a1414");
        else px(x, y, "#831a1a");
      }
  });
  // Nether brick — very dark red brick pattern
  fillTile(ctx, TILES.NETHER_BRICK, "#2a0808", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.7 ? "#1a0404" : r > 0.3 ? "#2a0808" : "#3a0c0c");
      }
    for (let x = 0; x < TILE; x++) {
      px(x, 0, "#0a0202");
      px(x, 8, "#0a0202");
    }
    for (let y = 0; y < 8; y++) px(0, y, "#0a0202");
    for (let y = 8; y < TILE; y++) px(8, y, "#0a0202");
  });
  // Bookshelf — planks + book spines
  fillTile(ctx, TILES.BOOKSHELF_TOP, "#a1887f", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.7 ? "#7a5a30" : r > 0.4 ? "#8a6a3a" : "#a1887f");
      }
  });
  fillTile(ctx, TILES.BOOKSHELF_SIDE, "#a1887f", (px, rng) => {
    // top + bottom plank borders
    for (let x = 0; x < TILE; x++) for (let y = 0; y < 2; y++) px(x, y, "#7a5a30");
    for (let x = 0; x < TILE; x++) for (let y = 14; y < TILE; y++) px(x, y, "#7a5a30");
    // book spines in two rows
    const spineColors = [
      "#a32c28",
      "#1f7a5a",
      "#35399d",
      "#f8c627",
      "#792aac",
      "#bd44b3",
      "#558b2f",
      "#caa472",
    ];
    for (let row = 0; row < 2; row++) {
      const y0 = 2 + row * 6;
      let x = 0;
      while (x < TILE) {
        const w = 1 + Math.floor(rng() * 2); // 1-2 px wide spines
        const c = spineColors[Math.floor(rng() * spineColors.length)];
        for (let dx = 0; dx < w && x + dx < TILE; dx++)
          for (let dy = 0; dy < 6; dy++) px(x + dx, y0 + dy, c);
        // gap between books
        if (x + w < TILE) px(x + w, y0 + 1, "#3a230f");
        x += w + 1;
      }
    }
  });
  // Clay — light bluish gray, smooth
  fillTile(ctx, TILES.CLAY, "#a6b0bf", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.8 ? "#9aa4b3" : r > 0.4 ? "#a6b0bf" : "#b4bccb");
      }
  });

  // TORCH — Minecraft-style: thin wooden stick with bright flame on top.
  // Drawn over a transparent background so it works as a cross-sprite.
  fillTile(ctx, TILES.TORCH, "#00000000", (px) => {
    // stick (centered, lower 2/3)
    const stickX = 7;
    const stickW = 2;
    for (let y = 6; y < 16; y++) {
      px(stickX, y, "#7a4a1a");
      px(stickX + 1, y, "#a06a2a");
    }
    // dark base shadow
    px(stickX, 15, "#5a3010");
    px(stickX + 1, 15, "#5a3010");
    // flame head — orange/yellow with bright core
    // outer dark glow
    px(6, 5, "#a04a10");
    px(7, 5, "#c0640f");
    px(8, 5, "#c0640f");
    px(9, 5, "#a04a10");
    px(6, 4, "#c0640f");
    px(7, 4, "#ff8a1a");
    px(8, 4, "#ff8a1a");
    px(9, 4, "#c0640f");
    px(6, 3, "#ff8a1a");
    px(7, 3, "#ffc83a");
    px(8, 3, "#ffc83a");
    px(9, 3, "#ff8a1a");
    px(7, 2, "#ffe070");
    px(8, 2, "#ffe070");
    // top tip
    px(7, 1, "#fff5b0");
    px(8, 1, "#fff5b0");
  });

  // TNT — red stick of dynamite. Sides: red with white "TNT" letters.
  fillTile(ctx, TILES.TNT_SIDE, "#b53121", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.8 ? "#d23a26" : r > 0.4 ? "#b53121" : "#8a2515");
      }
    // top + bottom binder bands
    for (let x = 0; x < TILE; x++) {
      px(x, 0, "#2a1a08");
      px(x, 1, "#5a3a1a");
      px(x, 14, "#5a3a1a");
      px(x, 15, "#2a1a08");
    }
    // "TNT" white letters (3x3 blocks)
    const letters = [
      [1, 1, 1, 0, 1, 0, 1, 1, 1], // T
      [1, 0, 1, 1, 1, 1, 1, 0, 1], // N
      [1, 1, 1, 0, 1, 0, 0, 1, 0], // T
    ];
    const startX = 2,
      startY = 6;
    for (let L = 0; L < 3; L++) {
      const lx = startX + L * 4;
      const pat = letters[L];
      for (let i = 0; i < 9; i++)
        if (pat[i]) px(lx + (i % 3), startY + Math.floor(i / 3), "#ffffff");
    }
  });
  // TNT top — fuse on a red background
  fillTile(ctx, TILES.TNT_TOP, "#b53121", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.8 ? "#d23a26" : r > 0.4 ? "#b53121" : "#8a2515");
      }
    // gray plate at center
    for (let y = 5; y < 11; y++) for (let x = 5; x < 11; x++) px(x, y, "#7a7a7a");
    for (let y = 5; y < 11; y++)
      for (let x = 5; x < 11; x++) if ((x + y) % 2 === 0) px(x, y, "#9a9a9a");
    // fuse coil
    px(7, 6, "#3a230f");
    px(8, 6, "#3a230f");
    px(8, 7, "#3a230f");
    px(9, 7, "#3a230f");
    px(7, 8, "#3a230f");
    px(6, 7, "#3a230f");
  });
  // TNT bottom — plain red
  fillTile(ctx, TILES.TNT_BOTTOM, "#8a2515", (px, rng) => {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const r = rng();
        px(x, y, r > 0.7 ? "#5a1810" : "#8a2515");
      }
  });

  // FLINT & STEEL — wooden handle + curved iron striker, drawn as item.
  fillTile(ctx, TILES.FLINT_AND_STEEL, "#00000000", (px) => {
    // handle (brown stick)
    for (let i = 0; i < 8; i++) {
      const x = 3 + i,
        y = 12 - i;
      px(x, y, "#7a4a1a");
      px(x, y + 1, "#a06a2a");
      px(x, y - 1, "#5a3010");
    }
    // iron striker (light gray curve)
    px(9, 4, "#c0c0c0");
    px(10, 4, "#e0e0e0");
    px(11, 5, "#c0c0c0");
    px(11, 6, "#a0a0a0");
    px(10, 7, "#c0c0c0");
    px(9, 7, "#a0a0a0");
    // flint chip (gray)
    px(7, 5, "#4a4a4a");
    px(8, 5, "#3a3a3a");
    px(8, 6, "#2a2a2a");
    // spark
    px(10, 3, "#ffd86a");
    px(11, 4, "#fff5b0");
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  // Keep crisp texels up close while using pixel-preserving mip levels at a
  // distance. This greatly reduces crawling/shimmering across large terrain.
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _atlas = tex;
  return tex;
}

// Returns [u0, v0, u1, v1] for a tile (with flipY=false convention).
export function tileUV(idx: number): [number, number, number, number] {
  const c = idx % COLS;
  const r = Math.floor(idx / COLS);
  const u0 = c / COLS;
  const v0 = r / COLS;
  const u1 = (c + 1) / COLS;
  const v1 = (r + 1) / COLS;
  return [u0, v0, u1, v1];
}

// Render a single tile to a small data URL for HUD icons.
export function tileDataURL(idx: number, size = 32): string {
  const atlas = getAtlasTexture().image as HTMLCanvasElement;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const col = idx % COLS,
    row = Math.floor(idx / COLS);
  ctx.drawImage(atlas, col * TILE, row * TILE, TILE, TILE, 0, 0, size, size);
  return c.toDataURL();
}

// Render a pseudo-3D block icon (top + left + right faces) as data URL.
export function blockIcon3D(topIdx: number, leftIdx: number, rightIdx: number, size = 48): string {
  const atlas = getAtlasTexture().image as HTMLCanvasElement;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const drawFace = (
    idx: number,
    srcParallel: boolean,
    transform: () => void,
    brightness: number,
  ) => {
    const col = idx % COLS,
      row = Math.floor(idx / COLS);
    ctx.save();
    transform();
    ctx.globalAlpha = 1;
    ctx.filter = `brightness(${brightness})`;
    ctx.drawImage(atlas, col * TILE, row * TILE, TILE, TILE, 0, 0, size, size);
    ctx.restore();
    void srcParallel;
  };
  // Simple: draw top centered, left tilted, right tilted
  // Top
  drawFace(
    topIdx,
    true,
    () => {
      ctx.translate(size / 2, size * 0.25);
      ctx.transform(0.6, 0.3, -0.6, 0.3, 0, 0);
      ctx.translate(-size / 2, -size / 2);
    },
    1.05,
  );
  // Left
  drawFace(
    leftIdx,
    true,
    () => {
      ctx.translate(0, size * 0.25);
      ctx.transform(0.6, 0.3, 0, 0.7, 0, 0);
    },
    0.78,
  );
  // Right
  drawFace(
    rightIdx,
    true,
    () => {
      ctx.translate(size / 2, size * 0.55);
      ctx.transform(0.6, -0.3, 0, 0.7, 0, 0);
    },
    0.92,
  );
  return c.toDataURL();
}
