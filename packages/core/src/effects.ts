import { CoreEvent, isCoreEventType } from './events';
import { FINDING_PREFIX, isReservedFactKey, readFact } from './state';
import type { Tx } from './tx';
import { ContentError, lookup, type EventData, type Scalar } from './types';

/** Effect DSL (QUEST_ENGINE.md §3). Each effect object has exactly one verb key. */
export type Effect =
  | { readonly set: string; readonly to: Scalar }
  | { readonly add_finding: string }
  | { readonly emit: string; readonly data?: EventData };

/** Untyped form, as effects arrive from content. */
export type EffectSpec = Readonly<Record<string, unknown>>;

/** Effects change state only by emitting events through the transaction. */
export type EffectHandler = (tx: Tx, effect: EffectSpec) => void;
export type EffectRegistry = Readonly<Record<string, EffectHandler>>;

export const coreEffects: EffectRegistry = {
  set: (tx, effect) => {
    const key = requireString(effect, 'set');
    const to = lookup(effect, 'to');
    if (!isScalar(to)) throw new ContentError(`set ${key}: "to" must be a scalar`);
    if (isReservedFactKey(key)) throw new ContentError(`set ${key}: reserved fact key`);
    const from = readFact(tx.state, key);
    if (from === to) return;
    tx.emit(CoreEvent.factChanged, { key, from: from ?? null, to });
  },

  add_finding: (tx, effect) => {
    const finding = requireString(effect, 'add_finding');
    if (!finding.startsWith(FINDING_PREFIX)) {
      throw new ContentError(`add_finding ${finding}: ID must start with "${FINDING_PREFIX}"`);
    }
    if (readFact(tx.state, finding) === true) return;
    tx.emit(CoreEvent.findingAdded, { finding });
  },

  emit: (tx, effect) => {
    const type = requireString(effect, 'emit');
    if (isCoreEventType(type)) throw new ContentError(`emit ${type}: reserved core event type`);
    const data = lookup(effect, 'data') ?? {};
    if (!isEventData(data)) throw new ContentError(`emit ${type}: invalid data`);
    tx.emit(type, data);
  },
};

/** Applies effects in order; each sees the state left by the previous one. */
export function applyEffects(
  tx: Tx,
  effects: readonly EffectSpec[],
  registry: EffectRegistry = coreEffects,
): void {
  for (const effect of effects) {
    const verbs = Object.keys(effect).filter((key) => lookup(registry, key) !== undefined);
    const [verb] = verbs;
    if (verbs.length !== 1 || verb === undefined) {
      throw new ContentError(`Effect needs exactly one known verb: ${JSON.stringify(effect)}`);
    }
    const handler = lookup(registry, verb);
    handler?.(tx, effect);
  }
}

function requireString(effect: EffectSpec, key: string): string {
  const value = lookup(effect, key);
  if (typeof value !== 'string' || value === '') {
    throw new ContentError(`Effect "${key}" needs a non-empty string`);
  }
  return value;
}

function isScalar(value: unknown): value is Scalar {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}

function isEventData(value: unknown): value is EventData {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  return Object.values(value).every(
    (entry) => isScalar(entry) || (Array.isArray(entry) && entry.every(isScalar)),
  );
}
