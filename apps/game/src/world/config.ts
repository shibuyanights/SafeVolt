import type { ObjectView, RoomBundle } from '@safevolt/schema';
import type { DayPhaseTints } from './appearance';

/** View settings of the world. */
export interface WorldConfig {
  readonly textures: { readonly tiles: string; readonly objects: string; readonly player: string };
  /** Name of the embedded tileset in the Tiled maps. */
  readonly tilesetName: string;
  readonly dayPhaseTints: DayPhaseTints;
  /** Pixels per second. */
  readonly playerSpeed: number;
  /** Smallest visible game area; integer zoom is chosen so at least this much is visible. */
  readonly minView: { readonly width: number; readonly height: number };
}

/** Everything the world view needs: settings plus rooms and object types from the bundle. */
export interface World extends WorldConfig {
  readonly rooms: Readonly<Record<string, RoomBundle>>;
  readonly objectTypes: Readonly<Record<string, ObjectView>>;
}
