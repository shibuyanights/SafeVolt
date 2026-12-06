import { describe, expect, it } from 'vitest';
import {
  ContentError,
  createEngine,
  createInitialState,
  step,
  type GameState,
  type RawCommand,
} from '../src';
import {
  ATTEMPT_A,
  ATTEMPT_B,
  SESSION_ID,
  content,
  expectEvidenced,
  initialState,
} from './helpers';

function run(state: GameState, ...commands: RawCommand[]) {
  return commands.reduce<{ state: GameState; events: ReturnType<typeof step>['events'] }>(
    (acc, command) => {
      const result = step(acc.state, command, content);
      return { state: result.state, events: [...acc.events, ...result.events] };
    },
    { state, events: [] },
  );
}

/** State without the log, for "nothing changed" comparisons. */
const withoutLog = (state: GameState) => ({ ...state, log: null });

describe('enter_room', () => {
  it('moves the player and emits player.room_entered', () => {
    const before = initialState();
    const result = step(before, { type: 'enter_room', room: 'room.a' }, content);
    expect(result.state.player.room).toBe('room.a');
    expect(result.events).toEqual([
      {
        id: `${SESSION_ID}:0`,
        attemptId: null,
        seq: 0,
        tick: 1,
        type: 'player.room_entered',
        data: { room: 'room.a', from: 'room.start' },
      },
    ]);
    expectEvidenced(before, result);
  });

  it.each<[RawCommand, string]>([
    [{ type: 'enter_room', room: 'room.nowhere' }, 'unknown_room'],
    [{ type: 'enter_room', room: 42 }, 'invalid_command'],
    [{ type: 'enter_room' }, 'invalid_command'],
  ])('rejects %j with %s', (command, reason) => {
    const before = initialState();
    const result = step(before, command, content);
    expect(result.events).toMatchObject([
      { type: 'command.rejected', data: { command: 'enter_room', reason } },
    ]);
    expect(withoutLog(result.state)).toEqual(withoutLog(before));
  });

  it('rejects entering the current room', () => {
    const { state } = run(initialState(), { type: 'enter_room', room: 'room.a' });
    expect(step(state, { type: 'enter_room', room: 'room.a' }, content).events[0]?.data).toEqual({
      command: 'enter_room',
      reason: 'already_in_room',
    });
  });
});

describe('rejection', () => {
  it.each<[RawCommand, string | null]>([
    [{ type: 'talk', npc: 'keller' }, 'talk'],
    [{ type: 'toString' }, 'toString'],
    [{ type: 42 } as unknown as RawCommand, null],
  ])('rejects unknown command %j', (command, recorded) => {
    const result = step(initialState(), command, content);
    expect(result.events).toMatchObject([
      { type: 'command.rejected', data: { command: recorded, reason: 'unknown_command' } },
    ]);
  });

  it('changes nothing but the log and does not advance the tick', () => {
    const { state: before } = run(initialState(), { type: 'enter_room', room: 'room.a' });
    const result = step(before, { type: 'enter_room', room: 'room.x' }, content);
    expect(result.state.clock.tick).toBe(before.clock.tick);
    expect(result.events[0]?.tick).toBe(before.clock.tick);
    expect(withoutLog(result.state)).toEqual(withoutLog(before));
    expect(result.state.log.events).toEqual([...before.log.events, ...result.events]);
  });

  it('accepted commands advance the tick by one', () => {
    const { state } = run(
      initialState(),
      { type: 'enter_room', room: 'room.a' },
      { type: 'enter_room', room: 'room.x' },
      { type: 'enter_room', room: 'room.b' },
    );
    expect(state.clock.tick).toBe(2);
  });

  it('a handler must not emit before rejecting', () => {
    const engine = createEngine({
      commands: {
        sloppy: (tx) => {
          tx.emit('x.happened');
          return 'nope';
        },
      },
    });
    expect(() => engine.step(initialState(), { type: 'sloppy' }, content)).toThrow(
      /before rejecting/,
    );
  });

  it('an accepted command must emit at least one event', () => {
    const engine = createEngine({ commands: { silent: () => null } });
    expect(() => engine.step(initialState(), { type: 'silent' }, content)).toThrow(
      /emitted no event/,
    );
  });
});

describe('start_attempt and event logs', () => {
  const start = (attemptId: string, missionId = 'mission.m01', seed = 7): RawCommand => ({
    type: 'start_attempt',
    attemptId,
    missionId,
    seed,
  });

  it('starts a new log with seq 0 and reseeds the RNG', () => {
    const before = run(initialState(1), { type: 'enter_room', room: 'room.a' }).state;
    const result = step(before, start(ATTEMPT_A, 'mission.m01', 99), content);
    expect(result.events).toMatchObject([
      {
        id: `${ATTEMPT_A}:0`,
        attemptId: ATTEMPT_A,
        seq: 0,
        type: 'attempt.started',
        data: { attemptId: ATTEMPT_A, missionId: 'mission.m01', number: 1, seed: 99 },
      },
    ]);
    expect(result.state.attempt).toEqual({
      id: ATTEMPT_A,
      missionId: 'mission.m01',
      number: 1,
      startedTick: 2,
    });
    expect(result.state.rng).toEqual({ seed: 99, cursor: 0 });
    expect(result.state.log).toEqual({ attemptId: ATTEMPT_A, events: result.events });
    expect(result.state.player.room).toBe('room.a');
    expectEvidenced(before, result);
  });

  it('keeps seq gap-free per log and IDs unique', () => {
    const { events } = run(
      initialState(),
      { type: 'enter_room', room: 'room.a' },
      { type: 'enter_room', room: 'room.x' },
      start(ATTEMPT_A),
      { type: 'enter_room', room: 'room.b' },
      { type: 'talk' },
      start(ATTEMPT_B),
      { type: 'enter_room', room: 'room.c' },
    );
    const byLog = new Map<string | null, (typeof events)[number][]>();
    for (const event of events)
      byLog.set(event.attemptId, [...(byLog.get(event.attemptId) ?? []), event]);
    expect([...byLog.keys()]).toEqual([null, ATTEMPT_A, ATTEMPT_B]);
    for (const logEvents of byLog.values()) {
      expect(logEvents.map((event) => event.seq)).toEqual(logEvents.map((_, index) => index));
    }
    expect(new Set(events.map((event) => event.id)).size).toBe(events.length);
  });

  it('numbers attempts per mission', () => {
    const third = '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f';
    const { state } = run(
      initialState(),
      start(ATTEMPT_A, 'm1'),
      start(ATTEMPT_B, 'm2'),
      start(third, 'm1'),
    );
    expect(state.attempt).toMatchObject({ id: third, missionId: 'm1', number: 2 });
    expect(state.attemptCounts).toEqual({ m1: 2, m2: 1 });
  });

  it.each<[RawCommand, string]>([
    [
      { type: 'start_attempt', attemptId: 'not-a-uuid', missionId: 'm', seed: 1 },
      'invalid_command',
    ],
    [{ type: 'start_attempt', attemptId: ATTEMPT_A, missionId: '', seed: 1 }, 'invalid_command'],
    [{ type: 'start_attempt', attemptId: ATTEMPT_A, missionId: 'm', seed: -1 }, 'invalid_command'],
    [{ type: 'start_attempt', attemptId: ATTEMPT_A, missionId: 'm', seed: 1.5 }, 'invalid_command'],
    [
      { type: 'start_attempt', attemptId: ATTEMPT_A, missionId: 'm', seed: 2 ** 32 },
      'invalid_command',
    ],
    [
      { type: 'start_attempt', attemptId: SESSION_ID, missionId: 'm', seed: 1 },
      'attempt_id_in_use',
    ],
  ])('rejects %j', (command, reason) => {
    expect(step(initialState(), command, content).events[0]?.data).toMatchObject({ reason });
  });

  it('rejects reusing the current attempt ID', () => {
    const { state } = run(initialState(), start(ATTEMPT_A));
    expect(step(state, start(ATTEMPT_A), content).events[0]?.data).toMatchObject({
      reason: 'attempt_id_in_use',
    });
  });
});

describe('createInitialState', () => {
  it('requires a UUID session ID and a uint32 seed', () => {
    expect(() => createInitialState({ seed: 1, sessionId: 'session-1', content })).toThrow(
      RangeError,
    );
    expect(() => createInitialState({ seed: -1, sessionId: SESSION_ID, content })).toThrow(
      RangeError,
    );
  });

  it('records the content version', () => {
    expect(initialState().meta).toEqual({
      saveVersion: 3,
      contentVersion: 'test-1',
      sessionId: SESSION_ID,
    });
  });

  it('places a new game in the content start room', () => {
    expect(initialState().player.room).toBe('room.start');
  });

  it.each([
    [[{ id: 'room.a' }]],
    [
      [
        { id: 'room.a', start: true },
        { id: 'room.b', start: true },
      ],
    ],
  ])('needs exactly one start room: %j', (rooms) => {
    expect(() =>
      createInitialState({
        seed: 1,
        sessionId: SESSION_ID,
        content: { ...content, version: 'v', rooms },
      }),
    ).toThrow(ContentError);
  });
});
