import { z } from 'zod';
import { FileName, Id, RectTuple, Source, Text, Validation } from './common.ts';
import { Condition, Effect } from './condition.ts';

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

/** Named model parts a state shows or hides (`assets/models/catalog.yaml`). */
const PartChange = {
  show: z.array(Id).min(1).exactOptional(),
  hide: z.array(Id).min(1).exactOptional(),
};

/**
 * Appearance rule: `flag` is short for `{ fact: "{ref}.<flag>", eq: true }`. Parts named in
 * any rule's `show` are hidden until a matching rule shows them (WP-20).
 */
const AppearanceRule = z.union([
  z.strictObject({ flag: Id, ...PartChange }),
  z.strictObject({ when: Condition, name: Id.exactOptional(), ...PartChange }),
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
  /** Look in the world: a model of the catalogue and its states (WP-20). */
  world: z.strictObject({ model: Id, states: z.array(AppearanceRule).exactOptional() }),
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
