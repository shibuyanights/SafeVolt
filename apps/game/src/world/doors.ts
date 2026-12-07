/**
 * Doors in the world: which door the feet touch, and asking the core to change rooms.
 * Pure apart from the store it is given (no Three.js, no DOM).
 */
import type { GameStore } from '@safevolt/core';
import type { Door } from '@safevolt/schema/tiled';
import type { Box } from './movement';

/** The first door whose rectangle overlaps the box (touching edges do not count). */
export function touchedDoor(box: Box, doors: readonly Door[]): Door | null {
  return (
    doors.find(
      (d) =>
        box.left < d.x + d.width && box.right > d.x && box.top < d.y + d.height && box.bottom > d.y,
    ) ?? null
  );
}

export type RoomChange =
  | { readonly accepted: true; readonly room: string; readonly spawn: string }
  | { readonly accepted: false };

/**
 * Asks the core to enter the door's room. The core decides: if the room did not change,
 * the request was rejected and the view returns the player to the last safe position.
 * The spawn in the new room is the door's `spawn`, else the ID of the room left.
 */
export function requestRoomChange(
  store: Pick<GameStore, 'dispatch' | 'getSnapshot'>,
  door: Door,
): RoomChange {
  const from = store.getSnapshot().player.room;
  store.dispatch({ type: 'enter_room', room: door.to });
  const room = store.getSnapshot().player.room;
  if (room === from) return { accepted: false };
  return { accepted: true, room, spawn: door.spawn ?? from };
}
