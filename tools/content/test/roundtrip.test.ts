import {
  CompetenciesFile,
  Condition,
  MisconceptionsFile,
  ObjectivesFile,
  ObjectType,
  RoomsFile,
  Texts,
} from '@safevolt/schema';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import type { z } from 'zod';
import { checkContent } from '../src';
import { repoRoot } from './helpers';

const files: [string, z.ZodType][] = [
  ['content/rooms.yaml', RoomsFile],
  ['content/texts/de.yaml', Texts],
  ['content/curriculum/objectives.yaml', ObjectivesFile],
  ['content/curriculum/competencies.yaml', CompetenciesFile],
  ['content/curriculum/misconceptions.yaml', MisconceptionsFile],
  ...readdirSync(join(repoRoot, 'content/objects')).map(
    (name) => [`content/objects/${name}`, ObjectType] as [string, z.ZodType],
  ),
];

describe('YAML -> JSON -> Zod', () => {
  it.each(files)('%s survives the roundtrip unchanged', (file, schema) => {
    const yaml: unknown = parse(readFileSync(join(repoRoot, file), 'utf8'));
    const json: unknown = JSON.parse(JSON.stringify(yaml));
    expect(schema.parse(json)).toEqual(yaml);
  });

  it('the bundle survives JSON serialisation', () => {
    const { bundle } = checkContent({ root: repoRoot });
    expect(JSON.parse(JSON.stringify(bundle))).toEqual(bundle);
  });
});

describe('Condition schema', () => {
  it.each([
    { fact: 'a.b', eq: true },
    { count: { event: 'x', where: { k: [1, 2] } }, gte: 2 },
    { event: 'sim.measured', before: 'work.started' },
    { all: [{ not: { check: 'object.inspected', args: { target: '{ref}' } } }] },
  ])('accepts %j', (condition) => {
    expect(Condition.safeParse(condition).success).toBe(true);
  });

  it.each([
    { fact: 'a.b' },
    { fact: 'a.b', eq: 1, neq: 2 },
    { fact: 'a.b', gte: 'x' },
    { any: [{ check: '' }] },
    { magic: 1 },
  ])('rejects %j', (condition) => {
    expect(Condition.safeParse(condition).success).toBe(false);
  });
});
