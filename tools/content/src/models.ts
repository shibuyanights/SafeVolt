/**
 * Checks of the 3D model catalogue and the palette (WP-20, ADR-0016): files, CC0 licence
 * with a `LICENSES.md` entry, animations, material → palette mapping, `parts` depth and
 * size, signal colours only on safety-relevant parts. Also computes model heights.
 */
import { CatalogFile, MAX_PARTS, PaletteFile, type ModelEntry, type Part } from '@safevolt/schema';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'zod';
import { readGlb } from './glb.ts';
import { suggest, type IssueCode } from './issues.ts';
import { readYaml, type Path, type SourceFile } from './source.ts';
import type { Issue } from './issues.ts';

export const PALETTE_FILE = 'assets/models/palette.yaml';
export const CATALOG_FILE = 'assets/models/catalog.yaml';
export const LICENSES_FILE = 'assets/LICENSES.md';
export const ALLOWED_LICENSE = 'CC0-1.0';

type Report = (source: SourceFile, path: Path, code: IssueCode, message: string) => void;
type Parse = <T>(schema: z.ZodType<T>, source: SourceFile | null) => T | null;

export interface ModelsResult {
  readonly palette: PaletteFile | null;
  readonly catalog: CatalogFile | null;
  readonly catalogSource: SourceFile | null;
  /** Height in tiles per model ID (for the rule «tall furniture», WP-20). */
  readonly heights: ReadonlyMap<string, number>;
  /** Part names per model ID (for `show`/`hide` in object types). */
  readonly partNames: ReadonlyMap<string, ReadonlySet<string>>;
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Rotates a point by Euler angles (degrees, order XYZ as in Three.js). */
function rotate([x, y, z]: number[], [ax, ay, az]: readonly number[]): number[] {
  const [cx, sx, cy, sy, cz, sz] = [ax, ay, az].flatMap((a) => [
    Math.cos(rad(a ?? 0)),
    Math.sin(rad(a ?? 0)),
  ]);
  // R = Rx · Ry · Rz (Three.js 'XYZ').
  let [px, py, pz] = [x!, y!, z!];
  [px, py] = [px * cz! - py * sz!, px * sz! + py * cz!];
  [px, pz] = [px * cy! + pz * sy!, -px * sy! + pz * cy!];
  [py, pz] = [py * cx! - pz * sx!, py * sx! + pz * cx!];
  return [px, py, pz];
}

/** Vertical extent [minY, maxY] of a parts list (groups applied). */
function partsExtent(
  parts: readonly Part[],
  offset: readonly number[] = [0, 0, 0],
  turn: readonly number[] = [0, 0, 0],
): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const part of parts) {
    const position = rotate([...(part.position ?? [0, 0, 0])], turn).map((v, i) => v + offset[i]!);
    if (part.shape === 'group') {
      const [a, b] = partsExtent(part.parts, position, part.rotation ?? [0, 0, 0]);
      min = Math.min(min, a);
      max = Math.max(max, b);
      continue;
    }
    const [hx, hy, hz] =
      part.shape === 'box'
        ? part.size.map((s) => s / 2)
        : [part.radius, part.height / 2, part.radius];
    for (const corner of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const local = [corner & 1 ? hx! : -hx!, corner & 2 ? hy! : -hy!, corner & 4 ? hz! : -hz!];
      const own = rotate(local, part.rotation ?? [0, 0, 0]);
      const world = rotate(own, turn);
      const y = world[1]! + position[1]!;
      min = Math.min(min, y);
      max = Math.max(max, y);
    }
  }
  return [min, max];
}

function* walkParts(
  parts: readonly Part[],
  path: Path,
  depth = 0,
  safety = false,
): Generator<{ part: Part; path: Path; depth: number; safety: boolean }> {
  for (const [index, part] of parts.entries()) {
    const at = [...path, index];
    const isSafe = safety || part.safety_relevant === true;
    yield { part, path: at, depth, safety: isSafe };
    if (part.shape === 'group') yield* walkParts(part.parts, [...at, 'parts'], depth + 1, isSafe);
  }
}

export function checkModels(
  root: string,
  issues: Issue[],
  report: Report,
  parse: Parse,
): ModelsResult {
  const paletteSource = readYaml(root, PALETTE_FILE, issues);
  const palette = parse(PaletteFile, paletteSource);
  const catalogSource = readYaml(root, CATALOG_FILE, issues);
  const catalog = parse(CatalogFile, catalogSource);
  const heights = new Map<string, number>();
  const partNames = new Map<string, Set<string>>();
  if (!catalog || !catalogSource) {
    return { palette, catalog, catalogSource, heights, partNames };
  }

  const colors = palette?.colors ?? {};
  const colorNames = Object.keys(colors);
  const licenses = existsSync(join(root, LICENSES_FILE))
    ? readFileSync(join(root, LICENSES_FILE), 'utf8')
    : '';
  const useColor = (name: string, path: Path, safety: boolean, what: string) => {
    if (!palette) return;
    const color = colors[name];
    if (!color) {
      report(
        catalogSource,
        path,
        'E_UNKNOWN_REF',
        `${what}: unbekannte Palettenfarbe "${name}"${suggest(name, colorNames)}`,
      );
    } else if (color.signal && !safety) {
      report(
        catalogSource,
        path,
        'E_SIGNAL_COLOR',
        `${what}: Signalfarbe "${name}" nur mit safety_relevant: true (ADR-0016)`,
      );
    }
  };

  for (const [id, model] of Object.entries<ModelEntry>(catalog.models)) {
    const at: Path = ['models', id];
    if (model.kind === 'parts') {
      const names = new Set<string>();
      let count = 0;
      for (const { part, path, depth, safety } of walkParts(model.parts, [...at, 'parts'])) {
        names.add(part.name);
        if (depth > 1 || (depth === 1 && part.shape === 'group')) {
          report(
            catalogSource,
            path,
            'E_PARTS',
            `${id}: Gruppe in Gruppe ist nicht erlaubt (höchstens eine Ebene)`,
          );
        }
        if (part.shape === 'group') continue;
        count++;
        useColor(part.color, [...path, 'color'], safety, `${id}.${part.name}`);
      }
      if (count > MAX_PARTS) {
        report(
          catalogSource,
          [...at, 'parts'],
          'E_PARTS',
          `${id}: ${count} Grundkörper, höchstens ${MAX_PARTS} – grössere Modelle als glTF`,
        );
      }
      partNames.set(id, names);
      const [min, max] = partsExtent(model.parts);
      heights.set(id, Math.max(0, max - min));
      continue;
    }

    const file = `assets/models/${model.file}`;
    if (model.license !== ALLOWED_LICENSE) {
      report(
        catalogSource,
        [...at, 'license'],
        'E_MODEL_LICENSE',
        `${id}: Lizenz "${model.license}" – erlaubt ist nur ${ALLOWED_LICENSE}`,
      );
    }
    if (!licenses.includes(`models/${model.file}`)) {
      report(
        catalogSource,
        [...at, 'file'],
        'E_MODEL_LICENSE',
        `${id}: kein Eintrag für models/${model.file} in ${LICENSES_FILE}`,
      );
    }
    if (!existsSync(join(root, file))) {
      report(catalogSource, [...at, 'file'], 'E_MISSING_FILE', `${id}: ${file} fehlt`);
      continue;
    }
    let info;
    try {
      info = readGlb(join(root, file));
    } catch (error) {
      report(catalogSource, [...at, 'file'], 'E_MISSING_FILE', `${id}: ${file}: ${String(error)}`);
      continue;
    }
    const kept = model.animations ?? [];
    for (const name of info.animations.filter((a) => !kept.includes(a))) {
      report(
        catalogSource,
        [...at, 'animations'],
        'E_MODEL_ANIMATION',
        `${id}: Animation "${name}" steht nicht im Katalog – mit pnpm models:prepare entfernen`,
      );
    }
    for (const name of kept.filter((a) => !info.animations.includes(a))) {
      report(
        catalogSource,
        [...at, 'animations'],
        'E_MODEL_ANIMATION',
        `${id}: Animation "${name}" fehlt in ${file}`,
      );
    }
    for (const material of info.materials) {
      const target = model.materials[material];
      if (target === undefined) {
        report(
          catalogSource,
          [...at, 'materials'],
          'E_MODEL_MATERIAL',
          `${id}: Material "${material}" hat keine Palettenfarbe`,
        );
      } else {
        useColor(
          target,
          [...at, 'materials', material],
          model.safety_relevant === true,
          `${id}.${material}`,
        );
      }
    }
    for (const material of Object.keys(model.materials).filter(
      (m) => !info.materials.includes(m),
    )) {
      report(
        catalogSource,
        [...at, 'materials', material],
        'E_MODEL_MATERIAL',
        `${id}: Material "${material}" gibt es in ${file} nicht${suggest(material, info.materials)}`,
      );
    }
    partNames.set(id, new Set());
    heights.set(id, (info.max[1] - info.min[1]) * model.scale);
  }
  // Every model file below assets/models/ is catalogued and licensed (no stray files).
  const catalogued = new Set(
    Object.values(catalog.models).flatMap((m) => (m.kind === 'gltf' ? [m.file] : [])),
  );
  for (const file of modelFiles(join(root, 'assets/models'))) {
    if (catalogued.has(file)) continue; // licence checked at the catalogue entry above
    issues.push({
      code: 'E_MODEL_LICENSE',
      file: `assets/models/${file}`,
      message: `Modelldatei ohne Katalogeintrag in ${CATALOG_FILE} – eintragen (mit Lizenz) oder löschen`,
    });
  }
  return { palette, catalog, catalogSource, heights, partNames };
}

/** Paths of all .glb files below `dir`, relative to it, with `/`. */
function modelFiles(dir: string, prefix = ''): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? modelFiles(join(dir, entry.name), `${prefix}${entry.name}/`)
      : entry.name.endsWith('.glb')
        ? [`${prefix}${entry.name}`]
        : [],
  );
}
