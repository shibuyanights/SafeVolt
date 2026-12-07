import { CatalogFile } from '@safevolt/schema';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readGlb } from '../src/glb';
import type { Issue } from '../src/issues';
import { checkModels } from '../src/models';
import { prepareModel } from '../src/prepare';
import type { SourceFile } from '../src/source';
import { fixtureRoot, fixtures, repoRoot } from './helpers';

const fixtureModel = (name: string) => join(fixtures, 'base/assets/models/test', name);

/** checkModels with a plain Zod parse (issue reporting is covered by the fixtures). */
function models(root: string) {
  const issues: Issue[] = [];
  const result = checkModels(
    root,
    issues,
    () => undefined,
    <T>(schema: { parse: (v: unknown) => T }, source: SourceFile | null) =>
      source ? schema.parse(source.data) : null,
  );
  return { ...result, issues };
}

describe('readGlb', () => {
  it('reads materials, animations and the bounding box of a Kenney model', () => {
    const info = readGlb(fixtureModel('cabinet.glb'));
    expect([...info.materials].sort()).toEqual(['metal', 'wood', 'woodDark']);
    expect(info.animations).toEqual([]);
    expect(info.images).toBe(0);
    expect(info.max[1] - info.min[1]).toBeCloseTo(0.45, 2);
  });

  it('lists animations', () => {
    expect(readGlb(fixtureModel('animated.glb')).animations).toEqual(['Idle', 'Wave']);
  });
});

describe('pnpm models:prepare', () => {
  it('keeps only the animations listed in the catalogue', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'safevolt-prepare-'));
    const input = join(dir, 'in.glb');
    copyFileSync(fixtureModel('animated.glb'), input);
    const removed = await prepareModel(input, join(dir, 'out', 'model.glb'), ['Idle']);
    expect(removed).toEqual(['Wave']);
    expect(readGlb(join(dir, 'out', 'model.glb')).animations).toEqual(['Idle']);
  });
});

describe('model heights (rule «tall furniture», WP-20)', () => {
  it('scales glTF heights and measures parts, groups included', () => {
    const { heights } = models(fixtureRoot());
    expect(heights.get('cabinet')).toBeCloseTo(0.99, 2);
    expect(heights.get('crate')).toBeCloseTo(0.415, 3);
  });

  it('applies part rotations: the leaning ladder is lower than its rails are long', () => {
    const { heights } = models(repoRoot);
    const ladder = heights.get('ladder') ?? 0;
    expect(ladder).toBeGreaterThan(2.0);
    expect(ladder).toBeLessThan(2.1);
  });

  it('the repository shelves are taller than the figure, desks are not', () => {
    const { heights, catalog } = models(repoRoot);
    const figure = CatalogFile.parse(catalog).figure_height;
    expect(heights.get('bookcase_open')).toBeGreaterThan(figure);
    expect(heights.get('desk')).toBeLessThan(figure);
  });
});
