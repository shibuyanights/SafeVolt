import { cpSync, existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
export const fixtures = fileURLToPath(new URL('../fixtures', import.meta.url));

export const caseNames = (): string[] => readdirSync(join(fixtures, 'cases')).sort();

/** A temporary content tree: the valid base plus the files of one error case. */
export function fixtureRoot(caseName?: string): string {
  const root = mkdtempSync(join(tmpdir(), 'safevolt-content-'));
  cpSync(join(fixtures, 'base'), root, { recursive: true });
  if (caseName) cpSync(join(fixtures, 'cases', caseName), root, { recursive: true });
  return root;
}

export const isRelease = (caseName: string) =>
  existsSync(join(fixtures, 'cases', caseName, 'RELEASE'));
