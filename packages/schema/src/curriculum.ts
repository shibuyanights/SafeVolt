/** Curriculum content (CURRICULUM_MAPPING.md §1, §2, §6). */
import { z } from 'zod';
import { Source, Text, Validation } from './common.ts';

export const ObjectiveId = z
  .string()
  .regex(/^LZ-\d{2}$/, 'erwartet LZ-<zwei Ziffern>, z. B. LZ-01');
export const CompetencyId = z.string().regex(/^K\d{1,2}$/, 'erwartet K<Zahl>, z. B. K7');
export const MisconceptionId = z
  .string()
  .regex(/^MC-[A-Z]+(-[A-Z]+)*$/, 'erwartet MC-<GROSSBUCHSTABEN>, z. B. MC-PUT-BACK');

/**
 * How far the game can show an objective (CURRICULUM_MAPPING.md §4):
 * `assessed` via competencies, `partial` (some aspects only), `not_assessable` in the game.
 */
export const Assessment = z.enum(['assessed', 'partial', 'not_assessable']);

export const ObjectivesFile = z.strictObject({
  source: Source,
  validation: Validation,
  objectives: z
    .array(
      z.strictObject({
        id: ObjectiveId,
        /** In our own words (no verbatim textbook text). */
        text: Text,
        pages: Text,
        level: Text,
        assessment: Assessment,
        /** Required for `partial` and `not_assessable`. */
        note: Text.exactOptional(),
      }),
    )
    .min(1),
});

export const CompetenciesFile = z.strictObject({
  source: Source,
  validation: Validation,
  competencies: z
    .array(
      z.strictObject({
        id: CompetencyId,
        text: Text,
        objectives: z.array(ObjectiveId).min(1),
        /** e.g. which of the 5 + 5 rules. */
        detail: Text.exactOptional(),
      }),
    )
    .min(1),
});

export const MisconceptionsFile = z.strictObject({
  source: Source,
  validation: Validation,
  misconceptions: z
    .array(z.strictObject({ id: MisconceptionId, text: Text, indicator: Text }))
    .min(1),
});

export type ObjectivesFile = z.infer<typeof ObjectivesFile>;
export type CompetenciesFile = z.infer<typeof CompetenciesFile>;
export type MisconceptionsFile = z.infer<typeof MisconceptionsFile>;
