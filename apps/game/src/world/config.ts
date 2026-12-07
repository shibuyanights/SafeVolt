import type { ObjectView, RoomBundle } from '@safevolt/schema';
import type { DayPhaseLights } from './appearance';

/** Named colours of the world (0xRRGGBB). Signal colours only for safety (ADR-0016). */
export interface Palette {
  readonly background: number;
  readonly floor: number;
  readonly floorAlt: number;
  readonly floorLine: number;
  readonly wallFace: number;
  readonly wallCap: number;
  readonly door: number;
  readonly threshold: number;
  readonly floorMark: number;
  readonly block: number;
  readonly decor: number;
  readonly player: number;
  readonly playerFace: number;
  readonly focus: number;
  readonly sky: number;
  readonly ground: number;
}

/** View settings of the world (art direction, feel) – not content. */
export interface WorldConfig {
  readonly palette: Palette;
  readonly dayPhaseLights: DayPhaseLights;
  /** Map pixels per second. */
  readonly playerSpeed: number;
  /** Camera pitch above the floor in degrees; the camera is never turned (ADR-0015). */
  readonly cameraPitch: number;
  /** Heights and thickness in tiles (1 tile = 1 world unit). */
  readonly walls: {
    readonly height: number;
    readonly cutHeight: number;
    readonly thickness: number;
    readonly doorHeight: number;
  };
  /** Room change fade, each direction. */
  readonly fadeMs: number;
  /** Smallest game area of the DOM overlay (its pixel scale, until WP-23). */
  readonly minView: { readonly width: number; readonly height: number };
}

/** Everything the world view needs: settings plus rooms and object types from the bundle. */
export interface World extends WorldConfig {
  readonly rooms: Readonly<Record<string, RoomBundle>>;
  readonly objectTypes: Readonly<Record<string, ObjectView>>;
}
