import { z } from 'zod';

/** Lowercase ID segment: `ladder`, `rungs`, `cracked_rung`. */
export const Id = z
  .string()
  .regex(/^[a-z][a-z0-9_]*$/, 'erwartet Kleinbuchstaben, Ziffern und _ (z. B. cracked_rung)');
/** Non-empty display or content text (style rules: content-tools). */
export const Text = z.string().min(1);
export const Validation = z.enum(['draft', 'reviewed', 'approved']);
/** Where a domain statement comes from, e.g. "Lehrmittel 2019, S. 1.9". */
export const Source = z.string().min(1);
/** `[x, y, width, height]` in pixels. */
export const RectTuple = z.tuple([
  z.int().nonnegative(),
  z.int().nonnegative(),
  z.int().positive(),
  z.int().positive(),
]);
/** A file name inside an asset folder (no path). */
export const FileName = z
  .string()
  .regex(/^[\w.-]+\.(png|json)$/, 'erwartet einen Dateinamen wie ladder.png');

export const Scalar = z.union([z.string(), z.number(), z.boolean(), z.null()]);
export const ScalarOrList = z.union([Scalar, z.array(Scalar)]);
