import type { GameEvent } from '@safevolt/core';

/**
 * Where saves and event logs go (TECHNICAL_ARCHITECTURE.md §5). The core does not know it.
 * Implementations: `LocalStorageAdapter` (M1–M5), API adapter (M6).
 */
export interface PersistenceAdapter {
  /** The serialised snapshot of a save slot, or `null`. */
  loadSnapshot(slot: string): Promise<string | null>;
  saveSnapshot(slot: string, snapshot: string): Promise<void>;
  /**
   * Appends events to a log (`attemptId`, or `sessionId` before the first attempt).
   * Append-only and separate from the snapshot, so logs of earlier attempts survive
   * `start_attempt` and checkpoint restores. Idempotent for events already stored;
   * rejects gaps in `seq` and conflicting events.
   */
  appendEvents(logId: string, events: readonly GameEvent[]): Promise<void>;
  readEvents(logId: string): Promise<readonly GameEvent[]>;
}
