import { supabase } from "@/integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { useGame } from "./store";
import type { World } from "./world";
import type { BlockId } from "./blocks";
import type { CharacterStyle } from "./character";
import { DEFAULT_STYLE } from "./character";
import type { AnimState } from "./AnimationController";

export type { CharacterStyle } from "./character";

export type RemotePlayer = {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  style?: CharacterStyle;
  anim?: AnimState;
  swing?: number;
  /** Animation phase received from the sender, in radians (0..2π). */
  animPhase?: number;
  /** performance.now() when the latest phase was applied locally. */
  animPhaseAt?: number;
  t: number;
};

type MPState = {
  channel: RealtimeChannel | null;
  code: string | null;
  selfId: string;
  selfName: string;
  selfStyle: CharacterStyle;
  selfAnim: AnimState;
  selfSwing: number;
  remotes: Map<string, RemotePlayer>;
  listeners: Set<() => void>;
  onEdit?: (x: number, y: number, z: number, id: BlockId) => void;
};

export const mp: MPState = {
  channel: null,
  code: null,
  selfId: Math.random().toString(36).slice(2, 10),
  selfName: "Player" + Math.floor(Math.random() * 1000),
  selfStyle: { ...DEFAULT_STYLE },
  selfAnim: "idle",
  selfSwing: 0,
  remotes: new Map(),
  listeners: new Set(),
};

function notify() {
  mp.listeners.forEach((l) => l());
}
export function subscribeRemotes(cb: () => void) {
  mp.listeners.add(cb);
  return () => {
    mp.listeners.delete(cb);
  };
}

export function setSelfName(n: string) {
  if (n && n.trim()) mp.selfName = n.trim().slice(0, 16);
}
export function setSelfStyle(s: Partial<CharacterStyle>) {
  mp.selfStyle = { ...mp.selfStyle, ...s };
}
export function setSelfAnim(a: AnimState, swing = 0) {
  mp.selfAnim = a;
  mp.selfSwing = swing;
}

export function joinRoom(
  code: string,
  world: World,
  onEdit: (x: number, y: number, z: number, id: BlockId) => void,
) {
  leaveRoom();
  mp.code = code;
  mp.onEdit = onEdit;
  // Load all persisted edits for this room and apply them.
  loadPersistedEdits(code, world, onEdit);
  const ch = supabase.channel(`room:${code}`, {
    config: { broadcast: { self: false }, presence: { key: mp.selfId } },
  });
  mp.channel = ch;

  ch.on("broadcast", { event: "edit" }, ({ payload }: any) => {
    const { x, y, z, id } = payload || {};
    if (typeof x !== "number") return;
    world.setBlock(x, y, z, id as BlockId);
    world.markNeighborsDirty(x, z);
    onEdit(x, y, z, id);
  });

  // Postgres realtime fallback so late-joiners and offline edits also sync.
  ch.on(
    "postgres_changes" as any,
    { event: "*", schema: "public", table: "world_edits", filter: `room_code=eq.${code}` },
    (payload: any) => {
      const row = payload.new || payload.old;
      if (!row) return;
      const id = (payload.new?.block_id ?? 0) as BlockId;
      world.setBlock(row.x, row.y, row.z, id);
      world.markNeighborsDirty(row.x, row.z);
      onEdit(row.x, row.y, row.z, id);
    },
  );

  ch.on("broadcast", { event: "pos" }, ({ payload }: any) => {
    if (!payload) return;
    netStats.bytesIn += approxSize(payload);
    netStats.packetsIn += 1;
    const id = payload.i ?? payload.id;
    if (!id || id === mp.selfId) return;
    let x: number, y: number, z: number, yaw: number, pitch: number, swing: number;
    if (payload.qx !== undefined) {
      const ps = payload.ps || 64;
      const as = payload.as || 1024 / (Math.PI * 2);
      x = payload.qx / ps;
      y = payload.qy / ps;
      z = payload.qz / ps;
      yaw = payload.qy2 / as;
      pitch = payload.qp / as;
      swing = (payload.w || 0) / 255;
    } else {
      x = payload.x;
      y = payload.y;
      z = payload.z;
      yaw = payload.yaw;
      pitch = payload.pitch;
      swing = payload.swing ?? 0;
    }
    const prev = mp.remotes.get(id);
    // Phase: quantized 0..255 over 2π. Falls back to prev when omitted.
    const animPhase = payload.pp !== undefined ? (payload.pp / 255) * Math.PI * 2 : prev?.animPhase;
    mp.remotes.set(id, {
      id,
      // Name/style are sent sparingly to save bandwidth; keep last known value
      // when omitted from this packet.
      name: payload.n ?? payload.name ?? prev?.name ?? "Player",
      style: payload.s ?? payload.style ?? prev?.style,
      x,
      y,
      z,
      yaw,
      pitch,
      anim: payload.a ?? payload.anim ?? prev?.anim,
      swing,
      animPhase,
      animPhaseAt: performance.now(),
      t: performance.now(),
    });
    notify();
  });

  // Lightweight RTT measurement: every 2s send a ping; remotes echo it back.
  ch.on("broadcast", { event: "ping" }, ({ payload }: any) => {
    if (!payload || payload.i === mp.selfId) return;
    ch.send({
      type: "broadcast",
      event: "pong",
      payload: { i: mp.selfId, to: payload.i, t: payload.t },
    });
  });
  ch.on("broadcast", { event: "pong" }, ({ payload }: any) => {
    if (!payload || payload.to !== mp.selfId) return;
    const rtt = performance.now() - payload.t;
    // Exponential smoothing so the readout is stable.
    netStats.pingMs = netStats.pingMs > 0 ? netStats.pingMs * 0.7 + rtt * 0.3 : rtt;
  });

  ch.on("broadcast", { event: "tnt" }, ({ payload }: any) => {
    if (!payload) return;
    const { x, y, z, f } = payload;
    if (typeof x !== "number") return;
    tntListeners.forEach((cb) => cb(x, y, z, typeof f === "number" ? f : 3000));
  });

  ch.on("presence", { event: "leave" }, ({ leftPresences }: any) => {
    for (const lp of leftPresences || []) {
      const id = (lp as any).id || (lp as any).presence_ref;
      mp.remotes.delete(id);
    }
    notify();
  });

  ch.subscribe(async (status) => {
    if (status === "SUBSCRIBED") {
      try {
        await ch.track({ id: mp.selfId, name: mp.selfName });
      } catch {
        /* noop */
      }
      startPingLoop();
    }
  });
}

export function leaveRoom() {
  if (mp.channel) {
    try {
      supabase.removeChannel(mp.channel);
    } catch {
      /* noop */
    }
  }
  mp.channel = null;
  mp.code = null;
  mp.remotes.clear();
  stopPingLoop();
  resetNetStats();
  notify();
}

export function broadcastEdit(x: number, y: number, z: number, id: BlockId) {
  if (!mp.channel) return;
  mp.channel.send({ type: "broadcast", event: "edit", payload: { x, y, z, id } });
  persistEdit(x, y, z, id);
}

// ---------- TNT priming sync ----------
// Listeners receive remote "prime TNT" events so each client can render the
// fuse visual locally. Block edits from the explosion are still sent via
// `broadcastEdit` (by the originator only) to avoid duplicate writes.
const tntListeners = new Set<(x: number, y: number, z: number, fuseMs: number) => void>();
export function onRemoteTNTPrime(cb: (x: number, y: number, z: number, fuseMs: number) => void) {
  tntListeners.add(cb);
  return () => {
    tntListeners.delete(cb);
  };
}
export function broadcastTNTPrime(x: number, y: number, z: number, fuseMs: number) {
  if (!mp.channel) return;
  mp.channel.send({ type: "broadcast", event: "tnt", payload: { x, y, z, f: fuseMs } });
}

// ---------- Persistence ----------
async function loadPersistedEdits(
  code: string,
  world: World,
  onEdit: (x: number, y: number, z: number, id: BlockId) => void,
) {
  try {
    const { data, error } = await supabase
      .from("world_edits")
      .select("x,y,z,block_id")
      .eq("room_code", code)
      .limit(50000);
    if (error || !data) return;
    for (const row of data) {
      world.setBlock(row.x, row.y, row.z, row.block_id as BlockId);
      world.markNeighborsDirty(row.x, row.z);
      onEdit(row.x, row.y, row.z, row.block_id as BlockId);
    }
  } catch (e) {
    console.warn("[mp] loadPersistedEdits failed", e);
  }
}

const editQueue: Array<{ x: number; y: number; z: number; id: BlockId }> = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
function persistEdit(x: number, y: number, z: number, id: BlockId) {
  if (!mp.code) return;
  editQueue.push({ x, y, z, id });
  if (flushTimer) return;
  flushTimer = setTimeout(flushEdits, 400);
}
async function flushEdits() {
  flushTimer = null;
  if (!mp.code || editQueue.length === 0) return;
  const code = mp.code;
  const batch = editQueue.splice(0, editQueue.length);
  // Dedupe by coord, keeping latest
  const map = new Map<string, { x: number; y: number; z: number; id: BlockId }>();
  for (const e of batch) map.set(`${e.x},${e.y},${e.z}`, e);
  const rows = Array.from(map.values()).map((e) => ({
    room_code: code,
    x: e.x,
    y: e.y,
    z: e.z,
    block_id: e.id as number,
  }));
  try {
    await supabase.from("world_edits").upsert(rows, { onConflict: "room_code,x,y,z" });
  } catch (e) {
    console.warn("[mp] flushEdits failed", e);
  }
}

let lastPosSent = 0;
let lastForcedSend = 0;
let lastStyleSent = 0;
const lastSent = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, anim: "" as string, swing: 0 };
// Quantization: position to 1/64 of a block (~1.5 cm), angles to 1/1024 of a turn.
// Rounding error stays well under perceptual threshold while shaving payload
// size vs. raw float64 JSON encoding and stabilizing the delta filter.
const POS_SCALE = 64;
const ANG_SCALE = 1024 / (Math.PI * 2);
const q = (v: number, s: number) => Math.round(v * s);
const dq = (v: number, s: number) => v / s;
export function broadcastPos(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  animPhase = 0,
) {
  if (!mp.channel) return;
  const now = performance.now();
  // Cap outbound rate to ~25 Hz. Compressed payloads let us push a bit faster
  // without saturating the realtime channel.
  if (now - lastPosSent < 40) return;
  const dx = x - lastSent.x,
    dy = y - lastSent.y,
    dz = z - lastSent.z;
  const moved2 = dx * dx + dy * dy + dz * dz;
  const turned = Math.abs(yaw - lastSent.yaw) + Math.abs(pitch - lastSent.pitch);
  const animChanged = mp.selfAnim !== lastSent.anim || mp.selfSwing !== lastSent.swing;
  // Skip tiny deltas, but force a keepalive every 500ms so remotes don't GC us.
  if (moved2 < 0.0009 && turned < 0.01 && !animChanged && now - lastForcedSend < 500) return;
  // Quantize on the wire; receivers de-quantize back to floats.
  const qx = q(x, POS_SCALE),
    qy = q(y, POS_SCALE),
    qz = q(z, POS_SCALE);
  const qyaw = q(yaw, ANG_SCALE),
    qpitch = q(pitch, ANG_SCALE);
  lastPosSent = now;
  lastForcedSend = now;
  // Compare deltas against the quantized state we actually transmitted.
  lastSent.x = dq(qx, POS_SCALE);
  lastSent.y = dq(qy, POS_SCALE);
  lastSent.z = dq(qz, POS_SCALE);
  lastSent.yaw = dq(qyaw, ANG_SCALE);
  lastSent.pitch = dq(qpitch, ANG_SCALE);
  lastSent.anim = mp.selfAnim;
  lastSent.swing = mp.selfSwing;
  // Swing packed as 0-255; style/name only re-sent every ~2s to save bandwidth.
  const sw = mp.selfSwing ? Math.min(255, Math.max(0, Math.round(mp.selfSwing * 255))) : 0;
  // Phase: wrap to 0..2π and quantize to 8 bits. Sent EVERY packet so newly
  // joined / desynced clients converge within one tick, even though style/name
  // are only re-sent every ~2s.
  const wrapped = ((animPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const pp = Math.round((wrapped / (Math.PI * 2)) * 255) & 0xff;
  const includeMeta = now - lastStyleSent > 2000;
  if (includeMeta) lastStyleSent = now;
  const payload = {
    i: mp.selfId,
    qx,
    qy,
    qz,
    qy2: qyaw,
    qp: qpitch,
    a: mp.selfAnim,
    w: sw,
    pp,
    ...(includeMeta ? { n: mp.selfName, s: mp.selfStyle } : {}),
  };
  netStats.bytesOut += approxSize(payload);
  netStats.packetsOut += 1;
  mp.channel.send({ type: "broadcast", event: "pos", payload });
}

// ---------- Net stats (FPS overlay) ----------
type NetStats = {
  pingMs: number;
  bytesIn: number;
  bytesOut: number;
  packetsIn: number;
  packetsOut: number;
  // Rolling 1s window:
  rateIn: number;
  rateOut: number;
  bpsIn: number;
  bpsOut: number;
  avgPayloadOut: number;
  avgPayloadIn: number;
};
export const netStats: NetStats = {
  pingMs: 0,
  bytesIn: 0,
  bytesOut: 0,
  packetsIn: 0,
  packetsOut: 0,
  rateIn: 0,
  rateOut: 0,
  bpsIn: 0,
  bpsOut: 0,
  avgPayloadIn: 0,
  avgPayloadOut: 0,
};
function resetNetStats() {
  netStats.pingMs = 0;
  netStats.bytesIn = 0;
  netStats.bytesOut = 0;
  netStats.packetsIn = 0;
  netStats.packetsOut = 0;
  netStats.rateIn = 0;
  netStats.rateOut = 0;
  netStats.bpsIn = 0;
  netStats.bpsOut = 0;
  netStats.avgPayloadIn = 0;
  netStats.avgPayloadOut = 0;
}
function approxSize(payload: unknown): number {
  try {
    return JSON.stringify(payload).length;
  } catch {
    return 0;
  }
}
let pingTimer: ReturnType<typeof setInterval> | null = null;
let statsTimer: ReturnType<typeof setInterval> | null = null;
let _lastBucket = { bytesIn: 0, bytesOut: 0, packetsIn: 0, packetsOut: 0, t: 0 };
function startPingLoop() {
  stopPingLoop();
  _lastBucket = {
    bytesIn: netStats.bytesIn,
    bytesOut: netStats.bytesOut,
    packetsIn: netStats.packetsIn,
    packetsOut: netStats.packetsOut,
    t: performance.now(),
  };
  pingTimer = setInterval(() => {
    if (!mp.channel) return;
    mp.channel.send({
      type: "broadcast",
      event: "ping",
      payload: { i: mp.selfId, t: performance.now() },
    });
  }, 2000);
  statsTimer = setInterval(() => {
    const now = performance.now();
    const dt = Math.max(0.001, (now - _lastBucket.t) / 1000);
    const dBin = netStats.bytesIn - _lastBucket.bytesIn;
    const dBout = netStats.bytesOut - _lastBucket.bytesOut;
    const dPin = netStats.packetsIn - _lastBucket.packetsIn;
    const dPout = netStats.packetsOut - _lastBucket.packetsOut;
    netStats.rateIn = dPin / dt;
    netStats.rateOut = dPout / dt;
    netStats.bpsIn = dBin / dt;
    netStats.bpsOut = dBout / dt;
    netStats.avgPayloadIn = dPin > 0 ? dBin / dPin : netStats.avgPayloadIn;
    netStats.avgPayloadOut = dPout > 0 ? dBout / dPout : netStats.avgPayloadOut;
    _lastBucket = {
      bytesIn: netStats.bytesIn,
      bytesOut: netStats.bytesOut,
      packetsIn: netStats.packetsIn,
      packetsOut: netStats.packetsOut,
      t: now,
    };
  }, 1000);
}
function stopPingLoop() {
  if (pingTimer) clearInterval(pingTimer);
  if (statsTimer) clearInterval(statsTimer);
  pingTimer = null;
  statsTimer = null;
}
export function getNetStats(): NetStats {
  return netStats;
}
export function isConnected(): boolean {
  return !!mp.channel;
}

// Hook helper to subscribe to remote player list and re-render.
import { useEffect, useState } from "react";
export function useRemotePlayers(): RemotePlayer[] {
  const [, setTick] = useState(0);
  useEffect(() => subscribeRemotes(() => setTick((t) => t + 1)), []);
  // GC stale players
  const now = performance.now();
  const list: RemotePlayer[] = [];
  for (const [id, p] of mp.remotes) {
    if (now - p.t > 8000) mp.remotes.delete(id);
    else list.push(p);
  }
  return list;
}

// Bridge useGame -> joinRoom on mount
export function useMultiplayerBridge(
  world: World,
  onEdit: (x: number, y: number, z: number, id: BlockId) => void,
) {
  const code = useGame((s) => s.multiplayerCode);
  useEffect(() => {
    if (!code) {
      leaveRoom();
      return;
    }
    joinRoom(code, world, onEdit);
    return () => leaveRoom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);
}
