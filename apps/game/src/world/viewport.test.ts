import { describe, expect, it } from 'vitest';
import { cameraBounds, computeViewport } from './viewport';

describe('computeViewport', () => {
  it.each([
    // window, dpr -> device zoom, game size
    [1280, 720, 1, 4, 320, 180],
    [1366, 768, 1, 4, 341, 192],
    [1920, 1080, 1, 6, 320, 180],
    [1536, 864, 1.25, 6, 320, 180], // 1920x1080 panel at 125 %
    [1440, 900, 2, 9, 320, 200],
    [1000, 700, 1, 3, 333, 233],
    [300, 150, 1, 1, 300, 150],
  ])('%ix%i @%s -> zoom %i, %ix%i', (w, h, dpr, deviceZoom, width, height) => {
    const viewport = computeViewport(w, h, dpr, 320, 180);
    expect(viewport).toMatchObject({ deviceZoom, width, height });
    expect(viewport.zoom).toBeCloseTo(deviceZoom / dpr);
  });

  it.each([
    [1280, 720, 1],
    [1366, 768, 1],
    [1536, 864, 1.25],
    [1443, 901, 1.5],
    [1440, 900, 2],
  ])('stays on the device-pixel grid and inside the window: %ix%i @%s', (w, h, dpr) => {
    const v = computeViewport(w, h, dpr, 320, 180);
    expect(Number.isInteger(v.deviceZoom)).toBe(true);
    // Every game pixel is exactly deviceZoom device pixels; edges on whole device pixels.
    expect(v.cssWidth * dpr).toBeCloseTo(v.width * v.deviceZoom);
    expect(v.cssHeight * dpr).toBeCloseTo(v.height * v.deviceZoom);
    expect(Number.isInteger(Math.round(v.cssLeft * dpr * 1e6) / 1e6)).toBe(true);
    expect(Number.isInteger(Math.round(v.cssTop * dpr * 1e6) / 1e6)).toBe(true);
    expect(v.cssLeft + v.cssWidth).toBeLessThanOrEqual(w + 1e-9);
    expect(v.cssTop + v.cssHeight).toBeLessThanOrEqual(h + 1e-9);
  });
});

describe('cameraBounds', () => {
  it('centres a map smaller than the view on whole pixels', () => {
    expect(cameraBounds(192, 144, 320, 180)).toEqual({ x: -64, y: -18, width: 320, height: 180 });
    expect(cameraBounds(192, 144, 321, 181)).toEqual({ x: -64, y: -18, width: 321, height: 181 });
  });

  it('keeps the map as bounds when it is larger than the view', () => {
    expect(cameraBounds(352, 96, 320, 180)).toEqual({ x: 0, y: -42, width: 352, height: 180 });
  });
});
