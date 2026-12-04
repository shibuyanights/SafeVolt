import type { GameEvent } from '@safevolt/core';
import { describe, expect, it } from 'vitest';
import { LocalStorageAdapter } from './LocalStorageAdapter';
import { MemoryStorage } from './memoryStorage.test-helper';

const LOG = '1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b';

const event = (seq: number, type = 'x.happened'): GameEvent => ({
  id: `${LOG}:${seq}`,
  attemptId: LOG,
  seq,
  tick: seq + 1,
  type,
  data: {},
});

describe('LocalStorageAdapter', () => {
  it('saves and loads snapshots per slot', async () => {
    const adapter = new LocalStorageAdapter(new MemoryStorage());
    expect(await adapter.loadSnapshot('main')).toBeNull();
    await adapter.saveSnapshot('main', '{"a":1}');
    expect(await adapter.loadSnapshot('main')).toBe('{"a":1}');
    expect(await adapter.loadSnapshot('other')).toBeNull();
  });

  it('appends events and reads them back', async () => {
    const adapter = new LocalStorageAdapter(new MemoryStorage());
    await adapter.appendEvents(LOG, [event(0), event(1)]);
    await adapter.appendEvents(LOG, [event(2)]);
    expect(await adapter.readEvents(LOG)).toEqual([event(0), event(1), event(2)]);
    expect(await adapter.readEvents('unknown')).toEqual([]);
  });

  it('is idempotent for events already stored', async () => {
    const adapter = new LocalStorageAdapter(new MemoryStorage());
    await adapter.appendEvents(LOG, [event(0), event(1)]);
    await adapter.appendEvents(LOG, [event(0), event(1), event(2)]);
    expect((await adapter.readEvents(LOG)).map((e) => e.seq)).toEqual([0, 1, 2]);
  });

  it('rejects gaps', async () => {
    const adapter = new LocalStorageAdapter(new MemoryStorage());
    await adapter.appendEvents(LOG, [event(0)]);
    await expect(adapter.appendEvents(LOG, [event(2)])).rejects.toThrow(/expected seq 1/);
    expect(await adapter.readEvents(LOG)).toEqual([event(0)]);
  });

  it('rejects a different event under an existing seq', async () => {
    const adapter = new LocalStorageAdapter(new MemoryStorage());
    await adapter.appendEvents(LOG, [event(0)]);
    await expect(adapter.appendEvents(LOG, [event(0, 'y.other')])).rejects.toThrow(/conflicting/);
  });

  it('reports corrupt logs', async () => {
    const storage = new MemoryStorage();
    storage.setItem(`safevolt:events:${LOG}`, '{"not":"a list"}');
    await expect(new LocalStorageAdapter(storage).readEvents(LOG)).rejects.toThrow(/corrupt/);
  });
});
