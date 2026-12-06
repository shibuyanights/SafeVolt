import { contains, type PointView } from './objectTypes';

/** The check point under a position in the close-up illustration (first match wins). */
export function pointAt(points: readonly PointView[], x: number, y: number): string | null {
  return points.find((point) => point.areas.some((area) => contains(area, x, y)))?.id ?? null;
}
