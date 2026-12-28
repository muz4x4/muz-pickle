import { expect, test } from '@playwright/test';

/** Drawing in 3D is slow without a graphics chip, so this checks only that each show opens and draws. */
test.skip(({ browserName }) => browserName !== 'chromium', 'The test version of Safari has no 3D here');

for (const [name, start] of [['Snow globe', 'Shake the globe'], ['Champagne tower', 'Bump the table'], ['Last bird in the tree', 'Shake the tree']] as const) {
  test(`${name} draws, and gives a winner`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('response', (response) => { if (!response.ok()) problems.push(response.url()); });
    await page.goto('');
    await page.getByRole('button', { name: 'Try the demo' }).click();
    await page.getByText('Kitchen').first().click();
    await page.getByRole('button', { name: /Change picker/ }).click();
    await page.getByRole('button', { name }).click();
    await page.getByRole('button', { name: start }).click();
    await expect(page.locator('.stage canvas')).toBeVisible({ timeout: 25_000 });
    await page.getByRole('button', { name: 'Skip' }).click();
    await expect(page.locator('.winner h2')).not.toBeEmpty();
    expect(problems).toEqual([]);
  });
}
