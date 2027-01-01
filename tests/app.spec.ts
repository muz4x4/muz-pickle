import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => { throw error; });
  await page.goto('');
});

async function makeList(page: Page, name: string, ...items: string[]): Promise<void> {
  await page.getByRole('button', { name: 'Set up my lists' }).click();
  await page.getByRole('button', { name: 'Later' }).click();
  await page.getByRole('button', { name: 'New list' }).click();
  await page.getByLabel('List name').fill(name);
  await page.getByRole('button', { name: 'Make the list' }).click();
  for (const item of items) {
    await page.getByPlaceholder('Add something to do').fill(item);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
  }
}

/** What is really in the device's storage, not what the screen says. */
const savedLists = (page: Page) => page.evaluate(() => new Promise<string>((resolve, reject) => {
  const opening = indexedDB.open('muz-pickle');
  opening.onerror = () => reject(opening.error);
  opening.onsuccess = () => {
    const reading = opening.result.transaction('books').objectStore('books').get('real');
    reading.onsuccess = () => {
      opening.result.close();
      resolve(JSON.stringify(reading.result));
    };
  };
}));

test('picks something, ticks it off, and still knows after a reload', async ({ page }) => {
  await makeList(page, 'Chores', 'Sweep', 'Dust');
  await page.getByRole('button', { name: 'Pick for me' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  const winner = await page.locator('.winner h2').innerText();
  expect(['Sweep', 'Dust']).toContain(winner);
  await page.getByRole('button', { name: 'Done already' }).click();
  await expect(page.getByText('Done (1)')).toBeVisible();
  await expect.poll(() => savedLists(page)).toContain('"done":true');
  await page.reload();
  await expect(page.getByText('1 of 2 to go')).toBeVisible();
  await page.getByText('Chores').first().click();
  await expect(page.getByText('Done (1)')).toBeVisible();
});

test('keeps the demo apart from real lists', async ({ page }) => {
  await makeList(page, 'Chores', 'Sweep');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /demo/i }).click();
  await expect(page.getByText('House inside').first()).toBeVisible();
  await expect(page.getByText('Chores')).toHaveCount(0);
  await page.getByRole('button', { name: 'My lists' }).click();
  await expect(page.getByText('Chores').first()).toBeVisible();
  await expect(page.getByText('House inside')).toHaveCount(0);
});

test('lets someone choose which animals race', async ({ page }) => {
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await page.getByText('Kitchen').first().click();
  await page.getByRole('button', { name: /Change picker/ }).click();
  await page.getByRole('button', { name: /Animal race/ }).click();
  await page.getByRole('button', { name: 'Wombats' }).click();
  await expect(page.getByRole('button', { name: 'Start the race' })).toBeVisible();
});

test('every item of a long list shows while the picker runs, upright and sideways', async ({ page }) => {
  await makeList(page, 'Chores');
  await page.getByPlaceholder('Add something to do').evaluate((box, text) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', text);
    box.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  }, Array.from({ length: 30 }, (_, index) => `Job ${index + 1}`).join('\n'));
  await page.getByRole('button', { name: 'Pick for me' }).click();
  for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    await expect(async () => {
      const key = page.locator('.key');
      expect(await key.locator('li').count()).toBe(30);
      expect(await key.evaluate((list) => list.scrollHeight - list.clientHeight)).toBeLessThanOrEqual(1);
      await expect(key.getByText('Job 30', { exact: true })).toBeInViewport({ ratio: 1 });
    }).toPass({ timeout: 10_000 });
  }
});

test('the top edge has what iOS needs to leave out its blur, and nobody sees or feels it', async ({ page }) => {
  const edge = page.locator('.top-edge');
  await expect(edge).toBeHidden();
  // An icon can be without the manifest that display-mode goes by, so Apple's own answer has to be enough.
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  // Safari's engine reports an error when a reload cuts off the check for a new version.
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(edge).toBeVisible();
  expect(await edge.boundingBox()).toEqual({ x: 0, y: 0, width: page.viewportSize()?.width, height: 12 });
  await expect(edge).toHaveCSS('position', 'fixed');
  await expect(edge).toHaveCSS('background-color', 'rgb(31, 58, 48)');
  await expect(edge).toHaveCSS('background-clip', 'text');
  const found = await edge.evaluate((part) => {
    const isOnTop = () => document.elementFromPoint(innerWidth / 2, 4) === part;
    const isTapped = isOnTop();
    part.style.pointerEvents = 'auto';
    return { isTapped, isInFront: isOnTop() };
  });
  expect(found).toEqual({ isTapped: false, isInFront: true });
  // The page fills the screen, and no more.
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(page.viewportSize()?.height);
  // Settings says what the device reports, for a copy that is still blurred.
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByText('Screen: browser, strip 12, top 0')).toBeVisible();
});
