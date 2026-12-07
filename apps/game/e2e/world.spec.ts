import { expect, test } from '@playwright/test';
import { dispatch, holdFor, holdUntil, openWorld, probe, walkTo } from './helpers';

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
  await walkTo(page, 'x', 120);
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
  // The padlock of the door fittings appears only when locked (WP-20).
  expect((await probe(page)).entities['door.storage']).toEqual({
    state: 'default',
    visible: true,
    parts: ['handle'],
  });

  await page.evaluate(
    "window.safevolt.dispatch({ type: 'debug.set_fact', key: 'door.storage.locked', value: true })",
  );

  expect((await probe(page)).entities['door.storage']).toEqual({
    state: 'locked',
    visible: true,
    parts: ['handle', 'padlock'],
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
  test(`the whole room is visible and the overlay covers the window at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openWorld(page);
    const world = await probe(page);
    const [left, top, right, bottom] = world.roomRect ?? [NaN, NaN, NaN, NaN];
    expect(left).toBeGreaterThanOrEqual(0);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(width);
    expect(bottom).toBeLessThanOrEqual(height);
    expect(world.canvas.slice(0, 2)).toEqual([width, height]);
    const overlay = await page.evaluate<number[]>(
      "(() => { const r = document.getElementById('overlay').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()",
    );
    expect(overlay).toEqual([0, 0, width, height]);
  });
}

test('follows a window resize while running, in every room', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openWorld(page);
  await page.setViewportSize({ width: 700, height: 500 });
  await page.waitForFunction('window.safevolt.world().canvas[0] === 700');
  for (const room of ['room.office', 'room.corridor', 'room.storage']) {
    if ((await probe(page)).room !== room) {
      await dispatch(page, { type: 'enter_room', room });
      await page.waitForFunction(`window.safevolt.world().room === '${room}'`);
    }
    const [left, top, right, bottom] = (await probe(page)).roomRect ?? [NaN, NaN, NaN, NaN];
    expect(left, room).toBeGreaterThanOrEqual(0);
    expect(top, room).toBeGreaterThanOrEqual(0);
    expect(right, room).toBeLessThanOrEqual(700);
    expect(bottom, room).toBeLessThanOrEqual(500);
  }
});

test.describe('on a high-density screen', () => {
  test.use({ viewport: { width: 800, height: 450 }, deviceScaleFactor: 3 });

  test('the pixel ratio is capped at 2', async ({ page }) => {
    await openWorld(page);
    const world = await probe(page);
    expect(world.pixelRatio).toBe(2);
    expect(world.canvas).toEqual([800, 450, 1600, 900]);
  });
});

test('quality: "leicht" renders without shadows, "voll" with real shadows', async ({ page }) => {
  await openWorld(page);
  expect(await probe(page)).toMatchObject({ quality: 'leicht', shadows: false });
  await openWorld(page, '/?debug&quality=voll');
  expect(await probe(page)).toMatchObject({ quality: 'voll', shadows: true });
});

test('room changes release geometries and textures (20 changes)', async ({ page }) => {
  await openWorld(page);
  const visit = async (room: string) => {
    await dispatch(page, { type: 'enter_room', room });
    await page.waitForFunction(`window.safevolt.world().room === '${room}'`);
    // Two frames, so the new room has been drawn (and its resources uploaded).
    await page.evaluate(
      'new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))',
    );
  };
  await visit('room.corridor');
  await visit('room.office');
  const before = (await probe(page)).memory;
  for (let i = 0; i < 10; i++) {
    await visit('room.corridor');
    await visit('room.office');
  }
  const after = (await probe(page)).memory;
  test.info().annotations.push({ type: 'memory', description: JSON.stringify({ before, after }) });
  expect(after.geometries).toBeLessThanOrEqual(before.geometries);
  expect(after.textures).toBeLessThanOrEqual(before.textures);
});

test('without WebGL a clear message appears instead of an empty page', async ({ page }) => {
  await page.addInitScript(`(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (String(type).includes('webgl')) return null;
      return original.call(this, type, ...rest);
    };
  })()`);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?debug');
  const notice = page.getByTestId('notice-webgl_unavailable');
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('WebGL 2');
  expect(errors).toEqual([]);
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
