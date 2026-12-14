// Sound effects synthesised with Web Audio (no audio files): steps, bowstrings, spells, hits,
// misses, fire and the round bell. Audio starts on the first key or click, as browsers require.

const RECIPES = {
  step: { type: 'triangle', f: 180, f2: 140, d: 0.06, v: 0.05 },
  swing: { type: 'sawtooth', f: 420, f2: 120, d: 0.12, v: 0.06, noise: 0.08 },
  bow: { type: 'triangle', f: 900, f2: 300, d: 0.14, v: 0.06 },
  spell: { type: 'sine', f: 520, f2: 980, d: 0.25, v: 0.07 },
  cast: { type: 'sine', f: 660, f2: 880, d: 0.18, v: 0.05 },
  hit: { type: 'square', f: 160, f2: 60, d: 0.12, v: 0.07, noise: 0.12 },
  crit: { type: 'square', f: 240, f2: 50, d: 0.22, v: 0.09, noise: 0.18 },
  miss: { type: 'sine', f: 700, f2: 500, d: 0.12, v: 0.04 },
  heal: { type: 'sine', f: 520, f2: 1040, d: 0.3, v: 0.06 },
  thud: { type: 'square', f: 90, f2: 40, d: 0.2, v: 0.1, noise: 0.2 },
  shove: { type: 'triangle', f: 200, f2: 90, d: 0.16, v: 0.07 },
  death: { type: 'sawtooth', f: 300, f2: 40, d: 0.5, v: 0.06 },
  fire: { type: 'sawtooth', f: 120, f2: 260, d: 0.35, v: 0.04, noise: 0.25 },
  round: { type: 'sine', f: 392, f2: 392, d: 0.6, v: 0.06 },
  select: { type: 'triangle', f: 660, f2: 660, d: 0.05, v: 0.04 },
  victory: { type: 'triangle', f: 523, f2: 1046, d: 0.9, v: 0.08 },
  defeat: { type: 'sawtooth', f: 220, f2: 80, d: 1.0, v: 0.06 },
};

export function createSfx() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (ctx || typeof AudioContext === 'undefined') return;
    try {
      ctx = new AudioContext();
    } catch {
      ctx = null;
    }
  }
  return {
    unlock: ensure,
    toggle() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    play(name) {
      if (muted || !ctx) return;
      const r = RECIPES[name];
      if (!r) return;
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(r.v, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + r.d);
      gain.connect(ctx.destination);
      const osc = ctx.createOscillator();
      osc.type = r.type;
      osc.frequency.setValueAtTime(r.f, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, r.f2), now + r.d);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + r.d + 0.02);
      if (r.noise) {
        const len = Math.floor(ctx.sampleRate * r.d);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        const ng = ctx.createGain();
        ng.gain.value = r.noise * r.v * 6;
        src.buffer = buf;
        src.connect(ng);
        ng.connect(ctx.destination);
        src.start(now);
      }
    },
  };
}
