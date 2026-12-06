import { describe, expect, it } from 'vitest';
import {
  assertScope,
  availableVerbs,
  bindTemplate,
  ContentError,
  evaluate,
  readFact,
  step,
  type Condition,
  type GameState,
  type RawCommand,
} from '../src';
import { content, expectEvidenced, initialState, testEngine } from './helpers';

function run(state: GameState, ...commands: RawCommand[]): GameState {
  return commands.reduce(
    (current, command) => testEngine.step(current, command, content).state,
    state,
  );
}

const reasonOf = (state: GameState, command: RawCommand) =>
  testEngine.step(state, command, content).events[0]?.data['reason'];

const split = (state: GameState = initialState()) =>
  run(state, { type: 'test_variant', target: 'crate.here', variant: 'split_lid' });

const knows = (condition: Condition, state: GameState) =>
  evaluate(condition, { state, content, scope: 'knowledge' });
const isTrue = (condition: Condition, state: GameState) =>
  evaluate(condition, { state, content, scope: 'truth' });

describe('object state', () => {
  it('starts with the default variant and nothing inspected', () => {
    expect(initialState().objects).toEqual({
      'crate.here': { variant: 'ok', inspected: {} },
      'crate.away': { variant: 'ok', inspected: {} },
      'sign.here': { variant: 'default', inspected: {} },
    });
  });

  it('never exposes the variant as a fact', () => {
    const state = split();
    expect(readFact(state, 'crate.here.variant')).toBeUndefined();
    expect(readFact(state, 'crate.here')).toBeUndefined();
  });
});

describe('views', () => {
  it('open_verbs / close_view switch the input mode through the core', () => {
    const open = run(initialState(), { type: 'open_verbs', target: 'crate.here' });
    expect(open.player.view).toEqual({ kind: 'verbs', target: 'crate.here' });
    expect(readFact(open, 'player.inputMode')).toBe('menu');
    const closed = run(open, { type: 'close_view' });
    expect(closed.player.view).toBeNull();
    expect(readFact(closed, 'player.inputMode')).toBe('world');
  });

  it('open_journal', () => {
    const state = run(initialState(), { type: 'open_journal' });
    expect(state.player.view).toEqual({ kind: 'journal', target: null });
    expect(reasonOf(state, { type: 'open_journal' })).toBe('view_open');
  });

  it.each<[RawCommand, string]>([
    [{ type: 'open_verbs', target: 'crate.away' }, 'not_here'],
    [{ type: 'open_verbs', target: 'nothing.here' }, 'not_here'],
    [{ type: 'open_verbs', target: 'toString' }, 'not_here'],
    [{ type: 'open_verbs', target: 'sign.here' }, 'no_verbs'],
    [{ type: 'open_verbs' }, 'invalid_command'],
    [{ type: 'close_view' }, 'no_view'],
  ])('rejects %j with %s', (command, reason) => {
    expect(reasonOf(initialState(), command)).toBe(reason);
  });

  it('rejects opening a second view', () => {
    const open = run(initialState(), { type: 'open_verbs', target: 'crate.here' });
    expect(reasonOf(open, { type: 'open_verbs', target: 'crate.here' })).toBe('view_open');
  });
});

describe('inspect', () => {
  it('opens the close-up from the world or from the verb menu', () => {
    const fromWorld = run(initialState(), { type: 'inspect', target: 'crate.here' });
    expect(fromWorld.player.view).toEqual({ kind: 'inspect', target: 'crate.here' });
    expect(readFact(fromWorld, 'player.inputMode')).toBe('inspect');
    const fromMenu = run(
      initialState(),
      { type: 'open_verbs', target: 'crate.here' },
      { type: 'inspect', target: 'crate.here' },
    );
    expect(fromMenu.player.view).toEqual({ kind: 'inspect', target: 'crate.here' });
  });

  it('a point state is in the state only after it was checked (criterion 3)', () => {
    const before = run(split(), { type: 'inspect', target: 'crate.here' });
    expect(before.objects['crate.here']?.inspected).toEqual({});
    expect(knows({ check: 'object.inspected', args: { target: 'crate.here' } }, before)).toBe(
      false,
    );

    const result = testEngine.step(
      before,
      { type: 'inspect', target: 'crate.here', point: 'lid' },
      content,
    );
    expect(result.events).toMatchObject([
      { type: 'object.inspected', data: { target: 'crate.here', point: 'lid', state: 'split' } },
      { type: 'finding.added', data: { finding: 'finding.crate.here.lid_split' } },
    ]);
    expect(result.state.objects['crate.here']?.inspected).toEqual({ lid: 'split' });
    expect(result.state.objects['crate.here']?.variant).toBe('split_lid');
    expectEvidenced(before, result);
  });

  it('adds no finding for a state without one', () => {
    const open = run(initialState(), { type: 'inspect', target: 'crate.here' });
    const result = testEngine.step(
      open,
      { type: 'inspect', target: 'crate.here', point: 'lid' },
      content,
    );
    expect(result.events.map((event) => event.type)).toEqual(['object.inspected']);
    expect(result.state.findings).toEqual([]);
  });

  it.each<[RawCommand, string]>([
    [{ type: 'inspect', target: 'crate.here', point: 'lid' }, 'not_inspecting'],
    [{ type: 'inspect', target: 'sign.here' }, 'not_inspectable'],
    [{ type: 'inspect', target: 'crate.away' }, 'not_here'],
    [{ type: 'inspect', target: 'crate.here', point: 7 }, 'invalid_command'],
  ])('rejects %j with %s', (command, reason) => {
    expect(reasonOf(initialState(), command)).toBe(reason);
  });

  it('rejects unknown points and points of another object', () => {
    const open = run(initialState(), { type: 'inspect', target: 'crate.here' });
    expect(reasonOf(open, { type: 'inspect', target: 'crate.here', point: 'hinge' })).toBe(
      'unknown_point',
    );
    const journal = run(initialState(), { type: 'open_journal' });
    expect(reasonOf(journal, { type: 'inspect', target: 'crate.here' })).toBe('view_open');
  });
});

describe('verbs', () => {
  it('availability follows content conditions in the knowledge context', () => {
    expect(availableVerbs(initialState(), content, 'crate.here')).toEqual([
      { verb: 'inspect' },
      { verb: 'tag' },
      { verb: 'operate', action: 'open' },
    ]);
    // fix only once the player has *observed* the split lid – not because it is split.
    expect(availableVerbs(split(), content, 'crate.here')).not.toContainEqual({ verb: 'fix' });
    const observed = run(
      split(),
      { type: 'inspect', target: 'crate.here' },
      { type: 'inspect', target: 'crate.here', point: 'lid' },
    );
    expect(availableVerbs(observed, content, 'crate.here')).toContainEqual({ verb: 'fix' });
    expect(availableVerbs(initialState(), content, 'crate.away')).toEqual([]);
  });

  it('tag runs the bound effects, emits object.tagged and closes the menu', () => {
    const before = run(initialState(), { type: 'open_verbs', target: 'crate.here' });
    const result = testEngine.step(before, { type: 'tag', target: 'crate.here' }, content);
    expect(result.events.map((event) => event.type)).toEqual([
      'object.tagged',
      'fact.changed',
      'view.closed',
    ]);
    expect(readFact(result.state, 'crate.here.tagged')).toBe(true);
    expect(result.state.player.view).toBeNull();
    expect(reasonOf(result.state, { type: 'tag', target: 'crate.here' })).toBe('verb_unavailable');
    expectEvidenced(before, result);
  });

  it('operate needs the action; fix needs its condition', () => {
    const state = initialState();
    expect(reasonOf(state, { type: 'operate', target: 'crate.here' })).toBe('verb_unavailable');
    expect(reasonOf(state, { type: 'operate', target: 'crate.here', action: 'close' })).toBe(
      'verb_unavailable',
    );
    const opened = testEngine.step(
      state,
      { type: 'operate', target: 'crate.here', action: 'open' },
      content,
    );
    expect(opened.events[0]).toMatchObject({
      type: 'object.operated',
      data: { target: 'crate.here', action: 'open' },
    });
    expect(reasonOf(state, { type: 'fix', target: 'crate.here' })).toBe('verb_unavailable');
  });

  it('rejects verbs on objects elsewhere and while another view is open', () => {
    expect(reasonOf(initialState(), { type: 'tag', target: 'crate.away' })).toBe('not_here');
    const journal = run(initialState(), { type: 'open_journal' });
    expect(reasonOf(journal, { type: 'tag', target: 'crate.here' })).toBe('view_open');
  });
});

describe('report', () => {
  const withFinding = run(
    split(),
    { type: 'inspect', target: 'crate.here' },
    { type: 'inspect', target: 'crate.here', point: 'lid' },
    { type: 'close_view' },
  );

  it('records the report as an event only', () => {
    const result = step(
      withFinding,
      { type: 'report', finding: 'finding.crate.here.lid_split', to: 'npc.keller' },
      content,
    );
    expect(result.events).toMatchObject([
      {
        type: 'finding.reported',
        data: { finding: 'finding.crate.here.lid_split', to: 'npc.keller' },
      },
    ]);
    expectEvidenced(withFinding, result);
  });

  it.each<[RawCommand, string]>([
    [{ type: 'report', finding: 'finding.unknown', to: 'npc.keller' }, 'unknown_finding'],
    [
      { type: 'report', finding: 'finding.crate.here.lid_split', to: 'npc.nobody' },
      'unknown_person',
    ],
    [{ type: 'report', finding: 1, to: 'npc.keller' }, 'invalid_command'],
  ])('rejects %j with %s', (command, reason) => {
    expect(reasonOf(withFinding, command)).toBe(reason);
  });
});

describe('knowledge and truth contexts (ADR-0013)', () => {
  const actual: Condition = {
    check: 'object.actual',
    args: { target: 'crate.here', point: 'lid', state: 'split' },
  };

  it('object.actual reads the hidden truth in the truth context', () => {
    expect(isTrue(actual, split())).toBe(true);
    expect(isTrue(actual, initialState())).toBe(false);
    expect(
      isTrue(
        { check: 'object.actual', args: { target: 'crate.here', state: 'split_lid' } },
        split(),
      ),
    ).toBe(true);
  });

  it('object.actual is refused in the knowledge context', () => {
    expect(() => knows(actual, split())).toThrow(ContentError);
    expect(() => knows({ not: { any: [actual] } }, split())).toThrow(ContentError);
  });

  it('object.observed only knows what was inspected', () => {
    const observed: Condition = {
      check: 'object.observed',
      args: { target: 'crate.here', point: 'lid', state: 'split' },
    };
    expect(knows(observed, split())).toBe(false);
    const inspected = run(
      split(),
      { type: 'inspect', target: 'crate.here' },
      { type: 'inspect', target: 'crate.here', point: 'lid' },
    );
    expect(knows(observed, inspected)).toBe(true);
    expect(
      knows(
        { check: 'object.inspected', args: { target: 'crate.here', point: 'body' } },
        inspected,
      ),
    ).toBe(false);
  });

  it('assertScope rejects truth checks where only knowledge is allowed, at any depth', () => {
    expect(() => assertScope(actual, 'knowledge')).toThrow(/truth context/);
    expect(() =>
      assertScope({ all: [{ fact: 'a', eq: 1 }, { not: actual }] }, 'knowledge'),
    ).toThrow(ContentError);
    expect(() => assertScope(actual, 'truth')).not.toThrow();
    expect(() => assertScope({ check: 'no.such' }, 'truth')).toThrow(/Unknown check/);
    expect(() => assertScope({ fact: 'a', eq: 1 }, 'knowledge')).not.toThrow();
  });
});

describe('bindTemplate', () => {
  it('binds placeholders in nested values', () => {
    expect(
      bindTemplate({ set: '{ref}.tagged', list: ['{ref}', 1] }, { ref: 'crate.here' }),
    ).toEqual({
      set: 'crate.here.tagged',
      list: ['crate.here', 1],
    });
  });

  it('rejects unknown placeholders', () => {
    expect(() => bindTemplate('{slot}.state', { ref: 'x' })).toThrow(ContentError);
  });
});
