import { expect, test } from '@playwright/test';

test('game page loads with canvas and DOM overlay', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/?quality=leicht');

  await expect(page.locator('#game canvas')).toBeVisible();
  await expect(page.getByTestId('overlay-root')).toBeVisible();
  expect(errors).toEqual([]);
});
