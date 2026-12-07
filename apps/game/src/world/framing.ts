/**
 * Framing of the fixed orthographic camera (ADR-0015): pitched only, never turned, so
 * screen x is world x. Pure math, no Three.js. The camera sits on the line through the
 * world origin at `pitch` above the floor, looking at the origin; a world point (x, y, z)
 * appears at camera-space (x, y·cos(pitch) − z·sin(pitch)).
 */
import type { Area } from './roomShell';

export interface Frame {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Camera-space position of a world point. */
export function toCamera(x: number, y: number, z: number, pitchDegrees: number): ScreenPoint {
  const p = rad(pitchDegrees);
  return { x, y: y * Math.cos(p) - z * Math.sin(p) };
}

/** Corners of the room box: floor bounds from 0 up to the wall height. */
export function roomCorners(bounds: Area, height: number): [number, number, number][] {
  const corners: [number, number, number][] = [];
  for (const x of [bounds.x0, bounds.x1])
    for (const y of [0, height]) for (const z of [bounds.z0, bounds.z1]) corners.push([x, y, z]);
  return corners;
}

/**
 * Orthographic frustum that shows the whole room box with a margin (fraction of the
 * larger side) and the given aspect ratio (width / height), centred on the room.
 */
export function frameRoom(
  bounds: Area,
  height: number,
  pitchDegrees: number,
  aspect: number,
  margin = 0.05,
): Frame {
  const points = roomCorners(bounds, height).map(([x, y, z]) => toCamera(x, y, z, pitchDegrees));
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const pad = Math.max(maxX - minX, maxY - minY) * margin;
  let width = maxX - minX + 2 * pad;
  let tall = maxY - minY + 2 * pad;
  if (width / tall < aspect) width = tall * aspect;
  else tall = width / aspect;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return { left: cx - width / 2, right: cx + width / 2, top: cy + tall / 2, bottom: cy - tall / 2 };
}

/** Where a camera-space point lands on a viewport of `width × height` CSS pixels. */
export function toViewport(frame: Frame, point: ScreenPoint, width: number, height: number) {
  return {
    x: ((point.x - frame.left) / (frame.right - frame.left)) * width,
    y: ((frame.top - point.y) / (frame.top - frame.bottom)) * height,
  };
}

/** The room box on the viewport, as a CSS-pixel rectangle [left, top, right, bottom]. */
export function roomRect(
  bounds: Area,
  height: number,
  pitchDegrees: number,
  frame: Frame,
  width: number,
  viewHeight: number,
): [number, number, number, number] {
  const points = roomCorners(bounds, height).map(([x, y, z]) =>
    toViewport(frame, toCamera(x, y, z, pitchDegrees), width, viewHeight),
  );
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
