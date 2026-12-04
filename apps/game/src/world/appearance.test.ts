import { createEngine, createInitialState, type Content, type GameState } from '@safevolt/core';
import { describe, expect, it } from 'vitest';
import { debugCommands } from '../debug';
import { dayPhaseTint, entityAppearance, type ObjectTypeView } from './appearance';

const content: Content = { version: 't', rooms: [{ id: 'room.a', start: true }] };
const engine = createEngine({ commands: debugCommands });
const door: ObjectTypeView = {
  texture: 'objects',
  defaultFrame: 0,
  states: [
    { flag: 'locked', frame: 1 },
    { flag: 'open', frame: 2 },
  ],
};

function withFacts(facts: Record<string, boolean>): GameState {
  let state = createInitialState({
    seed: 1,
    sessionId: '0b6c3f6e-1d2a-4c55-9e1f-5a7b8c9d0e1f',
    content,
  });
  for (const [key, value] of Object.entries(facts)) {
    state = engine.step(state, { type: 'debug.set_fact', key, value }, content).state;
  }
  return state;
}

describe('entityAppearance', () => {
  it('uses the default frame without facts', () => {
    expect(entityAppearance('door.storage', door, withFacts({}))).toEqual({
      state: 'default',
      frame: 0,
      visible: true,
    });
  });

  it('follows <ref>.<flag> facts', () => {
    const state = withFacts({ 'door.storage.locked': true });
    expect(entityAppearance('door.storage', door, state)).toMatchObject({
      state: 'locked',
      frame: 1,
    });
    expect(entityAppearance('door.office', door, state)).toMatchObject({ state: 'default' });
  });

  it('respects the order of states', () => {
    const state = withFacts({ 'door.x.open': true, 'door.x.locked': true });
    expect(entityAppearance('door.x', door, state).state).toBe('locked');
  });

  it('only reacts to true', () => {
    const state = withFacts({ 'door.x.locked': false });
    expect(entityAppearance('door.x', door, state).state).toBe('default');
  });

  it('hides with <ref>.hidden', () => {
    expect(entityAppearance('door.x', door, withFacts({ 'door.x.hidden': true })).visible).toBe(
      false,
    );
  });
});

it('dayPhaseTint maps the core day phase to a colour', () => {
  const tints = { morning: 1, noon: 2, evening: 3 };
  expect(dayPhaseTint('morning', tints)).toBe(1);
  expect(dayPhaseTint('evening', tints)).toBe(3);
});
