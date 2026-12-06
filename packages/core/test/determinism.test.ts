/**
 * WP-02 acceptance criteria 2–4 as property tests over random seeds and command sequences.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  hashState,
  parseSave,
  replayEvents,
  serializeSave,
  type GameEvent,
  type GameState,
  type RawCommand,
} from '../src';
import {
  SESSION_ID,
  content,
  deepFreeze,
  expectEvidenced,
  initialState,
  testEngine,
} from './helpers';

const commandArb: fc.Arbitrary<RawCommand> = fc.oneof(
  fc.record({
    type: fc.constant('enter_room'),
    room: fc.constantFrom('room.a', 'room.b', 'room.c', 'room.x'),
  }),
  fc.record({
    type: fc.constant('start_attempt'),
    attemptId: fc.uuid(),
    missionId: fc.constantFrom('mission.m01', 'mission.m02'),
    seed: fc.integer({ min: 0, max: 0xffff_ffff }),
  }),
  fc.constant({ type: 'test_roll' }),
  fc.constant({ type: 'test_roll' }),
  fc.constant({ type: 'talk', npc: 'keller' }),
  fc.constant({ type: 'open_verbs', target: 'crate.here' }),
  fc.constant({ type: 'open_journal' }),
  fc.constant({ type: 'close_view' }),
  fc.constant({ type: 'inspect', target: 'crate.here' }),
  fc.record({
    type: fc.constant('inspect'),
    target: fc.constant('crate.here'),
    point: fc.constantFrom('lid', 'body'),
  }),
  fc.constant({ type: 'tag', target: 'crate.here' }),
  fc.constant({ type: 'fix', target: 'crate.here' }),
  fc.constant({ type: 'operate', target: 'crate.here', action: 'open' }),
  fc.constant({ type: 'test_variant', target: 'crate.here', variant: 'split_lid' }),
  fc.constant({ type: 'report', finding: 'finding.crate.here.lid_split', to: 'npc.keller' }),
  fc.record({ type: fc.constant('enter_room'), room: fc.integer() }),
);

const seedArb = fc.integer({ min: 0, max: 0xffff_ffff });
const commandsArb = fc.array(commandArb, { maxLength: 60 });

/** Runs commands; every intermediate state is frozen so hidden mutation would throw. */
function play(state: GameState, commands: readonly RawCommand[]) {
  const events: GameEvent[] = [];
  let current = deepFreeze(state);
  for (const command of commands) {
    const result = testEngine.step(current, command, content);
    expectEvidenced(current, result);
    events.push(...result.events);
    current = deepFreeze(result.state);
  }
  return { state: current, events };
}

describe('determinism (criterion 2)', () => {
  it('same seed + same commands => identical state hash and event log', () => {
    fc.assert(
      fc.property(seedArb, commandsArb, (seed, commands) => {
        const first = play(initialState(seed), commands);
        const second = play(initialState(seed), commands);
        expect(hashState(second.state)).toBe(hashState(first.state));
        expect(second.events).toEqual(first.events);
        expect(second.state.log).toEqual(first.state.log);
      }),
    );
  });

  it('different seeds lead to different RNG draws', () => {
    const roll = (seed: number) =>
      play(initialState(seed), [
        { type: 'test_roll' },
        { type: 'test_roll' },
        { type: 'test_roll' },
      ]).state;
    expect(hashState(roll(1))).not.toBe(hashState(roll(2)));
  });
});

describe('snapshot / restore (criterion 3)', () => {
  it('snapshot -> restore -> more commands equals an uninterrupted run', () => {
    fc.assert(
      fc.property(seedArb, commandsArb, fc.nat(), (seed, commands, splitSeed) => {
        const split = commands.length === 0 ? 0 : splitSeed % (commands.length + 1);
        const uninterrupted = play(initialState(seed), commands);

        const head = play(initialState(seed), commands.slice(0, split));
        const restored = parseSave(serializeSave(head.state), content);
        if (!restored.ok) throw new Error(`restore failed: ${restored.reason}`);
        const tail = play(restored.state, commands.slice(split));

        expect(tail.state).toEqual(uninterrupted.state);
        expect([...head.events, ...tail.events]).toEqual(uninterrupted.events);
      }),
    );
  });
});

describe('every state change is evidenced by an event (criterion 4)', () => {
  it('replaying all emitted events from the initial state reproduces the final state', () => {
    fc.assert(
      fc.property(seedArb, commandsArb, (seed, commands) => {
        const initial = initialState(seed);
        const { state, events } = play(initial, commands);
        expect(replayEvents(initial, events)).toEqual(state);
      }),
    );
  });

  it('detects a state change without an event', () => {
    const before = initialState();
    const honest = testEngine.step(before, { type: 'enter_room', room: 'room.a' }, content);
    const sneaky = { ...honest, state: { ...honest.state, facts: { 'npc.trust': 5 } } };
    expect(() => expectEvidenced(before, sneaky)).toThrow();
  });

  it('detects a change that no event explains, even with events present', () => {
    const before = initialState();
    const honest = testEngine.step(before, { type: 'test_roll' }, content);
    const sneaky = {
      ...honest,
      state: { ...honest.state, rng: { ...honest.state.rng, cursor: 99 } },
    };
    expect(() => expectEvidenced(before, sneaky)).toThrow();
  });
});

it('initial states only differ by what the view passes in', () => {
  const a = createInitialState({ seed: 5, sessionId: SESSION_ID, content });
  const b = createInitialState({ seed: 5, sessionId: SESSION_ID, content });
  expect(hashState(a)).toBe(hashState(b));
});
