import { useMemo } from "react";
import {
  BLOCK_DEFS,
  BLOCKS,
  isDoor,
  isBed,
  isStair,
  isSlab,
  type BlockId,
  FOOD_RESTORE,
} from "./blocks";
import { isTool } from "./tools";
import { blockIcon3D, tileDataURL, getAtlasTexture } from "./textures";

/** True when this id should render as a flat 2D item sprite instead of a
 *  pseudo-3D block (tools, sticks, food, armor, flowers, doors, beds, …). */
function isItemLike(id: BlockId): boolean {
  if (isTool(id)) return true;
  if (id === BLOCKS.STICK || id === BLOCKS.ENDER_PEARL) return true;
  if (FOOD_RESTORE[id] !== undefined) return true;
  if (isDoor(id) || isBed(id)) return true;
  const def = BLOCK_DEFS[id];
  if (!def) return false;
  // Cross-sprite blocks (flowers, tall grass, dead bush) — flat in inventory
  if (def.crossSprite) return true;
  // Armor pieces are registered as non-solid item defs with armor names
  if (!def.solid && /Capacete|Peitoral|Calça|Botas/.test(def.name)) return true;
  return false;
}

type Props = { id: BlockId; size?: number; className?: string };

export function BlockIcon({ id, size = 36, className }: Props) {
  const url = useMemo(() => {
    const def = BLOCK_DEFS[id];
    if (!def) return "";
    try {
      if (isItemLike(id)) {
        // For items, just draw the front-face tile straight (no 3D skew).
        return tileDataURL(def.tiles[0], Math.round(size * 1.3));
      }
      // Stair icon — pseudo-3D box with a corner cut, drawn from atlas.
      if (isStair(id)) {
        return stairIcon3D(def.tiles[2], def.tiles[1], def.tiles[0], size * 1.4);
      }
      // Slab icon — half-height block, top or bottom variant.
      if (isSlab(id)) {
        const top = def.slabHalf === "top";
        return slabIcon3D(def.tiles[2], def.tiles[1], def.tiles[0], size * 1.4, top);
      }
      return blockIcon3D(def.tiles[2], def.tiles[1], def.tiles[0], size * 1.4);
    } catch {
      return "";
    }
  }, [id, size]);
  if (!url)
    return <div style={{ width: size, height: size, background: "#666" }} className={className} />;
  return (
    <img
      src={url}
      width={size}
      height={size}
      alt=""
      draggable={false}
      className={className}
      style={{ imageRendering: "pixelated" }}
    />
  );
}

const TILE = 16,
  COLS = 16;

function slabIcon3D(
  topIdx: number,
  leftIdx: number,
  rightIdx: number,
  size: number,
  top: boolean,
): string {
  const atlas = getAtlasTexture().image as HTMLCanvasElement;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const yOff = top ? 0 : size * 0.35;
  const draw = (idx: number, t: () => void, b: number) => {
    const col = idx % COLS,
      row = Math.floor(idx / COLS);
    g.save();
    t();
    g.filter = `brightness(${b})`;
    g.drawImage(atlas, col * TILE, row * TILE, TILE, TILE, 0, 0, size, size);
    g.restore();
  };
  // Top
  draw(
    topIdx,
    () => {
      g.translate(size / 2, size * 0.25 + yOff);
      g.transform(0.6, 0.3, -0.6, 0.3, 0, 0);
      g.translate(-size / 2, -size / 2);
    },
    1.05,
  );
  // Left (only the lower half height)
  draw(
    leftIdx,
    () => {
      g.translate(0, size * 0.25 + yOff);
      g.transform(0.6, 0.3, 0, 0.35, 0, 0); // halved Y scale
    },
    0.78,
  );
  // Right (only lower half)
  draw(
    rightIdx,
    () => {
      g.translate(size / 2, size * 0.55 + yOff);
      g.transform(0.6, -0.3, 0, 0.35, 0, 0);
    },
    0.92,
  );
  return c.toDataURL();
}

function stairIcon3D(topIdx: number, leftIdx: number, rightIdx: number, size: number): string {
  // Draw bottom slab + a stepped half-block on the +X side to silhouette a stair.
  const atlas = getAtlasTexture().image as HTMLCanvasElement;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const drawSub = (idx: number, t: () => void, b: number) => {
    const col = idx % COLS,
      row = Math.floor(idx / COLS);
    g.save();
    t();
    g.filter = `brightness(${b})`;
    g.drawImage(atlas, col * TILE, row * TILE, TILE, TILE, 0, 0, size, size);
    g.restore();
  };
  // Lower slab — half height
  drawSub(
    topIdx,
    () => {
      g.translate(size / 2, size * 0.55);
      g.transform(0.6, 0.3, -0.6, 0.3, 0, 0);
      g.translate(-size / 2, -size / 2);
    },
    1.05,
  );
  drawSub(
    leftIdx,
    () => {
      g.translate(0, size * 0.55);
      g.transform(0.6, 0.3, 0, 0.35, 0, 0);
    },
    0.78,
  );
  drawSub(
    rightIdx,
    () => {
      g.translate(size / 2, size * 0.85);
      g.transform(0.6, -0.3, 0, 0.35, 0, 0);
    },
    0.92,
  );
  // Upper step — quarter block on right half
  g.save();
  g.beginPath();
  g.rect(size * 0.5, 0, size * 0.5, size * 0.7);
  g.clip();
  drawSub(
    topIdx,
    () => {
      g.translate(size * 0.75, size * 0.1);
      g.transform(0.3, 0.15, -0.3, 0.15, 0, 0);
      g.translate(-size / 2, -size / 2);
    },
    1.1,
  );
  drawSub(
    leftIdx,
    () => {
      g.translate(size * 0.5, size * 0.25);
      g.transform(0.3, 0.15, 0, 0.35, 0, 0);
    },
    0.78,
  );
  drawSub(
    rightIdx,
    () => {
      g.translate(size * 0.75, size * 0.4);
      g.transform(0.3, -0.15, 0, 0.35, 0, 0);
    },
    0.92,
  );
  g.restore();
  return c.toDataURL();
}
