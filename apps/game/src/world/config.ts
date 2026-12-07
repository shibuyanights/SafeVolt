import type { CatalogFile, ObjectView, PaletteFile, RoomBundle } from '@safevolt/schema';
import type { DayPhaseLights } from './appearance';

/** Colours the room shell and placeholders use, by role (0xRRGGBB once resolved). */
export const PALETTE_ROLES = [
  'background',
  'floor',
  'floorAlt',
  'floorLine',
  'wallFace',
  'wallCap',
  'door',
  'threshold',
  'floorMark',
  'block',
  'player',
  'playerFace',
  'focus',
  'sky',
  'ground',
] as const;
export type PaletteRole = (typeof PALETTE_ROLES)[number];
export type Palette = Readonly<Record<PaletteRole, number>>;

/**
 * Role → colour of `assets/models/palette.yaml` (the one colour source, WP-20). Throws on an
 * unknown name or a signal colour: the room shell is never safety-relevant (ADR-0016).
 */
export function resolvePalette(
  roles: Readonly<Record<PaletteRole, string>>,
  colors: PaletteFile['colors'],
): Palette {
  const resolved = {} as Record<PaletteRole, number>;
  for (const role of PALETTE_ROLES) {
    const name = roles[role];
    const color = colors[name];
    if (!color) throw new Error(`palette role ${role}: unknown colour "${name}"`);
    if (color.signal) throw new Error(`palette role ${role}: "${name}" is a signal colour`);
    resolved[role] = Number.parseInt(color.hex.slice(1), 16);
  }
  return resolved;
}

/** View settings of the world (art direction, feel) – not content. */
export interface WorldConfig {
  /** Palette colour names per role (`assets/models/palette.yaml`). */
  readonly paletteRoles: Readonly<Record<PaletteRole, string>>;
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

/** Everything the world view needs: settings plus rooms, object types and models from the bundle. */
export interface World extends WorldConfig {
  readonly palette: Palette;
  /** All palette colours by name (models use them). */
  readonly colors: PaletteFile['colors'];
  readonly catalog: CatalogFile;
  /** URL of a glTF file of the catalogue (path below assets/models/). */
  readonly modelUrl: (file: string) => string;
  readonly rooms: Readonly<Record<string, RoomBundle>>;
  readonly objectTypes: Readonly<Record<string, ObjectView>>;
}
