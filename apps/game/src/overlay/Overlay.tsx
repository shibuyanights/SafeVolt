import type { GameStore } from '@safevolt/core';
import { useGameState } from './useGameState';

/**
 * React overlay root (HUD, dialogue, inventory, journal from WP-04 on).
 * The marker is a developer aid showing the overlay is mounted and reads core state;
 * it carries no game text.
 */
export function Overlay({ store }: { readonly store: GameStore }) {
  const tick = useGameState(store, (state) => state.clock.tick);
  const room = useGameState(store, (state) => state.player.room);
  return (
    <div className="overlay-dev-marker" data-testid="overlay-root" aria-hidden="true">
      tick <span data-testid="debug-tick">{tick}</span> ·{' '}
      <span data-testid="debug-room">{room ?? '–'}</span>
    </div>
  );
}
