/** Problems found in content, with a stable code (tests, CI) and a location. */
export type IssueCode =
  | 'E_YAML'
  | 'E_SCHEMA'
  | 'E_ID'
  | 'E_DUPLICATE_ID'
  | 'E_UNKNOWN_REF'
  | 'E_MISSING_FILE'
  | 'E_START_ROOM'
  | 'E_SCOPE'
  | 'E_PLACEHOLDER'
  | 'E_VARIANT'
  | 'E_COVERAGE'
  | 'E_FRAME'
  | 'E_MAP'
  | 'E_CURRICULUM'
  | 'E_STYLE'
  | 'E_EMPTY_TEXT'
  | 'E_RELEASE'
  | 'E_MODEL_LICENSE'
  | 'E_MODEL_ANIMATION'
  | 'E_MODEL_MATERIAL'
  | 'E_PARTS'
  | 'E_SIGNAL_COLOR'
  | 'E_FURNITURE'
  | 'E_TALL_FURNITURE';

export interface Location {
  readonly line: number;
  readonly column: number;
}

export interface Issue {
  readonly code: IssueCode;
  /** Path relative to the repository root, e.g. `content/objects/ladder.yaml`. */
  readonly file: string;
  readonly location?: Location;
  readonly message: string;
}

export function formatIssue({ code, file, location, message }: Issue): string {
  const where = location ? `${file}:${location.line}:${location.column}` : file;
  return `${where}  ${code}  ${message}`;
}

/** «meinten Sie …?» for an unknown ID: the closest known one within a small edit distance. */
export function suggest(unknown: string, known: Iterable<string>): string {
  let best: { id: string; distance: number } | null = null;
  for (const id of known) {
    const distance = editDistance(unknown.toLowerCase(), id.toLowerCase());
    if (distance <= 2 && (!best || distance < best.distance)) best = { id, distance };
  }
  return best ? ` (meinten Sie "${best.id}"?)` : '';
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + cost,
      );
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}
