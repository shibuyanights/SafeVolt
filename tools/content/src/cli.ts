/**
 * pnpm content:check [--release]   validate content (CI runs it without --release)
 * pnpm content:build               validate and write content/dist/content.<hash>.json
 * pnpm content:schemas [--check]   (re)write content/schemas/*.schema.json for the editor
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeBundle } from './build.ts';
import { checkContent } from './check.ts';
import { formatIssue } from './issues.ts';
import { editorSchemas } from './jsonSchema.ts';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const [command, ...flags] = process.argv.slice(2);

function check(release: boolean) {
  const result = checkContent({ root, release });
  for (const issue of result.issues) console.error(formatIssue(issue));
  if (result.issues.length > 0) {
    console.error(`\n${result.issues.length} Problem(e) im Content.`);
    process.exit(1);
  }
  return result;
}

if (command === 'check') {
  const { bundle } = check(flags.includes('--release'));
  console.log(`Content ok (Version ${bundle?.version ?? '?'}).`);
} else if (command === 'build') {
  const { bundle } = check(false);
  if (bundle) console.log(`geschrieben: ${relative(root, writeBundle(root, bundle))}`);
} else if (command === 'schemas') {
  const dir = join(root, 'content/schemas');
  const stale: string[] = [];
  mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(editorSchemas())) {
    const file = join(dir, name);
    const current = existsSync(file) ? readFileSync(file, 'utf8') : '';
    if (current === text) continue;
    if (flags.includes('--check')) stale.push(name);
    else writeFileSync(file, text);
  }
  if (stale.length > 0) {
    console.error(`Veraltet: ${stale.join(', ')} – pnpm content:schemas ausführen.`);
    process.exit(1);
  }
  console.log('Editor-Schemas aktuell.');
} else {
  console.error(
    'Verwendung: content:check [--release] | content:build | content:schemas [--check]',
  );
  process.exit(2);
}
