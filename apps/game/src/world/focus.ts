import type { Facing } from './movement';
import type { Rect } from '@safevolt/schema';

export interface FocusCandidate extends Rect {
  readonly ref: string;
}

const DIRECTION: Readonly<Record<Facing, readonly [number, number]>> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

/** How far in front of the feet the player "reaches", and the tolerance around it (px). */
export const REACH = { ahead: 8, tolerance: 6 } as const;

/**
 * The interactive object the player is facing: closest to a point just in front of the
 * feet, within reach. Pure; the scene supplies only candidates that have verbs.
 */
export function pickFocus(
  feet: { readonly x: number; readonly y: number },
  facing: Facing,
  candidates: readonly FocusCandidate[],
): string | null {
  const [dx, dy] = DIRECTION[facing];
  const cx = feet.x;
  const cy = feet.y - 3;
  const px = cx + dx * REACH.ahead;
  const py = cy + dy * REACH.ahead;
  const nearest = (c: FocusCandidate, x: number, y: number) =>
    [
      Math.max(c.x, Math.min(x, c.x + c.width)),
      Math.max(c.y, Math.min(y, c.y + c.height)),
    ] as const;
  let best: { ref: string; distance: number } | null = null;
  for (const c of candidates) {
    // In front: the object's closest point lies in the facing direction from the feet.
    const [fx, fy] = nearest(c, cx, cy);
    if ((fx - cx) * dx + (fy - cy) * dy <= 0) continue;
    const [nx, ny] = nearest(c, px, py);
    const distance = Math.hypot(px - nx, py - ny);
    if (distance <= REACH.tolerance && (!best || distance < best.distance)) {
      best = { ref: c.ref, distance };
    }
  }
  return best?.ref ?? null;
}
