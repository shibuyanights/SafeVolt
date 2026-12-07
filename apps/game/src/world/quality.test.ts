import { describe, expect, it } from 'vitest';
import { castsShadows, parseQuality } from './quality';

describe('parseQuality', () => {
  it.each([
    ['leicht', 'leicht'],
    ['voll', 'voll'],
    [null, 'voll'],
    ['', 'voll'],
    ['LEICHT', 'voll'],
    ['high', 'voll'],
  ] as const)('%s → %s', (value, expected) => {
    expect(parseQuality(value)).toBe(expected);
  });

  it('only "voll" casts real shadows', () => {
    expect(castsShadows('voll')).toBe(true);
    expect(castsShadows('leicht')).toBe(false);
  });
});
