/** UI texts from `content/texts/de.yaml`. Small hand-written check; WP-06 replaces it. */
import { ContentLoadError } from './objectTypes';

const VERB_KEYS = ['inspect', 'operate', 'fix', 'tag'] as const;
const UI_KEYS = [
  'verbs_hint',
  'inspect_hint',
  'inspect_nothing',
  'journal_title',
  'journal_findings',
  'journal_empty',
  'journal_hint',
] as const;

export interface UiTexts {
  readonly verbs: Readonly<Record<(typeof VERB_KEYS)[number], string>>;
  readonly ui: Readonly<Record<(typeof UI_KEYS)[number], string>>;
}

export function loadTexts(raw: unknown): UiTexts {
  const section = (name: string, keys: readonly string[]) => {
    const value = (raw as Record<string, unknown> | null)?.[name];
    if (typeof value !== 'object' || value === null) {
      throw new ContentLoadError(`content/texts/de.yaml: section ${name} missing`);
    }
    for (const key of keys) {
      if (typeof (value as Record<string, unknown>)[key] !== 'string') {
        throw new ContentLoadError(`content/texts/de.yaml: ${name}.${key} missing`);
      }
    }
    return value;
  };
  return {
    verbs: section('verbs', VERB_KEYS) as UiTexts['verbs'],
    ui: section('ui', UI_KEYS) as UiTexts['ui'],
  };
}
