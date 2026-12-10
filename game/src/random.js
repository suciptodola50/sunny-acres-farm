// A tiny seeded random source, so a screenshot seed always stages the same field.
// Mulberry32: small, fast, and good enough for wandering chickens and drifting clouds.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] from `next`. */
export function randomInt(next, min, max) {
  return min + Math.floor(next() * (max - min + 1));
}

/** One item of `list`, picked by `next`. */
export function randomPick(next, list) {
  return list[Math.floor(next() * list.length)];
}
