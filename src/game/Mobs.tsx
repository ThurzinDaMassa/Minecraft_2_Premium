import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { World } from "./world";
import { isSolid, BLOCKS, type BlockId } from "./blocks";
import { dropBlock } from "./Drops";
import { useGame } from "./store";

type Species =
  | "cow"
  | "pig"
  | "sheep"
  | "chicken"
  | "wolf"
  | "fox"
  | "rabbit"
  | "horse"
  | "zombie"
  | "skeleton"
  | "creeper";

type Mob = {
  species: Species;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  walkPhase: number;
  changeAt: number;
  hurtAt: number;
  hp: number;
  maxHp: number;
  group: THREE.Group;
  body: THREE.Object3D;
  legs: THREE.Object3D[];
  head: THREE.Object3D;
  drop: BlockId;
  dropCount: number;
  hostile: boolean;
  attackKind: "none" | "melee" | "ranged" | "explode";
  attackDamage: number;
  attackCooldown: number;
  attackRange: number;
  sightRange: number;
  nextAttackAt: number;
  fuse: number; // creeper charge progress in seconds (>=1.5 explodes)
};

const NUM_MOBS = 16;
const NUM_HOSTILES = 8;
const SPAWN_RADIUS = 32;

// ---------- Pixel skin texture maker ----------
function makeSkinTexture(
  base: string,
  spots: string | null,
  noise: number,
): THREE.MeshLambertMaterial {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.fillStyle = base;
  g.fillRect(0, 0, 32, 32);
  // noise
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      if (Math.random() < noise) {
        g.fillStyle = "rgba(0,0,0,0.12)";
        g.fillRect(x, y, 1, 1);
      }
    }
  // spots
  if (spots) {
    g.fillStyle = spots;
    for (let i = 0; i < 8; i++) {
      const sx = Math.floor(Math.random() * 26);
      const sy = Math.floor(Math.random() * 26);
      const sw = 3 + Math.floor(Math.random() * 5);
      const sh = 2 + Math.floor(Math.random() * 4);
      g.fillRect(sx, sy, sw, sh);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: t });
}

function makeFaceTexture(
  base: string,
  eyeColor = "#000",
  mouthColor = "#1a1a1a",
): THREE.MeshLambertMaterial {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.fillStyle = base;
  g.fillRect(0, 0, 32, 32);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      if (Math.random() < 0.08) {
        g.fillStyle = "rgba(0,0,0,0.1)";
        g.fillRect(x, y, 1, 1);
      }
    }
  // eyes
  g.fillStyle = "#fff";
  g.fillRect(7, 12, 5, 4);
  g.fillRect(20, 12, 5, 4);
  g.fillStyle = eyeColor;
  g.fillRect(9, 13, 3, 3);
  g.fillRect(22, 13, 3, 3);
  // mouth/snout
  g.fillStyle = mouthColor;
  g.fillRect(11, 22, 10, 3);
  g.fillStyle = "#000";
  g.fillRect(13, 23, 2, 1);
  g.fillRect(18, 23, 2, 1);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: t });
}

// ---------- Species defs ----------
type SpeciesDef = {
  bodySize: [number, number, number];
  bodyY: number;
  headSize: [number, number, number];
  headOffset: [number, number, number];
  legSize: [number, number, number];
  legY: number;
  bodyMat: () => THREE.MeshLambertMaterial;
  faceMat: () => THREE.MeshLambertMaterial;
  speed: number;
  hp: number;
  drop: BlockId;
  dropCount: number;
  scale?: number;
  hostile?: boolean;
  attackKind?: "none" | "melee" | "ranged" | "explode";
  attackDamage?: number;
  attackCooldown?: number; // seconds
  attackRange?: number;
  sightRange?: number;
};

const SPECIES: Record<Species, SpeciesDef> = {
  cow: {
    bodySize: [0.7, 0.6, 1.1],
    bodyY: 0.85,
    headSize: [0.45, 0.45, 0.55],
    headOffset: [0, 1.0, 0.7],
    legSize: [0.18, 0.65, 0.18],
    legY: 0.32,
    bodyMat: () => makeSkinTexture("#f5f0e6", "#1a1a1a", 0.05),
    faceMat: () => makeFaceTexture("#f5f0e6", "#000", "#a0826d"),
    speed: 1.2,
    hp: 10,
    drop: BLOCKS.BEEF,
    dropCount: 2,
  },
  pig: {
    bodySize: [0.6, 0.55, 1.0],
    bodyY: 0.75,
    headSize: [0.45, 0.45, 0.5],
    headOffset: [0, 0.85, 0.6],
    legSize: [0.16, 0.5, 0.16],
    legY: 0.25,
    bodyMat: () => makeSkinTexture("#f4a8a8", null, 0.06),
    faceMat: () => makeFaceTexture("#f4a8a8", "#000", "#d97070"),
    speed: 1.4,
    hp: 8,
    drop: BLOCKS.PORK,
    dropCount: 2,
  },
  sheep: {
    bodySize: [0.7, 0.7, 1.0],
    bodyY: 0.95,
    headSize: [0.4, 0.4, 0.5],
    headOffset: [0, 1.05, 0.65],
    legSize: [0.16, 0.55, 0.16],
    legY: 0.27,
    bodyMat: () => makeSkinTexture("#f0f0f0", "#dcdcdc", 0.15),
    faceMat: () => makeFaceTexture("#caa980", "#000", "#5a3a1a"),
    speed: 1.1,
    hp: 8,
    drop: BLOCKS.MUTTON,
    dropCount: 2,
  },
  chicken: {
    bodySize: [0.35, 0.4, 0.5],
    bodyY: 0.55,
    headSize: [0.3, 0.3, 0.3],
    headOffset: [0, 0.85, 0.3],
    legSize: [0.08, 0.35, 0.08],
    legY: 0.18,
    bodyMat: () => makeSkinTexture("#fafafa", null, 0.04),
    faceMat: () => makeFaceTexture("#fafafa", "#222", "#e69500"),
    speed: 1.6,
    hp: 4,
    drop: BLOCKS.CHICKEN,
    dropCount: 1,
    scale: 0.85,
  },
  wolf: {
    bodySize: [0.55, 0.5, 0.95],
    bodyY: 0.7,
    headSize: [0.42, 0.4, 0.45],
    headOffset: [0, 0.85, 0.6],
    legSize: [0.16, 0.5, 0.16],
    legY: 0.25,
    bodyMat: () => makeSkinTexture("#cfcfcf", "#777777", 0.18),
    faceMat: () => makeFaceTexture("#cfcfcf", "#1a1a1a", "#202020"),
    speed: 2.2,
    hp: 8,
    drop: BLOCKS.MUTTON,
    dropCount: 1,
  },
  fox: {
    bodySize: [0.5, 0.45, 0.9],
    bodyY: 0.6,
    headSize: [0.4, 0.38, 0.42],
    headOffset: [0, 0.78, 0.55],
    legSize: [0.14, 0.42, 0.14],
    legY: 0.21,
    bodyMat: () => makeSkinTexture("#e07a3a", "#fff5e0", 0.12),
    faceMat: () => makeFaceTexture("#e07a3a", "#000", "#1a1a1a"),
    speed: 2.0,
    hp: 6,
    drop: BLOCKS.CHICKEN,
    dropCount: 1,
    scale: 0.9,
  },
  rabbit: {
    bodySize: [0.3, 0.3, 0.45],
    bodyY: 0.45,
    headSize: [0.3, 0.32, 0.3],
    headOffset: [0, 0.7, 0.25],
    legSize: [0.1, 0.3, 0.1],
    legY: 0.15,
    bodyMat: () => makeSkinTexture("#d8c8a0", "#a08868", 0.1),
    faceMat: () => makeFaceTexture("#d8c8a0", "#b00000", "#7a5a30"),
    speed: 2.4,
    hp: 3,
    drop: BLOCKS.CHICKEN,
    dropCount: 1,
    scale: 0.75,
  },
  horse: {
    bodySize: [0.7, 0.7, 1.3],
    bodyY: 1.05,
    headSize: [0.4, 0.55, 0.55],
    headOffset: [0, 1.4, 0.75],
    legSize: [0.18, 0.85, 0.18],
    legY: 0.42,
    bodyMat: () => makeSkinTexture("#7a4a2a", "#3a2410", 0.12),
    faceMat: () => makeFaceTexture("#7a4a2a", "#000", "#3a2410"),
    speed: 1.8,
    hp: 14,
    drop: BLOCKS.BEEF,
    dropCount: 2,
    scale: 1.1,
  },
  zombie: {
    bodySize: [0.55, 0.85, 0.35],
    bodyY: 1.0,
    headSize: [0.55, 0.55, 0.55],
    headOffset: [0, 1.7, 0],
    legSize: [0.22, 0.75, 0.22],
    legY: 0.37,
    bodyMat: () => makeSkinTexture("#4a7a3c", "#2e5226", 0.12),
    faceMat: () => makeFaceTexture("#5c8a4a", "#0a1a0a", "#1a2a14"),
    speed: 1.6,
    hp: 14,
    drop: BLOCKS.PORK,
    dropCount: 0,
    hostile: true,
    attackKind: "melee",
    attackDamage: 3,
    attackCooldown: 0.9,
    attackRange: 1.4,
    sightRange: 18,
  },
  skeleton: {
    bodySize: [0.45, 0.85, 0.3],
    bodyY: 1.0,
    headSize: [0.5, 0.5, 0.5],
    headOffset: [0, 1.7, 0],
    legSize: [0.18, 0.75, 0.18],
    legY: 0.37,
    bodyMat: () => makeSkinTexture("#e8e8dc", "#b0b0a0", 0.08),
    faceMat: () => makeFaceTexture("#ebebde", "#000", "#222"),
    speed: 1.5,
    hp: 12,
    drop: BLOCKS.CHICKEN,
    dropCount: 0,
    hostile: true,
    attackKind: "ranged",
    attackDamage: 2,
    attackCooldown: 1.6,
    attackRange: 14,
    sightRange: 20,
  },
  creeper: {
    bodySize: [0.55, 1.0, 0.45],
    bodyY: 1.05,
    headSize: [0.55, 0.55, 0.55],
    headOffset: [0, 1.85, 0],
    legSize: [0.22, 0.45, 0.22],
    legY: 0.22,
    bodyMat: () => makeSkinTexture("#4cb84c", "#2f7a2f", 0.14),
    faceMat: () => makeFaceTexture("#4cb84c", "#000", "#000"),
    speed: 1.4,
    hp: 12,
    drop: BLOCKS.MUTTON,
    dropCount: 0,
    hostile: true,
    attackKind: "explode",
    attackDamage: 9,
    attackCooldown: 999,
    attackRange: 1.8,
    sightRange: 16,
  },
};

// ---------- Combat registry (used by Player) ----------
export const mobRegistry: { mobs: Mob[] } = { mobs: [] };

export function damageNearestMobOnRay(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  range: number,
  damage: number,
): boolean {
  let bestT = range;
  let best: Mob | null = null;
  for (const m of mobRegistry.mobs) {
    // sphere around mob center
    const cx = m.pos.x,
      cy = m.pos.y + 0.9,
      cz = m.pos.z;
    const r = 0.6;
    // ray-sphere
    const ex = cx - ox,
      ey = cy - oy,
      ez = cz - oz;
    const tca = ex * dx + ey * dy + ez * dz;
    if (tca < 0) continue;
    const d2 = ex * ex + ey * ey + ez * ez - tca * tca;
    if (d2 > r * r) continue;
    const thc = Math.sqrt(r * r - d2);
    const t = tca - thc;
    if (t < bestT) {
      bestT = t;
      best = m;
    }
  }
  if (!best) return false;
  best.hp -= damage;
  best.hurtAt = performance.now();
  // knockback
  const len = Math.hypot(dx, dz) || 1;
  best.vel.x += (dx / len) * 4;
  best.vel.z += (dz / len) * 4;
  best.vel.y = Math.max(best.vel.y, 4);
  if (best.hp <= 0) {
    for (let i = 0; i < best.dropCount; i++)
      dropBlock(Math.floor(best.pos.x), Math.floor(best.pos.y), Math.floor(best.pos.z), best.drop);
    // mark for removal
    best.hp = -999;
  }
  return true;
}

// ----------------------------------------------
export function Mobs({ world }: { world: World }) {
  const { scene } = useThree();
  const mobs = useRef<Mob[]>([]);
  const mats = useMemo(() => {
    const out: Record<
      Species,
      { body: THREE.MeshLambertMaterial; face: THREE.MeshLambertMaterial }
    > = {} as any;
    (Object.keys(SPECIES) as Species[]).forEach((sp) => {
      out[sp] = { body: SPECIES[sp].bodyMat(), face: SPECIES[sp].faceMat() };
    });
    return out;
  }, []);

  useEffect(() => {
    const created: Mob[] = [];
    const passiveList: Species[] = [
      "cow",
      "pig",
      "sheep",
      "chicken",
      "wolf",
      "fox",
      "rabbit",
      "horse",
    ];
    const hostileList: Species[] = ["zombie", "skeleton", "creeper"];
    const total = NUM_MOBS + NUM_HOSTILES;
    for (let i = 0; i < total; i++) {
      const sp =
        i < NUM_MOBS
          ? passiveList[i % passiveList.length]
          : hostileList[(i - NUM_MOBS) % hostileList.length];
      const def = SPECIES[sp];
      const angle = (i / total) * Math.PI * 2 + Math.random();
      const r = 8 + Math.random() * SPAWN_RADIUS;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = world.heightAt(Math.floor(x), Math.floor(z)) + 1;

      const group = new THREE.Group();
      const scale = def.scale ?? 1;
      group.scale.setScalar(scale);

      // Clone materials per-mob so hurt flash doesn't tint other mobs sharing the same texture
      const bodyMat = mats[sp].body.clone();
      const faceMat = mats[sp].face.clone();
      const body = new THREE.Mesh(new THREE.BoxGeometry(...def.bodySize), bodyMat);
      body.position.y = def.bodyY;
      group.add(body);

      // Use 6 materials so the face only appears on the front (+Z local) side
      const headMats = [
        bodyMat, // +X right
        bodyMat, // -X left
        bodyMat, // +Y top
        bodyMat, // -Y bottom
        faceMat, // +Z front (head sits at +z offset)
        bodyMat, // -Z back
      ];
      const head = new THREE.Mesh(new THREE.BoxGeometry(...def.headSize), headMats);
      head.position.set(...def.headOffset);
      group.add(head);

      // 4 legs
      const legGeom = new THREE.BoxGeometry(...def.legSize);
      const dxL = def.bodySize[0] * 0.3;
      const dzL = def.bodySize[2] * 0.35;
      const legs: THREE.Object3D[] = [];
      for (const [sx, sz] of [
        [-dxL, -dzL],
        [dxL, -dzL],
        [-dxL, dzL],
        [dxL, dzL],
      ]) {
        const pivot = new THREE.Group();
        pivot.position.set(sx, def.legY + def.legSize[1] / 2, sz);
        const leg = new THREE.Mesh(legGeom, bodyMat);
        leg.position.y = -def.legSize[1] / 2;
        pivot.add(leg);
        group.add(pivot);
        legs.push(pivot);
      }

      group.position.set(x, y, z);
      scene.add(group);
      created.push({
        species: sp,
        pos: new THREE.Vector3(x, y, z),
        vel: new THREE.Vector3(),
        yaw: Math.random() * Math.PI * 2,
        walkPhase: Math.random() * 6,
        changeAt: 0,
        hurtAt: 0,
        hp: def.hp,
        maxHp: def.hp,
        group,
        body,
        legs,
        head,
        drop: def.drop,
        dropCount: def.dropCount,
        hostile: !!def.hostile,
        attackKind: def.attackKind ?? "none",
        attackDamage: def.attackDamage ?? 0,
        attackCooldown: def.attackCooldown ?? 1,
        attackRange: def.attackRange ?? 0,
        sightRange: def.sightRange ?? 0,
        nextAttackAt: 0,
        fuse: 0,
      });
    }
    mobs.current = created;
    mobRegistry.mobs = created;
    return () => {
      for (const m of created) scene.remove(m.group);
      mobRegistry.mobs = [];
    };
  }, [scene, world, mats]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const now = performance.now();
    const arr = mobs.current;
    const gs = useGame.getState();
    const pp = gs.playerPos;
    const px = pp[0],
      py = pp[1],
      pz = pp[2];
    for (let i = arr.length - 1; i >= 0; i--) {
      const m = arr[i];
      if (m.hp <= -100) {
        m.group.parent?.remove(m.group);
        arr.splice(i, 1);
        continue;
      }
      const def = SPECIES[m.species];

      // Hostile AI: target the player when in range
      const ddx = px - m.pos.x;
      const ddz = pz - m.pos.z;
      const distXZ = Math.hypot(ddx, ddz);
      let chasing = false;
      if (m.hostile && distXZ < m.sightRange && !gs.dead && gs.mode !== "creative") {
        m.yaw = Math.atan2(ddz, ddx);
        chasing = true;

        // Attacks
        if (m.attackKind === "melee" && distXZ < m.attackRange) {
          if (now / 1000 >= m.nextAttackAt) {
            gs.damage(m.attackDamage);
            m.nextAttackAt = now / 1000 + m.attackCooldown;
          }
        } else if (m.attackKind === "ranged" && distXZ < m.attackRange) {
          if (now / 1000 >= m.nextAttackAt) {
            gs.damage(m.attackDamage);
            m.nextAttackAt = now / 1000 + m.attackCooldown;
          }
        } else if (m.attackKind === "explode") {
          if (distXZ < m.attackRange) {
            m.fuse += dt;
            // visual: pulse scale
            const pulse = 1 + Math.sin(m.fuse * 25) * 0.08;
            m.group.scale.setScalar((SPECIES[m.species].scale ?? 1) * pulse);
            if (m.fuse >= 1.5) {
              if (distXZ < 3.5) gs.damage(m.attackDamage);
              m.hp = -999;
            }
          } else {
            m.fuse = Math.max(0, m.fuse - dt * 2);
            m.group.scale.setScalar(SPECIES[m.species].scale ?? 1);
          }
        }
      } else if (now > m.changeAt) {
        // wander
        m.yaw = Math.random() * Math.PI * 2;
        m.changeAt = now + 1500 + Math.random() * 3000;
      }

      const speed = chasing ? def.speed * 1.15 : def.speed;
      m.vel.x = Math.cos(m.yaw) * speed;
      m.vel.z = Math.sin(m.yaw) * speed;
      m.vel.y -= 22 * dt;

      const nx = m.pos.x + m.vel.x * dt;
      const blockAhead = isSolid(
        world.getBlock(Math.floor(nx), Math.floor(m.pos.y + 0.4), Math.floor(m.pos.z)),
      );
      if (!blockAhead) m.pos.x = nx;
      else m.yaw += Math.PI;

      const nz = m.pos.z + m.vel.z * dt;
      const blockAheadZ = isSolid(
        world.getBlock(Math.floor(m.pos.x), Math.floor(m.pos.y + 0.4), Math.floor(nz)),
      );
      if (!blockAheadZ) m.pos.z = nz;
      else m.yaw += Math.PI;

      const ny = m.pos.y + m.vel.y * dt;
      const feet = isSolid(
        world.getBlock(Math.floor(m.pos.x), Math.floor(ny - 0.05), Math.floor(m.pos.z)),
      );
      if (feet && m.vel.y < 0) {
        m.vel.y = 0;
        m.pos.y = Math.floor(ny - 0.05) + 1;
      } else {
        m.pos.y = ny;
      }

      // animate
      m.walkPhase += dt * 6 * (m.species === "chicken" ? 1.6 : 1);
      const swing = Math.sin(m.walkPhase) * 0.7;
      if (m.legs[0]) m.legs[0].rotation.x = swing;
      if (m.legs[1]) m.legs[1].rotation.x = -swing;
      if (m.legs[2]) m.legs[2].rotation.x = -swing;
      if (m.legs[3]) m.legs[3].rotation.x = swing;
      if (m.head) m.head.rotation.y = Math.sin(now * 0.001 + m.walkPhase * 0.2) * 0.2;
      // bounce body slightly
      m.body.position.y = SPECIES[m.species].bodyY + Math.abs(Math.sin(m.walkPhase * 2)) * 0.04;

      // hurt flash
      const hurtT = now - m.hurtAt;
      const flash = hurtT < 200 ? 1 - hurtT / 200 : 0;
      m.group.traverse((c) => {
        const mesh = c as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const apply = (mat: THREE.MeshLambertMaterial) => {
          if (mat && mat.color) mat.color.setRGB(1 + flash * 0.8, 1 - flash * 0.5, 1 - flash * 0.5);
        };
        if (Array.isArray(mesh.material))
          mesh.material.forEach((mm) => apply(mm as THREE.MeshLambertMaterial));
        else apply(mesh.material as THREE.MeshLambertMaterial);
      });

      m.group.position.copy(m.pos);
      m.group.rotation.y = -m.yaw + Math.PI / 2;

      if (m.pos.y < -10) {
        const h = world.heightAt(Math.floor(m.pos.x), Math.floor(m.pos.z));
        m.pos.y = h + 2;
        m.vel.set(0, 0, 0);
      }
    }
  });

  return null;
}
