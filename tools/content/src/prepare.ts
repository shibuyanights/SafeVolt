/**
 * pnpm models:prepare <quelle.glb> <katalog-id>
 *
 * Writes a downloaded glTF model to `assets/models/<file>` of its catalogue entry, keeping
 * only the animations listed there and dropping data nothing uses (WP-20, ADR-0016).
 * Development tool only: not part of `content:check` or the game build.
 */
import { NodeIO, type Document } from '@gltf-transform/core';
import { dedup, prune } from '@gltf-transform/functions';
import { CatalogFile } from '@safevolt/schema';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { CATALOG_FILE } from './models.ts';

/** Removes every animation not in `keep`, then unused data. Returns the removed names. */
export async function stripAnimations(document: Document, keep: readonly string[]) {
  const removed: string[] = [];
  for (const animation of document.getRoot().listAnimations()) {
    if (keep.includes(animation.getName())) continue;
    removed.push(animation.getName());
    animation.dispose();
  }
  await document.transform(prune(), dedup());
  return removed;
}

export async function prepareModel(input: string, output: string, keep: readonly string[]) {
  const io = new NodeIO();
  const document = await io.read(input);
  const removed = await stripAnimations(document, keep);
  mkdirSync(dirname(output), { recursive: true });
  await io.write(output, document);
  return removed;
}

async function main() {
  const [input, id] = process.argv.slice(2);
  if (!input || !id) {
    console.error('Verwendung: pnpm models:prepare <quelle.glb> <katalog-id>');
    process.exit(2);
  }
  const root = fileURLToPath(new URL('../../..', import.meta.url));
  const catalog = CatalogFile.parse(parse(readFileSync(join(root, CATALOG_FILE), 'utf8')));
  const entry = catalog.models[id];
  if (entry?.kind !== 'gltf') {
    console.error(`${id}: kein gltf-Eintrag in ${CATALOG_FILE}`);
    process.exit(1);
  }
  const output = join(root, 'assets/models', entry.file);
  const removed = await prepareModel(input, output, entry.animations ?? []);
  console.log(`geschrieben: assets/models/${entry.file}`);
  console.log(`entfernte Animationen: ${removed.length > 0 ? removed.join(', ') : '–'}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
