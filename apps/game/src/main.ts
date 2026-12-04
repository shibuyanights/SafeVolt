import { startGame } from './game';
import { mountOverlay } from './overlay/mount';

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing #${id} element in index.html`);
  }
  return element;
}

startGame(requireElement('game'));
mountOverlay(requireElement('overlay'));
