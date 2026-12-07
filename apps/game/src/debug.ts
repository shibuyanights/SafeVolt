import {
  CoreEvent,
  lookup,
  defineCommand,
  isReservedFactKey,
  isScalar,
  readFact,
  reject,
  type CommandRegistry,
  type GameStore,
  type Scalar,
} from '@safevolt/core';

/** What the world view reports for tests and debugging. */
export interface WorldProbe {
  readonly room: string | null;
  readonly player: { readonly x: number; readonly y: number; readonly facing: string };
  /** Per object: appearance state, visibility and the visible named model parts. */
  readonly entities: Readonly<
    Record<string, { state: string; visible: boolean; parts: readonly string[] }>
  >;
  readonly focus: string | null;
  readonly fps: number;
  /** Quality level of the 3D view (`voll` | `leicht`). */
  readonly quality: string;
  readonly transitioning: boolean;
  /** The room box on screen in CSS px: [left, top, right, bottom]. */
  readonly roomRect: readonly [number, number, number, number] | null;
  /** Canvas size: CSS width, CSS height, buffer width, buffer height. */
  readonly canvas: readonly [number, number, number, number];
  readonly pixelRatio: number;
  /** GPU resources alive (renderer.info.memory): must not grow across room changes. */
  readonly memory: { readonly geometries: number; readonly textures: number };
  readonly shadows: boolean;
  /** Keys held right now, and how often they were reset (blur, hidden tab). */
  readonly input: { readonly held: number; readonly resets: number };
}

export interface DebugHandle {
  readonly dispatch: GameStore['dispatch'];
  readonly getState: GameStore['getSnapshot'];
  readonly world?: () => WorldProbe;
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

export function debugEnabledHere(): boolean {
  return isDebugEnabled({
    flag: import.meta.env.VITE_ENABLE_DEBUG,
    dev: import.meta.env.DEV,
    search: window.location.search,
  });
}

/**
 * Debug-only commands (ADR-0012). Registered only when debug is enabled; never game logic.
 * Their events carry `data.debug = true`, so attempts with debug interventions can be
 * excluded from assessment and analytics.
 */
export const debugCommands: CommandRegistry = {
  'debug.set_fact': defineCommand<{ key: string; value: Scalar }>({
    validate(state, { key, value }) {
      if (typeof key !== 'string' || key === '' || !isScalar(value))
        return reject('invalid_command');
      if (isReservedFactKey(key)) return reject('reserved_fact');
      if (readFact(state, key) === value) return reject('no_change');
      return { key, value };
    },
    execute(tx, { key, value }) {
      const from = readFact(tx.state, key) ?? null;
      tx.emit(CoreEvent.factChanged, { key, from, to: value, debug: true });
    },
  }),
  /** Sets the hidden variant of an object (stands in for mission setup, WP-07). */
  'debug.set_variant': defineCommand<{ target: string; variant: string }>({
    validate(state, { target, variant }, content) {
      if (typeof target !== 'string' || typeof variant !== 'string')
        return reject('invalid_command');
      const object = lookup(content.objects, target);
      const type = object && lookup(content.objectTypes, object.type);
      if (!type || !lookup(type.variants, variant)) return reject('unknown_variant');
      if (lookup(state.objects, target)?.variant === variant) return reject('no_change');
      return { target, variant };
    },
    execute(tx, { target, variant }) {
      tx.emit(CoreEvent.objectVariantSet, { target, variant, debug: true });
    },
  }),
};

/** Exposes `window.safevolt`. Call only when `debugEnabledHere()`. */
export function installDebugHandle(store: GameStore, world?: () => WorldProbe): void {
  window.safevolt = {
    dispatch: store.dispatch,
    getState: store.getSnapshot,
    ...(world ? { world } : {}),
  };
}
