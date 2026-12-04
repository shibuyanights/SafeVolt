import type { GameStore } from '@safevolt/core';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Overlay } from './Overlay';

export function mountOverlay(container: HTMLElement, store: GameStore): void {
  createRoot(container).render(
    <StrictMode>
      <Overlay store={store} />
    </StrictMode>,
  );
}
