// Seeded random numbers for Langit Biru: every decorative detail of the
// Merpati archipelago (tree spots, cloud puffs, glitter) is drawn from one
// fixed seed, so the same page always renders the same islands.

export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickInRange(random, low, high) {
  return low + random() * (high - low);
}

export function pickInteger(random, low, high) {
  return low + Math.floor(random() * (high - low + 1));
}
