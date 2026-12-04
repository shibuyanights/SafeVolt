import type { GameEvent } from '@safevolt/core';
import type { PersistenceAdapter } from './PersistenceAdapter';

/** The part of the Web Storage API the adapter uses (injectable for tests). */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

export class LocalStorageAdapter implements PersistenceAdapter {
  constructor(
    private readonly storage: KeyValueStorage,
    private readonly prefix = 'safevolt',
  ) {}

  loadSnapshot(slot: string): Promise<string | null> {
    return attempt(() => this.storage.getItem(this.saveKey(slot)));
  }

  saveSnapshot(slot: string, snapshot: string): Promise<void> {
    return attempt(() => this.storage.setItem(this.saveKey(slot), snapshot));
  }

  appendEvents(logId: string, events: readonly GameEvent[]): Promise<void> {
    return attempt(() => {
      if (events.length === 0) return;
      const stored = this.read(logId);
      const fresh: GameEvent[] = [];
      for (const event of events) {
        const existing = stored[event.seq];
        if (existing !== undefined) {
          if (existing.id !== event.id || existing.type !== event.type) {
            throw new Error(`Event log ${logId}: conflicting event at seq ${event.seq}`);
          }
          continue;
        }
        const expected = stored.length + fresh.length;
        if (event.seq !== expected) {
          throw new Error(`Event log ${logId}: expected seq ${expected}, got ${event.seq}`);
        }
        fresh.push(event);
      }
      if (fresh.length > 0) {
        this.storage.setItem(this.eventsKey(logId), JSON.stringify([...stored, ...fresh]));
      }
    });
  }

  readEvents(logId: string): Promise<readonly GameEvent[]> {
    return attempt(() => this.read(logId));
  }

  private read(logId: string): GameEvent[] {
    const text = this.storage.getItem(this.eventsKey(logId));
    if (text === null) return [];
    const parsed: unknown = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error(`Event log ${logId} is corrupt`);
    return parsed as GameEvent[];
  }

  private saveKey(slot: string): string {
    return `${this.prefix}:save:${slot}`;
  }

  private eventsKey(logId: string): string {
    return `${this.prefix}:events:${logId}`;
  }
}

/** Runs synchronous storage access as a promise; exceptions become rejections. */
function attempt<T>(work: () => T): Promise<T> {
  return new Promise((resolve) => resolve(work()));
}
