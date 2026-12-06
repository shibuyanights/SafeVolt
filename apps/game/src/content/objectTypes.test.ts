import ladderYaml from '@content/objects/ladder.yaml';
import { describe, expect, it } from 'vitest';
import { loadGameContent } from '.';
import {
  ContentLoadError,
  loadObjectTypes,
  MIN_POINT_COVERAGE,
  pointCoverage,
} from './objectTypes';

const images = { 'ladder.png': '/ladder.png', 'ladder.rungs.cracked.png': '/crack.png' };
const ladder = ladderYaml as Record<string, unknown>;

type Path = readonly (string | number)[];
const DELETE = Symbol('delete');

/** The shipped ladder with one value replaced (or deleted) at `path` (deep copy). */
function ladderWith(path: Path, value: unknown): unknown {
  const copy: unknown = structuredClone(ladder);
  let node = copy as Record<string | number, unknown>;
  for (const key of path.slice(0, -1)) node = node[key] as Record<string | number, unknown>;
  const last = path[path.length - 1] ?? '';
  if (value === DELETE) delete node[last];
  else node[last] = value;
  return copy;
}

const actual = (args: Record<string, string>) => ({ check: 'object.actual', args });

const load = (yaml: unknown) => loadObjectTypes({ '/content/objects/ladder.yaml': yaml }, images);

describe('loadObjectTypes', () => {
  it('splits the ladder into core and view parts', () => {
    const { core, views } = load(ladder);
    expect(core['ladder']).toMatchObject({
      defaultVariant: 'ok',
      variants: {
        ok: { rails: 'ok', rungs: 'ok' },
        cracked_rung: { rails: 'ok', rungs: 'cracked' },
      },
      points: [
        { id: 'rails', states: { ok: {} } },
        { id: 'rungs', states: { ok: {}, cracked: { finding: 'finding.{ref}.rung_cracked' } } },
      ],
    });
    expect(views['ladder']).toMatchObject({ name: 'Leiter', world: { frame: 2 } });
    expect(views['ladder']?.inspect?.points.map((p) => p.label)).toEqual(['Holme', 'Sprossen']);
  });

  it('loads every object file of the game', () => {
    expect(Object.keys(loadGameContent().objects).sort()).toEqual(
      expect.arrayContaining(['door', 'ladder']),
    );
  });

  it.each<[string, Path, unknown, RegExp]>([
    ['id not matching the file', ['id'], 'leiter', /match the file name/],
    ['missing source', ['source'], DELETE, /source/],
    ['unknown validation status', ['validation'], 'ok', /validation/],
    [
      'state without text',
      ['inspect', 'points', 0, 'states', 'ok', 'text'],
      DELETE,
      /rails\.ok\.text/,
    ],
    ['missing image', ['inspect', 'image'], 'nope.png', /nope\.png not found/],
    ['variant with unknown state', ['variants', 'ok', 'rungs'], 'bent', /no state bent/],
    ['variant missing a point', ['variants', 'ok', 'rails'], DELETE, /variants\.ok\.rails/],
    ['unknown default variant', ['default_variant'], 'x', /default_variant/],
    ['unknown verb', ['verbs', 0, 'verb'], 'kick', /unknown verb/],
    ['operate without action', ['verbs', 0, 'verb'], 'operate', /action/],
    ['too little coverage', ['inspect', 'points', 1, 'areas'], [[60, 12, 4, 4]], /cover \d+ %/],
    [
      'verb condition reading the truth',
      ['verbs', 0, 'when'],
      actual({ target: '{ref}', point: 'rungs', state: 'cracked' }),
      /truth context/,
    ],
    [
      'appearance rule reading the truth',
      ['world', 'states', 1],
      { frame: 4, when: { any: [actual({ target: '{ref}', state: 'cracked_rung' })] } },
      /truth context/,
    ],
    ['unknown check', ['verbs', 0, 'when'], { check: 'ladder.magic' }, /Unknown check/],
  ])('rejects %s', (_label, path, value, message) => {
    expect(() => load(ladderWith(path, value))).toThrow(ContentLoadError);
    expect(() => load(ladderWith(path, value))).toThrow(message);
  });
});

describe('pointCoverage', () => {
  const point = (areas: [number, number, number, number][]) => ({
    id: 'p',
    label: 'p',
    areas,
    states: {},
  });

  it('counts the union of areas inside the object area', () => {
    expect(pointCoverage([0, 0, 10, 10], [point([[0, 0, 10, 5]])])).toBe(0.5);
    expect(pointCoverage([0, 0, 10, 10], [point([[0, 0, 10, 5]]), point([[0, 0, 10, 5]])])).toBe(
      0.5,
    );
    expect(pointCoverage([0, 0, 10, 10], [point([[-5, -5, 30, 30]])])).toBe(1);
  });

  it('the shipped objects meet the minimum', () => {
    for (const view of Object.values(loadGameContent().objects)) {
      if (view.inspect) {
        expect(pointCoverage(view.inspect.area, view.inspect.points)).toBeGreaterThanOrEqual(
          MIN_POINT_COVERAGE,
        );
      }
    }
  });
});
