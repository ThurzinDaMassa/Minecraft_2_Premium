// Biome system — temperature/humidity Perlin to classify climates.
// Each biome defines surface/sub-surface blocks, decoration density, and tree type.
import { BLOCKS, type BlockId } from "./blocks";

export type BiomeType =
  | "plains"
  | "forest"
  | "desert"
  | "snow"
  | "savanna"
  | "swamp"
  | "flower_field";

export type BiomeDef = {
  type: BiomeType;
  surface: BlockId; // top block above sea level
  subsurface: BlockId; // 1..3 blocks below surface
  beach: BlockId; // surface block when h <= sea
  treeType: "oak" | "birch" | "pine" | "acacia" | "dead" | "none";
  treeChance: number; // 0..1 probability per column
  flowerChance: number;
  tallGrassChance: number;
  heightBoost: number; // added to base height noise
};

const BIOMES: Record<BiomeType, BiomeDef> = {
  // Flowers removed from world generation entirely (flowerChance: 0 everywhere).
  plains: {
    type: "plains",
    surface: BLOCKS.GRASS,
    subsurface: BLOCKS.DIRT,
    beach: BLOCKS.SAND,
    treeType: "oak",
    treeChance: 0.01,
    flowerChance: 0,
    tallGrassChance: 0,
    heightBoost: 0,
  },
  forest: {
    type: "forest",
    surface: BLOCKS.GRASS,
    subsurface: BLOCKS.DIRT,
    beach: BLOCKS.SAND,
    treeType: "birch",
    treeChance: 0.1,
    flowerChance: 0,
    tallGrassChance: 0,
    heightBoost: 1,
  },
  desert: {
    type: "desert",
    surface: BLOCKS.SAND,
    subsurface: BLOCKS.SANDSTONE,
    beach: BLOCKS.SAND,
    treeType: "dead",
    treeChance: 0.003,
    flowerChance: 0,
    tallGrassChance: 0,
    heightBoost: -2,
  },
  snow: {
    type: "snow",
    surface: BLOCKS.SNOW,
    subsurface: BLOCKS.DIRT,
    beach: BLOCKS.ICE,
    treeType: "pine",
    treeChance: 0.05,
    flowerChance: 0,
    tallGrassChance: 0,
    heightBoost: 2,
  },
  savanna: {
    type: "savanna",
    surface: BLOCKS.GRASS,
    subsurface: BLOCKS.DIRT,
    beach: BLOCKS.SAND,
    treeType: "oak",
    treeChance: 0.02,
    flowerChance: 0,
    tallGrassChance: 0,
    heightBoost: 0,
  },
  swamp: {
    type: "swamp",
    surface: BLOCKS.GRASS,
    subsurface: BLOCKS.DIRT,
    beach: BLOCKS.DIRT,
    treeType: "oak",
    treeChance: 0.06,
    flowerChance: 0,
    tallGrassChance: 0,
    heightBoost: -2,
  },
  flower_field: {
    type: "flower_field",
    surface: BLOCKS.GRASS,
    subsurface: BLOCKS.DIRT,
    beach: BLOCKS.SAND,
    treeType: "oak",
    treeChance: 0.01,
    flowerChance: 0,
    tallGrassChance: 0,
    heightBoost: 0,
  },
};

/** Pure classifier from temperature/humidity (-1..1). Mountains removed; the
 *  third value (`flowerNoise`) is a separate noise that punches in flower
 *  biomes inside otherwise grassy regions. */
export function classify(temp: number, humid: number, _flowerNoise: number): BiomeDef {
  if (temp < -0.3) return BIOMES.snow;
  if (temp > 0.4 && humid < -0.05) return BIOMES.desert;
  if (temp > 0.2 && humid < 0.05) return BIOMES.savanna;
  if (humid > 0.45 && temp > -0.1) return BIOMES.swamp;
  if (humid > 0.15) return BIOMES.forest;
  return BIOMES.plains;
}

export { BIOMES };
