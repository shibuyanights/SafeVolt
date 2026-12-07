import type { Content, GameEvent } from '@safevolt/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocalStorageAdapter } from './persistence/LocalStorageAdapter';
import { MemoryStorage } from './persistence/memoryStorage.test-helper';
import { openSession } from './session';

const content: Content = {
  version: 'test-1',
  rooms: [{ id: 'room.start', start: true }, { id: 'room.a' }, { id: 'room.b' }],
  objectTypes: {},
  objects: {},
  npcs: [],
};
const SESSION = '0b6c3f6e-1d2a-4c55-9e1f-5a7b8c9d0e1f';
const ATTEMPT_A = '1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b';
const ATTEMPT_B = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';

function open(storage: MemoryStorage, ids: string[] = [SESSION]) {
  return openSession({
    adapter: new LocalStorageAdapter(storage),
    content,
    newSeed: () => 7,
    newId: () => ids.shift() ?? 'no-more-ids',
  });
}

const seqs = (events: readonly GameEvent[]) => events.map((event) => event.seq);
const gapFree = (events: readonly GameEvent[]) => events.map((_, index) => index);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('openSession', () => {
  it('starts a new game when nothing is saved', async () => {
    const { store } = await open(new MemoryStorage());
    expect(store.getSnapshot().meta.sessionId).toBe(SESSION);
    expect(store.getSnapshot().rng).toEqual({ seed: 7, cursor: 0 });
  });

  it('restores the state after a reload', async () => {
    const storage = new MemoryStorage();
    const first = await open(storage);
    first.store.dispatch({ type: 'enter_room', room: 'room.b' });
    await first.flush();

    const second = await open(storage, ['must-not-be-used']);
    expect(second.store.getSnapshot()).toEqual(first.store.getSnapshot());
  });

  it('keeps the complete logs of two attempts readable', async () => {
    const storage = new MemoryStorage();
    const adapter = new LocalStorageAdapter(storage);
    const { store, flush } = await open(storage);
    const all: GameEvent[] = [];
    const dispatch = (command: Parameters<typeof store.dispatch>[0]) => {
      all.push(...store.dispatch(command));
    };

    dispatch({ type: 'enter_room', room: 'room.a' });
    dispatch({ type: 'start_attempt', attemptId: ATTEMPT_A, missionId: 'mission.m01', seed: 1 });
    dispatch({ type: 'enter_room', room: 'room.b' });
    dispatch({ type: 'enter_room', room: 'room.nowhere' });
    dispatch({ type: 'start_attempt', attemptId: ATTEMPT_B, missionId: 'mission.m01', seed: 2 });
    dispatch({ type: 'enter_room', room: 'room.a' });
    await flush();

    const session = await adapter.readEvents(SESSION);
    const attemptA = await adapter.readEvents(ATTEMPT_A);
    const attemptB = await adapter.readEvents(ATTEMPT_B);

    expect(session).toEqual(all.filter((event) => event.attemptId === null));
    expect(attemptA).toEqual(all.filter((event) => event.attemptId === ATTEMPT_A));
    expect(attemptB).toEqual(all.filter((event) => event.attemptId === ATTEMPT_B));
    expect(attemptA.map((event) => event.type)).toEqual([
      'attempt.started',
      'player.room_entered',
      'command.rejected',
    ]);
    for (const log of [session, attemptA, attemptB]) expect(seqs(log)).toEqual(gapFree(log));

    // The snapshot only carries the current attempt's log; earlier ones live in the archive.
    expect(store.getSnapshot().log.attemptId).toBe(ATTEMPT_B);
  });

  it('fills the archive from the snapshot if events were not written before a crash', async () => {
    const storage = new MemoryStorage();
    const first = await open(storage);
    first.store.dispatch({ type: 'enter_room', room: 'room.a' });
    first.store.dispatch({ type: 'enter_room', room: 'room.b' });
    await first.flush();
    storage.entries.set(
      `safevolt:events:${SESSION}`,
      JSON.stringify(first.store.getSnapshot().log.events.slice(0, 1)),
    );

    await open(storage);
    const archive = await new LocalStorageAdapter(storage).readEvents(SESSION);
    expect(archive).toEqual(first.store.getSnapshot().log.events);
  });

  it.each([
    ['corrupt', 'not json'],
    [
      'another content version',
      JSON.stringify({ format: 'safevolt-save', saveVersion: 1, contentVersion: 'old', state: {} }),
    ],
  ])('starts over when the save is %s', async (_label, text) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const storage = new MemoryStorage();
    storage.setItem('safevolt:save:main', text);
    const { store } = await open(storage);
    expect(store.getSnapshot().meta.sessionId).toBe(SESSION);
    expect(store.getSnapshot().clock.tick).toBe(0);
    expect(console.warn).toHaveBeenCalledOnce();
  });

  it('reports persistence errors without breaking later writes', async () => {
    const storage = new MemoryStorage();
    const onError = vi.fn();
    const adapter = new LocalStorageAdapter(storage);
    const { store, flush } = await openSession({
      adapter,
      content,
      newSeed: () => 7,
      newId: () => SESSION,
      onError,
    });
    const setItem = vi.spyOn(storage, 'setItem').mockImplementationOnce(() => {
      throw new Error('QuotaExceededError');
    });
    store.dispatch({ type: 'enter_room', room: 'room.a' });
    store.dispatch({ type: 'enter_room', room: 'room.b' });
    await flush();
    expect(onError).toHaveBeenCalledOnce();
    expect(setItem).toHaveBeenCalled();
    expect(await adapter.loadSnapshot('main')).toContain('room.b');
  });

  describe('a save from other content (contentVersion changed)', () => {
    async function savedWithOldContent() {
      const storage = new MemoryStorage();
      const first = await open(storage);
      first.store.dispatch({ type: 'enter_room', room: 'room.a' });
      await first.flush();
      return storage;
    }
    const newerContent: Content = { ...content, version: 'test-2' };
    const reopen = (storage: MemoryStorage, onContentMismatch?: 'discard' | 'adapt') =>
      openSession({
        adapter: new LocalStorageAdapter(storage),
        content: newerContent,
        newSeed: () => 7,
        newId: () => '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
        ...(onContentMismatch ? { onContentMismatch } : {}),
      });

    it('production (default): discards it and starts a new game', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { store } = await reopen(await savedWithOldContent());
      expect(store.getSnapshot().meta.sessionId).toBe('9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d');
      expect(store.getSnapshot().clock.tick).toBe(0);
      expect(warn.mock.calls[0]?.[0]).toMatch(/Discarding save \(content_version\)/);
    });

    it('development: keeps it, adapted to the new content, with a warning', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { store } = await reopen(await savedWithOldContent(), 'adapt');
      expect(store.getSnapshot().meta).toMatchObject({
        sessionId: SESSION,
        contentVersion: 'test-2',
      });
      expect(store.getSnapshot().player.room).toBe('room.a');
      expect(store.getSnapshot().clock.tick).toBe(1);
      expect(warn).toHaveBeenCalledOnce();
      expect(warn.mock.calls[0]?.[0]).toMatch(/adapted \(development only\)/);
    });

    it('development: still discards a broken save', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const storage = new MemoryStorage();
      storage.setItem('safevolt:save:main', 'not json');
      const { store } = await reopen(storage, 'adapt');
      expect(store.getSnapshot().clock.tick).toBe(0);
    });
  });
});
