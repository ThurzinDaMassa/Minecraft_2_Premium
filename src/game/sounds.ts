// Procedural Web Audio sounds — no asset files, no missing audio.
let _ctx: AudioContext | null = null;
function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!_ctx) {
    try {
      const Ctor =
        (
          window as unknown as {
            AudioContext: typeof AudioContext;
            webkitAudioContext?: typeof AudioContext;
          }
        ).AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctor) _ctx = new Ctor();
    } catch {
      /* ignore */
    }
  }
  return _ctx;
}

function tone(opts: {
  freq: number;
  type?: OscillatorType;
  dur?: number;
  vol?: number;
  sweep?: number;
  noise?: boolean;
}) {
  const ac = ctx();
  if (!ac) return;
  if (ac.state === "suspended") ac.resume().catch(() => {});
  const dur = opts.dur ?? 0.08;
  const vol = opts.vol ?? 0.15;
  const gain = ac.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(vol, ac.currentTime + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  if (opts.noise) {
    const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = opts.freq;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
    src.stop(ac.currentTime + dur);
  } else {
    const osc = ac.createOscillator();
    osc.type = opts.type ?? "square";
    osc.frequency.value = opts.freq;
    if (opts.sweep) {
      osc.frequency.linearRampToValueAtTime(opts.freq + opts.sweep, ac.currentTime + dur);
    }
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }
}

export const sfx = {
  dig: () => tone({ freq: 220, dur: 0.12, vol: 0.18, noise: true }),
  break: () => {
    tone({ freq: 320, dur: 0.18, vol: 0.22, noise: true });
    setTimeout(() => tone({ freq: 180, dur: 0.12, vol: 0.15, noise: true }), 30);
  },
  place: () => tone({ freq: 480, dur: 0.07, vol: 0.18, type: "square", sweep: -100 }),
  pickup: () => {
    tone({ freq: 660, dur: 0.06, vol: 0.18, type: "triangle" });
    setTimeout(() => tone({ freq: 880, dur: 0.06, vol: 0.18, type: "triangle" }), 50);
  },
  craft: () => tone({ freq: 540, dur: 0.12, vol: 0.18, type: "triangle", sweep: 120 }),
  click: () => tone({ freq: 800, dur: 0.04, vol: 0.12, type: "square" }),
  jump: () => tone({ freq: 360, dur: 0.08, vol: 0.1, type: "sine", sweep: 120 }),
  land: () => tone({ freq: 140, dur: 0.1, vol: 0.14, noise: true }),
  step: () => tone({ freq: 180 + Math.random() * 80, dur: 0.05, vol: 0.07, noise: true }),
  swim: () => tone({ freq: 260, dur: 0.1, vol: 0.1, noise: true }),
  splash: () => {
    tone({ freq: 600, dur: 0.18, vol: 0.18, noise: true });
    setTimeout(() => tone({ freq: 300, dur: 0.16, vol: 0.14, noise: true }), 40);
  },
  swing: () => tone({ freq: 420, dur: 0.08, vol: 0.1, type: "triangle", sweep: -260 }),
  hit: () => tone({ freq: 220, dur: 0.1, vol: 0.18, noise: true }),
  hurt: () => {
    tone({ freq: 180, dur: 0.16, vol: 0.22, type: "sawtooth", sweep: -60 });
    setTimeout(() => tone({ freq: 130, dur: 0.1, vol: 0.16, type: "sawtooth" }), 60);
  },
  death: () => {
    tone({ freq: 280, dur: 0.3, vol: 0.22, type: "sawtooth", sweep: -240 });
    setTimeout(() => tone({ freq: 90, dur: 0.4, vol: 0.18, type: "sawtooth", sweep: -40 }), 200);
  },
  eat: () => tone({ freq: 180 + Math.random() * 120, dur: 0.06, vol: 0.1, noise: true }),
  burp: () => tone({ freq: 220, dur: 0.18, vol: 0.16, type: "triangle", sweep: -80 }),
  open: () => {
    tone({ freq: 520, dur: 0.06, vol: 0.1, type: "square" });
    setTimeout(() => tone({ freq: 700, dur: 0.06, vol: 0.1, type: "square" }), 50);
  },
  close: () => {
    tone({ freq: 700, dur: 0.06, vol: 0.1, type: "square" });
    setTimeout(() => tone({ freq: 520, dur: 0.06, vol: 0.1, type: "square" }), 50);
  },
  fly: () => tone({ freq: 600, dur: 0.1, vol: 0.1, type: "sine", sweep: 200 }),
};

// TNT-specific sounds (kept separate so the main `sfx` shape stays stable).
export const tntSfx = {
  ignite: () => tone({ freq: 900, dur: 0.1, vol: 0.14, type: "square", sweep: -300 }),
  fuse: () => tone({ freq: 1200 + Math.random() * 200, dur: 0.05, vol: 0.06, noise: true }),
  boom: () => {
    tone({ freq: 90, dur: 0.55, vol: 0.3, type: "sawtooth", sweep: -60 });
    setTimeout(() => tone({ freq: 260, dur: 0.3, vol: 0.18, noise: true }), 20);
    setTimeout(() => tone({ freq: 60, dur: 0.4, vol: 0.16, noise: true }), 80);
  },
};
