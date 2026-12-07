/** JSON Schemas for editor autocomplete and squiggles (VS Code YAML extension). */
import {
  CatalogFile,
  CompetenciesFile,
  MisconceptionsFile,
  ObjectivesFile,
  ObjectType,
  PaletteFile,
  RoomsFile,
  Texts,
} from '@safevolt/schema';
import { z } from 'zod';

/** Schema file name -> (Zod schema, YAML files it applies to). */
export const EDITOR_SCHEMAS: Readonly<Record<string, { schema: z.ZodType; files: string }>> = {
  'object-type.schema.json': { schema: ObjectType, files: 'content/objects/*.yaml' },
  'rooms.schema.json': { schema: RoomsFile, files: 'content/rooms.yaml' },
  'texts.schema.json': { schema: Texts, files: 'content/texts/*.yaml' },
  'objectives.schema.json': { schema: ObjectivesFile, files: 'content/curriculum/objectives.yaml' },
  'competencies.schema.json': {
    schema: CompetenciesFile,
    files: 'content/curriculum/competencies.yaml',
  },
  'misconceptions.schema.json': {
    schema: MisconceptionsFile,
    files: 'content/curriculum/misconceptions.yaml',
  },
  'palette.schema.json': { schema: PaletteFile, files: 'assets/models/palette.yaml' },
  'catalog.schema.json': { schema: CatalogFile, files: 'assets/models/catalog.yaml' },
};

export function editorSchemas(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(EDITOR_SCHEMAS).map(([name, { schema }]) => [
      name,
      `${JSON.stringify(z.toJSONSchema(schema, { target: 'draft-07' }), null, 2)}\n`,
    ]),
  );
}
