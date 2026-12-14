// A small seeded generator (mulberry32) so every battle, AI choice and screenshot scene is
// reproducible from its seed.

export function createRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** Whole number from min to max inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with the given percent chance (0-100). */
    roll(percent) {
      return next() * 100 < percent;
    },
  };
}
