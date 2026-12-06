import type { Content } from '@safevolt/core';
import type { ObjectView } from '../content/objectTypes';
import type { DayPhaseTints } from './appearance';
import { parseRoomMap, type RoomMap } from './tiled';

/** Everything the world view needs, as data. */
export interface WorldSource {
  /** Tiled JSON maps, one per room (the map property `room` names it). */
  readonly maps: readonly unknown[];
  readonly textures: { readonly tiles: string; readonly objects: string; readonly player: string };
  /** Name of the embedded tileset in the Tiled maps. */
  readonly tilesetName: string;
  /** Object types from content/objects/*.yaml (view part). */
  readonly objectTypes: Readonly<Record<string, ObjectView>>;
  readonly dayPhaseTints: DayPhaseTints;
  /** Pixels per second. */
  readonly playerSpeed: number;
  /** Smallest visible game area; integer zoom is chosen so at least this much is visible. */
  readonly minView: { readonly width: number; readonly height: number };
}

export interface WorldRoom {
  readonly map: RoomMap;
  /** The raw Tiled JSON, for Phaser's tilemap loader. */
  readonly tiled: unknown;
}

export interface World extends Omit<WorldSource, 'maps'> {
  readonly rooms: Readonly<Record<string, WorldRoom>>;
}

export function buildWorld(source: WorldSource): World {
  const rooms: Record<string, WorldRoom> = {};
  source.maps.forEach((tiled, index) => {
    const map = parseRoomMap(tiled, `map #${index}`);
    if (rooms[map.room]) throw new Error(`Two maps for ${map.room}`);
    rooms[map.room] = { map, tiled };
  });
  return {
    textures: source.textures,
    tilesetName: source.tilesetName,
    objectTypes: source.objectTypes,
    dayPhaseTints: source.dayPhaseTints,
    playerSpeed: source.playerSpeed,
    minView: source.minView,
    rooms,
  };
}

/**
 * Cross-checks maps against content and object types. Problems as messages; empty = fine.
 * The full map validator follows with the content pipeline (WP-06).
 */
export function checkWorld(world: World, content: Content): string[] {
  const problems: string[] = [];
  const roomIds = new Set(content.rooms.map((room) => room.id));
  for (const id of roomIds) if (!world.rooms[id]) problems.push(`${id}: no map`);
  for (const [id, { map }] of Object.entries(world.rooms)) {
    if (!roomIds.has(id)) problems.push(`${id}: map for a room not in content`);
    for (const door of map.doors) {
      const target = world.rooms[door.to];
      if (!target) {
        problems.push(`${id}: door to unknown room ${door.to}`);
        continue;
      }
      const spawn = door.spawn ?? id;
      if (!target.map.spawns[spawn]) problems.push(`${id}: ${door.to} has no spawn "${spawn}"`);
    }
    for (const entity of map.entities) {
      if (!world.objectTypes[entity.type] || !content.objectTypes[entity.type]) {
        problems.push(`${id}: ${entity.ref} has unknown object type ${entity.type}`);
      }
    }
  }
  return problems;
}
