import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ContentBundle } from '@safevolt/schema';

/** Writes `content/dist/content.<hash>.json` (removing older bundles); returns its path. */
export function writeBundle(root: string, bundle: ContentBundle): string {
  const dir = join(root, 'content/dist');
  mkdirSync(dir, { recursive: true });
  for (const old of readdirSync(dir).filter((name) => /^content\.[0-9a-f]+\.json$/.test(name))) {
    rmSync(join(dir, old));
  }
  const file = join(dir, `content.${bundle.version}.json`);
  writeFileSync(file, `${JSON.stringify(bundle)}\n`);
  return file;
}
