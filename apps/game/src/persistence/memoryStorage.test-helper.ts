import type { KeyValueStorage } from './LocalStorageAdapter';

/** In-memory stand-in for `window.localStorage` in tests. */
export class MemoryStorage implements KeyValueStorage {
  readonly entries = new Map<string, string>();

  getItem(key: string): string | null {
    return this.entries.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.entries.set(key, value);
  }
}
