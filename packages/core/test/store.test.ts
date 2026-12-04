import { describe, expect, it, vi } from 'vitest';
import { createGameStore } from '../src';
import { content, initialState } from './helpers';

describe('createGameStore', () => {
  it('dispatches, updates the snapshot and notifies with the step events', () => {
    const store = createGameStore({ state: initialState(), content });
    const listener = vi.fn();
    store.subscribe(listener);

    const events = store.dispatch({ type: 'enter_room', room: 'room.a' });

    expect(store.getSnapshot().player.room).toBe('room.a');
    expect(listener).toHaveBeenCalledExactlyOnceWith(events, store.getSnapshot());
  });

  it('keeps the snapshot reference stable between dispatches (useSyncExternalStore)', () => {
    const store = createGameStore({ state: initialState(), content });
    expect(store.getSnapshot()).toBe(store.getSnapshot());
  });

  it('unsubscribes', () => {
    const store = createGameStore({ state: initialState(), content });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    unsubscribe();
    store.dispatch({ type: 'enter_room', room: 'room.a' });
    expect(listener).not.toHaveBeenCalled();
  });
});
