import type { GameStore } from '@safevolt/core';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { GameContent } from '../content';
import { Overlay } from './Overlay';

export function mountOverlay(container: HTMLElement, store: GameStore, game: GameContent): void {
  createRoot(container).render(
    <StrictMode>
      <Overlay store={store} game={game} root={container} />
    </StrictMode>,
  );
}
