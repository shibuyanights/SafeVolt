import { describe, expect, it } from 'vitest';
import { cornerAssist, facingFor, velocityFor, type Box } from './movement';

const none = { up: false, down: false, left: false, right: false };

describe('velocityFor', () => {
  it('moves along one axis at full speed', () => {
    expect(velocityFor({ ...none, right: true }, 72)).toEqual({ vx: 72, vy: 0 });
    expect(velocityFor({ ...none, up: true }, 72)).toEqual({ vx: 0, vy: -72 });
  });

  it('keeps diagonal speed equal', () => {
    const { vx, vy } = velocityFor({ ...none, down: true, left: true }, 72);
    expect(Math.hypot(vx, vy)).toBeCloseTo(72);
    expect(vx).toBeLessThan(0);
    expect(vy).toBeGreaterThan(0);
  });

  it('cancels opposite keys', () => {
    expect(velocityFor({ up: true, down: true, left: true, right: true }, 72)).toEqual({
      vx: 0,
      vy: 0,
    });
  });
});

describe('facingFor', () => {
  it.each([
    [{ vx: 1, vy: 0 }, 'down', 'right'],
    [{ vx: -1, vy: 0 }, 'down', 'left'],
    [{ vx: 0, vy: -1 }, 'left', 'up'],
    [{ vx: 0, vy: 0 }, 'left', 'left'],
    [{ vx: 1, vy: 1 }, 'right', 'right'],
    [{ vx: 1, vy: 1 }, 'up', 'down'],
  ] as const)('%j from %s -> %s', (velocity, current, expected) => {
    expect(facingFor(velocity, current)).toBe(expected);
  });
});

describe('cornerAssist', () => {
  // Wall row y=1 with an opening (door) at tile x=3; everything else in row 1 is solid.
  // A body touching the wall from below has top = 32.
  const solid = (tx: number, ty: number) => ty === 1 && tx !== 3;
  const T = 16;
  const box = (left: number, top: number, width = 10, height = 6): Box => ({
    left,
    top,
    right: left + width,
    bottom: top + height,
  });
  const up = { vx: 0, vy: -72 };

  it('does nothing when the way ahead is free', () => {
    expect(cornerAssist(box(51, 32), up, solid, T, 6)).toBe(0);
  });

  it('slides towards an opening just beside the body', () => {
    expect(cornerAssist(box(45, 32), up, solid, T, 6)).toBe(1); // 3 px left of the opening
    expect(cornerAssist(box(57, 32), up, solid, T, 6)).toBe(-1); // 3 px right of it
  });

  it('does not slide when the opening is too far', () => {
    expect(cornerAssist(box(30, 32), up, solid, T, 6)).toBe(0);
  });

  it('works horizontally and ignores diagonal movement', () => {
    const wallColumn = (tx: number, ty: number) => tx === 5 && ty !== 2;
    expect(cornerAssist(box(70, 29), { vx: 72, vy: 0 }, wallColumn, T, 6)).toBe(1);
    expect(cornerAssist(box(45, 32), { vx: 50, vy: -50 }, solid, T, 6)).toBe(0);
  });
});
