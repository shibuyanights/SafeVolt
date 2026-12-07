import {
  type Engine,
  adaptSaveToContent,
  createGameStore,
  createInitialState,
  logIdOf,
  parseSave,
  serializeSave,
  type Content,
  type GameEvent,
  type GameState,
  type GameStore,
} from '@safevolt/core';
import type { PersistenceAdapter } from './persistence/PersistenceAdapter';

export interface SessionOptions {
  readonly adapter: PersistenceAdapter;
  readonly content: Content;
  /** Seed for a new game (unsigned 32-bit). */
  readonly newSeed: () => number;
  /** UUID for a new session (ADR-0011). */
  readonly newId: () => string;
  readonly slot?: string;
  /**
   * A save made with other content: `discard` it (production) or `adapt` it to the current
   * content with a console warning (development, where every content edit changes the hash).
   */
  readonly onContentMismatch?: 'discard' | 'adapt';
  /** Defaults to the core engine; the app may add debug commands only (ADR-0012). */
  readonly engine?: Engine;
  readonly onError?: (error: unknown) => void;
}

export interface Session {
  readonly store: GameStore;
  /** Resolves once everything dispatched so far is persisted. */
  readonly flush: () => Promise<void>;
}

/**
 * Restores the saved game (or starts a new one) and persists after every command:
 * first the snapshot, then the step's events append-only per log.
 */
export async function openSession({
  adapter,
  content,
  newSeed,
  newId,
  slot = 'main',
  onContentMismatch = 'discard',
  engine,
  onError = (error) => console.error('Persisting the game failed', error),
}: SessionOptions): Promise<Session> {
  const saved = await adapter.loadSnapshot(slot);
  const restored = saved === null ? null : parseSave(saved, content);
  let state: GameState | null = restored?.ok ? restored.state : null;
  if (restored?.ok === false) {
    if (restored.reason === 'content_version' && onContentMismatch === 'adapt') {
      console.warn(
        `Save was made with content ${restored.state.meta.contentVersion}, now ${content.version}; adapted (development only).`,
      );
      state = adaptSaveToContent(restored.state, content);
    } else {
      console.warn(`Discarding save (${restored.reason}); starting a new game.`);
    }
  }
  state ??= createInitialState({ seed: newSeed(), sessionId: newId(), content });

  // The snapshot is written before the events, so its current log may be ahead of the archive.
  await adapter.appendEvents(logIdOf(state, state.log.attemptId), state.log.events);

  const store = createGameStore({ state, content, ...(engine ? { engine } : {}) });
  /** Events not yet in the archive, oldest first. Survives failed writes and is retried. */
  const backlog: GameEvent[] = [];
  let pending = Promise.resolve();
  store.subscribe((events) => {
    backlog.push(...events);
    pending = pending
      .then(() => persist(adapter, slot, store.getSnapshot(), backlog))
      .catch(onError);
  });

  return { store, flush: () => pending };
}

/**
 * Writes the latest snapshot, then drains the backlog log by log. If the snapshot fails,
 * no events are written: the archive must never run ahead of the snapshot, or a reload
 * would reuse `seq` numbers that are already archived.
 */
async function persist(
  adapter: PersistenceAdapter,
  slot: string,
  state: GameState,
  backlog: GameEvent[],
): Promise<void> {
  await adapter.saveSnapshot(slot, serializeSave(state));
  while (backlog.length > 0) {
    const first = backlog[0];
    if (first === undefined) break;
    const end = backlog.findIndex((event) => event.attemptId !== first.attemptId);
    const batch = backlog.slice(0, end === -1 ? backlog.length : end);
    await adapter.appendEvents(logIdOf(state, first.attemptId), batch);
    backlog.splice(0, batch.length);
  }
}
