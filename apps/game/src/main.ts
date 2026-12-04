import { createEngine } from '@safevolt/core';
import { debugCommands, debugEnabledHere, installDebugHandle } from './debug';
import { devContent, devWorldSource } from './devContent';
import { fitToWindow, startGame } from './game';
import { mountOverlay } from './overlay/mount';
import { LocalStorageAdapter } from './persistence/LocalStorageAdapter';
import { openSession } from './session';
import { buildWorld, checkWorld } from './world/config';

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing #${id} element in index.html`);
  }
  return element;
}

async function boot(): Promise<void> {
  const world = buildWorld(devWorldSource);
  const problems = checkWorld(world, devContent);
  if (problems.length > 0) throw new Error(`World does not match content:\n${problems.join('\n')}`);

  const debug = debugEnabledHere();
  const { store } = await openSession({
    adapter: new LocalStorageAdapter(window.localStorage),
    content: devContent,
    newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
    newId: () => crypto.randomUUID(),
    // The app extends the command registry only with debug commands (ADR-0012).
    ...(debug ? { engine: createEngine({ commands: debugCommands }) } : {}),
  });

  const overlay = requireElement('overlay');
  const view = startGame(requireElement('game'), store, world);
  fitToWindow(view.game, overlay, world);
  mountOverlay(overlay, store);
  if (debug) installDebugHandle(store, () => view.world.probe());
}

boot().catch((error: unknown) => {
  console.error('SafeVolt failed to start', error);
});
