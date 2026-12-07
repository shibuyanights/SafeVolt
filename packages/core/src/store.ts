import type { RawCommand } from './commands.ts';
import { engine as defaultEngine, type Engine } from './engine.ts';
import type { GameEvent } from './events.ts';
import type { GameState } from './state.ts';
import type { Content } from './types.ts';

export type StoreListener = (events: readonly GameEvent[], state: GameState) => void;

/**
 * Holds the current state for the views. Framework-free: React reads it through
 * `useSyncExternalStore(subscribe, getSnapshot)`, Phaser through `subscribe`.
 */
export interface GameStore {
  readonly getSnapshot: () => GameState;
  readonly subscribe: (listener: StoreListener) => () => void;
  readonly dispatch: (command: RawCommand) => readonly GameEvent[];
}

export interface GameStoreOptions {
  readonly state: GameState;
  readonly content: Content;
  readonly engine?: Engine;
}

export function createGameStore({
  state: initial,
  content,
  engine = defaultEngine,
}: GameStoreOptions): GameStore {
  let state = initial;
  const listeners = new Set<StoreListener>();

  return {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispatch: (command) => {
      const result = engine.step(state, command, content);
      state = result.state;
      for (const listener of listeners) listener(result.events, state);
      return result.events;
    },
  };
}
