import type { PointView } from '@safevolt/schema';

/** The check point under a position in the close-up illustration (first match wins). */
export function pointAt(points: readonly PointView[], x: number, y: number): string | null {
  return (
    points.find((point) =>
      point.areas.some(([ax, ay, aw, ah]) => x >= ax && x < ax + aw && y >= ay && y < ay + ah),
    )?.id ?? null
  );
}
