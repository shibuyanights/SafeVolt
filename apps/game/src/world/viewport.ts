/**
 * Pixel-perfect integer scaling. The zoom is an integer number of *device* pixels per
 * game pixel, so the picture stays crisp also at 125 % / 150 % OS scaling. The visible
 * game area grows with the window instead of letterboxing.
 */
export interface Viewport {
  /** Device pixels per game pixel (integer). */
  readonly deviceZoom: number;
  /** CSS pixels per game pixel (`deviceZoom / devicePixelRatio`); Phaser's scale zoom. */
  readonly zoom: number;
  /** Game resolution in game pixels. */
  readonly width: number;
  readonly height: number;
  /** Canvas placement in CSS pixels, aligned to the device-pixel grid. */
  readonly cssLeft: number;
  readonly cssTop: number;
  readonly cssWidth: number;
  readonly cssHeight: number;
}

export function computeViewport(
  windowWidth: number,
  windowHeight: number,
  devicePixelRatio: number,
  minWidth: number,
  minHeight: number,
): Viewport {
  const dpr = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const deviceWidth = Math.floor(windowWidth * dpr);
  const deviceHeight = Math.floor(windowHeight * dpr);
  const deviceZoom = Math.max(
    1,
    Math.floor(Math.min(deviceWidth / minWidth, deviceHeight / minHeight)),
  );
  const width = Math.max(1, Math.floor(deviceWidth / deviceZoom));
  const height = Math.max(1, Math.floor(deviceHeight / deviceZoom));
  return {
    deviceZoom,
    zoom: deviceZoom / dpr,
    width,
    height,
    cssLeft: Math.floor((deviceWidth - width * deviceZoom) / 2) / dpr,
    cssTop: Math.floor((deviceHeight - height * deviceZoom) / 2) / dpr,
    cssWidth: (width * deviceZoom) / dpr,
    cssHeight: (height * deviceZoom) / dpr,
  };
}
