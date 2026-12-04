/**
 * Guards the architecture invariant "packages/core never imports Phaser, React or DOM"
 * (ADR-0001, WP-00 acceptance criterion): lints probe snippets as if they were core sources.
 */
import { ESLint } from 'eslint';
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
  ])('rejects %j', async (code, rule) => {
    expect(await boundaryViolations(code, CORE_FILE)).toContain(rule);
  });

  it('accepts plain, deterministic TypeScript', async () => {
    const code = 'export const x = new Date(0).getTime() + Math.max(1, 2);\n';
    expect(await boundaryViolations(code, CORE_FILE)).toEqual([]);
  });

  it('does not restrict the game app', async () => {
    const code = "import Phaser from 'phaser';\nexport const x = Phaser.AUTO + Math.random();\n";
    expect(await boundaryViolations(code, GAME_FILE)).toEqual([]);
  });
});
