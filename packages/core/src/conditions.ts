import type { GameEvent } from './events';
import { readFact, type GameState } from './state';
import { ContentError, lookup, type Content, type Scalar } from './types';

/**
 * Condition DSL (QUEST_ENGINE.md §2). A fixed, small operator set; anything more is a
 * named check, not a new operator.
 */
export type Comparison =
  | { readonly eq: Scalar }
  | { readonly neq: Scalar }
  | { readonly gte: number }
  | { readonly lte: number }
  | { readonly in: readonly Scalar[] };

/** Event data filter. A list means "one of"; an event value that is a list must contain it. */
export type Where = Readonly<Record<string, Scalar | readonly Scalar[]>>;

export type EventMatcher = { readonly event: string; readonly where?: Where };

/** Reference for `after`/`before`: an event type or a matcher. */
export type EventRef = string | EventMatcher;

export type CheckArgs = Readonly<Record<string, Scalar | readonly Scalar[]>>;

export type FactCondition = { readonly fact: string } & Comparison;
export type EventCondition = EventMatcher & {
  /** Some matching event lies after the first event matching the reference. */
  readonly after?: EventRef;
  /** Some matching event lies before the first event matching the reference (which must exist). */
  readonly before?: EventRef;
};
export type CountCondition = { readonly count: EventMatcher } & Comparison;
export type CheckCondition = { readonly check: string; readonly args?: CheckArgs };
export type AllCondition = { readonly all: readonly Condition[] };
export type AnyCondition = { readonly any: readonly Condition[] };
export type NotCondition = { readonly not: Condition };

export type Condition =
  | FactCondition
  | EventCondition
  | CountCondition
  | CheckCondition
  | AllCondition
  | AnyCondition
  | NotCondition;

export interface ConditionContext {
  readonly state: GameState;
  readonly content: Content;
}

/** Named checks are the engine's extension point (QUEST_ENGINE.md §2). */
export type CheckHandler = (args: CheckArgs, context: ConditionContext) => boolean;
export type CheckRegistry = Readonly<Record<string, CheckHandler>>;

export const coreChecks: CheckRegistry = {
  'finding.exists': (args, { state }) => {
    const finding = lookup(args, 'finding');
    if (typeof finding !== 'string') throw new ContentError('finding.exists needs args.finding');
    return state.findings.some((entry) => entry.id === finding);
  },
};

/** Evaluates a condition against the state and the current attempt's event log. */
export function evaluate(
  condition: Condition,
  context: ConditionContext,
  checks: CheckRegistry = coreChecks,
): boolean {
  if ('all' in condition) return condition.all.every((c) => evaluate(c, context, checks));
  if ('any' in condition) return condition.any.some((c) => evaluate(c, context, checks));
  if ('not' in condition) return !evaluate(condition.not, context, checks);
  if ('fact' in condition) return compare(readFact(context.state, condition.fact), condition);
  if ('count' in condition) {
    return compare(matching(context.state.log.events, condition.count).length, condition);
  }
  if ('event' in condition) return evaluateEvent(condition, context.state.log.events);
  if ('check' in condition) {
    const handler = lookup(checks, condition.check);
    if (!handler) throw new ContentError(`Unknown check: ${condition.check}`);
    return handler(condition.args ?? {}, context);
  }
  throw new ContentError(`Unknown condition: ${JSON.stringify(condition)}`);
}

function evaluateEvent(condition: EventCondition, events: readonly GameEvent[]): boolean {
  let candidates = matching(events, condition);
  if (condition.after !== undefined) {
    const anchor = firstMatch(events, condition.after);
    if (!anchor) return false;
    candidates = candidates.filter((event) => event.seq > anchor.seq);
  }
  if (condition.before !== undefined) {
    const anchor = firstMatch(events, condition.before);
    if (!anchor) return false;
    candidates = candidates.filter((event) => event.seq < anchor.seq);
  }
  return candidates.length > 0;
}

function firstMatch(events: readonly GameEvent[], ref: EventRef): GameEvent | undefined {
  const matcher = typeof ref === 'string' ? { event: ref } : ref;
  return events.find((event) => matches(event, matcher));
}

function matching(events: readonly GameEvent[], matcher: EventMatcher): GameEvent[] {
  return events.filter((event) => matches(event, matcher));
}

function matches(event: GameEvent, { event: type, where }: EventMatcher): boolean {
  if (event.type !== type) return false;
  if (!where) return true;
  return Object.entries(where).every(([key, expected]) => {
    const actual = lookup(event.data, key);
    if (actual === undefined) return false;
    const accepted: readonly Scalar[] = isList(expected) ? expected : [expected];
    const present: readonly Scalar[] = isList(actual) ? actual : [actual];
    return present.some((value) => accepted.includes(value));
  });
}

function compare(value: Scalar | undefined, comparison: Comparison): boolean {
  if ('eq' in comparison) return value !== undefined && value === comparison.eq;
  if ('neq' in comparison) return value === undefined || value !== comparison.neq;
  if ('gte' in comparison) return typeof value === 'number' && value >= comparison.gte;
  if ('lte' in comparison) return typeof value === 'number' && value <= comparison.lte;
  if ('in' in comparison) return value !== undefined && comparison.in.includes(value);
  throw new ContentError(`Condition without comparison operator: ${JSON.stringify(comparison)}`);
}

function isList(value: Scalar | readonly Scalar[]): value is readonly Scalar[] {
  return Array.isArray(value);
}
