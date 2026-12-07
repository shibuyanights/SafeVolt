import { checkContent, formatIssue } from '@safevolt/content-tools';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const ID = 'virtual:safevolt-content';
const RESOLVED = `\0${ID}`;

/**
 * Serves the content bundle as `virtual:safevolt-content`, built with the same checks as
 * `pnpm content:check` (ADR-0004). Content errors stop the build and appear in Vite's
 * error overlay; in dev, edits under content/ and assets/ reload the game.
 */
export function contentPlugin(root: string): Plugin {
  const watched = [join(root, 'content'), join(root, 'assets')];
  const generated = [join(root, 'content/dist'), join(root, 'content/schemas')];
  return {
    name: 'safevolt-content',
    resolveId: (id) => (id === ID ? RESOLVED : null),
    load(id) {
      if (id !== RESOLVED) return null;
      const { issues, bundle } = checkContent({ root });
      if (!bundle) throw new Error(`Content-Fehler:\n${issues.map(formatIssue).join('\n')}`);
      const imports = bundle.images
        .map((file, i) => `import image${i} from ${JSON.stringify(`@assets/inspect/${file}`)};`)
        .join('\n');
      const urls = bundle.images.map((file, i) => `${JSON.stringify(file)}: image${i}`).join(', ');
      // glTF files of the model catalogue, emitted as assets (URLs keyed by catalog path).
      const modelFiles = Object.values(bundle.catalog.models).flatMap((model) =>
        model.kind === 'gltf' ? [model.file] : [],
      );
      const modelImports = modelFiles
        .map((file, i) => `import model${i} from ${JSON.stringify(`@assets/models/${file}?url`)};`)
        .join('\n');
      const modelUrls = modelFiles
        .map((file, i) => `${JSON.stringify(file)}: model${i}`)
        .join(', ');
      return `${imports}\n${modelImports}\nconst bundle = ${JSON.stringify(bundle)};\nexport default { ...bundle, imageUrls: { ${urls} }, modelUrls: { ${modelUrls} } };\n`;
    },
    configureServer(server) {
      server.watcher.add(watched);
      const reload = (file: string) => {
        if (!watched.some((dir) => file.startsWith(dir))) return;
        if (generated.some((dir) => file.startsWith(dir))) return;
        const graph = server.environments['client']?.moduleGraph;
        const module = graph?.getModuleById(RESOLVED);
        if (graph && module) graph.invalidateModule(module);
        server.ws.send({ type: 'full-reload' });
      };
      for (const event of ['change', 'add', 'unlink'] as const) server.watcher.on(event, reload);
    },
  };
}
