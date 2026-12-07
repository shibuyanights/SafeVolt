import { SAVE_VERSION, startRoomOf, type GameState, type ObjectState } from './state.ts';
import { lookup, type Content } from './types.ts';

const SAVE_FORMAT = 'safevolt-save';

interface SaveFile {
  readonly format: typeof SAVE_FORMAT;
  readonly saveVersion: number;
  readonly contentVersion: string;
  readonly state: GameState;
}

export type ParseSaveResult =
  | { readonly ok: true; readonly state: GameState }
  | { readonly ok: false; readonly reason: 'corrupt' | 'save_version' }
  /** The save is intact but was made with other content; `state` is as saved. */
  | { readonly ok: false; readonly reason: 'content_version'; readonly state: GameState };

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
  if (parsed.contentVersion !== content.version) {
    return { ok: false, reason: 'content_version', state: parsed.state };
  }
  return { ok: true, state: parsed.state };
}

/**
 * Development only: fits a save from other content to the current content, so content
 * edits do not throw away the game in progress. Objects new in the content get their
 * defaults, removed ones are dropped, an unknown room falls back to the start room, a view
 * on a removed object is closed. This is a load-time repair outside the event log
 * (ADR-0011) – production builds discard such saves instead (TECHNICAL_ARCHITECTURE §8).
 */
export function adaptSaveToContent(state: GameState, content: Content): GameState {
  const objects: Record<string, ObjectState> = {};
  for (const [ref, object] of Object.entries(content.objects)) {
    const saved = lookup(state.objects, ref);
    const type = lookup(content.objectTypes, object.type);
    if (!type) continue;
    objects[ref] =
      saved && lookup(type.variants, saved.variant)
        ? saved
        : { variant: type.defaultVariant, inspected: {} };
  }
  const roomKnown = content.rooms.some((room) => room.id === state.player.room);
  const target = state.player.view?.target ?? null;
  const viewKnown = target === null || lookup(content.objects, target) !== undefined;
  return {
    ...state,
    meta: { ...state.meta, contentVersion: content.version },
    player: {
      room: roomKnown ? state.player.room : startRoomOf(content),
      view: viewKnown ? state.player.view : null,
    },
    objects,
  };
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
