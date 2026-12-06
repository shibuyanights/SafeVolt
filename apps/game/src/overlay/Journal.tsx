import type { GameStore } from '@safevolt/core';
import type { GameContent } from '../content';
import { gp, useKeys } from './layout';
import { useGameState } from './useGameState';

interface Props {
  readonly store: GameStore;
  readonly game: GameContent;
}

/** Journal (basic): what the player has checked and observed – nothing more. */
export function Journal({ store, game }: Props) {
  const objects = useGameState(store, (s) => s.objects);
  const entries = Object.entries(objects).flatMap(([ref, object]) => {
    const view = game.objects[game.content.objects[ref]?.type ?? ''];
    return Object.entries(object.inspected).map(([pointId, observed]) => {
      const point = view?.inspect?.points.find((p) => p.id === pointId);
      return {
        key: `${ref}:${pointId}`,
        text: `${view?.name ?? ref} – ${point?.label ?? pointId}: ${point?.states[observed]?.text ?? observed}`,
      };
    });
  });

  useKeys((event, down) => {
    if (!down || event.repeat) return;
    if (event.code === 'Escape' || event.code === 'KeyJ') {
      event.preventDefault();
      store.dispatch({ type: 'close_view' });
    }
  });

  return (
    <div
      className="panel journal"
      data-testid="journal"
      style={{ left: '50%', top: gp(8), width: gp(220), marginLeft: gp(-110) }}
    >
      <div className="panel-title">{game.texts.ui.journal_title}</div>
      <div className="panel-subtitle">{game.texts.ui.journal_findings}</div>
      {entries.length === 0 ? (
        <p>{game.texts.ui.journal_empty}</p>
      ) : (
        <ul>
          {entries.map((entry) => (
            <li key={entry.key} data-testid="journal-entry">
              {entry.text}
            </li>
          ))}
        </ul>
      )}
      <div className="panel-hint">{game.texts.ui.journal_hint}</div>
    </div>
  );
}
