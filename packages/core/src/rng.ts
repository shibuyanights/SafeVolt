/**
 * Seeded RNG (mulberry32). The generator's internal state after n draws is
 * `seed + n * 0x6d2b79f5 (mod 2^32)`, so the n-th value is computed directly from
 * `(seed, cursor)` – no hidden state, nothing to serialise but the cursor.
 */
const INCREMENT = 0x6d2b79f5;

/** The value at position `cursor` of the sequence for `seed`, in [0, 1). */
export function rngValue(seed: number, cursor: number): number {
  let t = (seed + Math.imul(cursor + 1, INCREMENT)) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
}
