import corridorMap from '@assets/maps/corridor.json';
import officeMap from '@assets/maps/office.json';
import storageMap from '@assets/maps/storage.json';
import objectsUrl from '@assets/sprites/placeholder/objects.png';
import playerUrl from '@assets/sprites/placeholder/player.png';
import tilesUrl from '@assets/sprites/placeholder/tiles.png';
import type { RoomDef } from '@safevolt/core';
import type { WorldSource } from './world/config';

/**
 * Placeholder until the content pipeline compiles `content/` to JSON.
 * TODO(WP-06): rooms and the world source move to content/ (object types already did).
 */
export const devContentVersion = '0.2.0-dev';

export const devRooms: readonly RoomDef[] = [
  { id: 'room.office', start: true },
  { id: 'room.corridor' },
  { id: 'room.storage' },
];

export const devWorldSource: Omit<WorldSource, 'objectTypes'> = {
  maps: [officeMap, corridorMap, storageMap],
  textures: { tiles: tilesUrl, objects: objectsUrl, player: playerUrl },
  tilesetName: 'placeholder',
  dayPhaseTints: { morning: 0xfff4e8, noon: 0xffffff, evening: 0xf2c9a6 },
  playerSpeed: 72,
  minView: { width: 320, height: 180 },
};
