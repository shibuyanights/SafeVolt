import { createEngine } from '@safevolt/core';
import { loadGameContent } from './content';
import { debugCommands, debugEnabledHere, installDebugHandle } from './debug';
import { mountOverlay } from './overlay/mount';
import { LocalStorageAdapter } from './persistence/LocalStorageAdapter';
import { openSession } from './session';
import { computeViewport } from './world/viewport';
import { parseQuality } from './world/quality';
import { ModelLibrary } from './world3d/models';
import { WebGLUnavailableError, WorldView } from './world3d/WorldView';

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing #${id} element in index.html`);
  }
  return element;
}

/** The overlay covers the window; its pixel scale stays until the UI style of WP-23. */
function fitOverlay(overlay: HTMLElement, minView: { width: number; height: number }): void {
  const apply = () => {
    const { zoom } = computeViewport(
      window.innerWidth,
      window.innerHeight,
      window.devicePixelRatio,
      minView.width,
      minView.height,
    );
    overlay.style.setProperty('--pixel-scale', String(zoom));
  };
  apply();
  window.addEventListener('resize', apply);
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
  fitOverlay(overlay, game.world.minView);
  const models = await ModelLibrary.load(
    game.world.catalog,
    game.world.colors,
    game.world.modelUrl,
  );
  let view: WorldView;
  try {
    view = new WorldView(requireElement('game'), store, game.world, game.content, {
      quality: parseQuality(new URLSearchParams(window.location.search).get('quality')),
      models,
    });
  } catch (error) {
    if (!(error instanceof WebGLUnavailableError)) throw error;
    console.warn('SafeVolt: no WebGL', error.message);
    mountOverlay(overlay, store, game, 'webgl_unavailable');
    return;
  }
  view.start();
  mountOverlay(overlay, store, game);
  if (debug) installDebugHandle(store, () => view.probe());
}

boot().catch((error: unknown) => {
  console.error('SafeVolt failed to start', error);
});
