import { describe, expect, it } from 'vitest';
import { rngValue } from '../src';

/** Reference mulberry32 with hidden state, as commonly published. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

describe('rngValue', () => {
  it.each([0, 1, 42, 0xffff_ffff, 123_456_789])(
    'matches sequential mulberry32 for seed %i',
    (seed) => {
      const next = mulberry32(seed);
      for (let cursor = 0; cursor < 1000; cursor++) {
        expect(rngValue(seed, cursor)).toBe(next());
      }
    },
  );

  it('stays in [0, 1)', () => {
    for (let cursor = 0; cursor < 10_000; cursor++) {
      const value = rngValue(7, cursor);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('differs between seeds', () => {
    expect(rngValue(1, 0)).not.toBe(rngValue(2, 0));
  });
});
