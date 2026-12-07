import { z } from 'zod';
import { Id, Text } from './common.ts';

/**
 * `assets/models/palette.yaml` – the one colour source of the 3D world (ADR-0016).
 * Signal colours (`signal: true`) may only be used by safety-relevant parts or models.
 */
export const PaletteColor = z.strictObject({
  hex: z.string().regex(/^#[0-9a-f]{6}$/, 'erwartet #rrggbb in Kleinbuchstaben'),
  signal: z.boolean().exactOptional(),
});
export type PaletteColor = z.infer<typeof PaletteColor>;

export const PaletteFile = z.strictObject({ colors: z.record(Id, PaletteColor) });
export type PaletteFile = z.infer<typeof PaletteFile>;

const Vec3 = z.tuple([z.number(), z.number(), z.number()]);

const primitiveBase = {
  /** Name for state rules (`show`/`hide`); several parts may share one (e.g. `rung`). */
  name: Id,
  /** Centre of the primitive, in tiles (1 tile = 1 world unit); y is up. */
  position: Vec3.exactOptional(),
  /** Euler angles in degrees (x, y, z). */
  rotation: Vec3.exactOptional(),
  /** Palette colour name. */
  color: Id,
  /** Required to use a signal colour (ADR-0016). */
  safety_relevant: z.boolean().exactOptional(),
};

export const BoxPart = z.strictObject({
  ...primitiveBase,
  shape: z.literal('box'),
  size: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
});

export const CylinderPart = z.strictObject({
  ...primitiveBase,
  shape: z.literal('cylinder'),
  radius: z.number().positive(),
  height: z.number().positive(),
});

export interface GroupPart {
  readonly name: string;
  readonly shape: 'group';
  readonly position?: readonly [number, number, number];
  readonly rotation?: readonly [number, number, number];
  readonly safety_relevant?: boolean;
  /** Only one group level is allowed; `content:check` reports deeper nesting (E_PARTS). */
  readonly parts: readonly Part[];
}
export type Part = z.infer<typeof BoxPart> | z.infer<typeof CylinderPart> | GroupPart;

export const Part: z.ZodType<Part> = z.lazy(() =>
  z.discriminatedUnion('shape', [
    BoxPart,
    CylinderPart,
    z.strictObject({
      name: Id,
      shape: z.literal('group'),
      position: Vec3.exactOptional(),
      rotation: Vec3.exactOptional(),
      safety_relevant: z.boolean().exactOptional(),
      parts: z.array(Part).min(1),
    }),
  ]),
);

/** A model file from outside (CC0 only, checked per model). */
export const GltfModel = z.strictObject({
  kind: z.literal('gltf'),
  /** Path below `assets/models/`, e.g. `kenney/desk.glb`. */
  file: z.string().regex(/^[\w/.-]+\.glb$/, 'erwartet einen Pfad wie kenney/desk.glb'),
  author: Text,
  /** Model page where the licence was checked. */
  source: z.url(),
  /** SPDX identifier; only `CC0-1.0` passes `content:check` (E_MODEL_LICENSE). */
  license: Text,
  /** Date of the licence check, `YYYY-MM-DD`. */
  checked: z.iso.date(),
  /** Model units → tiles. */
  scale: z.number().positive(),
  /** Every material of the file → palette colour name. */
  materials: z.record(z.string(), Id),
  /** Animations kept in the file; any other is an error (`pnpm models:prepare` removes them). */
  animations: z.array(z.string()).exactOptional(),
  safety_relevant: z.boolean().exactOptional(),
});

/** An own prop from a few primitives (ADR-0016). */
export const PartsModel = z.strictObject({
  kind: z.literal('parts'),
  parts: z.array(Part).min(1),
});

export const ModelEntry = z.discriminatedUnion('kind', [GltfModel, PartsModel]);
export type ModelEntry = z.infer<typeof ModelEntry>;

/** `assets/models/catalog.yaml`. */
export const CatalogFile = z.strictObject({
  /** Height of the player figure in tiles (also used by the rule «tall furniture»). */
  figure_height: z.number().positive(),
  /** Height of door fittings (handle, padlock) on full-height doors, in tiles. */
  handle_height: z.number().positive(),
  models: z.record(Id, ModelEntry),
});
export type CatalogFile = z.infer<typeof CatalogFile>;

/** Most primitives a `parts` model may have; more → make it a glTF model. */
export const MAX_PARTS = 40;
