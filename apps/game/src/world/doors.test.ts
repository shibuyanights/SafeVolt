import type { GameState, GameStore } from '@safevolt/core';
import type { Door } from '@safevolt/schema/tiled';
import { describe, expect, it } from 'vitest';
import { requestRoomChange, touchedDoor } from './doors';

const door = (to: string, spawn: string | null = null): Door => ({
  x: 32,
  y: 0,
  width: 16,
  height: 16,
  to,
  spawn,
  ref: null,
});

describe('touchedDoor', () => {
  it('finds the door the box overlaps; touching edges do not count', () => {
    const d = door('room.b');
    expect(touchedDoor({ left: 40, top: 10, right: 50, bottom: 16 }, [d])).toBe(d);
    expect(touchedDoor({ left: 48, top: 10, right: 58, bottom: 16 }, [d])).toBeNull();
    expect(touchedDoor({ left: 36, top: 16, right: 46, bottom: 22 }, [d])).toBeNull();
  });
});

/** A store stub: `accept` decides whether `enter_room` changes the room. */
function storeIn(room: string, accept: boolean) {
  const state = { player: { room } } as unknown as GameState;
  let current = state;
  const dispatched: unknown[] = [];
  const store: Pick<GameStore, 'dispatch' | 'getSnapshot'> = {
    getSnapshot: () => current,
    dispatch: (command) => {
      dispatched.push(command);
      if (accept && command.type === 'enter_room' && typeof command['room'] === 'string') {
        current = { player: { room: command['room'] } } as unknown as GameState;
      }
      return { state: current, events: [] } as unknown as ReturnType<GameStore['dispatch']>;
    },
  };
  return { store, dispatched };
}

describe('requestRoomChange', () => {
  it('asks the core with enter_room and spawns at the room left behind', () => {
    const { store, dispatched } = storeIn('room.a', true);
    expect(requestRoomChange(store, door('room.b'))).toEqual({
      accepted: true,
      room: 'room.b',
      spawn: 'room.a',
    });
    expect(dispatched).toEqual([{ type: 'enter_room', room: 'room.b' }]);
  });

  it("uses the door's explicit spawn", () => {
    const { store } = storeIn('room.a', true);
    expect(requestRoomChange(store, door('room.b', 'side'))).toMatchObject({ spawn: 'side' });
  });

  it('reports a rejection when the core keeps the player in the room', () => {
    const { store } = storeIn('room.a', false);
    expect(requestRoomChange(store, door('room.b'))).toEqual({ accepted: false });
  });
});
