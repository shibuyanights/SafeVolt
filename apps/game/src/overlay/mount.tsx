import type { GameStore } from '@safevolt/core';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { GameContent } from '../content';
import { Overlay, type OverlayNotice } from './Overlay';

export function mountOverlay(
  container: HTMLElement,
  store: GameStore,
  game: GameContent,
  notice: OverlayNotice | null = null,
): void {
  createRoot(container).render(
    <StrictMode>
      <Overlay store={store} game={game} root={container} notice={notice} />
    </StrictMode>,
  );
}
