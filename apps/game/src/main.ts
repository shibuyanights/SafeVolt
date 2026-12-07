import { createEngine } from '@safevolt/core';
import { loadGameContent } from './content';
import { debugCommands, debugEnabledHere, installDebugHandle } from './debug';
import { fitToWindow, startGame } from './game';
import { mountOverlay } from './overlay/mount';
import { LocalStorageAdapter } from './persistence/LocalStorageAdapter';
import { openSession } from './session';

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing #${id} element in index.html`);
  }
  return element;
}

async function boot(): Promise<void> {
  const game = loadGameContent();

  const debug = debugEnabledHere();
  const { store } = await openSession({
    adapter: new LocalStorageAdapter(window.localStorage),
    content: game.content,
    newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
    newId: () => crypto.randomUUID(),
    // Content edits change the content hash: keep the game while developing (WP-06).
    onContentMismatch: import.meta.env.DEV ? 'adapt' : 'discard',
    // The app extends the command registry only with debug commands (ADR-0012).
    ...(debug ? { engine: createEngine({ commands: debugCommands }) } : {}),
  });

  const overlay = requireElement('overlay');
  const view = startGame(requireElement('game'), store, game.world, game.content);
  fitToWindow(view.game, overlay, game.world);
  mountOverlay(overlay, store, game);
  if (debug) installDebugHandle(store, () => view.world.probe());
}

boot().catch((error: unknown) => {
  console.error('SafeVolt failed to start', error);
});
