import corridorMap from '@assets/maps/corridor.json';
import officeMap from '@assets/maps/office.json';
import storageMap from '@assets/maps/storage.json';
import objectsUrl from '@assets/sprites/placeholder/objects.png';
import playerUrl from '@assets/sprites/placeholder/player.png';
import tilesUrl from '@assets/sprites/placeholder/tiles.png';
import type { Content } from '@safevolt/core';
import type { WorldSource } from './world/config';

/**
 * Placeholder content until the content pipeline compiles `content/` to JSON.
 * TODO(WP-06): load the compiled content (rooms, object types) instead.
 */
export const devContent: Content = {
  version: '0.1.0-dev',
  rooms: [{ id: 'room.office', start: true }, { id: 'room.corridor' }, { id: 'room.storage' }],
};

export const devWorldSource: WorldSource = {
  maps: [officeMap, corridorMap, storageMap],
  textures: { tiles: tilesUrl, objects: objectsUrl, player: playerUrl },
  tilesetName: 'placeholder',
  objectTypes: {
    door: { texture: 'objects', defaultFrame: 0, states: [{ flag: 'locked', frame: 1 }] },
  },
  dayPhaseTints: { morning: 0xfff4e8, noon: 0xffffff, evening: 0xf2c9a6 },
  playerSpeed: 72,
  minView: { width: 320, height: 180 },
};
