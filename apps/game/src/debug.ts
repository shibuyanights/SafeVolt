import type { GameStore } from '@safevolt/core';

export interface DebugHandle {
  readonly dispatch: GameStore['dispatch'];
  readonly getState: GameStore['getSnapshot'];
}

declare global {
  interface Window {
    safevolt?: DebugHandle;
  }
}

export interface DebugSwitches {
  /** Build flag `VITE_ENABLE_DEBUG`; on unless set to "false" (e.g. for the pilot). */
  readonly flag: string | undefined;
  readonly dev: boolean;
  readonly search: string;
}

/** Debug access only if the build allows it, and then in dev mode or with `?debug`. */
export function isDebugEnabled({ flag, dev, search }: DebugSwitches): boolean {
  if (flag === 'false') return false;
  return dev || new URLSearchParams(search).has('debug');
}

/** Exposes `window.safevolt` for tests and debugging. Sends commands like any view. */
export function installDebugHandle(store: GameStore): void {
  const enabled = isDebugEnabled({
    flag: import.meta.env.VITE_ENABLE_DEBUG,
    dev: import.meta.env.DEV,
    search: window.location.search,
  });
  if (!enabled) return;
  window.safevolt = { dispatch: store.dispatch, getState: store.getSnapshot };
}
