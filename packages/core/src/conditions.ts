import type { GameEvent } from './events.ts';
import { readFact, type GameState } from './state.ts';
import { ContentError, lookup, type Content, type Scalar } from './types.ts';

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

/**
 * Evaluation context (ADR-0013).
 * - `knowledge`: only what the player can know (facts, findings, inspected states).
 *   For verb availability, appearance, journal, dialogue topics.
 * - `truth`: additionally the hidden truth (`object.actual`). Only for gates and evidence rules.
 */
export type EvaluationScope = 'knowledge' | 'truth';

export interface ConditionContext {
  readonly state: GameState;
  readonly content: Content;
  readonly scope: EvaluationScope;
}

/** Named checks are the engine's extension point (QUEST_ENGINE.md §2). */
export type CheckHandler = (args: CheckArgs, context: ConditionContext) => boolean;

export interface CheckDef {
  /** `truth` checks see the hidden truth and are refused in the knowledge context. */
  readonly scope: EvaluationScope;
  readonly run: CheckHandler;
}

export type CheckRegistry = Readonly<Record<string, CheckDef>>;

export const coreChecks: CheckRegistry = {
  'finding.exists': {
    scope: 'knowledge',
    run: (args, { state }) => {
      const finding = stringArg(args, 'finding', 'finding.exists');
      return state.findings.some((entry) => entry.id === finding);
    },
  },
  /** The player checked the object (at `point`, or anywhere). */
  'object.inspected': {
    scope: 'knowledge',
    run: (args, { state }) => {
      const inspected = lookup(
        state.objects,
        stringArg(args, 'target', 'object.inspected'),
      )?.inspected;
      const point = lookup(args, 'point');
      if (!inspected) return false;
      return typeof point === 'string'
        ? lookup(inspected, point) !== undefined
        : Object.keys(inspected).length > 0;
    },
  },
  /** The player observed `state` at `point`. */
  'object.observed': {
    scope: 'knowledge',
    run: (args, { state }) => {
      const target = stringArg(args, 'target', 'object.observed');
      const inspected = lookup(state.objects, target)?.inspected;
      const observed = inspected && lookup(inspected, stringArg(args, 'point', 'object.observed'));
      return observed !== undefined && observed === stringArg(args, 'state', 'object.observed');
    },
  },
  /** Hidden truth: the object's variant, or the actual state at `point`. Truth context only. */
  'object.actual': {
    scope: 'truth',
    run: (args, { state, content }) => {
      const target = stringArg(args, 'target', 'object.actual');
      const expected = stringArg(args, 'state', 'object.actual');
      const variant = lookup(state.objects, target)?.variant;
      if (variant === undefined) return false;
      const point = lookup(args, 'point');
      if (typeof point !== 'string') return variant === expected;
      const object = lookup(content.objects, target);
      const type = object && lookup(content.objectTypes, object.type);
      const states = type && lookup(type.variants, variant);
      return states !== undefined && lookup(states, point) === expected;
    },
  },
};

/**
 * Statically checks that a condition only uses checks allowed in `scope` (and only known ones).
 * Used when loading content: a verb `when` or appearance rule may not peek at the truth.
 */
export function assertScope(
  condition: Condition,
  scope: EvaluationScope,
  checks: CheckRegistry = coreChecks,
): void {
  if ('all' in condition) return condition.all.forEach((c) => assertScope(c, scope, checks));
  if ('any' in condition) return condition.any.forEach((c) => assertScope(c, scope, checks));
  if ('not' in condition) return assertScope(condition.not, scope, checks);
  if ('check' in condition) {
    const check = lookup(checks, condition.check);
    if (!check) throw new ContentError(`Unknown check: ${condition.check}`);
    if (check.scope === 'truth' && scope === 'knowledge') {
      throw new ContentError(`Check ${condition.check} needs the truth context; not allowed here`);
    }
  }
}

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
    const check = lookup(checks, condition.check);
    if (!check) throw new ContentError(`Unknown check: ${condition.check}`);
    if (check.scope === 'truth' && context.scope === 'knowledge') {
      throw new ContentError(`Check ${condition.check} needs the truth context`);
    }
    return check.run(condition.args ?? {}, context);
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

function stringArg(args: CheckArgs, key: string, check: string): string {
  const value = lookup(args, key);
  if (typeof value !== 'string') throw new ContentError(`${check} needs args.${key}`);
  return value;
}

function isList(value: Scalar | readonly Scalar[]): value is readonly Scalar[] {
  return Array.isArray(value);
}
