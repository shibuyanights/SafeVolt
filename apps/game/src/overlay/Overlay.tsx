import type { GameStore } from '@safevolt/core';
import type { GameContent } from '../content';
import { Closeup } from './Closeup';
import { Journal } from './Journal';
import { useGameState } from './useGameState';
import { VerbMenu } from './VerbMenu';

interface Props {
  readonly store: GameStore;
  readonly game: GameContent;
  readonly root: HTMLElement;
}

/**
 * React overlay root. Which view is open is core state (`player.view`); the overlay only
 * renders it and sends commands. The dev marker shows tick and room (no game text).
 */
export function Overlay({ store, game, root }: Props) {
  const tick = useGameState(store, (state) => state.clock.tick);
  const room = useGameState(store, (state) => state.player.room);
  const view = useGameState(store, (state) => state.player.view);
  return (
    <>
      <div className="overlay-dev-marker" data-testid="overlay-root" aria-hidden="true">
        tick <span data-testid="debug-tick">{tick}</span> ·{' '}
        <span data-testid="debug-room">{room}</span>
      </div>
      {view?.kind === 'verbs' && view.target && (
        <VerbMenu key={view.target} store={store} game={game} target={view.target} />
      )}
      {view?.kind === 'inspect' && view.target && (
        <Closeup key={view.target} store={store} game={game} target={view.target} root={root} />
      )}
      {view?.kind === 'journal' && <Journal store={store} game={game} />}
    </>
  );
}
