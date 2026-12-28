import { expect, test } from '@playwright/test';

test('opens and picks with no internet', async ({ page, context }) => {
  await page.goto('');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await page.getByText('Kitchen').first().click();
  await page.getByRole('button', { name: /Change picker/ }).click();
  await page.getByRole('button', { name: /Last bird/ }).click();
  await page.getByRole('button', { name: 'Shake the tree' }).click();
  await expect(page.locator('.stage canvas')).toBeVisible({ timeout: 25_000 });
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.locator('.winner')).toContainText('The winner is');
});
