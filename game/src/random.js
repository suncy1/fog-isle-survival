// Deterministic random (xorshift32): the same seed gives the same island,
// which is what makes the screenshot scenes repeatable.
export function createRandom(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return function random() {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    a >>>= 0;
    return a / 4294967296;
  };
}

export function pickRandom(random, list) {
  return list[Math.floor(random() * list.length)];
}

export function rangeRandom(random, min, max) {
  return min + random() * (max - min);
}

export function intRandom(random, min, max) {
  return Math.floor(rangeRandom(random, min, max + 1));
}
