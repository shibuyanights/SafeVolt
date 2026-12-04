import type { GameState, GameStore } from '@safevolt/core';
import { useSyncExternalStore } from 'react';

/**
 * Reads core state in React. The selector should return a primitive or a reference
 * from the state, so unrelated changes do not re-render.
 */
export function useGameState<T>(store: GameStore, selector: (state: GameState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.getSnapshot()));
}
