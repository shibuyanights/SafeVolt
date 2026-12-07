import type { Page } from '@playwright/test';

// page.evaluate / waitForFunction take expression strings: the e2e tsconfig has no DOM types.

export interface Probe {
  room: string | null;
  player: { x: number; y: number; facing: string };
  entities: Record<string, { state: string; visible: boolean; parts: string[] }>;
  focus: string | null;
  fps: number;
  quality: string;
  transitioning: boolean;
  roomRect: [number, number, number, number] | null;
  canvas: [number, number, number, number];
  pixelRatio: number;
  memory: { geometries: number; textures: number };
  shadows: boolean;
  input: { held: number; resets: number };
}

/**
 * E2E runs on the quality level "leicht" (no real shadows) at the small viewport of the
 * Playwright config: CI renders WebGL in software (WP-19).
 */
export const QUALITY = 'leicht';
export const WORLD_URL = `/?debug&quality=${QUALITY}`;

/** Autorepeat interval while a key is held (real keyboards: ~30 ms after ~500 ms). */
const KEY_REPEAT_MS = 250;

export const probe = (page: Page) => page.evaluate<Probe>('window.safevolt.world()');

export async function openWorld(page: Page, url = WORLD_URL) {
  await page.goto(url);
  await page.waitForFunction("window.safevolt?.world?.().room === 'room.office'");
}

/**
 * Holds a key until the condition (a JS expression over `w = window.safevolt.world()`)
 * holds. Like a real keyboard, the held key repeats (keydown with `repeat`); on a timeout
 * the error carries the world probe, so a failure in CI can be diagnosed from the log.
 */
export async function holdUntil(page: Page, key: string, condition: string, timeout = 10_000) {
  const check = `(() => { const w = window.safevolt.world(); return ${condition}; })()`;
  const deadline = Date.now() + timeout;
  await page.keyboard.down(key);
  try {
    for (;;) {
      // Frame-accurate wait (requestAnimationFrame polling) in windows of one repeat interval.
      const remaining = deadline - Date.now();
      try {
        await page.waitForFunction(check, null, {
          timeout: Math.max(1, Math.min(KEY_REPEAT_MS, remaining)),
        });
        return;
      } catch (error) {
        if (!(error instanceof Error) || error.name !== 'TimeoutError') throw error;
      }
      if (Date.now() >= deadline) {
        throw new Error(
          `holdUntil(${key}, ${condition}) timed out; world: ${JSON.stringify(await probe(page))}`,
        );
      }
      // Autorepeat, as a real keyboard sends while a key is held.
      await page.keyboard.down(key); // Playwright marks it as a repeat (key still down)
    }
  } finally {
    await page.keyboard.up(key);
  }
}

/** Holds a key for a while and returns the probe once the player has stopped moving. */
export async function holdFor(page: Page, key: string, ms: number) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(100);
  return probe(page);
}

/**
 * Walks along one axis to within `tolerance` px of `target`: a coarse hold first, then
 * short taps. Corrects overshoot (slow frames under load can carry the player past).
 */
export async function walkTo(page: Page, axis: 'x' | 'y', target: number, tolerance = 4) {
  const [less, more] = axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
  for (let attempt = 0; attempt < 16; attempt++) {
    const position = (await probe(page)).player[axis];
    const distance = target - position;
    if (Math.abs(distance) <= tolerance) return;
    const key = distance > 0 ? more : less;
    if (Math.abs(distance) > 16) {
      const stop = distance > 0 ? `>= ${target - 12}` : `<= ${target + 12}`;
      await holdUntil(page, key, `w.player.${axis} ${stop}`);
    } else {
      await page.keyboard.down(key);
      await page.waitForTimeout(40);
      await page.keyboard.up(key);
    }
    await page.waitForTimeout(60);
  }
  throw new Error(`could not reach ${axis} = ${target}`);
}

/** From a new game in the office: walk to the storage ladder and face it (keyboard only). */
export async function walkToLadder(page: Page) {
  await holdUntil(page, 'ArrowRight', "w.room === 'room.corridor' && !w.transitioning");
  await walkTo(page, 'x', 120);
  await holdUntil(page, 'ArrowUp', "w.room === 'room.storage' && !w.transitioning");
  await holdUntil(page, 'ArrowUp', 'w.player.y <= 55');
  await walkTo(page, 'x', 56);
  await holdUntil(page, 'ArrowUp', "w.focus === 'ladder.storage_1'", 1000);
}

export const dispatch = (page: Page, command: Record<string, unknown>) =>
  page.evaluate(`window.safevolt.dispatch(${JSON.stringify(command)})`);
