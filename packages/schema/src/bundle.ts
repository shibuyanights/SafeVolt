/**
 * The compiled content bundle (`content:build`, ADR-0004): validated, references resolved,
 * split into what the core needs and what the views need. Plain JSON.
 */
import type { Condition, Content } from '@safevolt/core';
import type { CompetenciesFile, MisconceptionsFile, ObjectivesFile } from './curriculum.ts';
import type { CatalogFile, PaletteFile } from './models.ts';
import type { Texts } from './texts.ts';
import type { RoomMap } from './tiled.ts';

export type PixelRect = readonly [x: number, y: number, width: number, height: number];

/** Appearance rule, evaluated in the knowledge context with `{ref}` bound. */
export interface AppearanceRule {
  /** Model parts this state shows / hides (by name). */
  readonly show: readonly string[];
  readonly hide: readonly string[];
  readonly when: Condition;
  /** For debugging and tests: the flag name, or `rule<n>`. */
  readonly name: string;
}

export interface PointView {
  readonly id: string;
  readonly label: string;
  readonly areas: readonly PixelRect[];
  /** `overlay` is a file name in assets/inspect/. */
  readonly states: Readonly<Record<string, { readonly text: string; readonly overlay?: string }>>;
}

export interface ObjectView {
  readonly id: string;
  readonly name: string;
  readonly world: { readonly model: string; readonly states: readonly AppearanceRule[] };
  readonly inspect?: {
    /** File name in assets/inspect/. */
    readonly image: string;
    readonly area: PixelRect;
    readonly points: readonly PointView[];
  };
  /** Labels for `operate` actions. */
  readonly actionLabels: Readonly<Record<string, string>>;
}

export interface RoomBundle {
  readonly name: string;
  readonly map: RoomMap;
}

export interface ContentBundle {
  /** Content hash; the `contentVersion` of saves and attempts. */
  readonly version: string;
  /** What the core needs (`Content`), with `version` set to the hash. */
  readonly core: Content;
  readonly objectViews: Readonly<Record<string, ObjectView>>;
  readonly rooms: Readonly<Record<string, RoomBundle>>;
  readonly texts: Texts;
  readonly curriculum: {
    readonly objectives: ObjectivesFile['objectives'];
    readonly competencies: CompetenciesFile['competencies'];
    readonly misconceptions: MisconceptionsFile['misconceptions'];
  };
  /** All image files (assets/inspect/) the bundle refers to. */
  readonly images: readonly string[];
  /** Named colours of the 3D world (assets/models/palette.yaml). */
  readonly palette: PaletteFile['colors'];
  /** 3D models (assets/models/catalog.yaml); glTF files are below assets/models/. */
  readonly catalog: CatalogFile;
}
