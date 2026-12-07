import { z } from 'zod';
import { Text } from './common.ts';

/** `content/texts/de.yaml` – UI texts (game texts never live in code). */
export const Texts = z.strictObject({
  verbs: z.strictObject({ inspect: Text, operate: Text, fix: Text, tag: Text }),
  ui: z.strictObject({
    verbs_hint: Text,
    inspect_hint: Text,
    inspect_nothing: Text,
    journal_title: Text,
    journal_findings: Text,
    journal_empty: Text,
    journal_hint: Text,
    webgl_unavailable: Text,
  }),
});
export type Texts = z.infer<typeof Texts>;
