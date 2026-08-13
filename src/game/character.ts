// Character customization types + face/hair/beard canvas builders.
// Single source of truth for player appearance.
import * as THREE from "three";

export type EyeStyle =
  | "normal"
  | "anime"
  | "square"
  | "tired"
  | "happy"
  | "serious"
  | "pixel"
  | "wink"
  | "angry"
  | "sleepy"
  | "starry"
  | "round"
  | "cyborg";
export type MouthStyle =
  | "smile"
  | "neutral"
  | "serious"
  | "open"
  | "small"
  | "pixel"
  | "grin"
  | "sad"
  | "smirk"
  | "tongue"
  | "fang"
  | "kiss";
export type HairStyle =
  | "none"
  | "short"
  | "medium"
  | "long"
  | "spiky"
  | "messy"
  | "curly"
  | "straight"
  | "mohawk"
  | "pixel"
  | "anime"
  | "buzz"
  | "afro"
  | "ponytail"
  | "bun"
  | "side"
  | "bowl"
  | "punk"
  | "wavy";
export type BeardStyle =
  | "none"
  | "short"
  | "full"
  | "goatee"
  | "medium"
  | "long"
  | "mustache"
  | "chinstrap"
  | "viking"
  | "stubble"
  | "handlebar"
  | "soulpatch";

export type CharacterStyle = {
  // colors
  skin: string;
  shirt: string;
  pants: string;
  shoes: string;
  hat: string | null;
  eyeColor: string;
  hairColor: string;
  beardColor: string;
  // styles
  eyes: EyeStyle;
  mouth: MouthStyle;
  hair: HairStyle;
  beard: BeardStyle;
};

export const DEFAULT_STYLE: CharacterStyle = {
  skin: "#d6a073",
  shirt: "#3aa3d6",
  pants: "#1f3d8a",
  shoes: "#222222",
  hat: null,
  eyeColor: "#1b3a6b",
  hairColor: "#2b1a0a",
  beardColor: "#2b1a0a",
  eyes: "normal",
  mouth: "smile",
  hair: "short",
  beard: "none",
};

export const EYE_STYLES: EyeStyle[] = [
  "normal",
  "anime",
  "square",
  "tired",
  "happy",
  "serious",
  "pixel",
  "wink",
  "angry",
  "sleepy",
  "starry",
  "round",
  "cyborg",
];
export const MOUTH_STYLES: MouthStyle[] = [
  "smile",
  "neutral",
  "serious",
  "open",
  "small",
  "pixel",
  "grin",
  "sad",
  "smirk",
  "tongue",
  "fang",
  "kiss",
];
export const HAIR_STYLES: HairStyle[] = [
  "none",
  "short",
  "medium",
  "long",
  "spiky",
  "messy",
  "curly",
  "straight",
  "mohawk",
  "pixel",
  "anime",
  "buzz",
  "afro",
  "ponytail",
  "bun",
  "side",
  "bowl",
  "punk",
  "wavy",
];
export const BEARD_STYLES: BeardStyle[] = [
  "none",
  "short",
  "full",
  "goatee",
  "medium",
  "long",
  "mustache",
  "chinstrap",
  "viking",
  "stubble",
  "handlebar",
  "soulpatch",
];

export const SKIN_PALETTE = [
  "#fde0c5",
  "#f6c9a3",
  "#f0c090",
  "#e6b585",
  "#d6a073",
  "#c98c5c",
  "#b87a4a",
  "#a87148",
  "#8d5a32",
  "#7a4a26",
  "#5e3818",
  "#4a3018",
  "#3a2410",
  "#9c6b3f",
  "#caa07a",
  "#ead6c0",
  "#ffd9b3",
  "#704020",
  "#2a1a0a",
  "#a87a55",
  "#ffe8d1",
  "#dcb592",
  "#915a36",
  "#623018",
  "#cf9f7d",
  "#e6c4a3",
  "#b58966",
  "#3a1f0a",
];
export const HAIR_PALETTE = [
  "#000000",
  "#1a1a1a",
  "#202020",
  "#2b1a0a",
  "#3e2410",
  "#5b3a1a",
  "#7a4a1a",
  "#a06030",
  "#c97a3a",
  "#d4a017",
  "#e8c878",
  "#f0d090",
  "#f7e6b3",
  "#ffffff",
  "#cccccc",
  "#9aa0a6",
  "#404040",
  "#7a1f1f",
  "#b22222",
  "#d62828",
  "#ff5e5e",
  "#ff8aa6",
  "#e89bd6",
  "#c060ff",
  "#7c3aed",
  "#3aa3d6",
  "#1f4a7a",
  "#0a3a8a",
  "#1aaf6b",
  "#3a7a3a",
  "#0d6e3a",
  "#13c2a3",
  "#f59e0b",
  "#ff7a00",
  "#00d4ff",
  "#00ffaa",
  "#ff00aa",
  "#ffd700",
  "#8b00ff",
  "#4b0082",
  "#ff1493",
  "#00ced1",
  "#7fffd4",
  "#dda0dd",
  "#ff6347",
  "#5f9ea0",
];
export const EYE_PALETTE = [
  "#1b3a6b",
  "#0a3a8a",
  "#1aa0e0",
  "#7fd9ff",
  "#3a7a3a",
  "#1aaf6b",
  "#13c2a3",
  "#7a4a1a",
  "#a06030",
  "#caa07a",
  "#1a1a1a",
  "#000000",
  "#7a1f1f",
  "#b22222",
  "#5a3a8a",
  "#9b59b6",
  "#c060ff",
  "#ff7a00",
  "#f1c40f",
  "#9aa0a6",
  "#00ffff",
  "#ff00ff",
  "#ff0066",
  "#7fff00",
  "#ffd700",
  "#ff4500",
  "#4169e1",
  "#2e8b57",
  "#8b4513",
  "#dc143c",
];
export const SHIRT_PALETTE = [
  "#000000",
  "#1a1a1a",
  "#34495e",
  "#2c3e50",
  "#ffffff",
  "#e8e8e8",
  "#9aa0a6",
  "#ff3b30",
  "#e74c3c",
  "#c0392b",
  "#7a1f1f",
  "#ff7a00",
  "#f1c40f",
  "#ffd60a",
  "#27ae60",
  "#1aaf6b",
  "#0d6e3a",
  "#13c2a3",
  "#1abc9c",
  "#3aa3d6",
  "#0a3a8a",
  "#1f4a7a",
  "#7c3aed",
  "#9b59b6",
  "#c060ff",
  "#ec4899",
  "#ff8aa6",
  "#e89bd6",
  "#5b3a1a",
  "#a06030",
  "#caa07a",
  "#704020",
  "#00d4ff",
  "#00ffaa",
  "#ff1493",
  "#ffd700",
  "#8b00ff",
  "#ff6347",
  "#2e8b57",
  "#dc143c",
  "#4169e1",
  "#daa520",
  "#4b0082",
  "#48d1cc",
];
export const PANTS_PALETTE = [
  "#000000",
  "#1a1a1a",
  "#2c3e50",
  "#34495e",
  "#1f3d8a",
  "#0a3a8a",
  "#1f4a7a",
  "#3aa3d6",
  "#16a085",
  "#1aaf6b",
  "#27ae60",
  "#7f5a36",
  "#5b3a1a",
  "#3e2410",
  "#7a1f1f",
  "#c0392b",
  "#e74c3c",
  "#ff7a00",
  "#f1c40f",
  "#9b59b6",
  "#7c3aed",
  "#ec4899",
  "#ffffff",
  "#cccccc",
  "#9aa0a6",
  "#404040",
  "#8b4513",
  "#556b2f",
  "#483d8b",
  "#2f4f4f",
  "#800080",
  "#b8860b",
];
export const SHOES_PALETTE = [
  "#000000",
  "#1a1a1a",
  "#222222",
  "#404040",
  "#5c4033",
  "#7f5a36",
  "#8b4513",
  "#a06030",
  "#cccccc",
  "#ffffff",
  "#7f8c8d",
  "#9aa0a6",
  "#c0392b",
  "#e74c3c",
  "#1aaf6b",
  "#0a3a8a",
  "#f1c40f",
  "#ec4899",
  "#8b00ff",
  "#ff6347",
  "#daa520",
  "#2e8b57",
  "#dc143c",
  "#4169e1",
];
export const HAT_PALETTE: (string | null)[] = [
  null,
  "#000000",
  "#1a1a1a",
  "#404040",
  "#7f8c8d",
  "#cccccc",
  "#ffffff",
  "#c0392b",
  "#e74c3c",
  "#ff7a00",
  "#f1c40f",
  "#1aaf6b",
  "#27ae60",
  "#13c2a3",
  "#3aa3d6",
  "#0a3a8a",
  "#7c3aed",
  "#ec4899",
  "#5b3a1a",
  "#a06030",
  "#00d4ff",
  "#ff1493",
  "#ffd700",
  "#8b00ff",
  "#4b0082",
  "#dc143c",
  "#2e8b57",
  "#daa520",
];

// Build a 16x16 face canvas drawn directly on the head's front face.
// Coordinates: 0..16 with origin top-left.
export type FaceOpts = { blink?: boolean };
export function buildFaceTexture(style: CharacterStyle, opts: FaceOpts = {}): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 16;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  // skin background
  g.fillStyle = style.skin;
  g.fillRect(0, 0, 16, 16);
  // subtle skin shading
  g.fillStyle = shade(style.skin, -18);
  g.fillRect(0, 14, 16, 2);

  if (opts.blink) drawClosedEyes(g, style);
  else drawEyes(g, style);
  drawMouth(g, style);

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawClosedEyes(g: CanvasRenderingContext2D, _s: CharacterStyle) {
  g.fillStyle = "#000";
  g.fillRect(4, 7, 3, 1);
  g.fillRect(10, 7, 3, 1);
}

// Plain skin texture (for the other 5 head faces — no eyes/mouth bug).
export function buildSkinTexture(skin: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 16;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.fillStyle = skin;
  g.fillRect(0, 0, 16, 16);
  // tiny noise
  for (let i = 0; i < 14; i++) {
    g.fillStyle = Math.random() > 0.5 ? shade(skin, -22) : shade(skin, 14);
    g.fillRect(Math.floor(Math.random() * 16), Math.floor(Math.random() * 16), 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function drawEyes(g: CanvasRenderingContext2D, s: CharacterStyle) {
  const ec = s.eyeColor;
  const black = "#000";
  const white = "#fff";
  // Eye Y baseline ~6
  const lx = 4,
    rx = 10,
    y = 6;
  switch (s.eyes) {
    case "normal":
      g.fillStyle = white;
      g.fillRect(lx, y, 2, 2);
      g.fillRect(rx, y, 2, 2);
      g.fillStyle = ec;
      g.fillRect(lx + 1, y + 1, 1, 1);
      g.fillRect(rx, y + 1, 1, 1);
      break;
    case "anime":
      g.fillStyle = white;
      g.fillRect(lx - 1, y - 1, 4, 4);
      g.fillRect(rx, y - 1, 4, 4);
      g.fillStyle = ec;
      g.fillRect(lx, y, 2, 3);
      g.fillRect(rx + 1, y, 2, 3);
      g.fillStyle = white;
      g.fillRect(lx, y, 1, 1);
      g.fillRect(rx + 1, y, 1, 1);
      break;
    case "square":
      g.fillStyle = white;
      g.fillRect(lx, y, 3, 3);
      g.fillRect(rx - 1, y, 3, 3);
      g.fillStyle = ec;
      g.fillRect(lx + 1, y + 1, 1, 1);
      g.fillRect(rx, y + 1, 1, 1);
      break;
    case "tired":
      g.fillStyle = black;
      g.fillRect(lx, y + 1, 3, 1);
      g.fillRect(rx - 1, y + 1, 3, 1);
      g.fillStyle = ec;
      g.fillRect(lx + 1, y + 1, 1, 1);
      g.fillRect(rx, y + 1, 1, 1);
      break;
    case "happy":
      g.fillStyle = black;
      g.fillRect(lx, y + 1, 1, 1);
      g.fillRect(lx + 1, y, 1, 1);
      g.fillRect(lx + 2, y + 1, 1, 1);
      g.fillRect(rx, y + 1, 1, 1);
      g.fillRect(rx + 1, y, 1, 1);
      g.fillRect(rx + 2, y + 1, 1, 1);
      break;
    case "serious":
      g.fillStyle = ec;
      g.fillRect(lx, y, 3, 1);
      g.fillRect(rx - 1, y, 3, 1);
      break;
    case "pixel":
      g.fillStyle = ec;
      g.fillRect(lx + 1, y, 1, 2);
      g.fillRect(rx + 1, y, 1, 2);
      break;
    case "wink":
      g.fillStyle = white;
      g.fillRect(lx, y, 2, 2);
      g.fillStyle = ec;
      g.fillRect(lx + 1, y + 1, 1, 1);
      g.fillStyle = black;
      g.fillRect(rx, y + 1, 3, 1);
      break;
    case "angry":
      g.fillStyle = black;
      g.fillRect(lx, y - 1, 1, 1);
      g.fillRect(lx + 1, y, 2, 1);
      g.fillRect(rx + 2, y - 1, 1, 1);
      g.fillRect(rx, y, 2, 1);
      g.fillStyle = ec;
      g.fillRect(lx + 1, y + 1, 1, 1);
      g.fillRect(rx + 1, y + 1, 1, 1);
      break;
    case "sleepy":
      g.fillStyle = black;
      g.fillRect(lx, y, 3, 1);
      g.fillRect(rx - 1, y, 3, 1);
      g.fillRect(lx + 1, y + 1, 1, 1);
      g.fillRect(rx + 1, y + 1, 1, 1);
      break;
    case "starry":
      g.fillStyle = ec;
      g.fillRect(lx, y, 2, 2);
      g.fillRect(rx, y, 2, 2);
      g.fillStyle = white;
      g.fillRect(lx, y, 1, 1);
      g.fillRect(lx + 1, y + 1, 1, 1);
      g.fillRect(rx, y, 1, 1);
      g.fillRect(rx + 1, y + 1, 1, 1);
      break;
    case "round":
      g.fillStyle = white;
      g.fillRect(lx - 1, y - 1, 4, 4);
      g.fillRect(rx, y - 1, 4, 4);
      g.fillStyle = ec;
      g.fillRect(lx, y, 2, 2);
      g.fillRect(rx + 1, y, 2, 2);
      g.fillStyle = black;
      g.fillRect(lx, y, 1, 1);
      g.fillRect(rx + 1, y, 1, 1);
      break;
    case "cyborg":
      g.fillStyle = "#ff2255";
      g.fillRect(lx, y, 3, 1);
      g.fillStyle = ec;
      g.fillRect(rx, y, 3, 2);
      g.fillStyle = white;
      g.fillRect(rx + 1, y, 1, 1);
      break;
  }
}

function drawMouth(g: CanvasRenderingContext2D, s: CharacterStyle) {
  const black = "#000";
  const my = 11;
  g.fillStyle = black;
  switch (s.mouth) {
    case "smile":
      g.fillRect(6, my, 4, 1);
      g.fillRect(5, my - 1, 1, 1);
      g.fillRect(10, my - 1, 1, 1);
      break;
    case "neutral":
      g.fillRect(6, my, 4, 1);
      break;
    case "serious":
      g.fillRect(5, my, 6, 1);
      break;
    case "open":
      g.fillRect(6, my, 4, 2);
      g.fillStyle = "#5a1010";
      g.fillRect(7, my, 2, 1);
      break;
    case "small":
      g.fillRect(7, my, 2, 1);
      break;
    case "pixel":
      g.fillRect(6, my, 1, 1);
      g.fillRect(8, my, 1, 1);
      g.fillRect(7, my + 1, 2, 1);
      break;
    case "grin":
      g.fillRect(5, my, 6, 1);
      g.fillStyle = "#fff";
      g.fillRect(6, my, 4, 1);
      break;
    case "sad":
      g.fillRect(6, my + 1, 4, 1);
      g.fillRect(5, my + 2, 1, 1);
      g.fillRect(10, my + 2, 1, 1);
      break;
    case "smirk":
      g.fillRect(6, my, 4, 1);
      g.fillRect(10, my - 1, 1, 1);
      break;
    case "tongue":
      g.fillRect(6, my, 4, 1);
      g.fillStyle = "#ff6688";
      g.fillRect(8, my + 1, 2, 2);
      break;
    case "fang":
      g.fillRect(6, my, 4, 1);
      g.fillStyle = "#fff";
      g.fillRect(6, my + 1, 1, 1);
      g.fillRect(9, my + 1, 1, 1);
      break;
    case "kiss":
      g.fillStyle = "#c0392b";
      g.fillRect(7, my, 2, 2);
      break;
  }
}

// Returns voxel boxes that compose the hair on top of the head.
// Each box is in head-local coordinates where the head is a 0.5×0.5×0.5 cube centered at (0,0,0).
export type VoxelBox = {
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
};

export function buildHairBoxes(s: CharacterStyle): VoxelBox[] {
  const c = s.hairColor;
  const top: VoxelBox = { pos: [0, 0.28, 0], size: [0.54, 0.08, 0.54], color: c };
  switch (s.hair) {
    case "none":
      return [];
    case "short":
      return [top];
    case "medium":
      return [top, { pos: [0, 0.18, -0.27], size: [0.5, 0.2, 0.04], color: c }];
    case "long":
      return [
        top,
        { pos: [0, 0.05, -0.27], size: [0.5, 0.5, 0.04], color: c },
        { pos: [-0.27, 0.1, 0], size: [0.04, 0.4, 0.5], color: c },
        { pos: [0.27, 0.1, 0], size: [0.04, 0.4, 0.5], color: c },
      ];
    case "spiky":
      return [
        top,
        { pos: [-0.15, 0.36, 0], size: [0.1, 0.12, 0.1], color: c },
        { pos: [0, 0.4, 0], size: [0.12, 0.16, 0.12], color: c },
        { pos: [0.15, 0.36, 0], size: [0.1, 0.12, 0.1], color: c },
      ];
    case "messy":
      return [
        top,
        { pos: [-0.18, 0.34, 0.1], size: [0.12, 0.1, 0.12], color: c },
        { pos: [0.16, 0.32, -0.05], size: [0.1, 0.08, 0.14], color: c },
        { pos: [0.05, 0.36, -0.18], size: [0.14, 0.1, 0.1], color: c },
      ];
    case "curly":
      return [
        top,
        { pos: [-0.2, 0.32, -0.1], size: [0.12, 0.12, 0.12], color: c },
        { pos: [0.2, 0.32, -0.1], size: [0.12, 0.12, 0.12], color: c },
        { pos: [-0.2, 0.32, 0.1], size: [0.12, 0.12, 0.12], color: c },
        { pos: [0.2, 0.32, 0.1], size: [0.12, 0.12, 0.12], color: c },
        { pos: [0, 0.36, 0], size: [0.16, 0.12, 0.16], color: c },
      ];
    case "straight":
      return [top, { pos: [0, 0.05, -0.27], size: [0.54, 0.45, 0.04], color: c }];
    case "mohawk":
      return [{ pos: [0, 0.36, 0], size: [0.1, 0.18, 0.5], color: c }];
    case "pixel":
      return [
        { pos: [-0.18, 0.32, 0], size: [0.18, 0.1, 0.5], color: c },
        { pos: [0.18, 0.32, 0], size: [0.18, 0.1, 0.5], color: c },
        { pos: [0, 0.32, -0.18], size: [0.5, 0.1, 0.18], color: c },
      ];
    case "anime":
      return [
        top,
        { pos: [-0.18, 0.18, 0.27], size: [0.16, 0.3, 0.04], color: c },
        { pos: [0.18, 0.18, 0.27], size: [0.16, 0.3, 0.04], color: c },
        { pos: [0, 0.05, -0.27], size: [0.54, 0.45, 0.04], color: c },
      ];
    case "buzz":
      return [{ pos: [0, 0.27, 0], size: [0.54, 0.04, 0.54], color: c }];
    case "afro":
      return [
        { pos: [0, 0.32, 0], size: [0.72, 0.28, 0.72], color: c },
        { pos: [-0.32, 0.18, 0], size: [0.18, 0.3, 0.6], color: c },
        { pos: [0.32, 0.18, 0], size: [0.18, 0.3, 0.6], color: c },
      ];
    case "ponytail":
      return [top, { pos: [0, 0.05, -0.3], size: [0.18, 0.5, 0.08], color: c }];
    case "bun":
      return [top, { pos: [0, 0.42, -0.18], size: [0.22, 0.22, 0.22], color: c }];
    case "side":
      return [top, { pos: [-0.18, 0.2, 0.22], size: [0.2, 0.2, 0.1], color: c }];
    case "bowl":
      return [
        { pos: [0, 0.28, 0], size: [0.58, 0.12, 0.58], color: c },
        { pos: [0, 0.18, -0.27], size: [0.58, 0.16, 0.04], color: c },
        { pos: [-0.28, 0.18, 0], size: [0.04, 0.16, 0.58], color: c },
        { pos: [0.28, 0.18, 0], size: [0.04, 0.16, 0.58], color: c },
      ];
    case "punk":
      return [
        { pos: [0, 0.42, 0], size: [0.08, 0.24, 0.5], color: c },
        { pos: [-0.1, 0.38, 0], size: [0.06, 0.16, 0.5], color: c },
        { pos: [0.1, 0.38, 0], size: [0.06, 0.16, 0.5], color: c },
      ];
    case "wavy":
      return [
        top,
        { pos: [0, 0.12, -0.27], size: [0.54, 0.3, 0.04], color: c },
        { pos: [-0.26, 0.1, 0.1], size: [0.06, 0.28, 0.36], color: c },
        { pos: [0.26, 0.1, 0.1], size: [0.06, 0.28, 0.36], color: c },
      ];
  }
}

export function buildBeardBoxes(s: CharacterStyle): VoxelBox[] {
  const c = s.beardColor;
  // Around chin (y ≈ -0.18 of head local), in front
  switch (s.beard) {
    case "none":
      return [];
    case "short":
      return [{ pos: [0, -0.18, 0.26], size: [0.36, 0.1, 0.04], color: c }];
    case "full":
      return [
        { pos: [0, -0.18, 0.26], size: [0.5, 0.18, 0.04], color: c },
        { pos: [-0.25, -0.1, 0.05], size: [0.04, 0.25, 0.5], color: c },
        { pos: [0.25, -0.1, 0.05], size: [0.04, 0.25, 0.5], color: c },
      ];
    case "goatee":
      return [{ pos: [0, -0.2, 0.26], size: [0.12, 0.14, 0.04], color: c }];
    case "medium":
      return [
        { pos: [0, -0.18, 0.26], size: [0.4, 0.16, 0.04], color: c },
        { pos: [-0.22, -0.12, 0.15], size: [0.04, 0.22, 0.3], color: c },
        { pos: [0.22, -0.12, 0.15], size: [0.04, 0.22, 0.3], color: c },
      ];
    case "long":
      return [
        { pos: [0, -0.25, 0.26], size: [0.5, 0.3, 0.04], color: c },
        { pos: [-0.25, -0.18, 0.05], size: [0.04, 0.4, 0.5], color: c },
        { pos: [0.25, -0.18, 0.05], size: [0.04, 0.4, 0.5], color: c },
      ];
    case "mustache":
      return [{ pos: [0, -0.05, 0.26], size: [0.22, 0.04, 0.04], color: c }];
    case "chinstrap":
      return [
        { pos: [-0.25, -0.05, 0.08], size: [0.04, 0.12, 0.42], color: c },
        { pos: [0.25, -0.05, 0.08], size: [0.04, 0.12, 0.42], color: c },
        { pos: [0, -0.22, 0.26], size: [0.4, 0.08, 0.04], color: c },
      ];
    case "viking":
      return [
        { pos: [0, -0.3, 0.26], size: [0.5, 0.4, 0.04], color: c },
        { pos: [-0.25, -0.2, 0.05], size: [0.04, 0.5, 0.5], color: c },
        { pos: [0.25, -0.2, 0.05], size: [0.04, 0.5, 0.5], color: c },
        { pos: [0, -0.05, 0.26], size: [0.3, 0.05, 0.04], color: c },
      ];
    case "stubble":
      return [{ pos: [0, -0.16, 0.262], size: [0.46, 0.18, 0.02], color: c }];
    case "handlebar":
      return [
        { pos: [-0.08, -0.05, 0.26], size: [0.1, 0.04, 0.04], color: c },
        { pos: [0.08, -0.05, 0.26], size: [0.1, 0.04, 0.04], color: c },
        { pos: [-0.14, -0.02, 0.26], size: [0.04, 0.06, 0.04], color: c },
        { pos: [0.14, -0.02, 0.26], size: [0.04, 0.06, 0.04], color: c },
      ];
    case "soulpatch":
      return [{ pos: [0, -0.1, 0.26], size: [0.08, 0.08, 0.04], color: c }];
  }
}

function shade(hex: string, amt: number): string {
  const m = hex.replace("#", "");
  if (m.length !== 6) return hex;
  const r = clamp(parseInt(m.slice(0, 2), 16) + amt);
  const g = clamp(parseInt(m.slice(2, 4), 16) + amt);
  const b = clamp(parseInt(m.slice(4, 6), 16) + amt);
  return `rgb(${r},${g},${b})`;
}
function clamp(n: number): number {
  return Math.max(0, Math.min(255, n));
}
