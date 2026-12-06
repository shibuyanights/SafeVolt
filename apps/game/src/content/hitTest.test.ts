import { expect, it } from 'vitest';
import { loadGameContent } from '.';
import { pointAt } from './hitTest';

const points = loadGameContent().objects['ladder']?.inspect?.points ?? [];

it('finds the check point under a position; background is nothing', () => {
  expect(pointAt(points, 52, 60)).toBe('rails');
  expect(pointAt(points, 106, 60)).toBe('rails');
  expect(pointAt(points, 80, 50)).toBe('rungs');
  expect(pointAt(points, 10, 10)).toBeNull();
  expect(pointAt(points, 150, 115)).toBeNull();
});
