/**
 * Tile collision for the player's feet, in map pixels. Pure: no Three.js, no DOM
 * (ADR-0015). Replaces Phaser Arcade Physics.
 */
import { TILE_SIZE } from '@safevolt/schema/tiled';
import type { Box } from './movement';

/** Map tile size in pixels (Tiled maps, `assets/maps/README.md`). */
export const TILE = TILE_SIZE;

/** Feet hitbox: 10 × 6 px, bottom centre at the feet position. */
export const FEET = { halfWidth: 5, height: 6 } as const;

/** Longest sub-step (px): shorter than the hitbox, so nothing can be skipped over. */
const MAX_STEP = 4;

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** `true` for a solid tile. Tiles outside the map count as solid (the map edge is closed). */
export type SolidAt = (tileX: number, tileY: number) => boolean;

export function feetBox({ x, y }: Point): Box {
  return { left: x - FEET.halfWidth, top: y - FEET.height, right: x + FEET.halfWidth, bottom: y };
}

/** Does a box (half-open: right/bottom edges excluded) overlap a solid tile? */
export function overlapsSolid(box: Box, solidAt: SolidAt): boolean {
  const x0 = Math.floor(box.left / TILE);
  const x1 = Math.ceil(box.right / TILE) - 1;
  const y0 = Math.floor(box.top / TILE);
  const y1 = Math.ceil(box.bottom / TILE) - 1;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) if (solidAt(tx, ty)) return true;
  }
  return false;
}

/** Solid-tile test for a grid of collision tile ids (0 = free); outside the grid is solid. */
export function solidFromLayer(
  data: readonly number[],
  width: number,
  height: number,
  extraSolid: (tileX: number, tileY: number) => boolean = () => false,
): SolidAt {
  return (tx, ty) =>
    tx < 0 || ty < 0 || tx >= width || ty >= height || (data[ty * width + tx] ?? 0) !== 0
      ? true
      : extraSolid(tx, ty);
}

/** Moves along one axis; on contact the box stops flush against the tile edge. */
function stepAxis(feet: Point, axis: 'x' | 'y', delta: number, solidAt: SolidAt): Point {
  const next = axis === 'x' ? { x: feet.x + delta, y: feet.y } : { x: feet.x, y: feet.y + delta };
  const box = feetBox(next);
  if (!overlapsSolid(box, solidAt)) return next;
  if (axis === 'x') {
    const x =
      delta > 0
        ? Math.floor(box.right / TILE) * TILE - FEET.halfWidth
        : Math.ceil(box.left / TILE) * TILE + FEET.halfWidth;
    return { x, y: feet.y };
  }
  const y =
    delta > 0
      ? Math.floor(box.bottom / TILE) * TILE
      : Math.ceil(box.top / TILE) * TILE + FEET.height;
  return { x: feet.x, y };
}

/**
 * Moves the feet by (dx, dy) against solid tiles: axis-separated (x first), in sub-steps
 * so a large time step cannot tunnel through a wall. Starting inside a solid tile is not
 * corrected (callers never place the player there).
 */
export function moveFeet(feet: Point, dx: number, dy: number, solidAt: SolidAt): Point {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / MAX_STEP));
  let position = feet;
  for (let i = 0; i < steps; i++) {
    if (dx !== 0) position = stepAxis(position, 'x', dx / steps, solidAt);
    if (dy !== 0) position = stepAxis(position, 'y', dy / steps, solidAt);
  }
  return position;
}
