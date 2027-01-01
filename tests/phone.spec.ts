import { devices, expect, test, type Page } from '@playwright/test';

test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chrome can stand in for a phone’s sensors');
test.use({ userAgent: devices['iPhone 15'].userAgent });

declare global {
  interface Window { sound?: AudioContext; asked: number; playing: number }
}

const shake = (page: Page) => page.evaluate(() => {
  window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 25, y: 0, z: 0 } }));
});

/** An iPhone asks before it shares movement, and says nothing about it until then. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.asked = 0;
    window.playing = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...when) {
      window.playing++;
      this.addEventListener('ended', () => window.playing--);
      start.apply(this, when);
    };
    Object.assign(DeviceMotionEvent, { requestPermission: () => { window.asked++; return Promise.resolve('granted'); } });
    const Real = window.AudioContext;
    window.AudioContext = class extends Real { constructor() { super(); window.sound = this; } };
  });
  await page.goto('');
});

async function openKitchen(page: Page) {
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await page.getByText('Kitchen').first().click();
}

test('a shake starts a show, with sound, and the first show mentions silent mode', async ({ page }) => {
  await openKitchen(page);
  await page.getByRole('button', { name: 'Turn on shake to start' }).click();
  await page.evaluate(() => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0, y: 0, z: 0 } })));
  await expect(page.getByText('Or give it a good shake to start')).toBeVisible();
  await shake(page);
  await expect(page.locator('.stage')).toBeVisible();
  expect(await page.evaluate(() => window.sound?.state)).toBe('running');
  await expect(page.getByText('No sound? Turn off silent mode on your iPhone.')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await shake(page);
  await page.waitForTimeout(1600); // a shake straight after another is ignored
  await shake(page);
  await expect(page.locator('.stage')).toBeVisible();
  await expect(page.getByText('No sound?')).toHaveCount(0);
});

test('a show started by a tap waits for a shake, and so does every round until told not to', async ({ page }) => {
  test.setTimeout(120_000);
  await openKitchen(page);
  await page.getByRole('button', { name: /Change picker/ }).click();
  // Pool always has a second round. Bowling needs only one ball when the winner is at the end of a row.
  await page.getByRole('button', { name: 'Pool table' }).click();
  await page.getByRole('button', { name: 'Break the balls' }).click();
  const message = page.locator('.stage-ask');
  await message.getByRole('button', { name: 'Turn on shake to start' }).click({ timeout: 25_000 }); // GitHub draws 3D slowly
  await page.evaluate(() => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0, y: 0, z: 0 } })));
  await expect(message.getByText('Shake to start!')).toBeVisible();
  await expect(message.getByRole('button', { name: 'Every time' })).toHaveAttribute('aria-pressed', 'true');
  await shake(page);
  await expect(message).toHaveCount(0);
  await expect(message.getByText('Shake again!')).toBeVisible({ timeout: 70_000 });
  await message.getByRole('button', { name: 'Only once' }).click();
  await expect(message).toHaveCount(0);
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Break the balls' }).click();
  await expect(message.getByRole('button', { name: 'Only once' })).toHaveAttribute('aria-pressed', 'true');
  await message.getByRole('button', { name: 'Break the balls' }).click();
  await expect(message).toHaveCount(0);
});

test('a shake starts every picker', async ({ page }) => {
  test.setTimeout(120_000);
  await openKitchen(page);
  await page.getByRole('button', { name: 'Turn on shake to start' }).click();
  await page.evaluate(() => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0, y: 0, z: 0 } })));
  const choose = async (index: number) => {
    await page.getByRole('button', { name: /Change picker/ }).click();
    const choices = page.getByRole('dialog').locator('.choices button');
    await choices.first().waitFor();
    const count = await choices.count();
    const name = await choices.nth(index).innerText();
    await choices.nth(index).click();
    if (name.includes('Animal race')) await page.getByRole('button', { name: 'A mix of them' }).click();
    return { count, name };
  };
  const started = new Set<string>();
  for (let index = 0, count = 1; index < count; index++) {
    const choice = await choose(index);
    count = choice.count;
    await page.waitForTimeout(1600); // a shake straight after another is ignored
    await shake(page);
    await expect(page.locator('.stage'), choice.name).toBeVisible();
    started.add(await page.locator('.stage h2').innerText());
    await page.getByRole('button', { name: 'Back' }).click();
  }
  // Surprise me is a choice too, and starts one of the twelve.
  expect(started.size).toBe(12);
});

test('shaking is asked for again after Pickle is reopened, but only by someone who turned it on', async ({ page }) => {
  await openKitchen(page);
  expect(await page.evaluate(() => window.asked)).toBe(0);
  await page.getByRole('button', { name: 'Turn on shake to start' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Try the demo' }).click();
  expect(await page.evaluate(() => window.asked)).toBe(0);
  await page.getByText('Kitchen').first().click();
  expect(await page.evaluate(() => window.asked)).toBe(1);
});

test('setup explains silent mode, tests the sound and turns on shaking', async ({ page }) => {
  await page.getByRole('button', { name: 'Set up my lists' }).click();
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Sounds & Haptics')).toBeVisible();
  await page.getByRole('button', { name: 'Test the sound' }).click();
  expect(await page.evaluate(() => window.sound?.state)).toBe('running');
  await page.getByRole('button', { name: 'I heard it' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Turn on shake to start' }).click();
  expect(await page.evaluate(() => window.asked)).toBe(1);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Make your first list')).toBeVisible();
});

test('the crowd cheers until something is tapped, and is quiet out of sight', async ({ page }) => {
  await openKitchen(page);
  await page.getByRole('button', { name: 'Pick for me' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect.poll(() => page.evaluate(() => window.playing), { timeout: 20_000 }).toBe(1); // GitHub draws 3D slowly
  await page.waitForTimeout(11_500); // longer than the recording, so it has gone round
  expect(await page.evaluate(() => window.playing)).toBe(1);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => page.evaluate(() => window.sound?.state)).toBe('suspended');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => page.evaluate(() => window.sound?.state)).toBe('running');
  await page.getByRole('button', { name: 'I’m on it' }).click();
  await expect.poll(() => page.evaluate(() => window.playing)).toBe(0);
});

test('setup starts at step 1 when opened from the Home Screen, and later counts only what is left', async ({ page }) => {
  await page.addInitScript(() => Object.assign(navigator, { standalone: true }));
  await page.reload();
  await page.getByRole('button', { name: 'Set up my lists' }).click();
  await expect(page.getByText('Setup, step 1 of 4')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Turn on the sound' })).toBeVisible();
  await page.getByRole('button', { name: 'Test the sound' }).click();
  await page.getByRole('button', { name: 'I heard it' }).click();
  await expect(page.getByText('Setup, step 1 of 4')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Setup, step 2 of 4')).toBeVisible();
  await page.getByRole('button', { name: 'Later' }).click();
  await page.getByRole('button', { name: /set up|setup/i }).first().click();
  await expect(page.getByText('Setup, step 1 of 3')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Turn on shaking' })).toBeVisible();
});

test('birds fly in by themselves, and leave only while the phone is shaken', async ({ page }) => {
  test.setTimeout(150_000);
  await openKitchen(page);
  await page.getByRole('button', { name: 'Turn on shake to start' }).click();
  await page.evaluate(() => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0, y: 0, z: 0 } })));
  await page.getByRole('button', { name: /Change picker/ }).click();
  await page.getByRole('button', { name: 'Last bird in the tree' }).click();
  await page.getByRole('button', { name: 'Shake the tree' }).click();
  const message = page.locator('.stage-ask');
  await expect(message.getByText('Shake to start!')).toBeVisible({ timeout: 40_000 });
  await shake(page);
  await expect(message).toHaveCount(0);
  await expect(message.getByText('Shake again!')).toBeVisible({ timeout: 40_000 });
  await page.evaluate(() => setInterval(() => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 20, y: 0, z: 0 } })), 50));
  await expect(page.locator('.winner')).toBeVisible({ timeout: 90_000 });
});
