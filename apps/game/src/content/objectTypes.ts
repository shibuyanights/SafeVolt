/**
 * Loads object types from `content/objects/*.yaml` into the core part (check points,
 * variants, verbs) and the view part (names, images, hotspots, texts, world frames).
 *
 * The validation here is deliberately small and hand-written; the Zod schemas and
 * `content:check` of WP-06 replace it.
 */
import {
  assertScope,
  type Condition,
  type EffectSpec,
  type ObjectTypeDef,
  type ObjectVerb,
  type PointDef,
  type VerbDef,
} from '@safevolt/core';

export type Rect = readonly [x: number, y: number, width: number, height: number];

/** Appearance rule, evaluated in the knowledge context with `{ref}` bound. */
export interface AppearanceRule {
  readonly frame: number;
  readonly when: Condition;
}

export interface PointView {
  readonly id: string;
  readonly label: string;
  readonly areas: readonly Rect[];
  readonly states: Readonly<Record<string, { readonly text: string; readonly overlay?: string }>>;
}

export interface ObjectView {
  readonly id: string;
  readonly name: string;
  readonly world: { readonly frame: number; readonly states: readonly AppearanceRule[] };
  readonly inspect?: {
    readonly image: string;
    readonly area: Rect;
    readonly points: readonly PointView[];
  };
  /** Labels for `operate` actions. */
  readonly actionLabels: Readonly<Record<string, string>>;
}

export interface LoadedObjectTypes {
  readonly core: Readonly<Record<string, ObjectTypeDef>>;
  readonly views: Readonly<Record<string, ObjectView>>;
}

/** Check points together must cover at least this share of the object's area (WP-04). */
export const MIN_POINT_COVERAGE = 0.75;

const VALIDATION = ['draft', 'reviewed', 'approved'];
const VERBS: readonly ObjectVerb[] = ['operate', 'fix', 'tag'];

export class ContentLoadError extends Error {
  override readonly name = 'ContentLoadError';
}

/**
 * @param files  path -> parsed YAML (from `import.meta.glob`)
 * @param images file name -> URL
 */
export function loadObjectTypes(
  files: Readonly<Record<string, unknown>>,
  images: Readonly<Record<string, string>>,
): LoadedObjectTypes {
  const core: Record<string, ObjectTypeDef> = {};
  const views: Record<string, ObjectView> = {};
  for (const [path, raw] of Object.entries(files)) {
    const file = path.split('/').pop() ?? path;
    try {
      const { def, view } = loadOne(raw, file.replace(/\.yaml$/, ''), images);
      core[view.id] = def;
      views[view.id] = view;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new ContentLoadError(`content/objects/${file}: ${message}`);
    }
  }
  return { core, views };
}

function loadOne(raw: unknown, stem: string, images: Readonly<Record<string, string>>) {
  const y = record(raw, 'file');
  const id = str(y['id'], 'id');
  if (id !== stem) throw new Error(`id "${id}" must match the file name`);
  str(y['source'], 'source');
  if (!VALIDATION.includes(str(y['validation'], 'validation'))) throw new Error('validation');
  const name = str(y['name'], 'name');

  const world = record(y['world'], 'world');
  const worldStates = list(world['states'] ?? [], 'world.states').map((entry, i) => {
    const rule = record(entry, `world.states[${i}]`);
    const when: Condition =
      rule['when'] !== undefined
        ? (record(rule['when'], 'when') as Condition)
        : { fact: `{ref}.${str(rule['flag'], `world.states[${i}].flag`)}`, eq: true };
    assertScope(when, 'knowledge');
    return { frame: int(rule['frame'], 'frame'), when };
  });

  const inspectRaw = y['inspect'] === undefined ? undefined : record(y['inspect'], 'inspect');
  const points: PointView[] = [];
  const pointDefs: PointDef[] = [];
  let inspect: ObjectView['inspect'];
  if (inspectRaw) {
    const image = asset(inspectRaw['image'], images, 'inspect.image');
    const area = rect(inspectRaw['area'], 'inspect.area');
    for (const [i, entry] of list(inspectRaw['points'], 'inspect.points').entries()) {
      const p = record(entry, `points[${i}]`);
      const pid = str(p['id'], `points[${i}].id`);
      if (points.some((other) => other.id === pid)) throw new Error(`point ${pid} twice`);
      const states: Record<string, { text: string; overlay?: string }> = {};
      const stateDefs: Record<string, { finding?: string }> = {};
      for (const [sid, sraw] of Object.entries(record(p['states'], `${pid}.states`))) {
        const s = record(sraw, `${pid}.${sid}`);
        const text = str(s['text'], `${pid}.${sid}.text`);
        states[sid] =
          s['overlay'] === undefined
            ? { text }
            : { text, overlay: asset(s['overlay'], images, `${pid}.${sid}.overlay`) };
        stateDefs[sid] =
          s['finding'] === undefined ? {} : { finding: str(s['finding'], `${pid}.${sid}.finding`) };
      }
      pointDefs.push({ id: pid, states: stateDefs });
      if (Object.keys(states).length === 0) throw new Error(`point ${pid} has no states`);
      points.push({
        id: pid,
        label: str(p['label'], `${pid}.label`),
        areas: list(p['areas'], `${pid}.areas`).map((a, j) => rect(a, `${pid}.areas[${j}]`)),
        states,
      });
    }
    if (points.length === 0) throw new Error('inspect.points is empty');
    const coverage = pointCoverage(area, points);
    if (coverage < MIN_POINT_COVERAGE) {
      throw new Error(
        `check points cover ${Math.round(coverage * 100)} % of the object, need ${MIN_POINT_COVERAGE * 100} %`,
      );
    }
    inspect = { image, area, points };
  }

  const variantsRaw =
    y['variants'] === undefined ? { default: {} } : record(y['variants'], 'variants');
  const variants: Record<string, Record<string, string>> = {};
  for (const [vid, vraw] of Object.entries(variantsRaw)) {
    const mapping = record(vraw, `variants.${vid}`);
    variants[vid] = {};
    for (const point of points) {
      const state = str(mapping[point.id], `variants.${vid}.${point.id}`);
      if (!point.states[state])
        throw new Error(`variants.${vid}: point ${point.id} has no state ${state}`);
      variants[vid][point.id] = state;
    }
  }
  const defaultVariant =
    y['default_variant'] === undefined ? 'default' : str(y['default_variant'], 'default_variant');
  if (!variants[defaultVariant])
    throw new Error(`default_variant ${defaultVariant} is not a variant`);

  const actionLabels: Record<string, string> = {};
  const verbs: VerbDef[] = list(y['verbs'] ?? [], 'verbs').map((entry, i) => {
    const v = record(entry, `verbs[${i}]`);
    const verb = str(v['verb'], `verbs[${i}].verb`) as ObjectVerb;
    if (!VERBS.includes(verb)) throw new Error(`verbs[${i}]: unknown verb ${verb}`);
    const action = v['action'] === undefined ? undefined : str(v['action'], `verbs[${i}].action`);
    if ((verb === 'operate') !== (action !== undefined))
      throw new Error(`verbs[${i}]: action only and always with operate`);
    if (action !== undefined) actionLabels[action] = str(v['label'], `verbs[${i}].label`);
    const when =
      v['when'] === undefined ? undefined : (record(v['when'], `verbs[${i}].when`) as Condition);
    if (when) assertScope(when, 'knowledge');
    const effects = list(v['effects'] ?? [], `verbs[${i}].effects`).map(
      (e, j) => record(e, `effects[${j}]`) as EffectSpec,
    );
    return {
      verb,
      ...(action === undefined ? {} : { action }),
      ...(when ? { when } : {}),
      effects,
    };
  });

  return {
    def: { points: pointDefs, variants, defaultVariant, verbs } satisfies ObjectTypeDef,
    view: {
      id,
      name,
      world: { frame: int(world['frame'], 'world.frame'), states: worldStates },
      ...(inspect ? { inspect } : {}),
      actionLabels,
    } satisfies ObjectView,
  };
}

/** Share of the object area covered by the union of all point areas (pixel raster). */
export function pointCoverage(area: Rect, points: readonly PointView[]): number {
  const [ax, ay, aw, ah] = area;
  let covered = 0;
  for (let y = ay; y < ay + ah; y++) {
    for (let x = ax; x < ax + aw; x++) {
      if (points.some((point) => point.areas.some((r) => contains(r, x + 0.5, y + 0.5)))) covered++;
    }
  }
  return aw * ah === 0 ? 0 : covered / (aw * ah);
}

export function contains([x, y, w, h]: Rect, px: number, py: number): boolean {
  return px >= x && px < x + w && py >= y && py < y + h;
}

function record(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error(`${what}: expected a map`);
  return value as Record<string, unknown>;
}

function list(value: unknown, what: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${what}: expected a list`);
  return value;
}

function str(value: unknown, what: string): string {
  if (typeof value !== 'string' || value === '') throw new Error(`${what}: expected text`);
  return value;
}

function int(value: unknown, what: string): number {
  if (!Number.isInteger(value) || (value as number) < 0)
    throw new Error(`${what}: expected a whole number`);
  return value as number;
}

function rect(value: unknown, what: string): Rect {
  const r = list(value, what);
  if (r.length !== 4 || !r.every((n) => Number.isInteger(n) && (n as number) >= 0)) {
    throw new Error(`${what}: expected [x, y, width, height]`);
  }
  return r as unknown as Rect;
}

function asset(value: unknown, images: Readonly<Record<string, string>>, what: string): string {
  const file = str(value, what);
  const url = images[file];
  if (url === undefined) throw new Error(`${what}: image ${file} not found in assets/inspect/`);
  return url;
}
