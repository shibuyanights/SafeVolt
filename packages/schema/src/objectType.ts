import { z } from 'zod';
import { FileName, Id, RectTuple, Source, Text, Validation } from './common.ts';
import { Condition, Effect } from './condition.ts';

const Frame = z.int().nonnegative();

const PointState = z.strictObject({
  /** Neutral observation shown after checking (no right/wrong). */
  text: Text,
  overlay: FileName.exactOptional(),
  /** Finding added on observation; may use `{ref}`. */
  finding: z.string().min(1).exactOptional(),
});

const Point = z.strictObject({
  id: Id,
  label: Text,
  /** Generous hit areas in illustration pixels. */
  areas: z.array(RectTuple).min(1),
  states: z.record(Id, PointState),
});

/** Appearance rule: `flag` is short for `{ fact: "{ref}.<flag>", eq: true }`. */
const AppearanceRule = z.union([
  z.strictObject({ flag: Id, frame: Frame }),
  z.strictObject({ when: Condition, frame: Frame, name: Id.exactOptional() }),
]);

const Verb = z.union([
  z.strictObject({
    verb: z.literal('operate'),
    action: Id,
    label: Text,
    when: Condition.exactOptional(),
    effects: z.array(Effect).exactOptional(),
  }),
  z.strictObject({
    verb: z.enum(['fix', 'tag']),
    when: Condition.exactOptional(),
    effects: z.array(Effect).exactOptional(),
  }),
]);

/** `content/objects/<id>.yaml` – a world object type (WP-04, ADR-0013). */
export const ObjectType = z.strictObject({
  id: Id,
  source: Source,
  validation: Validation,
  name: Text,
  world: z.strictObject({ frame: Frame, states: z.array(AppearanceRule).exactOptional() }),
  inspect: z
    .strictObject({
      image: FileName,
      /** The object's area in the illustration; check points must cover most of it. */
      area: RectTuple,
      points: z.array(Point).min(1),
    })
    .exactOptional(),
  /** Hidden truth: variant -> state per check point. */
  variants: z.record(Id, z.record(Id, Id)).exactOptional(),
  default_variant: Id.exactOptional(),
  verbs: z.array(Verb).exactOptional(),
});
export type ObjectType = z.infer<typeof ObjectType>;
