import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import * as THREE from "three";
import { World } from "./world";
import {
  BLOCKS,
  isSolid,
  stairFamily,
  isDoor,
  doorMeta,
  doorId,
  isBed,
  bedMeta,
  bedId,
  bedOtherOffset,
  isFalling,
  xpForBreak,
  isStair,
} from "./blocks";
import { raycast } from "./raycast";
import { useGame } from "./store";
import { sfx } from "./sounds";
import { emitBreakParticles } from "./Particles";
import { dropBlock } from "./Drops";
import { blockDrop, BLOCK_DEFS } from "./blocks";
import { broadcastEdit, broadcastPos, setSelfAnim, setSelfStyle } from "./multiplayer";
import { removeChest } from "./containers";
import { damageNearestMobOnRay } from "./Mobs";
import { toolStats, miningFactor, isStickOrTool } from "./tools";
import { FOOD_RESTORE, FOOD_HEAL } from "./blocks";
import { primeTNT } from "./PrimedTNT";

type Props = {
  world: World;
  onEdit: (wx: number, wy: number, wz: number) => void;
};

const SPEED = 5.5;
const SPRINT = 9;
const JUMP = 8.5;
const GRAVITY = 25;
const WATER_GRAVITY = 6;
const SWIM_UP = 7.5;
const FLY_SPEED = 9;
const FLY_SPRINT = 18;
const FLY_VERT = 8;
const PLAYER_R = 0.3;
const PLAYER_EYE = 1.62;
const PLAYER_HEAD = 0.18;
const STEP_HEIGHT = 0.65;
const WATER_STEP_HEIGHT = 1.1;
const STAIR_STEP_HEIGHT = 1.05;
const SNEAK_EYE = 1.32;
const BASE_FOV = 75;
const SPRINT_FOV = 85;
const SNEAK_MULT = 0.32;

/**
 * After a block at (x,y,z) becomes air, pull any sand/gravel column above
 * downward until it lands on solid ground or out of bounds.
 */
function cascadeFallingAt(
  world: World,
  x: number,
  y: number,
  z: number,
  onEdit: (wx: number, wy: number, wz: number) => void,
) {
  let landingY = y;
  for (let yy = y + 1; yy < y + 64; yy++) {
    const above = world.getBlock(x, yy, z);
    if (above === BLOCKS.AIR) continue;
    if (!isFalling(above)) break;
    world.setBlock(x, yy, z, BLOCKS.AIR);
    world.setBlock(x, landingY, z, above);
    world.markNeighborsDirty(x, z);
    onEdit(x, yy, z);
    onEdit(x, landingY, z);
    try {
      broadcastEdit(x, yy, z, BLOCKS.AIR);
      broadcastEdit(x, landingY, z, above);
    } catch {
      /* noop */
    }
    landingY = yy;
  }
}

export function Player({ world, onEdit }: Props) {
  const { camera } = useThree();
  const controls = useRef<any>(null);
  const keys = useRef<Record<string, boolean>>({});
  const vel = useRef(new THREE.Vector3());
  const onGround = useRef(false);
  const lastPlace = useRef(0);
  const mountedAt = useRef(performance.now());
  const mouseDown = useRef(false);
  const eatingRef = useRef<{ id: number; startedAt: number } | null>(null);
  const breakTarget = useRef<{
    x: number;
    y: number;
    z: number;
    start: number;
    total: number;
  } | null>(null);
  const peakFallVy = useRef(0);
  const lastStepAt = useRef(0);
  const senderPhase = useRef(0);
  const lastEatTickAt = useRef(0);
  const wasInWater = useRef(false);
  const wasOnGround = useRef(true);
  const eyeOffset = useRef(0);
  const lastLavaTickAt = useRef(0);

  // Initial spawn — face horizontally, never staring at the ground
  useEffect(() => {
    const h = world.heightAt(0, 0);
    camera.position.set(0.5, h + 3, 0.5);
    camera.rotation.set(0, 0, 0);
    camera.lookAt(camera.position.x + 1, camera.position.y, camera.position.z);
  }, [camera, world]);

  // Keep multiplayer style in sync with local character.
  useEffect(() => {
    const sync = () => setSelfStyle(useGame.getState().characterStyle);
    sync();
    return useGame.subscribe((s, p) => {
      if (s.characterStyle !== p.characterStyle) sync();
    });
  }, []);

  // Release / lock pointer based on inventory state
  useEffect(() => {
    const unsub = useGame.subscribe((s) => {
      const c = controls.current;
      if (!c) return;
      if (s.inventoryOpen || s.paused || s.furnaceOpen || s.chestOpen || s.dead) {
        try {
          c.unlock?.();
        } catch {
          /* noop */
        }
        try {
          document.exitPointerLock?.();
        } catch {
          /* noop */
        }
      }
    });
    return unsub;
  }, []);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (useGame.getState().dead) {
        // Allow nothing during death — UI handles respawn click.
        if (e.code === "Escape") useGame.getState().setPaused(true);
        return;
      }
      keys.current[e.code] = true;
      if (e.code.startsWith("Digit")) {
        const n = parseInt(e.code.replace("Digit", ""), 10);
        if (n >= 1 && n <= 9) useGame.getState().setSelected(n - 1);
      }
      if (e.code === "Escape") useGame.getState().setPaused(true);
      if (e.code === "KeyE") {
        const s = useGame.getState();
        s.setInventoryOpen(!s.inventoryOpen);
      }
      if (e.code === "KeyF") {
        const s = useGame.getState();
        const mode: string = s.mode;
        if (mode === "creative") {
          s.toggleFly();
          try {
            sfx.fly();
          } catch {
            /* noop */
          }
          if (s.flying) vel.current.y = 0;
        } else {
          const id = s.hotbar[s.selected];
          const restore = FOOD_RESTORE[id];
          if (restore && s.hotbarCounts[s.selected] > 0) {
            s.takeFromHotbar(s.selected, 1);
            s.setHunger(Math.min(20, s.hunger + restore));
            s.heal(2);
            sfx.pickup();
          }
        }
      }
      if (e.code === "KeyG") {
        // dev quick mode toggle
        const s = useGame.getState();
        const next = s.mode === "creative" ? "survival" : "creative";
        s.setMode(next);
        if (next !== "creative") s.setFlying(false);
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    // When focus leaves the page (e.g. browser shows the "Close tab?" dialog
    // for Ctrl+W, alt-tab, or the user switches tabs), no keyup events are
    // delivered — leaving keys "stuck down" and the player walking/sneaking on
    // their own when focus returns. Clear all keys whenever we lose focus.
    const clearKeys = () => {
      keys.current = {};
    };
    const onVisibility = () => {
      if (document.hidden) clearKeys();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clearKeys);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clearKeys);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Mouse interactions — hold-to-break + place
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const st = useGame.getState();
      if (st.paused || st.inventoryOpen) return;
      // ignore the first click that just locks pointer / spawn grace
      if (performance.now() - mountedAt.current < 400) return;
      if (!document.pointerLockElement) return;
      try {
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        if (e.button === 0) {
          // try to hit a mob first — sword/tool determines damage
          const sel0 = useGame.getState();
          const heldNow = sel0.hotbar[sel0.selected];
          const ts = toolStats(heldNow);
          const meleeDmg = ts ? ts.damage : 1;
          const hitMob = damageNearestMobOnRay(
            camera.position.x,
            camera.position.y,
            camera.position.z,
            dir.x,
            dir.y,
            dir.z,
            4,
            meleeDmg,
          );
          if (hitMob) {
            useGame.getState().triggerSwing();
            try {
              sfx.hit();
            } catch {
              /* noop */
            }
            return;
          }
        }
        const hit = raycast(
          world,
          camera.position.x,
          camera.position.y,
          camera.position.z,
          dir.x,
          dir.y,
          dir.z,
          6,
        );
        if (!hit) return;
        const now = performance.now();
        useGame.getState().triggerSwing();
        try {
          sfx.swing();
        } catch {
          /* noop */
        }
        if (e.button === 0) {
          mouseDown.current = true;
          startBreaking(hit.x, hit.y, hit.z);
        } else if (e.button === 2) {
          if (now - lastPlace.current < 120) return;
          lastPlace.current = now;
          // If holding food, start eating instead of placing
          const sel0 = useGame.getState();
          const heldId = sel0.hotbar[sel0.selected];
          if (
            FOOD_RESTORE[heldId] !== undefined &&
            (sel0.hotbarCounts[sel0.selected] > 0 || sel0.mode === "creative")
          ) {
            eatingRef.current = { id: heldId, startedAt: performance.now() };
            sel0.startEat(heldId);
            return;
          }
          // Ender pearl — throw / teleport
          if (heldId === BLOCKS.ENDER_PEARL) {
            const sg = sel0;
            if (sg.mode !== "creative" && sg.hotbarCounts[sg.selected] <= 0) return;
            const ox = camera.position.x,
              oy = camera.position.y,
              oz = camera.position.z;
            const dx = dir.x,
              dy = dir.y,
              dz = dir.z;
            const eHit = raycast(world, ox, oy, oz, dx, dy, dz, 30);
            let tx: number, ty: number, tz: number;
            if (eHit) {
              tx = eHit.x + eHit.nx + 0.5;
              ty = eHit.y + eHit.ny + PLAYER_EYE;
              tz = eHit.z + eHit.nz + 0.5;
            } else {
              tx = ox + dx * 30;
              ty = oy + dy * 30;
              tz = oz + dz * 30;
            }
            // Avoid teleporting inside a solid block
            const safe =
              !isSolid(world.getBlock(Math.floor(tx), Math.floor(ty), Math.floor(tz))) &&
              !isSolid(world.getBlock(Math.floor(tx), Math.floor(ty - 1), Math.floor(tz)));
            if (!safe) return;
            camera.position.set(tx, ty, tz);
            vel.current.set(0, 0, 0);
            if (sg.mode !== "creative") {
              sg.takeFromHotbar(sg.selected, 1);
              sg.damage(5);
            }
            try {
              sfx.pickup();
            } catch {
              /* noop */
            }
            return;
          }
          const targetId = world.getBlock(hit.x, hit.y, hit.z);
          if (targetId === BLOCKS.FURNACE) {
            useGame.getState().setFurnaceOpen({ x: hit.x, y: hit.y, z: hit.z });
            return;
          }
          if (targetId === BLOCKS.CHEST) {
            useGame.getState().setChestOpen({ x: hit.x, y: hit.y, z: hit.z });
            return;
          }
          if (targetId === BLOCKS.CRAFTING_TABLE) {
            useGame.getState().setCraftingTableOpen(true);
            useGame.getState().setInventoryOpen(true);
            return;
          }
          // Right-click on a door — toggle open/closed (both halves)
          if (isDoor(targetId)) {
            const meta = doorMeta(targetId)!;
            const bx = hit.x,
              by = hit.y,
              bz = hit.z;
            const otherY = meta.topHalf ? by - 1 : by + 1;
            const newSelf = doorId(meta.facing, !meta.open, meta.topHalf);
            const newOther = doorId(meta.facing, !meta.open, !meta.topHalf);
            world.setBlock(bx, by, bz, newSelf);
            world.setBlock(bx, otherY, bz, newOther);
            world.markNeighborsDirty(bx, bz);
            broadcastEdit(bx, by, bz, newSelf);
            broadcastEdit(bx, otherY, bz, newOther);
            try {
              sfx.place();
            } catch {
              /* noop */
            }
            return;
          }
          // Right-click on bed — sleep skip night
          if (isBed(targetId)) {
            const sg = useGame.getState();
            const t = sg.worldTime;
            // Night: 0.5..1.0 (sunset .. sunrise)
            if (t > 0.5 || t < 0.02) {
              sg.setWorldTime(0.0); // sunrise
              sg.heal(2);
              try {
                sfx.pickup();
              } catch {
                /* noop */
              }
            } else {
              try {
                sfx.close();
              } catch {
                /* noop */
              }
            }
            return;
          }
          const px = hit.x + hit.nx;
          const py = hit.y + hit.ny;
          const pz = hit.z + hit.nz;
          // Don't place inside player AABB
          if (intersectsPlayer(px, py, pz)) return;
          const sel = useGame.getState();
          const block = sel.hotbar[sel.selected];
          // Flint & Steel — ignite TNT if aimed at one, otherwise no-op (it's
          // not a placeable block).
          if (block === BLOCKS.FLINT_AND_STEEL) {
            if (targetId === BLOCKS.TNT) {
              primeTNT(world, hit.x, hit.y, hit.z, { local: true });
              onEdit(hit.x, hit.y, hit.z);
            }
            return;
          }
          // Tools and sticks cannot be placed
          if (isStickOrTool(block)) return;
          if (sel.hotbarCounts[sel.selected] <= 0 && sel.mode === "survival") return;
          // Door placement — needs 2 vertical air cells, computes facing from yaw
          if (block === BLOCKS.DOOR_BASE) {
            if (!isSolid(world.getBlock(px, py - 1, pz))) return;
            if (isSolid(world.getBlock(px, py, pz)) || isSolid(world.getBlock(px, py + 1, pz)))
              return;
            if (intersectsPlayer(px, py + 1, pz)) return;
            const fwdD = new THREE.Vector3();
            camera.getWorldDirection(fwdD);
            const facing: 0 | 1 | 2 | 3 =
              Math.abs(fwdD.x) > Math.abs(fwdD.z) ? (fwdD.x > 0 ? 2 : 3) : fwdD.z > 0 ? 0 : 1;
            if (!sel.takeFromHotbar(sel.selected, 1)) return;
            const bot = doorId(facing, false, false);
            const top = doorId(facing, false, true);
            world.setBlock(px, py, pz, bot);
            world.setBlock(px, py + 1, pz, top);
            world.markNeighborsDirty(px, pz);
            onEdit(px, py, pz);
            onEdit(px, py + 1, pz);
            broadcastEdit(px, py, pz, bot);
            broadcastEdit(px, py + 1, pz, top);
            sfx.place();
            return;
          }
          // Bed placement — needs 2 horizontal air cells along facing, supported floor
          if (block === BLOCKS.BED_BASE) {
            // foot at (px,py,pz), head at +facing
            const fwdB = new THREE.Vector3();
            camera.getWorldDirection(fwdB);
            const facing: 0 | 1 | 2 | 3 =
              Math.abs(fwdB.x) > Math.abs(fwdB.z) ? (fwdB.x > 0 ? 0 : 1) : fwdB.z > 0 ? 2 : 3;
            const dxF = facing === 0 ? 1 : facing === 1 ? -1 : 0;
            const dzF = facing === 2 ? 1 : facing === 3 ? -1 : 0;
            const hx = px + dxF,
              hy = py,
              hz = pz + dzF;
            // both cells must be air, with solid floor under each
            if (isSolid(world.getBlock(px, py, pz))) return;
            if (isSolid(world.getBlock(hx, hy, hz))) return;
            if (!isSolid(world.getBlock(px, py - 1, pz))) return;
            if (!isSolid(world.getBlock(hx, hy - 1, hz))) return;
            if (intersectsPlayer(hx, hy, hz)) return;
            if (!sel.takeFromHotbar(sel.selected, 1)) return;
            const foot = bedId(facing, false);
            const head = bedId(facing, true);
            world.setBlock(px, py, pz, foot);
            world.setBlock(hx, hy, hz, head);
            world.markNeighborsDirty(px, pz);
            world.markNeighborsDirty(hx, hz);
            onEdit(px, py, pz);
            onEdit(hx, hy, hz);
            broadcastEdit(px, py, pz, foot);
            broadcastEdit(hx, hy, hz, head);
            sfx.place();
            return;
          }
          if (!sel.takeFromHotbar(sel.selected, 1)) return;
          // For stair blocks, pick the directional variant matching where the player is looking.
          let placedId: number = block;
          const family = stairFamily(block);
          if (family) {
            const fwd = new THREE.Vector3();
            camera.getWorldDirection(fwd);
            // High side of the stair = direction the player is facing into.
            const dir = Math.abs(fwd.x) > Math.abs(fwd.z) ? (fwd.x > 0 ? 0 : 1) : fwd.z > 0 ? 2 : 3;
            placedId = family[dir];
          }
          world.setBlock(px, py, pz, placedId);
          world.markNeighborsDirty(px, pz);
          onEdit(px, py, pz);
          broadcastEdit(px, py, pz, placedId);
          // Fluid reaction: water + lava → obsidian
          if (placedId === BLOCKS.WATER || placedId === BLOCKS.LAVA) {
            const other = placedId === BLOCKS.WATER ? BLOCKS.LAVA : BLOCKS.WATER;
            const offsets: Array<[number, number, number]> = [
              [1, 0, 0],
              [-1, 0, 0],
              [0, 1, 0],
              [0, -1, 0],
              [0, 0, 1],
              [0, 0, -1],
            ];
            let reacted = false;
            for (const [ox, oy, oz] of offsets) {
              const nx2 = px + ox,
                ny2 = py + oy,
                nz2 = pz + oz;
              if (world.getBlock(nx2, ny2, nz2) === other) {
                world.setBlock(nx2, ny2, nz2, BLOCKS.OBSIDIAN);
                world.markNeighborsDirty(nx2, nz2);
                broadcastEdit(nx2, ny2, nz2, BLOCKS.OBSIDIAN);
                reacted = true;
              }
            }
            if (reacted) {
              // Convert the placed fluid into obsidian too (more satisfying)
              world.setBlock(px, py, pz, BLOCKS.OBSIDIAN);
              broadcastEdit(px, py, pz, BLOCKS.OBSIDIAN);
              try {
                sfx.place();
              } catch {
                /* noop */
              }
            }
          }
          sfx.place();
          // If we placed a falling block (sand/red sand) above air, drop it.
          if (isFalling(placedId) && world.getBlock(px, py - 1, pz) === BLOCKS.AIR) {
            cascadeFallingAt(world, px, py - 1, pz, onEdit);
          }
        }
      } catch (err) {
        console.warn("[Player] interaction error", err);
      }
    };
    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        mouseDown.current = false;
        breakTarget.current = null;
        useGame.getState().setBreaking(null);
      }
      if (e.button === 2) {
        if (eatingRef.current) {
          eatingRef.current = null;
          useGame.getState().cancelEat();
        }
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (useGame.getState().inventoryOpen) return;
      const s = useGame.getState();
      s.setSelected((s.selected + (e.deltaY > 0 ? 1 : -1) + 9) % 9);
    };
    const startBreaking = (x: number, y: number, z: number) => {
      const id = world.getBlock(x, y, z);
      if (id === BLOCKS.AIR || id === BLOCKS.BEDROCK) return;
      const def = BLOCK_DEFS[id];
      const hardness = def?.hardness ?? 1;
      const gs = useGame.getState();
      const held = gs.hotbar[gs.selected];
      const factor = miningFactor(id, held).mult;
      const total = gs.mode === "creative" ? 60 : Math.max(80, hardness * 350 * factor);
      breakTarget.current = { x, y, z, start: performance.now(), total };
      useGame.getState().setBreaking({ x, y, z, progress: 0 });
    };
    function intersectsPlayer(bx: number, by: number, bz: number) {
      const px = camera.position.x,
        py = camera.position.y,
        pz = camera.position.z;
      const minX = px - PLAYER_R,
        maxX = px + PLAYER_R;
      const minY = py - PLAYER_EYE,
        maxY = py + PLAYER_HEAD;
      const minZ = pz - PLAYER_R,
        maxZ = pz + PLAYER_R;
      return bx + 1 > minX && bx < maxX && by + 1 > minY && by < maxY && bz + 1 > minZ && bz < maxZ;
    }
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("wheel", onWheel);
    };
  }, [camera, world, onEdit]);

  // Collision check (AABB) — eye at py, feet at py-1.62, head extends +0.18
  const collides = (px: number, py: number, pz: number) => {
    const minX = Math.floor(px - PLAYER_R),
      maxX = Math.floor(px + PLAYER_R);
    const minY = Math.floor(py - PLAYER_EYE),
      maxY = Math.floor(py + PLAYER_HEAD);
    const minZ = Math.floor(pz - PLAYER_R),
      maxZ = Math.floor(pz + PLAYER_R);
    for (let x = minX; x <= maxX; x++)
      for (let y = minY; y <= maxY; y++)
        for (let z = minZ; z <= maxZ; z++) if (isSolid(world.getBlock(x, y, z))) return true;
    return false;
  };

  const isInWater = (px: number, py: number, pz: number) => {
    return (
      world.getBlock(Math.floor(px), Math.floor(py - 0.15), Math.floor(pz)) === BLOCKS.WATER ||
      world.getBlock(Math.floor(px), Math.floor(py - 0.5), Math.floor(pz)) === BLOCKS.WATER ||
      world.getBlock(Math.floor(px), Math.floor(py - 1.2), Math.floor(pz)) === BLOCKS.WATER
    );
  };

  useFrame((state, dt) => {
    const gs = useGame.getState();
    if (gs.paused) return;
    if (gs.dead) {
      // Freeze the player on death — no input, no gravity, no broadcasts.
      vel.current.set(0, 0, 0);
      return;
    }
    dt = Math.min(dt, 0.05);

    const inWater = isInWater(camera.position.x, camera.position.y, camera.position.z);
    if (inWater !== gs.inWater) gs.setInWater(inWater);

    // Lava damage — feet inside lava deals periodic damage in survival
    if (!gs.flying && gs.mode !== "creative" && !gs.dead) {
      const fx = Math.floor(camera.position.x);
      const fz = Math.floor(camera.position.z);
      const fyFeet = Math.floor(camera.position.y - PLAYER_EYE + 0.1);
      const fyMid = Math.floor(camera.position.y - PLAYER_EYE / 2);
      const inLava =
        world.getBlock(fx, fyFeet, fz) === BLOCKS.LAVA ||
        world.getBlock(fx, fyMid, fz) === BLOCKS.LAVA;
      if (inLava) {
        const now3 = performance.now();
        if (now3 - lastLavaTickAt.current > 500) {
          lastLavaTickAt.current = now3;
          gs.damage(4);
          try {
            sfx.hit();
          } catch {
            /* noop */
          }
        }
      }
    }

    // Direction relative to camera yaw
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const move = new THREE.Vector3();
    if (keys.current["KeyW"]) move.add(forward);
    if (keys.current["KeyS"]) move.sub(forward);
    if (keys.current["KeyD"]) move.add(right);
    if (keys.current["KeyA"]) move.sub(right);
    const moving = move.lengthSq() > 0;
    if (moving) move.normalize();
    const flying = gs.flying && gs.mode === "creative";
    // Controls: Ctrl = sprint, Shift = sneak / fly-down (Minecraft default).
    const sprinting = keys.current["ControlLeft"] || keys.current["ControlRight"];
    const sneaking =
      !flying && (keys.current["ShiftLeft"] || keys.current["ShiftRight"]) && onGround.current;
    let speed = flying
      ? sprinting
        ? FLY_SPRINT
        : FLY_SPEED
      : sprinting && !sneaking
        ? SPRINT
        : SPEED;
    if (sneaking) speed *= SNEAK_MULT;
    if (inWater && !flying) speed *= 0.55;
    move.multiplyScalar(speed);

    vel.current.x = move.x;
    vel.current.z = move.z;
    if (flying) {
      // No gravity. Space ascends, Shift descends.
      let vy = 0;
      if (keys.current["Space"]) vy += FLY_VERT;
      if (keys.current["ShiftLeft"] || keys.current["ShiftRight"]) vy -= FLY_VERT;
      vel.current.y = vy;
    } else if (inWater) {
      vel.current.y -= WATER_GRAVITY * dt;
      // damp vertical motion (buoyancy feel)
      vel.current.y *= 0.92;
      if (keys.current["Space"]) vel.current.y = SWIM_UP;
      const footWater =
        world.getBlock(
          Math.floor(camera.position.x),
          Math.floor(camera.position.y - PLAYER_EYE + 0.1),
          Math.floor(camera.position.z),
        ) === BLOCKS.WATER;
      const headAir =
        world.getBlock(
          Math.floor(camera.position.x),
          Math.floor(camera.position.y + 0.15),
          Math.floor(camera.position.z),
        ) === BLOCKS.AIR;
      if (keys.current["Space"] && footWater && headAir)
        vel.current.y = Math.max(vel.current.y, JUMP * 0.72);
    } else {
      vel.current.y -= GRAVITY * dt;
      if (keys.current["Space"] && onGround.current) {
        vel.current.y = JUMP;
        onGround.current = false;
        try {
          sfx.jump();
        } catch {
          /* noop */
        }
      }
    }
    if (!flying) gs.tickSurvival(moving, inWater);

    // Move with axis-separated collision
    const p = camera.position;
    // Smooth crouch eye offset
    const targetEyeOff = sneaking ? -(PLAYER_EYE - SNEAK_EYE) : 0;
    const prevEyeOff = eyeOffset.current;
    eyeOffset.current += (targetEyeOff - eyeOffset.current) * Math.min(1, dt * 14);
    p.y += eyeOffset.current - prevEyeOff;
    const tryMoveAxis = (dx: number, dy: number, dz: number) => {
      if (!collides(p.x + dx, p.y + dy, p.z + dz)) {
        p.x += dx;
        p.y += dy;
        p.z += dz;
        return true;
      }
      return false;
    };
    // Edge guard while sneaking: don't walk off a ledge
    const wouldLeaveGround = (nx: number, nz: number) => {
      if (!sneaking || !onGround.current) return false;
      const feetY = Math.floor(p.y - PLAYER_EYE - 0.05);
      const r = PLAYER_R;
      for (const sx of [nx - r, nx + r])
        for (const sz of [nz - r, nz + r])
          if (isSolid(world.getBlock(Math.floor(sx), feetY, Math.floor(sz)))) return false;
      return true;
    };
    // Horizontal X with auto-step (try +1 step up if blocked and on ground)
    const moveX = vel.current.x * dt;
    if (wouldLeaveGround(p.x + moveX, p.z)) {
      vel.current.x = 0;
    } else if (!tryMoveAxis(moveX, 0, 0)) {
      // If the obstacle in front is a stair, allow climbing a full block.
      const probeX = p.x + Math.sign(moveX) * (PLAYER_R + 0.05);
      const probeFootY = Math.floor(p.y - PLAYER_EYE);
      const aheadId = world.getBlock(Math.floor(probeX), probeFootY, Math.floor(p.z));
      const sh = inWater ? WATER_STEP_HEIGHT : isStair(aheadId) ? STAIR_STEP_HEIGHT : STEP_HEIGHT;
      if (
        (onGround.current || inWater) &&
        !collides(p.x + moveX, p.y + sh, p.z) &&
        !collides(p.x, p.y + sh, p.z)
      ) {
        p.x += moveX;
        p.y += sh;
      } else if (inWater) {
        // give a swim-up impulse so the player can climb out next frame
        vel.current.y = Math.max(vel.current.y, SWIM_UP);
        vel.current.x = 0;
      } else {
        vel.current.x = 0;
      }
    }
    // Vertical Y
    if (!tryMoveAxis(0, vel.current.y * dt, 0)) {
      if (vel.current.y < 0) {
        // Fall damage: ~3 blocks safe, 1 hp per extra block
        const vy = -vel.current.y;
        if (gs.mode === "survival" && !flying && vy > 12) {
          const dmg = Math.min(20, Math.floor((vy - 12) / 1.5));
          if (dmg > 0) gs.damage(dmg);
        }
        // Land sound when transitioning to ground from a non-trivial fall.
        if (!wasOnGround.current && vy > 2) {
          try {
            sfx.land();
          } catch {
            /* noop */
          }
        }
        onGround.current = true;
      }
      vel.current.y = 0;
    } else {
      if (!flying) onGround.current = false;
    }
    // Horizontal Z with auto-step
    const moveZ = vel.current.z * dt;
    if (wouldLeaveGround(p.x, p.z + moveZ)) {
      vel.current.z = 0;
    } else if (!tryMoveAxis(0, 0, moveZ)) {
      const probeZ = p.z + Math.sign(moveZ) * (PLAYER_R + 0.05);
      const probeFootY = Math.floor(p.y - PLAYER_EYE);
      const aheadId = world.getBlock(Math.floor(p.x), probeFootY, Math.floor(probeZ));
      const sh = inWater ? WATER_STEP_HEIGHT : isStair(aheadId) ? STAIR_STEP_HEIGHT : STEP_HEIGHT;
      if (
        (onGround.current || inWater) &&
        !collides(p.x, p.y + sh, p.z + moveZ) &&
        !collides(p.x, p.y + sh, p.z)
      ) {
        p.y += sh;
        p.z += moveZ;
      } else if (inWater) {
        vel.current.y = Math.max(vel.current.y, SWIM_UP);
        vel.current.z = 0;
      } else {
        vel.current.z = 0;
      }
    }

    // Sprint FOV bump — only when actually running, not sneaking
    const cam = camera as THREE.PerspectiveCamera;
    if (cam.isPerspectiveCamera) {
      const horizSp2 = Math.hypot(vel.current.x, vel.current.z);
      const wantBump = sprinting && !sneaking && !flying && horizSp2 > SPEED + 0.5;
      const targetFov = wantBump ? SPRINT_FOV : BASE_FOV;
      const next = cam.fov + (targetFov - cam.fov) * Math.min(1, dt * 8);
      if (Math.abs(next - cam.fov) > 0.05) {
        cam.fov = next;
        cam.updateProjectionMatrix();
      }
    }

    // Safety: if fell out of world, respawn
    if (p.y < -10) {
      const h = world.heightAt(Math.floor(p.x), Math.floor(p.z));
      p.set(p.x, h + 3, p.z);
      vel.current.set(0, 0, 0);
    }

    // Sync coordinates
    gs.setPlayerPos([p.x, p.y - PLAYER_EYE, p.z]);
    // Splash + footstep sounds
    if (inWater !== wasInWater.current) {
      try {
        sfx.splash();
      } catch {
        /* noop */
      }
      wasInWater.current = inWater;
    }
    const horizSpeed = Math.hypot(vel.current.x, vel.current.z);
    if (!flying && horizSpeed > 0.6 && (onGround.current || inWater)) {
      const now2 = performance.now();
      const interval = inWater ? 380 : horizSpeed > 7 ? 280 : 420;
      if (now2 - lastStepAt.current > interval) {
        lastStepAt.current = now2;
        try {
          if (inWater) sfx.swim();
          else sfx.step();
        } catch {
          /* noop */
        }
      }
    }
    wasOnGround.current = onGround.current;
    // derive anim state for broadcast
    const horiz = Math.hypot(vel.current.x, vel.current.z);
    const animState = gs.dead
      ? "die"
      : flying
        ? "fly"
        : !onGround.current && vel.current.y > 0.5
          ? "jump"
          : !onGround.current && vel.current.y < -2
            ? "fall"
            : breakTarget.current
              ? "mine"
              : gs.eating
                ? "eat"
                : horiz > 7
                  ? "run"
                  : horiz > 0.4
                    ? "walk"
                    : "idle";
    setSelfAnim(animState, breakTarget.current ? 1 : 0);
    // Advance a local animation phase using the same rates the remote
    // renderer uses, then ship it on the wire so other clients can converge
    // even when our metaInfo packet is throttled.
    const rate = animState === "run" ? 12 : animState === "walk" ? 8 : 1.8;
    senderPhase.current += dt * rate;
    broadcastPos(
      p.x,
      p.y - PLAYER_EYE,
      p.z,
      camera.rotation.y,
      camera.rotation.x,
      senderPhase.current,
    );

    // Look target (for outline + breaking)
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const hit = raycast(world, p.x, p.y, p.z, dir.x, dir.y, dir.z, 6);
    gs.setLookTarget(
      hit ? { x: hit.x, y: hit.y, z: hit.z, nx: hit.nx, ny: hit.ny, nz: hit.nz } : null,
    );

    // Breaking progression
    const t = breakTarget.current;
    // Hold-to-eat
    const er = eatingRef.current;
    if (er) {
      const elapsed = performance.now() - er.startedAt;
      // chew ticks every ~250ms
      if (performance.now() - lastEatTickAt.current > 250) {
        lastEatTickAt.current = performance.now();
        try {
          sfx.eat();
        } catch {
          /* noop */
        }
      }
      if (elapsed >= 1500) {
        const restore = FOOD_RESTORE[er.id] ?? 0;
        const heal = FOOD_HEAL[er.id] ?? 0;
        const sg = useGame.getState();
        if (sg.mode !== "creative") {
          // find slot with this food and consume 1
          for (let i = 0; i < sg.hotbar.length; i++) {
            if (sg.hotbar[i] === er.id && sg.hotbarCounts[i] > 0) {
              sg.takeFromHotbar(i, 1);
              break;
            }
          }
        }
        sg.setHunger(Math.min(20, sg.hunger + restore));
        if (heal) sg.heal(heal);
        sg.cancelEat();
        try {
          sfx.burp();
        } catch {
          /* noop */
        }
        eatingRef.current = null;
      }
    }
    if (mouseDown.current && hit && t && hit.x === t.x && hit.y === t.y && hit.z === t.z) {
      const elapsed = performance.now() - t.start;
      const progress = Math.min(1, elapsed / t.total);
      gs.setBreaking({ x: t.x, y: t.y, z: t.z, progress });
      // Continuous swing
      if (Math.floor(elapsed / 250) !== Math.floor((elapsed - dt * 1000) / 250)) {
        useGame.getState().triggerSwing();
      }
      if (progress >= 1) {
        const brokenId = world.getBlock(t.x, t.y, t.z);
        const heldId = gs.hotbar[gs.selected];
        const drops = miningFactor(brokenId, heldId).drops || gs.mode === "creative";
        world.setBlock(t.x, t.y, t.z, BLOCKS.AIR);
        world.markNeighborsDirty(t.x, t.z);
        onEdit(t.x, t.y, t.z);
        broadcastEdit(t.x, t.y, t.z, BLOCKS.AIR);
        // If broke a door half, remove the other half too
        if (isDoor(brokenId)) {
          const m = doorMeta(brokenId)!;
          const oy = m.topHalf ? t.y - 1 : t.y + 1;
          if (isDoor(world.getBlock(t.x, oy, t.z))) {
            world.setBlock(t.x, oy, t.z, BLOCKS.AIR);
            broadcastEdit(t.x, oy, t.z, BLOCKS.AIR);
          }
        }
        // If broke a bed half, remove the other half too
        if (isBed(brokenId)) {
          const m = bedMeta(brokenId)!;
          const [odx, odz] = bedOtherOffset(m.facing, m.headHalf);
          const ox = t.x + odx,
            oz = t.z + odz;
          if (isBed(world.getBlock(ox, t.y, oz))) {
            world.setBlock(ox, t.y, oz, BLOCKS.AIR);
            broadcastEdit(ox, t.y, oz, BLOCKS.AIR);
          }
        }
        // If broke a chest, drop its contents and clear the container state
        if (brokenId === BLOCKS.CHEST) {
          try {
            // dynamic-import would be heavier; getChest is sync via static import
            // (containers is already imported above for removeChest)
          } catch {
            /* noop */
          }
          removeChest(t.x, t.y, t.z);
        }
        sfx.break();
        emitBreakParticles(t.x, t.y, t.z, brokenId);
        if (drops) {
          const dropId = blockDrop(brokenId);
          if (dropId !== BLOCKS.AIR) dropBlock(t.x, t.y, t.z, dropId);
        }
        // XP grant for ores
        const xp = xpForBreak(brokenId);
        if (xp > 0 && gs.mode === "survival") gs.addXp(xp);
        // Gravity cascade: if a falling block (sand/red_sand) sat above, it now falls.
        cascadeFallingAt(world, t.x, t.y, t.z, onEdit);
        breakTarget.current = null;
        gs.setBreaking(null);
        // chain into next block if still holding
        if (mouseDown.current && hit) {
          // re-target same position; the new block exposed will be detected next frame
        }
      }
    } else if (t && (!hit || hit.x !== t.x || hit.y !== t.y || hit.z !== t.z)) {
      breakTarget.current = null;
      gs.setBreaking(null);
    }
    // If holding mouse but no target started yet, start one
    if (mouseDown.current && !breakTarget.current && hit) {
      const id = world.getBlock(hit.x, hit.y, hit.z);
      if (id !== BLOCKS.AIR && id !== BLOCKS.BEDROCK) {
        const def = BLOCK_DEFS[id];
        const heldId = gs.hotbar[gs.selected];
        const factor = miningFactor(id, heldId).mult;
        const total =
          gs.mode === "creative" ? 60 : Math.max(80, (def?.hardness ?? 1) * 350 * factor);
        breakTarget.current = { x: hit.x, y: hit.y, z: hit.z, start: performance.now(), total };
      }
    }
    void state;
  });

  return <PointerLockControls ref={controls} />;
}
