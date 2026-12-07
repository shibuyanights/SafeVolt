import objectsUrl from '@assets/sprites/placeholder/objects.png';
import playerUrl from '@assets/sprites/placeholder/player.png';
import tilesUrl from '@assets/sprites/placeholder/tiles.png';
import type { WorldConfig } from './world/config';

/**
 * View settings of the world (art direction, feel) – not content. Rooms, maps and object
 * types come from the content bundle (content/, assets/maps/).
 */
export const worldConfig: WorldConfig = {
  textures: { tiles: tilesUrl, objects: objectsUrl, player: playerUrl },
  tilesetName: 'placeholder',
  dayPhaseTints: { morning: 0xfff4e8, noon: 0xffffff, evening: 0xf2c9a6 },
  playerSpeed: 72,
  minView: { width: 320, height: 180 },
};
