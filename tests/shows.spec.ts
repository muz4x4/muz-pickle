import { expect, test } from '@playwright/test';

/** Drawing in 3D is slow without a graphics chip, so this checks only that each show opens and draws. */
// GitHub's computers draw 3D without a graphics chip, so draw a smaller picture and allow longer.
test.use({ viewport: { width: 320, height: 560 } });
test.describe.configure({ timeout: 90_000 });
test.skip(({ browserName }) => browserName !== 'chromium', 'The test version of Safari has no 3D here');

test('the race opens with every animal in it', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => { if (!response.ok()) problems.push(response.url()); });
  await page.goto('');
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await page.getByText('Kitchen').first().click();
  await page.getByRole('button', { name: /Change picker/ }).click();
  await page.getByRole('button', { name: 'Animal race' }).click();
  await page.getByRole('button', { name: 'A mix of them' }).click();
  await page.getByRole('button', { name: 'Start the race' }).click();
  await expect(page.locator('.stage canvas')).toBeVisible({ timeout: 25_000 });
  expect(problems).toEqual([]);
});

for (const [name, start] of [['Snow globe', 'Shake the globe'], ['Champagne tower', 'Bump the table'], ['Dice in a cup', 'Shake the cup'], ['Number balls', 'Start the machine'], ['Pick a card', 'Shuffle the cards'], ['Chocolate wheel', 'Spin the wheel'], ['Marbles in a bag', 'Shake the bag'], ['Bowling', 'Bowl the ball'], ['Pool table', 'Break the balls'], ['Draw straws', 'Draw a straw'], ['Last bird in the tree', 'Shake the tree']] as const) {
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

test('a show gives its graphics memory back when it closes', async ({ page }) => {
  await page.addInitScript(() => {
    const made = new Set<WebGLFramebuffer | null>();
    const { createFramebuffer, deleteFramebuffer } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.createFramebuffer = function () { const one = createFramebuffer.call(this); made.add(one); return one; };
    WebGL2RenderingContext.prototype.deleteFramebuffer = function (one) { made.delete(one); deleteFramebuffer.call(this, one); };
    Object.assign(window, { held: () => made.size });
  });
  await page.goto('');
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await page.getByText('Kitchen').first().click();
  await page.getByRole('button', { name: /Change picker/ }).click();
  await page.getByRole('button', { name: 'Pick a card' }).click();
  const held: number[] = [];
  for (let time = 0; time < 3; time++) {
    await page.getByRole('button', { name: 'Shuffle the cards' }).click();
    await expect(page.locator('.stage canvas')).toBeVisible({ timeout: 25_000 });
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Back' }).click();
    held.push(await page.evaluate(() => (window as unknown as { held(): number }).held()));
  }
  expect(held[2]).toBe(held[0]);
});

test('on a computer nothing asks for a shake, and the straws are drawn to the end', async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== 'chromium', 'The other project is an iPad');
  test.setTimeout(90_000);
  const page = await browser.newPage({ hasTouch: false, isMobile: false, viewport: { width: 900, height: 600 } });
  await page.goto(baseURL ?? '');
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await page.getByText('Kitchen').first().click();
  await expect(page.getByText('Turn on shake to start')).toHaveCount(0);
  await page.getByRole('button', { name: /Change picker/ }).click();
  await page.getByRole('button', { name: 'Draw straws' }).click();
  await page.getByRole('button', { name: 'Draw a straw' }).click();
  await expect(page.locator('.winner')).toBeVisible({ timeout: 80_000 });
  await expect(page.locator('.stage-ask')).toHaveCount(0);
  await page.close();
});
