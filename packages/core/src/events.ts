import type { GameState } from './state';
import { lookup, type EventData, type Scalar } from './types';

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
} as const;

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
  return lookup(appliers, type) !== undefined || type === CoreEvent.commandRejected;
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
