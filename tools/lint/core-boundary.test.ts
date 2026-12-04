/**
 * Guards the architecture invariant "packages/core never imports Phaser, React or DOM"
 * (ADR-0001, WP-00 acceptance criterion): lints probe snippets as if they were core sources.
 */
import { ESLint } from 'eslint';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const eslint = new ESLint({ cwd: repoRoot });

// Existing files, so the TypeScript project service knows them; their text is replaced by the probe.
const CORE_FILE = 'packages/core/src/index.ts';
const GAME_FILE = 'apps/game/src/game.ts';

const BOUNDARY_RULES = new Set([
  'no-restricted-imports',
  'no-restricted-properties',
  'no-restricted-syntax',
]);

async function boundaryViolations(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId !== null && BOUNDARY_RULES.has(message.ruleId))
    .map((message) => message.ruleId ?? '');
}

describe('packages/core boundary (ESLint)', () => {
  it.each([
    ["import Phaser from 'phaser';\nexport const x = Phaser;\n", 'no-restricted-imports'],
    ["import type { Scene } from 'phaser';\nexport type X = Scene;\n", 'no-restricted-imports'],
    ["import { useState } from 'react';\nexport const x = useState;\n", 'no-restricted-imports'],
    [
      "import { createRoot } from 'react-dom/client';\nexport const x = createRoot;\n",
      'no-restricted-imports',
    ],
    ["import { jsx } from 'react/jsx-runtime';\nexport const x = jsx;\n", 'no-restricted-imports'],
    [
      "import { readFileSync } from 'node:fs';\nexport const x = readFileSync;\n",
      'no-restricted-imports',
    ],
    ['export const x = Math.random();\n', 'no-restricted-properties'],
    ['export const x = Date.now();\n', 'no-restricted-properties'],
    ['export const x = new Date();\n', 'no-restricted-syntax'],
    ["import { chunk } from 'lodash';\nexport const x = chunk;\n", 'no-restricted-imports'],
    ["import { x } from '@safevolt/game';\nexport const y = x;\n", 'no-restricted-imports'],
  ])('rejects %j', async (code, rule) => {
    expect(await boundaryViolations(code, CORE_FILE)).toContain(rule);
  });

  it('accepts plain, deterministic TypeScript', async () => {
    const code = 'export const x = new Date(0).getTime() + Math.max(1, 2);\n';
    expect(await boundaryViolations(code, CORE_FILE)).toEqual([]);
  });

  it('allows relative imports, zod and @safevolt/schema in core sources', async () => {
    const code = [
      "import { lookup } from './types';",
      "import { z } from 'zod';",
      "import * as schema from '@safevolt/schema';",
      'export const x = [lookup, z, schema];',
      '',
    ].join('\n');
    expect(await boundaryViolations(code, CORE_FILE)).toEqual([]);
  });

  it('allows test tooling in core tests', async () => {
    const code =
      "import fc from 'fast-check';\nimport { it } from 'vitest';\nexport const x = [fc, it];\n";
    expect(await boundaryViolations(code, 'packages/core/test/rng.test.ts')).toEqual([]);
  });

  it('does not restrict the game app', async () => {
    const code = "import Phaser from 'phaser';\nexport const x = Phaser.AUTO + Math.random();\n";
    expect(await boundaryViolations(code, GAME_FILE)).toEqual([]);
  });
});

describe('packages/core dependencies (WP-02 criterion 1)', () => {
  it('has no runtime dependencies besides zod and @safevolt/schema', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../../packages/core/package.json', import.meta.url), 'utf8'),
    ) as { dependencies?: Record<string, string>; peerDependencies?: Record<string, string> };
    const runtime = Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies });
    expect(runtime.filter((name) => name !== 'zod' && name !== '@safevolt/schema')).toEqual([]);
  });
});
