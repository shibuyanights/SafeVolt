import { expect, test } from '@playwright/test';
import { WORLD_URL } from './helpers';

// page.evaluate takes expression strings: the e2e tsconfig has no DOM types.

test('reload restores the game state (WP-02)', async ({ page }) => {
  await page.goto(WORLD_URL);
  await expect(page.getByTestId('debug-tick')).toHaveText('0');
  await expect(page.getByTestId('debug-room')).toHaveText('room.office');

  await page.evaluate("window.safevolt.dispatch({ type: 'enter_room', room: 'room.corridor' })");
  await expect(page.getByTestId('debug-tick')).toHaveText('1');
  await expect(page.getByTestId('debug-room')).toHaveText('room.corridor');
  const sessionId = await page.evaluate<string>('window.safevolt.getState().meta.sessionId');
  await expect
    .poll(() =>
      page.evaluate<number>(
        `JSON.parse(localStorage.getItem('safevolt:events:${sessionId}') ?? '[]').length`,
      ),
    )
    .toBe(1);

  await page.reload();

  await expect(page.getByTestId('debug-tick')).toHaveText('1');
  await expect(page.getByTestId('debug-room')).toHaveText('room.corridor');
  await page.waitForFunction("window.safevolt.world().room === 'room.corridor'");
  expect(await page.evaluate<string>('window.safevolt.getState().meta.sessionId')).toBe(sessionId);
});

test('debug handle is absent without ?debug in the production build', async ({ page }) => {
  await page.goto('/?quality=leicht');
  await expect(page.getByTestId('overlay-root')).toBeVisible();
  expect(await page.evaluate<string>('typeof window.safevolt')).toBe('undefined');
});
