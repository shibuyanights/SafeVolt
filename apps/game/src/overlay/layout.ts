import { useEffect, useEffectEvent, useState } from 'react';

/** A length in game pixels, as CSS (scaled by the overlay's integer pixel scale). */
export function gp(pixels: number): string {
  return `calc(var(--pixel-scale) * ${pixels}px)`;
}

export interface OverlayMetrics {
  /** Visible game area in game pixels. */
  readonly width: number;
  readonly height: number;
}

function measure(root: HTMLElement): OverlayMetrics {
  const scale = Number.parseFloat(root.style.getPropertyValue('--pixel-scale')) || 1;
  const rect = root.getBoundingClientRect();
  return { width: Math.round(rect.width / scale), height: Math.round(rect.height / scale) };
}

/** Size of the overlay in game pixels; follows window resizes. */
export function useOverlayMetrics(root: HTMLElement): OverlayMetrics {
  const [metrics, setMetrics] = useState(() => measure(root));
  useEffect(() => {
    const observer = new ResizeObserver(() => setMetrics(measure(root)));
    observer.observe(root);
    return () => observer.disconnect();
  }, [root]);
  return metrics;
}

/** Window key listener for an open view; mounted only while the view is open. */
export function useKeys(onKey: (event: KeyboardEvent, down: boolean) => void): void {
  const handle = useEffectEvent(onKey);
  useEffect(() => {
    const down = (event: KeyboardEvent) => handle(event, true);
    const up = (event: KeyboardEvent) => handle(event, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
}

export const CONFIRM_KEYS = ['KeyE', 'Enter', 'Space'];
