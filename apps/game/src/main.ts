import { installDebugHandle } from './debug';
import { devContent } from './devContent';
import { startGame } from './game';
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
  const { store } = await openSession({
    adapter: new LocalStorageAdapter(window.localStorage),
    content: devContent,
    newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
    newId: () => crypto.randomUUID(),
  });
  startGame(requireElement('game'));
  mountOverlay(requireElement('overlay'), store);
  installDebugHandle(store);
}

boot().catch((error: unknown) => {
  console.error('SafeVolt failed to start', error);
});
