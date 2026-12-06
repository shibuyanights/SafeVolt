import type { Plugin } from 'vite';
import { parse } from 'yaml';

/**
 * Compiles `.yaml` imports to JSON modules at build time (ADR-0004: write YAML, ship JSON).
 * Schemas and `content:check` follow with the content pipeline (WP-06).
 */
export function yamlPlugin(): Plugin {
  return {
    name: 'safevolt-yaml',
    transform(source, id) {
      if (!id.endsWith('.yaml')) return null;
      return { code: `export default ${JSON.stringify(parse(source))};`, map: null };
    },
  };
}
