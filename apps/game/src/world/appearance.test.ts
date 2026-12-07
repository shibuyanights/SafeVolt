import { createEngine, createInitialState, type GameState } from '@safevolt/core';
import { describe, expect, it } from 'vitest';
import { loadGameContent } from '../content';
import { debugCommands } from '../debug';
import { dayPhaseLight, entityAppearance, visibleParts } from './appearance';

const game = loadGameContent();
const engine = createEngine({ commands: debugCommands });
const initial = createInitialState({
  seed: 1,
  sessionId: '0b6c3f6e-1d2a-4c55-9e1f-5a7b8c9d0e1f',
  content: game.content,
});

function apply(...commands: Record<string, unknown>[]): GameState {
  return commands.reduce<GameState>(
    (state, command) =>
      engine.step(state, { type: 'debug.set_fact', ...command }, game.content).state,
    initial,
  );
}

const look = (ref: string, state: GameState) => {
  const view = game.objects[ref.split('.')[0] ?? ''];
  if (!view) throw new Error(`no view for ${ref}`);
  return entityAppearance(ref, view, state, game.content);
};

describe('entityAppearance', () => {
  it('changes no parts without facts', () => {
    expect(look('door.storage', initial)).toEqual({
      state: 'default',
      visible: true,
      show: [],
      hide: [],
    });
  });

  it('follows facts about the ref', () => {
    const state = apply({ key: 'door.storage.locked', value: true });
    expect(look('door.storage', state)).toEqual({
      state: 'locked',
      visible: true,
      show: ['padlock'],
      hide: [],
    });
    expect(look('door.office', state).state).toBe('default');
    expect(
      look('ladder.storage_1', apply({ key: 'ladder.storage_1.tagged', value: true })),
    ).toMatchObject({ state: 'tagged', show: ['tag'] });
  });

  it('hides with <ref>.hidden', () => {
    expect(look('door.office', apply({ key: 'door.office.hidden', value: true })).visible).toBe(
      false,
    );
  });

  it('never reveals the hidden variant: same look for every variant (criterion 5)', () => {
    for (const [ref, object] of Object.entries(game.content.objects)) {
      const type = game.content.objectTypes[object.type];
      for (const variant of Object.keys(type?.variants ?? {})) {
        const state = engine.step(
          initial,
          { type: 'debug.set_variant', target: ref, variant },
          game.content,
        ).state;
        expect(look(ref, state), `${ref} as ${variant}`).toEqual(look(ref, initial));
      }
    }
  });
});

describe('visibleParts', () => {
  const ladder = game.objects['ladder'];
  const parts = ['ladder', 'rail', 'foot', 'rung', 'tag'];

  it('hides parts that only a state shows (the tag) until that state matches', () => {
    if (!ladder) throw new Error('no ladder');
    const plain = visibleParts(parts, ladder, look('ladder.storage_1', initial));
    expect([...plain].sort()).toEqual(['foot', 'ladder', 'rail', 'rung']);
    const tagged = visibleParts(
      parts,
      ladder,
      look('ladder.storage_1', apply({ key: 'ladder.storage_1.tagged', value: true })),
    );
    expect(tagged.has('tag')).toBe(true);
  });

  it('applies hide on top', () => {
    if (!ladder) throw new Error('no ladder');
    const visible = visibleParts(parts, ladder, {
      state: 'x',
      visible: true,
      show: [],
      hide: ['rung'],
    });
    expect(visible.has('rung')).toBe(false);
  });
});

it('dayPhaseLight maps the core day phase to a light colour', () => {
  const tints = { morning: 1, noon: 2, evening: 3 };
  expect(dayPhaseLight('morning', tints)).toBe(1);
  expect(dayPhaseLight('evening', tints)).toBe(3);
});
