import { expect } from 'vitest';
import {
  createEngine,
  createInitialState,
  defineCommand,
  replayEvents,
  type Content,
  type GameState,
  type StepResult,
  type Tx,
} from '../src';

export const content: Content = {
  version: 'test-1',
  rooms: [{ id: 'room.start', start: true }, { id: 'room.a' }, { id: 'room.b' }, { id: 'room.c' }],
};

export const SESSION_ID = '0b6c3f6e-1d2a-4c55-9e1f-5a7b8c9d0e1f';
export const ATTEMPT_A = '1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b';
export const ATTEMPT_B = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';

export function initialState(seed = 42): GameState {
  return createInitialState({ seed, sessionId: SESSION_ID, content });
}

/**
 * Test engine: core registries plus
 * - `test_script`: runs a callback against the transaction (to build states for unit tests),
 * - `test_roll`: draws from the RNG and branches into effects and conditions (property tests).
 */
export const testEngine = createEngine({
  commands: {
    test_script: (tx, command) => {
      const run = command['run'];
      if (typeof run !== 'function') return 'invalid_command';
      (run as (tx: Tx) => void)(tx);
      return null;
    },
    test_roll: defineCommand<Record<string, never>>({
      validate: () => ({}),
      execute(tx) {
        const value = tx.random('test');
        if (value < 0.3) {
          tx.applyEffects([{ add_finding: `finding.f${Math.floor(value * 10)}` }]);
        } else if (value < 0.6) {
          tx.applyEffects([{ set: 'test.value', to: Math.floor(value * 100) }]);
        } else {
          const many = tx.evaluate({ count: { event: 'test.rolled' }, gte: 2 });
          tx.applyEffects([{ emit: 'test.rolled', data: { many } }]);
        }
      },
    }),
  },
});

export function runScript(state: GameState, run: (tx: Tx) => void): StepResult {
  return testEngine.step(state, { type: 'test_script', run }, content);
}

/** Builds a state by emitting the given events (with their data) in one step. */
export function stateWithEvents(
  events: readonly { type: string; data?: Record<string, string | number | boolean | null> }[],
  state: GameState = initialState(),
): GameState {
  return runScript(state, (tx) => {
    for (const event of events) tx.emit(event.type, event.data);
  }).state;
}

/** Recursively freezes a value, so any in-place mutation throws in strict mode. */
export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const entry of Object.values(value)) deepFreeze(entry);
  }
  return value;
}

/** Acceptance criterion 4: a step's state must be fully explained by its events. */
export function expectEvidenced(before: GameState, result: StepResult): void {
  expect(replayEvents(before, result.events)).toEqual(result.state);
}
