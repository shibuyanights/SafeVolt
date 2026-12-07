import { Ajv } from 'ajv';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { EDITOR_SCHEMAS, editorSchemas } from '../src';
import { fixtures, repoRoot } from './helpers';

const ajv = new Ajv({ allErrors: true, strict: false });
const generated = editorSchemas();
const validator = (name: string) => ajv.compile(JSON.parse(generated[name] ?? '{}') as object);
const yaml = (file: string): unknown => parse(readFileSync(file, 'utf8'));

describe('editor JSON schemas (criterion 3, checked in VS Code by the client)', () => {
  it('are up to date with the Zod schemas (pnpm content:schemas)', () => {
    for (const [name, text] of Object.entries(generated)) {
      expect(readFileSync(join(repoRoot, 'content/schemas', name), 'utf8'), name).toBe(text);
    }
  });

  it('accept the repository content', () => {
    const files: [string, string][] = [
      ['rooms.schema.json', 'content/rooms.yaml'],
      ['texts.schema.json', 'content/texts/de.yaml'],
      ['objectives.schema.json', 'content/curriculum/objectives.yaml'],
      ['competencies.schema.json', 'content/curriculum/competencies.yaml'],
      ['misconceptions.schema.json', 'content/curriculum/misconceptions.yaml'],
      ['object-type.schema.json', 'content/objects/ladder.yaml'],
      ['object-type.schema.json', 'content/objects/door.yaml'],
      ['object-type.schema.json', 'content/objects/cable_reel.yaml'],
    ];
    for (const [schema, file] of files) {
      const validate = validator(schema);
      expect(
        validate(yaml(join(repoRoot, file))),
        `${file}: ${ajv.errorsText(validate.errors)}`,
      ).toBe(true);
    }
  });

  it.each([
    ['object-type.schema.json', 'E_SCHEMA-unknown-key/content/objects/ladder.yaml'],
    ['competencies.schema.json', 'E_SCHEMA-objective-format/content/curriculum/competencies.yaml'],
  ])('flag the schema errors of the fixtures (%s)', (schema, file) => {
    expect(validator(schema)(yaml(join(fixtures, 'cases', file)))).toBe(false);
  });

  it('are mapped to their YAML files in .vscode/settings.json', () => {
    const settings = JSON.parse(readFileSync(join(repoRoot, '.vscode/settings.json'), 'utf8')) as {
      'yaml.schemas': Record<string, string>;
    };
    const expected = Object.fromEntries(
      Object.entries(EDITOR_SCHEMAS).map(([name, { files }]) => [
        `./content/schemas/${name}`,
        files,
      ]),
    );
    expect(settings['yaml.schemas']).toEqual(expected);
  });

  it('cover every content file type', () => {
    expect(Object.values(EDITOR_SCHEMAS).map((s) => s.files)).toEqual(
      expect.arrayContaining(['content/objects/*.yaml', 'content/rooms.yaml']),
    );
  });
});
