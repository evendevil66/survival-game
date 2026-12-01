// A tiny seeded generator (mulberry32) so the island, the weather and every
// staged screenshot are reproducible from one number. Nothing in the world
// generation ever reads Math.random or the clock.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from the given generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** An integer in [min, max] from the given generator. */
export function rangeInt(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

/** One element of an array, picked by the given generator. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** Smoothstep between 0 and 1 for eased transitions such as dawn and dusk. */
export function smoothstep(edge0, edge1, value) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
