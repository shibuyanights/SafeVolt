import type { GameState, ObjectState, ViewKind } from './state.ts';
import { lookup, type EventData, type Scalar } from './types.ts';

export interface GameEvent {
  /** `<attemptId | sessionId>:<seq>` – deterministic, the idempotency key for uploads (ADR-0011). */
  readonly id: string;
  /** `null` for events before the first attempt (session log). */
  readonly attemptId: string | null;
  /** Gap-free per log, starting at 0. */
  readonly seq: number;
  readonly tick: number;
  readonly type: string;
  readonly data: EventData;
}

/** Event types the core itself emits. Only these may change state. */
export const CoreEvent = {
  commandRejected: 'command.rejected',
  roomEntered: 'player.room_entered',
  factChanged: 'fact.changed',
  findingAdded: 'finding.added',
  rngDrawn: 'rng.drawn',
  attemptStarted: 'attempt.started',
  viewOpened: 'view.opened',
  viewClosed: 'view.closed',
  objectInspected: 'object.inspected',
  objectVariantSet: 'object.variant_set',
  objectOperated: 'object.operated',
  objectFixed: 'object.fixed',
  objectTagged: 'object.tagged',
  findingReported: 'finding.reported',
} as const;

/** Core event types without a state change; reserved all the same (content may not emit them). */
const RESERVED_WITHOUT_APPLIER: readonly string[] = [
  CoreEvent.commandRejected,
  CoreEvent.objectOperated,
  CoreEvent.objectFixed,
  CoreEvent.objectTagged,
  CoreEvent.findingReported,
];

const VIEW_KINDS: readonly ViewKind[] = ['verbs', 'inspect', 'journal'];

type Applier = (state: GameState, event: GameEvent) => GameState;

/**
 * The only place where state changes. Every change is the application of an event,
 * so replaying a step's events reproduces its resulting state (ADR-0011).
 */
const appliers: Readonly<Record<string, Applier>> = {
  [CoreEvent.roomEntered]: (state, event) => ({
    ...state,
    player: { ...state.player, room: dataString(event, 'room') },
  }),

  [CoreEvent.factChanged]: (state, event) => ({
    ...state,
    facts: { ...state.facts, [dataString(event, 'key')]: dataScalar(event, 'to') },
  }),

  [CoreEvent.findingAdded]: (state, event) => ({
    ...state,
    findings: [...state.findings, { id: dataString(event, 'finding'), tick: event.tick }],
  }),

  [CoreEvent.rngDrawn]: (state, event) => {
    const cursor = dataNumber(event, 'cursor');
    if (cursor !== state.rng.cursor) {
      throw new Error(`rng.drawn at cursor ${cursor}, state is at ${state.rng.cursor}`);
    }
    return { ...state, rng: { ...state.rng, cursor: cursor + 1 } };
  },

  [CoreEvent.viewOpened]: (state, event) => {
    const kind = dataString(event, 'kind');
    if (!VIEW_KINDS.includes(kind as ViewKind))
      throw new Error(`view.opened: unknown kind ${kind}`);
    const target = dataScalar(event, 'target');
    return {
      ...state,
      player: {
        ...state.player,
        view: { kind: kind as ViewKind, target: typeof target === 'string' ? target : null },
      },
    };
  },

  [CoreEvent.viewClosed]: (state) => ({ ...state, player: { ...state.player, view: null } }),

  [CoreEvent.objectInspected]: (state, event) => {
    const target = dataString(event, 'target');
    const object = objectState(state, target);
    return withObject(state, target, {
      ...object,
      inspected: { ...object.inspected, [dataString(event, 'point')]: dataString(event, 'state') },
    });
  },

  [CoreEvent.objectVariantSet]: (state, event) => {
    const target = dataString(event, 'target');
    return withObject(state, target, {
      ...objectState(state, target),
      variant: dataString(event, 'variant'),
    });
  },

  [CoreEvent.attemptStarted]: (state, event) => {
    const attemptId = dataString(event, 'attemptId');
    const missionId = dataString(event, 'missionId');
    const number = dataNumber(event, 'number');
    return {
      ...state,
      attempt: { id: attemptId, missionId, number, startedTick: event.tick },
      attemptCounts: { ...state.attemptCounts, [missionId]: number },
      rng: { seed: dataNumber(event, 'seed'), cursor: 0 },
      log: { attemptId, events: [] },
    };
  },
};

/** True for event types whose application changes state; content may not `emit` these. */
export function isCoreEventType(type: string): boolean {
  return lookup(appliers, type) !== undefined || RESERVED_WITHOUT_APPLIER.includes(type);
}

function objectState(state: GameState, ref: string): ObjectState {
  const object = lookup(state.objects, ref);
  if (!object) throw new Error(`Unknown object ${ref}`);
  return object;
}

function withObject(state: GameState, ref: string, object: ObjectState): GameState {
  return { ...state, objects: { ...state.objects, [ref]: object } };
}

/** Applies one event: domain change, then tick and log append. Rejects out-of-order events. */
export function applyEvent(state: GameState, event: GameEvent): GameState {
  const applier = lookup(appliers, event.type);
  const next = applier ? applier(state, event) : state;
  if (event.attemptId !== next.log.attemptId || event.seq !== next.log.events.length) {
    throw new Error(
      `Event ${event.id} does not continue log ${String(next.log.attemptId)} at seq ${next.log.events.length}`,
    );
  }
  return {
    ...next,
    clock: { ...next.clock, tick: event.tick },
    log: { ...next.log, events: [...next.log.events, event] },
  };
}

/** Folds events onto a state. Used for verification and recovery. */
export function replayEvents(state: GameState, events: readonly GameEvent[]): GameState {
  return events.reduce(applyEvent, state);
}

function dataValue(event: GameEvent, key: string): Scalar | readonly Scalar[] | undefined {
  return lookup(event.data, key);
}

function dataScalar(event: GameEvent, key: string): Scalar {
  const value = dataValue(event, key);
  if (value === undefined || Array.isArray(value)) {
    throw new Error(`Event ${event.type} needs scalar data.${key}`);
  }
  return value as Scalar;
}

function dataString(event: GameEvent, key: string): string {
  const value = dataValue(event, key);
  if (typeof value !== 'string') throw new Error(`Event ${event.type} needs string data.${key}`);
  return value;
}

function dataNumber(event: GameEvent, key: string): number {
  const value = dataValue(event, key);
  if (typeof value !== 'number') throw new Error(`Event ${event.type} needs number data.${key}`);
  return value;
}
