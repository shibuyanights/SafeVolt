import { SAVE_VERSION, type GameState } from './state';
import type { Content } from './types';

const SAVE_FORMAT = 'safevolt-save';

interface SaveFile {
  readonly format: typeof SAVE_FORMAT;
  readonly saveVersion: number;
  readonly contentVersion: string;
  readonly state: GameState;
}

export type ParseSaveResult =
  | { readonly ok: true; readonly state: GameState }
  | { readonly ok: false; readonly reason: 'corrupt' | 'save_version' | 'content_version' };

/** Serialises the full state (including the current attempt's log) as a save snapshot. */
export function serializeSave(state: GameState): string {
  const save: SaveFile = {
    format: SAVE_FORMAT,
    saveVersion: state.meta.saveVersion,
    contentVersion: state.meta.contentVersion,
    state,
  };
  return JSON.stringify(save);
}

/**
 * Restores a snapshot. A save from another save or content version is not migrated:
 * the caller starts over (TECHNICAL_ARCHITECTURE.md §8). Deep validation of the state
 * shape follows with the Zod schemas (WP-06); until then only the envelope is checked.
 */
export function parseSave(text: string, content: Content): ParseSaveResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'corrupt' };
  }
  if (!isSaveFile(parsed)) return { ok: false, reason: 'corrupt' };
  if (parsed.saveVersion !== SAVE_VERSION) return { ok: false, reason: 'save_version' };
  if (parsed.contentVersion !== content.version) return { ok: false, reason: 'content_version' };
  return { ok: true, state: parsed.state };
}

function isSaveFile(value: unknown): value is SaveFile {
  if (!isRecord(value) || value['format'] !== SAVE_FORMAT) return false;
  const state = value['state'];
  return (
    typeof value['saveVersion'] === 'number' &&
    typeof value['contentVersion'] === 'string' &&
    isRecord(state) &&
    ['meta', 'rng', 'clock', 'player', 'facts', 'findings', 'attemptCounts', 'log'].every(
      (key) => isRecord(state[key]) || Array.isArray(state[key]),
    ) &&
    'attempt' in state
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** JSON with object keys sorted recursively: equal states give equal strings. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) =>
    isRecord(entry)
      ? Object.fromEntries(Object.entries(entry).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : entry,
  );
}

/** Stable 53-bit hash (cyrb53) of the canonical state, as hex. For determinism checks. */
export function hashState(state: GameState): string {
  const text = canonicalJson(state);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2_654_435_761);
    h2 = Math.imul(h2 ^ code, 1_597_334_677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2_246_822_507) ^ Math.imul(h2 ^ (h2 >>> 13), 3_266_489_909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2_246_822_507) ^ Math.imul(h1 ^ (h1 >>> 13), 3_266_489_909);
  return (4_294_967_296 * (2_097_151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}
