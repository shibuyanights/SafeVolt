import { describe, expect, it } from 'vitest';
import { checkContent, formatIssue } from '../src';
import { caseNames, fixtureRoot, isRelease, repoRoot } from './helpers';

describe('content:check', () => {
  it('accepts the repository content and builds a bundle', () => {
    const result = checkContent({ root: repoRoot });
    expect(result.issues.map(formatIssue)).toEqual([]);
    expect(result.bundle?.version).toMatch(/^[0-9a-f]{12}$/);
    expect(result.bundle?.core.version).toBe(result.bundle?.version);
  });

  it('accepts the valid fixture base', () => {
    const result = checkContent({ root: fixtureRoot() });
    expect(result.issues.map(formatIssue)).toEqual([]);
    expect(Object.keys(result.bundle?.core.objects ?? {})).toEqual(['ladder.test']);
  });

  it('release mode refuses content that is not approved (CI runs without --release)', () => {
    const result = checkContent({ root: repoRoot, release: true });
    expect(result.issues.length).toBeGreaterThan(0);
    expect(new Set(result.issues.map((i) => i.code))).toEqual(new Set(['E_RELEASE']));
  });

  describe.each(caseNames())('fixture %s', (name) => {
    const code = name.split('-')[0];
    const result = checkContent({ root: fixtureRoot(name), release: isRelease(name) });

    it(`fails with ${code ?? ''}`, () => {
      expect(result.issues.map((i) => i.code)).toContain(code);
      expect(result.bundle).toBeNull();
    });

    it('names the file, and the line for YAML', () => {
      const issue = result.issues.find((i) => i.code === code);
      expect(issue?.file).toMatch(/^(content|assets)\//);
      if (issue?.file.endsWith('.yaml')) expect(issue.location?.line).toBeGreaterThan(0);
    });
  });

  it('explains ID typos with a suggestion (criterion 1)', () => {
    const issues = checkContent({ root: fixtureRoot('E_UNKNOWN_REF-objective-typo') }).issues;
    expect(issues.map(formatIssue)).toEqual([
      'content/curriculum/competencies.yaml:6:18  E_UNKNOWN_REF  K1: unbekanntes Lernziel "LZ-03" (meinten Sie "LZ-01"?)',
      'content/curriculum/objectives.yaml:4:9  E_CURRICULUM  LZ-01 ist assessed, aber keiner Kompetenz zugeordnet',
    ]);
  });

  it('finds a Tiled object with an unknown ref (criterion 2)', () => {
    const issues = checkContent({ root: fixtureRoot('E_UNKNOWN_REF-map-object-type') }).issues;
    expect(issues.map(formatIssue)).toEqual([
      'assets/maps/test.json  E_UNKNOWN_REF  Objekt leiter.test: unbekannter Objekttyp "leiter"',
    ]);
  });

  it('refuses a truth check in a verb condition at load time (ADR-0013)', () => {
    const issues = checkContent({ root: fixtureRoot('E_SCOPE-verb-reads-truth') }).issues;
    expect(issues.map((i) => i.code)).toEqual(['E_SCOPE']);
    expect(issues[0]?.message).toMatch(/object\.actual needs the truth context/);
  });
});
