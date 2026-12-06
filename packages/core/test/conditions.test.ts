import { describe, expect, it } from 'vitest';
import { ContentError, evaluate, type CheckRegistry, type Condition, type GameState } from '../src';
import { content, initialState, runScript, stateWithEvents } from './helpers';

const withFacts = (facts: Record<string, string | number | boolean | null>): GameState =>
  runScript(initialState(), (tx) => {
    tx.applyEffects(Object.entries(facts).map(([key, to]) => ({ set: key, to })));
  }).state;

const holds = (condition: Condition, state: GameState, checks?: CheckRegistry): boolean =>
  evaluate(condition, { state, content, scope: 'knowledge' }, checks);

describe('fact', () => {
  const state = withFacts({
    'door.state': 'open',
    'npc.trust': 2,
    'flag.on': true,
    'x.null': null,
  });

  it('eq', () => {
    expect(holds({ fact: 'door.state', eq: 'open' }, state)).toBe(true);
    expect(holds({ fact: 'door.state', eq: 'closed' }, state)).toBe(false);
    expect(holds({ fact: 'flag.on', eq: true }, state)).toBe(true);
    expect(holds({ fact: 'x.null', eq: null }, state)).toBe(true);
    expect(holds({ fact: 'npc.trust', eq: '2' }, state)).toBe(false);
  });

  it('neq', () => {
    expect(holds({ fact: 'door.state', neq: 'closed' }, state)).toBe(true);
    expect(holds({ fact: 'door.state', neq: 'open' }, state)).toBe(false);
  });

  it('gte / lte compare numbers only', () => {
    expect(holds({ fact: 'npc.trust', gte: 2 }, state)).toBe(true);
    expect(holds({ fact: 'npc.trust', gte: 3 }, state)).toBe(false);
    expect(holds({ fact: 'npc.trust', lte: 2 }, state)).toBe(true);
    expect(holds({ fact: 'npc.trust', lte: 1 }, state)).toBe(false);
    expect(holds({ fact: 'door.state', gte: 0 }, state)).toBe(false);
  });

  it('in', () => {
    expect(holds({ fact: 'door.state', in: ['open', 'ajar'] }, state)).toBe(true);
    expect(holds({ fact: 'door.state', in: ['closed'] }, state)).toBe(false);
  });

  it('treats unset facts as absent: only neq holds', () => {
    expect(holds({ fact: 'missing.key', eq: null }, state)).toBe(false);
    expect(holds({ fact: 'missing.key', eq: false }, state)).toBe(false);
    expect(holds({ fact: 'missing.key', neq: 'x' }, state)).toBe(true);
    expect(holds({ fact: 'missing.key', gte: 0 }, state)).toBe(false);
    expect(holds({ fact: 'missing.key', in: [null] }, state)).toBe(false);
  });

  it('reads derived facts from structured state', () => {
    const entered = stateWithEvents([
      { type: 'player.room_entered', data: { room: 'room.a', from: null } },
    ]);
    expect(holds({ fact: 'player.room', eq: 'room.a' }, entered)).toBe(true);
    expect(holds({ fact: 'player.inputMode', eq: 'world' }, entered)).toBe(true);

    const found = stateWithEvents([{ type: 'finding.added', data: { finding: 'finding.ups' } }]);
    expect(holds({ fact: 'finding.ups', eq: true }, found)).toBe(true);
    expect(holds({ fact: 'finding.other', eq: false }, found)).toBe(true);
  });

  it('does not resolve prototype keys', () => {
    expect(holds({ fact: 'toString', neq: 'x' }, state)).toBe(true);
    expect(holds({ fact: 'constructor', eq: null }, state)).toBe(false);
  });
});

describe('all / any / not', () => {
  const state = withFacts({ a: 1, b: 2 });
  const yes: Condition = { fact: 'a', eq: 1 };
  const no: Condition = { fact: 'b', eq: 1 };

  it('all', () => {
    expect(holds({ all: [yes, yes] }, state)).toBe(true);
    expect(holds({ all: [yes, no] }, state)).toBe(false);
    expect(holds({ all: [] }, state)).toBe(true);
  });

  it('any', () => {
    expect(holds({ any: [no, yes] }, state)).toBe(true);
    expect(holds({ any: [no, no] }, state)).toBe(false);
    expect(holds({ any: [] }, state)).toBe(false);
  });

  it('not', () => {
    expect(holds({ not: no }, state)).toBe(true);
    expect(holds({ not: yes }, state)).toBe(false);
    expect(holds({ not: { not: yes } }, state)).toBe(true);
  });
});

describe('event', () => {
  // seq: 0 operated(q1) · 1 measured(out_3, all_poles) · 2 work.started · 3 measured(out_4) · 4 work.started
  const state = stateWithEvents([
    { type: 'sim.element_operated', data: { element: 'q1', action: 'open' } },
    { type: 'sim.measured', data: { node: 'out_3', all_poles: true } },
    { type: 'work.started', data: { target: 'out_3' } },
    { type: 'sim.measured', data: { node: 'out_4', all_poles: false } },
    { type: 'work.started', data: { target: 'out_4' } },
  ]);

  it('matches by type', () => {
    expect(holds({ event: 'sim.measured' }, state)).toBe(true);
    expect(holds({ event: 'sim.earthed' }, state)).toBe(false);
  });

  it('where: equality, one-of lists, all keys required', () => {
    expect(holds({ event: 'sim.measured', where: { node: 'out_3', all_poles: true } }, state)).toBe(
      true,
    );
    expect(holds({ event: 'sim.measured', where: { node: 'out_4', all_poles: true } }, state)).toBe(
      false,
    );
    expect(holds({ event: 'sim.measured', where: { node: ['out_9', 'out_4'] } }, state)).toBe(true);
    expect(holds({ event: 'sim.measured', where: { voltage: 0 } }, state)).toBe(false);
  });

  it('where: list-valued event data must contain the expected value', () => {
    const withList = runScript(initialState(), (tx) => {
      tx.emit('work.stopped', { reasons: ['finding.ups', 'finding.no_lock'] });
    }).state;
    expect(holds({ event: 'work.stopped', where: { reasons: 'finding.ups' } }, withList)).toBe(
      true,
    );
    expect(
      holds(
        { event: 'work.stopped', where: { reasons: ['finding.x', 'finding.no_lock'] } },
        withList,
      ),
    ).toBe(true);
    expect(holds({ event: 'work.stopped', where: { reasons: 'finding.x' } }, withList)).toBe(false);
  });

  it('after: some match lies after the first reference event', () => {
    expect(holds({ event: 'sim.measured', after: 'sim.element_operated' }, state)).toBe(true);
    expect(holds({ event: 'sim.element_operated', after: 'sim.measured' }, state)).toBe(false);
    expect(
      holds(
        { event: 'sim.measured', after: { event: 'work.started', where: { target: 'out_3' } } },
        state,
      ),
    ).toBe(true);
  });

  it('before: some match lies before the first reference event (strict reading)', () => {
    expect(holds({ event: 'sim.measured', before: 'work.started' }, state)).toBe(true);
    // out_4 was measured before the second work.started, but not before the first one.
    expect(
      holds({ event: 'sim.measured', where: { node: 'out_4' }, before: 'work.started' }, state),
    ).toBe(false);
    expect(
      holds(
        {
          event: 'sim.measured',
          where: { node: 'out_4' },
          before: { event: 'work.started', where: { target: 'out_4' } },
        },
        state,
      ),
    ).toBe(true);
  });

  it('after / before are false when the reference never happened', () => {
    expect(holds({ event: 'sim.measured', after: 'sim.earthed' }, state)).toBe(false);
    expect(holds({ event: 'sim.measured', before: 'sim.earthed' }, state)).toBe(false);
  });

  it('after and before combine', () => {
    expect(
      holds(
        { event: 'sim.measured', after: 'sim.element_operated', before: 'work.started' },
        state,
      ),
    ).toBe(true);
    expect(
      holds(
        {
          event: 'sim.measured',
          where: { node: 'out_4' },
          after: 'sim.element_operated',
          before: 'work.started',
        },
        state,
      ),
    ).toBe(false);
  });

  it('only sees the current attempt log', () => {
    const next = runScript(state, (tx) => {
      tx.emit('attempt.started', {
        attemptId: '1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b',
        missionId: 'm',
        number: 1,
        seed: 1,
      });
    }).state;
    expect(holds({ event: 'sim.measured' }, next)).toBe(false);
  });
});

describe('count', () => {
  const state = stateWithEvents([
    { type: 'hazard.resolved', data: { quality: 'best' } },
    { type: 'hazard.resolved', data: { quality: 'acceptable' } },
    { type: 'hazard.resolved', data: { quality: 'miss' } },
  ]);

  it.each<[Condition, boolean]>([
    [{ count: { event: 'hazard.resolved' }, eq: 3 }, true],
    [{ count: { event: 'hazard.resolved' }, neq: 3 }, false],
    [
      { count: { event: 'hazard.resolved', where: { quality: ['best', 'acceptable'] } }, gte: 2 },
      true,
    ],
    [
      { count: { event: 'hazard.resolved', where: { quality: ['best', 'acceptable'] } }, gte: 3 },
      false,
    ],
    [{ count: { event: 'hazard.resolved', where: { quality: 'miss' } }, lte: 1 }, true],
    [{ count: { event: 'hazard.resolved' }, in: [0, 3] }, true],
    [{ count: { event: 'nothing' }, eq: 0 }, true],
  ])('%j -> %s', (condition, expected) => {
    expect(holds(condition, state)).toBe(expected);
  });
});

describe('check', () => {
  const state = stateWithEvents([{ type: 'finding.added', data: { finding: 'finding.ups' } }]);

  it('finding.exists', () => {
    expect(holds({ check: 'finding.exists', args: { finding: 'finding.ups' } }, state)).toBe(true);
    expect(holds({ check: 'finding.exists', args: { finding: 'finding.x' } }, state)).toBe(false);
  });

  it('uses registered checks and passes args', () => {
    const checks: CheckRegistry = {
      'test.room_is': {
        scope: 'knowledge',
        run: (args, ctx) => ctx.state.player.room === args['room'],
      },
    };
    expect(holds({ check: 'test.room_is', args: { room: 'room.start' } }, state, checks)).toBe(
      true,
    );
  });

  it('throws for unknown checks instead of silently failing', () => {
    expect(() => holds({ check: 'sim.isolated' }, state)).toThrow(ContentError);
    expect(() => holds({ check: 'toString' }, state)).toThrow(ContentError);
  });

  it('throws for malformed args', () => {
    expect(() => holds({ check: 'finding.exists' }, state)).toThrow(ContentError);
  });
});

it('throws for conditions without a known operator', () => {
  const state = initialState();
  expect(() => holds({ fact: 'a' } as unknown as Condition, state)).toThrow(ContentError);
  expect(() => holds({ unknown: 1 } as unknown as Condition, state)).toThrow(ContentError);
});
