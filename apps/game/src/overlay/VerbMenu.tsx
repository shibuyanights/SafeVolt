import { availableVerbs, type GameStore, type RawCommand, type VerbChoice } from '@safevolt/core';
import { useState } from 'react';
import type { GameContent } from '../content';
import { CONFIRM_KEYS, gp, useKeys } from './layout';
import { useGameState } from './useGameState';

interface Props {
  readonly store: GameStore;
  readonly game: GameContent;
  readonly target: string;
}

function commandFor(choice: VerbChoice, target: string): RawCommand {
  if (choice.verb === 'inspect') return { type: 'inspect', target };
  if ('action' in choice && choice.action !== undefined) {
    return { type: choice.verb, target, action: choice.action };
  }
  return { type: choice.verb, target };
}

/** Short, context-dependent verb list for the focused object; availability comes from the core. */
export function VerbMenu({ store, game, target }: Props) {
  const state = useGameState(store, (s) => s);
  const verbs = availableVerbs(state, game.content, target);
  const [selected, setSelected] = useState(0);
  const type = game.content.objects[target]?.type ?? '';
  const view = game.objects[type];
  const index = Math.min(selected, Math.max(0, verbs.length - 1));

  const label = (choice: VerbChoice) =>
    'action' in choice && choice.action !== undefined
      ? (view?.actionLabels[choice.action] ?? choice.action)
      : game.texts.verbs[choice.verb];

  useKeys((event, down) => {
    if (!down) return;
    if (event.code === 'ArrowUp' || event.code === 'KeyW') {
      setSelected((index - 1 + verbs.length) % verbs.length);
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      setSelected((index + 1) % verbs.length);
    } else if (CONFIRM_KEYS.includes(event.code) && !event.repeat) {
      const choice = verbs[index];
      if (choice) store.dispatch(commandFor(choice, target));
    } else if (event.code === 'Escape') {
      store.dispatch({ type: 'close_view' });
    } else {
      return;
    }
    event.preventDefault();
  });

  return (
    <div
      className="panel verb-menu"
      data-testid="verb-menu"
      style={{ left: '50%', bottom: gp(8), width: gp(120), marginLeft: gp(-60) }}
    >
      <div className="panel-title">{view?.name}</div>
      <ul role="listbox" aria-label={view?.name}>
        {verbs.map((choice, i) => (
          <li
            key={`${choice.verb}:${'action' in choice ? String(choice.action) : ''}`}
            role="option"
            aria-selected={i === index}
            data-verb={choice.verb}
            onMouseEnter={() => setSelected(i)}
            onClick={() => store.dispatch(commandFor(choice, target))}
          >
            {i === index ? '› ' : '  '}
            {label(choice)}
          </li>
        ))}
      </ul>
      <div className="panel-hint">{game.texts.ui.verbs_hint}</div>
    </div>
  );
}
