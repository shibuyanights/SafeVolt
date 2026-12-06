import { expect, test, type Page } from '@playwright/test';
import { dispatch, openWorld, probe, walkToLadder } from './helpers';

// WP-04: interaction and close-up, keyboard only.

const view = (page: Page) => page.evaluate<unknown>('window.safevolt.getState().player.view');
const inspected = (page: Page) =>
  page.evaluate<Record<string, string>>(
    "window.safevolt.getState().objects['ladder.storage_1'].inspected",
  );

/** Moves the magnifier with a held key for `ms`. */
async function nudge(page: Page, key: string, ms: number) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

async function openCloseup(page: Page) {
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('verb-menu')).toBeVisible();
  await expect(page.getByRole('option')).toHaveText(['› Untersuchen', '  Als defekt kennzeichnen']);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('closeup-text')).toBeVisible();
}

test('keyboard only: open, check a point, read it in the journal', async ({ page }) => {
  await openWorld(page);
  await dispatch(page, {
    type: 'debug.set_variant',
    target: 'ladder.storage_1',
    variant: 'cracked_rung',
  });

  // Journal is empty before anything was checked (criterion 3).
  await page.keyboard.press('KeyJ');
  await expect(page.getByTestId('journal')).toContainText('Noch nichts geprüft.');
  await page.keyboard.press('Escape');
  await expect.poll(() => view(page)).toBeNull();

  await walkToLadder(page);
  await openCloseup(page);

  // No list, no markers: the close-up holds only the illustration, the magnifier and text.
  const closeup = page.getByTestId('closeup');
  await expect(closeup.locator('img')).toHaveCount(1);
  await expect(closeup.locator('button, [data-point], [tabindex], li')).toHaveCount(0);
  expect(await inspected(page)).toEqual({});

  // The magnifier starts at the centre (on the rungs); move up to the third rung and check.
  await nudge(page, 'ArrowUp', 180);
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('closeup-text')).toContainText(
    'Sprossen: Die dritte Sprosse von oben hat einen durchgehenden Riss.',
  );
  await expect(closeup.locator('[data-overlay="rungs"]')).toHaveCount(1);
  expect(await inspected(page)).toEqual({ rungs: 'cracked' });

  // A good part also answers; the background says nothing.
  await nudge(page, 'ArrowLeft', 500);
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('closeup-text')).toContainText('Holme: Gerade, keine Risse.');
  await nudge(page, 'ArrowLeft', 600);
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('closeup-text')).toContainText('Hier fällt dir nichts auf.');

  await page.keyboard.press('Escape');
  await expect.poll(() => view(page)).toBeNull();
  await page.keyboard.press('KeyJ');
  await expect(page.getByTestId('journal-entry')).toHaveText([
    'Leiter – Sprossen: Die dritte Sprosse von oben hat einen durchgehenden Riss.',
    'Leiter – Holme: Gerade, keine Risse.',
  ]);
  await page.keyboard.press('KeyJ');
  await expect.poll(() => view(page)).toBeNull();

  const findings = await page.evaluate<string[]>(
    'window.safevolt.getState().findings.map(f => f.id)',
  );
  expect(findings).toEqual(['finding.ladder.storage_1.rung_cracked']);
});

test('the mouse works in the close-up too', async ({ page }) => {
  await openWorld(page);
  await walkToLadder(page);
  await openCloseup(page);
  const image = page.getByTestId('closeup-image');
  // Wait until the illustration has loaded and the close-up has its size.
  await expect.poll(async () => (await image.boundingBox())?.width ?? 0).toBeGreaterThan(100);
  const box = await image.boundingBox();
  if (!box) throw new Error('no close-up image');
  // Left rail at illustration x≈52, y≈60 (of 160 × 120).
  await page.mouse.click(box.x + (52 / 160) * box.width, box.y + (60 / 120) * box.height);
  await expect(page.getByTestId('closeup-text')).toContainText('Holme: Gerade, keine Risse.');
});

test('tagging changes the world sprite; confirming with E does not reopen the menu', async ({
  page,
}) => {
  await openWorld(page);
  await walkToLadder(page);
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('verb-menu')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('verb-menu')).toHaveCount(0);
  await page.waitForTimeout(200);
  expect(await view(page)).toBeNull();
  expect((await probe(page)).entities['ladder.storage_1']).toMatchObject({
    state: 'tagged',
    frame: 3,
  });

  await page.keyboard.press('KeyE');
  await expect(page.getByRole('option')).toHaveText(['› Untersuchen']);
  await page.keyboard.press('Escape');
});

test('the world sprite does not reveal a hidden defect (criterion 5)', async ({ page }) => {
  await openWorld(page);
  await walkToLadder(page);
  const before = (await probe(page)).entities['ladder.storage_1'];
  await dispatch(page, {
    type: 'debug.set_variant',
    target: 'ladder.storage_1',
    variant: 'cracked_rung',
  });
  expect((await probe(page)).entities['ladder.storage_1']).toEqual(before);
  expect(before).toEqual({ state: 'default', frame: 2, visible: true });
});
