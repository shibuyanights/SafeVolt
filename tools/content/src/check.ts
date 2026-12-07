/**
 * `content:check` and the build: read all content, validate it against the schemas and
 * the cross-file rules, and – if nothing is wrong – compile the content bundle.
 */
import {
  assertScope,
  bindTemplate,
  coreChecks,
  ContentError,
  type Condition,
  type Content,
  type ObjectTypeDef,
  type VerbDef,
} from '@safevolt/core';
import {
  CompetenciesFile,
  MisconceptionsFile,
  ObjectivesFile,
  ObjectType,
  readRoomMap,
  RoomsFile,
  Texts,
  type AppearanceRule,
  type ContentBundle,
  type ObjectView,
  type PixelRect,
  type PointView,
  type RoomBundle,
} from '@safevolt/schema';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'zod';
import { suggest, type Issue, type IssueCode } from './issues.ts';
import { checkModels, type ModelsResult } from './models.ts';
import { readJson, readYaml, strings, type Path, type SourceFile } from './source.ts';

export interface CheckOptions {
  /** Repository root containing `content/` and `assets/`. */
  readonly root: string;
  /** Release mode: every file with `validation` must be `approved` (until WP-07, see PROGRESS). */
  readonly release?: boolean;
}

export interface CheckResult {
  readonly issues: readonly Issue[];
  /** Only when there are no issues. */
  readonly bundle: ContentBundle | null;
}

/** Check points together must cover at least this share of the object's area (WP-04). */
export const MIN_POINT_COVERAGE = 0.75;

export function checkContent(options: CheckOptions): CheckResult {
  const result = checkUnsorted(options);
  const order = (i: Issue) => `${i.file}:${String(i.location?.line ?? 0).padStart(6, '0')}`;
  return { ...result, issues: [...result.issues].sort((a, b) => order(a).localeCompare(order(b))) };
}

function checkUnsorted({ root, release = false }: CheckOptions): CheckResult {
  const issues: Issue[] = [];
  const report = (source: SourceFile, path: Path, code: IssueCode, message: string) => {
    const location = source.locate(path);
    issues.push({ code, file: source.file, ...(location ? { location } : {}), message });
  };

  const parse = <T>(schema: z.ZodType<T>, source: SourceFile | null): T | null => {
    if (!source) return null;
    const flagged = styleCheck(source, report);
    const result = schema.safeParse(source.data);
    if (result.success) return flagged ? null : result.data;
    for (const issue of result.error.issues) {
      const at = issue.path.filter((p): p is string | number => typeof p !== 'symbol');
      if (flagged && issue.code === 'too_small') continue; // already reported as empty text
      report(source, at, 'E_SCHEMA', `${at.join('.') || '(Datei)'}: ${issue.message}`);
    }
    return null;
  };

  // --- Files -------------------------------------------------------------------------
  const roomsSource = readYaml(root, 'content/rooms.yaml', issues);
  const rooms = parse(RoomsFile, roomsSource);
  const textsSource = readYaml(root, 'content/texts/de.yaml', issues);
  const texts = parse(Texts, textsSource);
  const objectivesSource = readYaml(root, 'content/curriculum/objectives.yaml', issues);
  const objectives = parse(ObjectivesFile, objectivesSource);
  const competenciesSource = readYaml(root, 'content/curriculum/competencies.yaml', issues);
  const competencies = parse(CompetenciesFile, competenciesSource);
  const misconceptionsSource = readYaml(root, 'content/curriculum/misconceptions.yaml', issues);
  const misconceptions = parse(MisconceptionsFile, misconceptionsSource);

  const objectFiles = listFiles(root, 'content/objects', '.yaml');
  /** Declared types (file stems) – a type with its own errors is not "unknown" elsewhere. */
  const declaredTypes = objectFiles.map(
    (file) =>
      file
        .split('/')
        .pop()
        ?.replace(/\.yaml$/, '') ?? '',
  );
  const objectSources = objectFiles.flatMap((file) => {
    const source = readYaml(root, file, issues);
    const parsed = parse(ObjectType, source);
    return source && parsed ? [{ source, parsed }] : [];
  });

  // --- 3D models and palette (WP-20) ---------------------------------------------------
  const models = checkModels(root, issues, report, parse);

  // --- Object types --------------------------------------------------------------------
  const objectTypes: Record<string, ObjectTypeDef> = {};
  const objectViews: Record<string, ObjectView> = {};
  const images = new Set<string>();

  for (const { source, parsed } of objectSources) {
    const stem = source.file
      .split('/')
      .pop()
      ?.replace(/\.yaml$/, '');
    if (parsed.id !== stem) {
      report(
        source,
        ['id'],
        'E_ID',
        `id "${parsed.id}" muss dem Dateinamen entsprechen ("${stem ?? ''}")`,
      );
      continue;
    }
    const compiled = compileObjectType(parsed, source, report, root, models);
    if (!compiled) continue;
    objectTypes[parsed.id] = compiled.def;
    objectViews[parsed.id] = compiled.view;
    for (const image of compiled.images) images.add(image);
    if (release && parsed.validation !== 'approved') {
      report(
        source,
        ['validation'],
        'E_RELEASE',
        `validation ist "${parsed.validation}", Release verlangt "approved"`,
      );
    }
  }

  // --- Rooms and maps ----------------------------------------------------------------
  const roomBundles: Record<string, RoomBundle> = {};
  const objects: Record<string, { type: string; rooms: string[] }> = {};
  if (rooms && roomsSource) {
    const ids = rooms.rooms.map((room) => room.id);
    duplicates(ids).forEach((index) =>
      report(
        roomsSource,
        ['rooms', index, 'id'],
        'E_DUPLICATE_ID',
        `Raum ${ids[index] ?? ''} doppelt`,
      ),
    );
    const starts = rooms.rooms.filter((room) => room.start === true).length;
    if (starts !== 1) {
      report(
        roomsSource,
        ['rooms'],
        'E_START_ROOM',
        `genau ein Raum braucht start: true (gefunden: ${starts})`,
      );
    }
    const maps = new Map<string, NonNullable<ReturnType<typeof readRoomMap>['map']>>();
    rooms.rooms.forEach((room, index) => {
      const file = `assets/maps/${room.map}`;
      if (!existsSync(join(root, file))) {
        report(roomsSource, ['rooms', index, 'map'], 'E_MISSING_FILE', `Map ${file} fehlt`);
        return;
      }
      const tiled = readJson(root, file, issues);
      if (tiled === undefined) return;
      const { map, problems } = readRoomMap(tiled);
      for (const problem of problems) issues.push({ code: 'E_MAP', file, message: problem });
      if (!map) return;
      if (map.room !== room.id) {
        issues.push({
          code: 'E_MAP',
          file,
          message: `Map-Property room ist "${map.room}", erwartet "${room.id}"`,
        });
        return;
      }
      maps.set(room.id, map);
      roomBundles[room.id] = { name: room.name, map };
      checkFurniture(map, file, models, issues);
      for (const entity of map.entities) {
        if (!objectTypes[entity.type]) {
          if (declaredTypes.includes(entity.type)) continue; // reported in its own file
          const known = declaredTypes;
          issues.push({
            code: 'E_UNKNOWN_REF',
            file,
            message: `Objekt ${entity.ref}: unbekannter Objekttyp "${entity.type}"${suggest(entity.type, known)}`,
          });
          continue;
        }
        const existing = objects[entity.ref];
        if (existing && existing.type !== entity.type) {
          issues.push({ code: 'E_MAP', file, message: `${entity.ref} hat zwei Typen` });
          continue;
        }
        objects[entity.ref] = { type: entity.type, rooms: [...(existing?.rooms ?? []), room.id] };
      }
    });
    for (const [roomId, map] of maps) {
      const file = `assets/maps/${rooms.rooms.find((r) => r.id === roomId)?.map ?? ''}`;
      for (const door of map.doors) {
        const target = maps.get(door.to);
        if (!ids.includes(door.to)) {
          issues.push({
            code: 'E_UNKNOWN_REF',
            file,
            message: `Tür zu unbekanntem Raum "${door.to}"${suggest(door.to, ids)}`,
          });
        } else if (target && !target.spawns[door.spawn ?? roomId]) {
          issues.push({
            code: 'E_MAP',
            file,
            message: `${door.to} hat keinen Spawn "${door.spawn ?? roomId}"`,
          });
        }
      }
    }
  }

  // --- Curriculum ----------------------------------------------------------------------
  if (objectives && objectivesSource) {
    const ids = objectives.objectives.map((o) => o.id);
    duplicates(ids).forEach((i) =>
      report(
        objectivesSource,
        ['objectives', i, 'id'],
        'E_DUPLICATE_ID',
        `Lernziel ${ids[i] ?? ''} doppelt`,
      ),
    );
    const covered = new Set(competencies?.competencies.flatMap((c) => c.objectives) ?? []);
    objectives.objectives.forEach((objective, i) => {
      const at = ['objectives', i];
      if (objective.assessment !== 'assessed' && objective.note === undefined) {
        report(
          objectivesSource,
          [...at, 'assessment'],
          'E_CURRICULUM',
          `${objective.id}: ${objective.assessment} braucht eine Begründung (note)`,
        );
      }
      if (competencies && objective.assessment !== 'not_assessable' && !covered.has(objective.id)) {
        report(
          objectivesSource,
          [...at, 'id'],
          'E_CURRICULUM',
          `${objective.id} ist ${objective.assessment}, aber keiner Kompetenz zugeordnet`,
        );
      }
      if (objective.assessment === 'not_assessable' && covered.has(objective.id)) {
        report(
          objectivesSource,
          [...at, 'assessment'],
          'E_CURRICULUM',
          `${objective.id} ist not_assessable, wird aber von einer Kompetenz abgedeckt`,
        );
      }
    });
    if (competencies && competenciesSource) {
      const kIds = competencies.competencies.map((c) => c.id);
      duplicates(kIds).forEach((i) =>
        report(
          competenciesSource,
          ['competencies', i, 'id'],
          'E_DUPLICATE_ID',
          `Kompetenz ${kIds[i] ?? ''} doppelt`,
        ),
      );
      competencies.competencies.forEach((competency, i) =>
        competency.objectives.forEach((ref, j) => {
          if (!ids.includes(ref)) {
            report(
              competenciesSource,
              ['competencies', i, 'objectives', j],
              'E_UNKNOWN_REF',
              `${competency.id}: unbekanntes Lernziel "${ref}"${suggest(ref, ids)}`,
            );
          }
        }),
      );
    }
  }
  if (misconceptions && misconceptionsSource) {
    const ids = misconceptions.misconceptions.map((m) => m.id);
    duplicates(ids).forEach((i) =>
      report(
        misconceptionsSource,
        ['misconceptions', i, 'id'],
        'E_DUPLICATE_ID',
        `Fehlvorstellung ${ids[i] ?? ''} doppelt`,
      ),
    );
  }
  if (release) {
    for (const [source, parsed] of [
      [objectivesSource, objectives],
      [competenciesSource, competencies],
      [misconceptionsSource, misconceptions],
    ] as const) {
      if (source && parsed && parsed.validation !== 'approved') {
        report(
          source,
          ['validation'],
          'E_RELEASE',
          `validation ist "${parsed.validation}", Release verlangt "approved"`,
        );
      }
    }
  }

  // --- Bundle --------------------------------------------------------------------------
  if (
    issues.length > 0 ||
    !rooms ||
    !texts ||
    !objectives ||
    !competencies ||
    !misconceptions ||
    !models.palette ||
    !models.catalog
  ) {
    return { issues, bundle: null };
  }
  const core: Omit<Content, 'version'> = {
    rooms: rooms.rooms.map((room) => (room.start ? { id: room.id, start: true } : { id: room.id })),
    objectTypes,
    objects: objects,
    npcs: [],
  };
  const body = {
    core,
    objectViews,
    rooms: roomBundles,
    texts,
    curriculum: {
      objectives: objectives.objectives,
      competencies: competencies.competencies,
      misconceptions: misconceptions.misconceptions,
    },
    images: [...images].sort(),
    palette: models.palette.colors,
    catalog: models.catalog,
  };
  const version = createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 12);
  return { issues, bundle: { version, ...body, core: { version, ...core } } };
}

/**
 * Furniture objects (WP-20): the model exists, the footprint lies on collision tiles, and
 * furniture taller than the figure stands against the north wall (level design rule: else
 * it can hide the figure completely).
 */
function checkFurniture(
  map: NonNullable<ReturnType<typeof readRoomMap>['map']>,
  file: string,
  models: ModelsResult,
  issues: Issue[],
): void {
  const { tiles } = map;
  const size = tiles.tileSize;
  const at = (layer: readonly number[], x: number, y: number) =>
    x < 0 || y < 0 || x >= tiles.width || y >= tiles.height ? 0 : (layer[y * tiles.width + x] ?? 0);
  const known = Object.keys(models.catalog?.models ?? {});
  for (const item of map.furniture) {
    const where = `Möbel ${item.model} bei (${item.x}, ${item.y})`;
    if (models.catalog && !models.catalog.models[item.model]) {
      issues.push({
        code: 'E_UNKNOWN_REF',
        file,
        message: `${where}: unbekanntes Modell "${item.model}"${suggest(item.model, known)}`,
      });
      continue;
    }
    const x0 = Math.floor(item.x / size);
    const y0 = Math.floor(item.y / size);
    const x1 = Math.ceil((item.x + item.width) / size) - 1;
    const y1 = Math.ceil((item.y + item.height) / size) - 1;
    const columns = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i);
    const free = columns.flatMap((x) =>
      Array.from({ length: y1 - y0 + 1 }, (_, j) => y0 + j)
        .filter((y) => at(tiles.collision, x, y) === 0)
        .map((y) => `(${x}, ${y})`),
    );
    if (free.length > 0) {
      issues.push({
        code: 'E_FURNITURE',
        file,
        message: `${where}: steht auf Kacheln ohne Kollision ${free.join(', ')} – Kollision ergänzen`,
      });
    }
    const height = (models.heights.get(item.model) ?? 0) + item.elevation;
    const figure = models.catalog?.figure_height ?? Infinity;
    const atNorthWall = item.y % size === 0 && columns.every((x) => at(tiles.walls, x, y0 - 1) > 0);
    if (height > figure && !atNorthWall) {
      issues.push({
        code: 'E_TALL_FURNITURE',
        file,
        message: `${where}: ${height.toFixed(2)} hoch, höher als die Figur (${figure}) – hohe Möbel nur direkt an die Nordwand`,
      });
    }
  }
}

/** Style rules on every text: no «ß» (Swiss spelling), no empty strings. True if any hit. */
function styleCheck(
  source: SourceFile,
  report: (source: SourceFile, path: Path, code: IssueCode, message: string) => void,
): boolean {
  let flagged = false;
  for (const [value, path] of strings(source.data)) {
    if (value.includes('ß')) {
      report(
        source,
        path,
        'E_STYLE',
        `«ß» in "${value}" – Schweizer Rechtschreibung verwendet «ss»`,
      );
      flagged = true;
    }
    if (value.trim() === '') {
      report(source, path, 'E_EMPTY_TEXT', `${path.join('.')}: leerer Text`);
      flagged = true;
    }
  }
  return flagged;
}

function compileObjectType(
  y: ObjectType,
  source: SourceFile,
  report: (source: SourceFile, path: Path, code: IssueCode, message: string) => void,
  root: string,
  models: ModelsResult,
): { def: ObjectTypeDef; view: ObjectView; images: string[] } | null {
  let ok = true;
  const fail = (path: Path, code: IssueCode, message: string) => {
    report(source, path, code, message);
    ok = false;
  };
  const images: string[] = [];
  const image = (file: string, path: Path) => {
    if (!existsSync(join(root, 'assets/inspect', file)))
      fail(path, 'E_MISSING_FILE', `Bild assets/inspect/${file} fehlt`);
    images.push(file);
  };
  const modelIds = Object.keys(models.catalog?.models ?? {});
  if (models.catalog && !models.catalog.models[y.world.model]) {
    fail(
      ['world', 'model'],
      'E_UNKNOWN_REF',
      `unbekanntes Modell "${y.world.model}"${suggest(y.world.model, modelIds)}`,
    );
  }
  const partNames = models.partNames.get(y.world.model);
  const parts = (names: readonly string[] | undefined, path: Path) =>
    (names ?? []).forEach((name, i) => {
      if (partNames && !partNames.has(name)) {
        fail(
          [...path, i],
          'E_UNKNOWN_REF',
          `Modell ${y.world.model} hat keinen Teil "${name}"${suggest(name, partNames)}`,
        );
      }
    });
  /** Knowledge context only, known checks only, `{ref}` as the only placeholder. */
  const knowledgeCondition = (condition: Condition, path: Path) => {
    placeholders(condition, path);
    try {
      assertScope(condition, 'knowledge');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/Unknown check: (.+)$/.exec(message)) {
        const name = /Unknown check: (.+)$/.exec(message)?.[1] ?? '';
        fail(
          path,
          'E_UNKNOWN_REF',
          `unbekannter Check "${name}"${suggest(name, Object.keys(coreChecks))}`,
        );
      } else {
        fail(
          path,
          'E_SCOPE',
          `${message} (Verben und Darstellung sehen nur Wissen, nie die Wahrheit – ADR-0013)`,
        );
      }
    }
  };
  const placeholders = (value: unknown, path: Path) => {
    try {
      bindTemplate(value, { ref: 'x.y' });
    } catch (error) {
      if (error instanceof ContentError)
        fail(path, 'E_PLACEHOLDER', `${error.message}; erlaubt ist nur {ref}`);
    }
  };

  const worldStates: AppearanceRule[] = (y.world.states ?? []).map((rule, i) => {
    parts(rule.show, ['world', 'states', i, 'show']);
    parts(rule.hide, ['world', 'states', i, 'hide']);
    const change = { show: rule.show ?? [], hide: rule.hide ?? [] };
    if ('flag' in rule) {
      return { ...change, when: { fact: `{ref}.${rule.flag}`, eq: true }, name: rule.flag };
    }
    knowledgeCondition(rule.when, ['world', 'states', i, 'when']);
    return { ...change, when: rule.when, name: rule.name ?? `rule${i}` };
  });

  const points: PointView[] = [];
  const pointDefs: ObjectTypeDef['points'][number][] = [];
  if (y.inspect) {
    image(y.inspect.image, ['inspect', 'image']);
    y.inspect.points.forEach((point, i) => {
      if (points.some((p) => p.id === point.id))
        fail(['inspect', 'points', i, 'id'], 'E_DUPLICATE_ID', `Prüfstelle ${point.id} doppelt`);
      const states: Record<string, { text: string; overlay?: string }> = {};
      const stateDefs: Record<string, { finding?: string }> = {};
      if (Object.keys(point.states).length === 0)
        fail(
          ['inspect', 'points', i, 'states'],
          'E_VARIANT',
          `Prüfstelle ${point.id} hat keine Zustände`,
        );
      for (const [sid, state] of Object.entries(point.states)) {
        const at = ['inspect', 'points', i, 'states', sid];
        if (state.overlay !== undefined) image(state.overlay, [...at, 'overlay']);
        if (state.finding !== undefined) placeholders(state.finding, [...at, 'finding']);
        states[sid] =
          state.overlay === undefined
            ? { text: state.text }
            : { text: state.text, overlay: state.overlay };
        stateDefs[sid] = state.finding === undefined ? {} : { finding: state.finding };
      }
      points.push({ id: point.id, label: point.label, areas: point.areas, states });
      pointDefs.push({ id: point.id, states: stateDefs });
    });
    const coverage = pointCoverage(y.inspect.area, points);
    if (coverage < MIN_POINT_COVERAGE) {
      fail(
        ['inspect', 'area'],
        'E_COVERAGE',
        `Prüfstellen decken ${Math.round(coverage * 100)} % der Objektfläche ab, verlangt sind ${MIN_POINT_COVERAGE * 100} % (jedes sichtbare Bauteil ist eine Prüfstelle)`,
      );
    }
  }

  // Variants: the hidden truth must give every check point a defined state.
  const variants: Record<string, Record<string, string>> = {};
  if (points.length > 0 && y.variants === undefined)
    fail(['inspect'], 'E_VARIANT', 'untersuchbare Objekte brauchen variants');
  for (const [vid, mapping] of Object.entries(y.variants ?? { default: {} })) {
    variants[vid] = {};
    for (const point of points) {
      const state = mapping[point.id];
      if (state === undefined)
        fail(['variants', vid], 'E_VARIANT', `Variante ${vid}: Prüfstelle ${point.id} fehlt`);
      else if (!point.states[state])
        fail(
          ['variants', vid, point.id],
          'E_VARIANT',
          `Variante ${vid}: ${point.id} hat keinen Zustand "${state}"${suggest(state, Object.keys(point.states))}`,
        );
      else variants[vid][point.id] = state;
    }
    for (const extra of Object.keys(mapping).filter(
      (p) => !points.some((point) => point.id === p),
    )) {
      fail(
        ['variants', vid, extra],
        'E_VARIANT',
        `Variante ${vid}: unbekannte Prüfstelle "${extra}"`,
      );
    }
  }
  const defaultVariant = y.default_variant ?? 'default';
  if (!variants[defaultVariant])
    fail(
      ['default_variant'],
      'E_VARIANT',
      `default_variant "${defaultVariant}" ist keine Variante`,
    );

  const actionLabels: Record<string, string> = {};
  const verbs: VerbDef[] = (y.verbs ?? []).map((verb, i) => {
    const at = ['verbs', i];
    if (verb.when) knowledgeCondition(verb.when, [...at, 'when']);
    if (verb.effects) placeholders(verb.effects, [...at, 'effects']);
    if (verb.verb === 'operate') {
      if (actionLabels[verb.action] !== undefined)
        fail([...at, 'action'], 'E_DUPLICATE_ID', `Aktion ${verb.action} doppelt`);
      actionLabels[verb.action] = verb.label;
    }
    return {
      verb: verb.verb,
      ...(verb.verb === 'operate' ? { action: verb.action } : {}),
      ...(verb.when ? { when: verb.when } : {}),
      effects: verb.effects ?? [],
    };
  });

  if (!ok) return null;
  return {
    def: { points: pointDefs, variants, defaultVariant, verbs },
    view: {
      id: y.id,
      name: y.name,
      world: { model: y.world.model, states: worldStates },
      ...(y.inspect ? { inspect: { image: y.inspect.image, area: y.inspect.area, points } } : {}),
      actionLabels,
    },
    images,
  };
}

/** Share of the object area covered by the union of all point areas (pixel raster). */
export function pointCoverage(area: PixelRect, points: readonly PointView[]): number {
  const [ax, ay, aw, ah] = area;
  let covered = 0;
  for (let y = ay; y < ay + ah; y++) {
    for (let x = ax; x < ax + aw; x++) {
      if (
        points.some((point) =>
          point.areas.some(([rx, ry, rw, rh]) => x >= rx && x < rx + rw && y >= ry && y < ry + rh),
        )
      )
        covered++;
    }
  }
  return aw * ah === 0 ? 0 : covered / (aw * ah);
}

function listFiles(root: string, dir: string, extension: string): string[] {
  const absolute = join(root, dir);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute)
    .filter((name) => name.endsWith(extension))
    .sort()
    .map((name) => `${dir}/${name}`);
}

/** Indices of entries that already occurred earlier. */
function duplicates(ids: readonly string[]): number[] {
  return ids.flatMap((id, i) => (ids.indexOf(id) < i ? [i] : []));
}
