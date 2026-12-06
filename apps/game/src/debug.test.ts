import {
  createEngine,
  createInitialState,
  engine as coreEngine,
  readFact,
  type Content,
} from '@safevolt/core';
import { describe, expect, it } from 'vitest';
import { debugCommands, isDebugEnabled } from './debug';

describe('isDebugEnabled', () => {
  it.each([
    [{ flag: undefined, dev: true, search: '' }, true],
    [{ flag: undefined, dev: false, search: '' }, false],
    [{ flag: undefined, dev: false, search: '?debug' }, true],
    [{ flag: 'true', dev: false, search: '?x=1&debug=1' }, true],
    [{ flag: 'false', dev: true, search: '?debug' }, false],
    [{ flag: 'false', dev: false, search: '?debug' }, false],
  ])('%j -> %s', (switches, expected) => {
    expect(isDebugEnabled(switches)).toBe(expected);
  });
});

describe('debug.set_fact', () => {
  const content: Content = {
    version: 't',
    rooms: [{ id: 'room.a', start: true }],
    objectTypes: {},
    objects: {},
    npcs: [],
  };
  const engine = createEngine({ commands: debugCommands });
  const initial = createInitialState({
    seed: 1,
    sessionId: '0b6c3f6e-1d2a-4c55-9e1f-5a7b8c9d0e1f',
    content,
  });

  it('sets a fact with a debug-marked fact.changed event', () => {
    const { state, events } = engine.step(
      initial,
      { type: 'debug.set_fact', key: 'door.storage.locked', value: true },
      content,
    );
    expect(readFact(state, 'door.storage.locked')).toBe(true);
    expect(events).toMatchObject([
      {
        type: 'fact.changed',
        data: { key: 'door.storage.locked', from: null, to: true, debug: true },
      },
    ]);
  });

  it.each([
    [{ key: 'player.room', value: 'room.x' }, 'reserved_fact'],
    [{ key: 'a.b', value: { nested: true } }, 'invalid_command'],
    [{ key: '', value: 1 }, 'invalid_command'],
  ])('rejects %j', (args, reason) => {
    const { events } = engine.step(initial, { type: 'debug.set_fact', ...args }, content);
    expect(events[0]?.data).toMatchObject({ command: 'debug.set_fact', reason });
  });

  it('rejects a value that is already set', () => {
    const set = { type: 'debug.set_fact', key: 'a.b', value: 1 };
    const once = engine.step(initial, set, content).state;
    expect(engine.step(once, set, content).events[0]?.data).toMatchObject({ reason: 'no_change' });
  });

  it('is unknown to the core engine', () => {
    const { events } = coreEngine.step(
      initial,
      { type: 'debug.set_fact', key: 'a.b', value: 1 },
      content,
    );
    expect(events[0]?.data).toMatchObject({ reason: 'unknown_command' });
  });
});
