import { describe, expect, it } from 'vitest';
import { ContentError, readFact, type EffectRegistry, createEngine } from '../src';
import { content, expectEvidenced, initialState, runScript } from './helpers';

describe('set', () => {
  it('changes a fact and emits fact.changed', () => {
    const before = initialState();
    const result = runScript(before, (tx) =>
      tx.applyEffects([{ set: 'npc.frei.stance', to: 'pressure' }]),
    );
    expect(readFact(result.state, 'npc.frei.stance')).toBe('pressure');
    expect(result.events).toMatchObject([
      { type: 'fact.changed', data: { key: 'npc.frei.stance', from: null, to: 'pressure' } },
    ]);
    expectEvidenced(before, result);
  });

  it('emits nothing when the value does not change', () => {
    const result = runScript(initialState(), (tx) => {
      tx.applyEffects([
        { set: 'a.b', to: 1 },
        { set: 'a.b', to: 1 },
      ]);
    });
    expect(result.events.filter((e) => e.type === 'fact.changed')).toHaveLength(1);
  });

  it('records the previous value', () => {
    const result = runScript(initialState(), (tx) => {
      tx.applyEffects([
        { set: 'a.b', to: 1 },
        { set: 'a.b', to: 2 },
      ]);
    });
    expect(result.events[1]?.data).toEqual({ key: 'a.b', from: 1, to: 2 });
  });

  it.each(['player.room', 'finding.x', 'clock.tick', 'rng.cursor', 'attempt.id', 'meta.sessionId'])(
    'refuses reserved key %s',
    (key) => {
      expect(() =>
        runScript(initialState(), (tx) => tx.applyEffects([{ set: key, to: 1 }])),
      ).toThrow(ContentError);
    },
  );

  it('refuses non-scalar values', () => {
    expect(() =>
      runScript(initialState(), (tx) => tx.applyEffects([{ set: 'a.b', to: { nested: 1 } }])),
    ).toThrow(ContentError);
  });
});

describe('add_finding', () => {
  it('adds a finding once', () => {
    const before = initialState();
    const result = runScript(before, (tx) => {
      tx.applyEffects([{ add_finding: 'finding.ups' }, { add_finding: 'finding.ups' }]);
    });
    expect(result.state.findings).toEqual([{ id: 'finding.ups', tick: 1 }]);
    expect(result.events).toHaveLength(1);
    expectEvidenced(before, result);
  });

  it('requires the finding. prefix', () => {
    expect(() =>
      runScript(initialState(), (tx) => tx.applyEffects([{ add_finding: 'ups' }])),
    ).toThrow(ContentError);
  });
});

describe('emit', () => {
  it('emits a domain event without changing state', () => {
    const before = initialState();
    const result = runScript(before, (tx) => {
      tx.applyEffects([{ emit: 'work.started', data: { target: 'out_3', poles: [1, 2] } }]);
    });
    expect(result.events).toMatchObject([
      { type: 'work.started', data: { target: 'out_3', poles: [1, 2] } },
    ]);
    expect({ ...result.state, clock: before.clock, log: before.log }).toEqual(before);
  });

  it.each([
    'fact.changed',
    'finding.added',
    'attempt.started',
    'rng.drawn',
    'player.room_entered',
    'command.rejected',
  ])('refuses core event type %s', (type) => {
    expect(() => runScript(initialState(), (tx) => tx.applyEffects([{ emit: type }]))).toThrow(
      ContentError,
    );
  });

  it('refuses nested data', () => {
    expect(() =>
      runScript(initialState(), (tx) => tx.applyEffects([{ emit: 'x.y', data: { a: { b: 1 } } }])),
    ).toThrow(ContentError);
  });
});

describe('registry', () => {
  it('runs registered effects', () => {
    const effects: EffectRegistry = {
      greet: (tx, effect) => {
        tx.emit('npc.greeted', { npc: String(effect['greet']) });
      },
    };
    const engine = createEngine({
      effects,
      commands: {
        go: (tx) => {
          tx.applyEffects([{ greet: 'keller' }]);
          return null;
        },
      },
    });
    const result = engine.step(initialState(), { type: 'go' }, content);
    expect(result.events).toMatchObject([{ type: 'npc.greeted', data: { npc: 'keller' } }]);
  });

  it.each([
    [{}],
    [{ unknown: 1 }],
    [{ set: 'a', to: 1, add_finding: 'finding.a' }],
    [{ toString: 'x' }],
  ])('needs exactly one known verb: %j', (effect) => {
    expect(() => runScript(initialState(), (tx) => tx.applyEffects([effect]))).toThrow(
      ContentError,
    );
  });
});
