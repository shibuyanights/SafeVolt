import { describe, expect, it } from 'vitest';
import { frameRoom, roomRect, toCamera } from './framing';

const bounds = { x0: 0.75, z0: 1.75, x1: 11.25, z1: 8.25 };

describe('toCamera', () => {
  it('keeps x and tilts y/z by the pitch only', () => {
    expect(toCamera(3, 0, 0, 50)).toEqual({ x: 3, y: 0 });
    expect(toCamera(0, 1, 0, 90).y).toBeCloseTo(0);
    expect(toCamera(0, 0, 2, 90).y).toBeCloseTo(-2);
  });
});

describe('frameRoom', () => {
  it.each([
    [1280, 720],
    [1366, 768],
    [1000, 700],
    [700, 500],
    [640, 360],
    [500, 900],
  ])('shows the whole room box inside a %ix%i viewport', (width, height) => {
    const frame = frameRoom(bounds, 2.5, 50, width / height);
    const [left, top, right, bottom] = roomRect(bounds, 2.5, 50, frame, width, height);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(width);
    expect(bottom).toBeLessThanOrEqual(height);
    // …and uses the space: the room spans the full width or the full height (minus margin).
    expect(Math.max((right - left) / width, (bottom - top) / height)).toBeGreaterThan(0.85);
  });

  it('keeps the aspect ratio of the viewport', () => {
    const frame = frameRoom(bounds, 2.5, 50, 16 / 9);
    expect((frame.right - frame.left) / (frame.top - frame.bottom)).toBeCloseTo(16 / 9);
  });

  it('centres the room horizontally', () => {
    const frame = frameRoom(bounds, 2.5, 50, 4);
    expect((frame.left + frame.right) / 2).toBeCloseTo((bounds.x0 + bounds.x1) / 2);
  });
});
