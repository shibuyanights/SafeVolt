import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Overlay } from './Overlay';

export function mountOverlay(container: HTMLElement): void {
  createRoot(container).render(
    <StrictMode>
      <Overlay />
    </StrictMode>,
  );
}
