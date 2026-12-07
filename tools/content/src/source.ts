/** Reads content files with positions, so issues can point at file:line:column. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isNode, LineCounter, parseDocument, type Document } from 'yaml';
import type { Issue, Location } from './issues.ts';

export type Path = readonly (string | number)[];

export interface SourceFile {
  readonly file: string;
  readonly data: unknown;
  /** Location of the value at `path` (or of its closest existing parent). */
  locate(path: Path): Location | undefined;
}

export function readYaml(root: string, file: string, issues: Issue[]): SourceFile | null {
  const absolute = join(root, file);
  if (!existsSync(absolute)) {
    issues.push({ code: 'E_MISSING_FILE', file, message: 'Datei fehlt' });
    return null;
  }
  const lineCounter = new LineCounter();
  const doc: Document = parseDocument(readFileSync(absolute, 'utf8'), {
    lineCounter,
    prettyErrors: false,
    uniqueKeys: true,
    version: '1.2',
  });
  if (doc.errors.length > 0) {
    for (const error of doc.errors) {
      const { line, col } = lineCounter.linePos(error.pos[0]);
      issues.push({
        code: 'E_YAML',
        file,
        location: { line, column: col },
        message: error.message.split('\n')[0] ?? error.message,
      });
    }
    return null;
  }
  return {
    file,
    data: doc.toJS(),
    locate(path) {
      for (let length = path.length; length >= 0; length--) {
        const node = length === 0 ? doc.contents : doc.getIn(path.slice(0, length), true);
        if (isNode(node) && node.range) {
          const { line, col } = lineCounter.linePos(node.range[0]);
          return { line, column: col };
        }
      }
      return undefined;
    },
  };
}

export function readJson(root: string, file: string, issues: Issue[]): unknown {
  const absolute = join(root, file);
  if (!existsSync(absolute)) {
    issues.push({ code: 'E_MISSING_FILE', file, message: 'Datei fehlt' });
    return undefined;
  }
  try {
    return JSON.parse(readFileSync(absolute, 'utf8')) as unknown;
  } catch (error) {
    issues.push({ code: 'E_MAP', file, message: `kein gültiges JSON: ${String(error)}` });
    return undefined;
  }
}

/** Width of a PNG in pixels (from the IHDR header), or undefined. */
export function pngWidth(root: string, file: string): number | undefined {
  const absolute = join(root, file);
  if (!existsSync(absolute)) return undefined;
  const bytes = readFileSync(absolute);
  return bytes.length >= 24 ? bytes.readUInt32BE(16) : undefined;
}

/** All string values in a YAML value, with their paths. */
export function* strings(value: unknown, path: Path = []): Generator<[string, Path]> {
  if (typeof value === 'string') yield [value, path];
  else if (Array.isArray(value)) {
    for (const [i, entry] of value.entries()) yield* strings(entry, [...path, i]);
  } else if (typeof value === 'object' && value !== null) {
    for (const [key, entry] of Object.entries(value)) yield* strings(entry, [...path, key]);
  }
}
