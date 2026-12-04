import { expect, test, type Page } from '@playwright/test';

// page.evaluate / waitForFunction take expression strings: the e2e tsconfig has no DOM types.

interface Probe {
  room: string | null;
  player: { x: number; y: number; facing: string };
  entities: Record<string, { state: string; frame: number; visible: boolean }>;
  fps: number;
  zoom: number;
  transitioning: boolean;
}

const probe = (page: Page) => page.evaluate<Probe>('window.safevolt.world()');

async function openWorld(page: Page) {
  await page.goto('/?debug');
  await page.waitForFunction("window.safevolt?.world?.().room === 'room.office'");
}

/** Holds a key until the condition (a JS expression over `w = window.safevolt.world()`) holds. */
async function holdUntil(page: Page, key: string, condition: string, timeout = 6000) {
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(
      `(() => { const w = window.safevolt.world(); return ${condition}; })()`,
      null,
      {
        timeout,
      },
    );
  } finally {
    await page.keyboard.up(key);
  }
}

/** Holds a key for a while and returns the probe once the player has stopped moving. */
async function holdFor(page: Page, key: string, ms: number) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(100);
  return probe(page);
}

test('holding a key moves the player; walls stop it', async ({ page }) => {
  await openWorld(page);
  const start = await probe(page);

  const moved = await holdFor(page, 'ArrowRight', 300);
  expect(moved.player.x).toBeGreaterThan(start.player.x);
  expect(moved.player.facing).toBe('right');

  // Office: left wall ends at x=16, top wall at y=32. Feet hitbox: x-5..x+5, y-6..y.
  const left = await holdFor(page, 'ArrowLeft', 2500);
  expect(left.player.x).toBe(21);
  const up = await holdFor(page, 'KeyW', 2500);
  expect(up.player.y).toBe(38);
  expect(up.room).toBe('room.office');
});

test('doors work in both directions and report enter_room to the core', async ({ page }) => {
  await openWorld(page);

  await holdUntil(page, 'ArrowRight', "w.room === 'room.corridor' && !w.transitioning");
  await holdUntil(page, 'ArrowLeft', "w.room === 'room.office' && !w.transitioning");
  await holdUntil(page, 'ArrowRight', "w.room === 'room.corridor' && !w.transitioning");

  // To the storage door in the corridor's north wall (tile x=7, centre x=120), then up.
  await holdUntil(page, 'ArrowRight', 'w.player.x >= 118');
  await holdUntil(page, 'ArrowUp', "w.room === 'room.storage' && !w.transitioning");
  await holdUntil(page, 'ArrowDown', "w.room === 'room.corridor' && !w.transitioning");

  const entered = await page.evaluate<string[]>(
    "window.safevolt.getState().log.events.filter(e => e.type === 'player.room_entered').map(e => e.data.room)",
  );
  expect(entered).toEqual([
    'room.corridor',
    'room.office',
    'room.corridor',
    'room.storage',
    'room.corridor',
  ]);
  expect(await page.evaluate<string>('window.safevolt.getState().player.room')).toBe(
    'room.corridor',
  );
});

test('no snagging on door edges: walking up slightly off-centre still enters', async ({ page }) => {
  await openWorld(page);
  await holdUntil(page, 'ArrowRight', "w.room === 'room.corridor' && !w.transitioning");
  // Storage door spans x 112..128. Stop with the feet hitbox ~5 px over the wall edge.
  await holdUntil(page, 'ArrowRight', 'w.player.x >= 112');
  const before = await probe(page);
  expect(before.player.x).toBeLessThan(118);
  await holdUntil(page, 'ArrowUp', "w.room === 'room.storage'", 3000);
});

test('a core fact changes a world object without scene code for it', async ({ page }) => {
  await openWorld(page);
  await holdUntil(page, 'ArrowRight', "w.room === 'room.corridor' && !w.transitioning");
  expect((await probe(page)).entities['door.storage']).toEqual({
    state: 'default',
    frame: 0,
    visible: true,
  });

  await page.evaluate(
    "window.safevolt.dispatch({ type: 'debug.set_fact', key: 'door.storage.locked', value: true })",
  );

  expect((await probe(page)).entities['door.storage']).toEqual({
    state: 'locked',
    frame: 1,
    visible: true,
  });
  expect((await probe(page)).entities['door.office']?.state).toBe('default');
  const event = await page.evaluate<{ type: string; data: Record<string, unknown> }>(
    'window.safevolt.getState().log.events.at(-1)',
  );
  expect(event).toMatchObject({
    type: 'fact.changed',
    data: { key: 'door.storage.locked', debug: true },
  });
});

for (const [width, height] of [
  [1280, 720],
  [1366, 768],
  [1000, 700],
  [700, 500],
] as const) {
  test(`pixel-perfect integer scaling and overlay alignment at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openWorld(page);
    const layout = await page.evaluate<{
      canvas: number[];
      overlay: number[];
      buffer: number[];
      rendering: string;
      zoom: number;
    }>(`(() => {
      const canvas = document.querySelector('#game canvas');
      const rect = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
      return {
        canvas: rect(canvas),
        overlay: rect(document.getElementById('overlay')),
        buffer: [canvas.width, canvas.height],
        rendering: getComputedStyle(canvas).imageRendering,
        zoom: window.safevolt.world().zoom,
      };
    })()`);
    expect(layout.overlay).toEqual(layout.canvas);
    expect(Number.isInteger(layout.zoom)).toBe(true); // devicePixelRatio is 1 here
    expect(layout.zoom).toBeGreaterThanOrEqual(1);
    expect(layout.canvas[2]).toBe(layout.buffer[0]! * layout.zoom);
    expect(layout.canvas[3]).toBe(layout.buffer[1]! * layout.zoom);
    expect(layout.canvas[0]! + layout.canvas[2]!).toBeLessThanOrEqual(width);
    expect(layout.canvas[1]! + layout.canvas[3]!).toBeLessThanOrEqual(height);
    expect(['pixelated', 'crisp-edges']).toContain(layout.rendering);
  });
}

const layoutOf = (page: Page) =>
  page.evaluate<{
    canvas: number[];
    overlay: number[];
    buffer: number[];
    dpr: number;
    zoom: number;
  }>(`(() => {
    const canvas = document.querySelector('#game canvas');
    const rect = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
    return {
      canvas: rect(canvas),
      overlay: rect(document.getElementById('overlay')),
      buffer: [canvas.width, canvas.height],
      dpr: window.devicePixelRatio,
      zoom: window.safevolt.world().zoom,
    };
  })()`);

test('follows a window resize while running', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openWorld(page);
  expect((await layoutOf(page)).zoom).toBe(4);
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.waitForFunction('window.safevolt.world().zoom === 3');
  const layout = await layoutOf(page);
  expect(layout.overlay).toEqual(layout.canvas);
  expect(layout.canvas[2]).toBe(layout.buffer[0]! * 3);
});

test.describe('at 125 % OS scaling', () => {
  test.use({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25 });

  test('each game pixel is a whole number of device pixels', async ({ page }) => {
    await openWorld(page);
    const layout = await layoutOf(page);
    const deviceZoom = layout.zoom * layout.dpr;
    expect(layout.dpr).toBe(1.25);
    expect(deviceZoom).toBeCloseTo(Math.round(deviceZoom));
    expect(layout.canvas[2]! * layout.dpr).toBeCloseTo(layout.buffer[0]! * Math.round(deviceZoom));
    expect((layout.canvas[0]! * layout.dpr) % 1).toBeCloseTo(0);
    expect(layout.overlay).toEqual(layout.canvas);
  });
});

test('frame rate (informational; target device measured separately)', async ({ page }) => {
  await openWorld(page);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(2000);
  const { fps } = await probe(page);
  await page.keyboard.up('ArrowRight');
  test.info().annotations.push({ type: 'fps', description: String(fps) });
  console.log(`headless fps: ${fps}`);
  expect(fps).toBeGreaterThan(0);
});
