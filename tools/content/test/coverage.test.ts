import type { PointView } from '@safevolt/schema';
import { describe, expect, it } from 'vitest';
import { checkContent, MIN_POINT_COVERAGE, pointCoverage } from '../src';
import { repoRoot } from './helpers';

const point = (areas: [number, number, number, number][]): PointView => ({
  id: 'p',
  label: 'p',
  areas,
  states: {},
});

describe('pointCoverage', () => {
  it('counts the union of areas inside the object area', () => {
    expect(pointCoverage([0, 0, 10, 10], [point([[0, 0, 10, 5]])])).toBe(0.5);
    expect(pointCoverage([0, 0, 10, 10], [point([[0, 0, 10, 5]]), point([[0, 0, 10, 5]])])).toBe(
      0.5,
    );
    expect(pointCoverage([0, 0, 10, 10], [point([[0, 0, 30, 30]])])).toBe(1);
  });

  it('the shipped objects meet the minimum', () => {
    const views = Object.values(checkContent({ root: repoRoot }).bundle?.objectViews ?? {});
    expect(views.length).toBeGreaterThan(0);
    for (const view of views) {
      if (view.inspect) {
        expect(pointCoverage(view.inspect.area, view.inspect.points)).toBeGreaterThanOrEqual(
          MIN_POINT_COVERAGE,
        );
      }
    }
  });
});
