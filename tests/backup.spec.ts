import { expect, test, type Page } from '@playwright/test';

const BACKUP = JSON.stringify({
  app: 'muz-pickle', format: 1, madeAt: '2026-12-28T06:00:00.000Z',
  lists: [{ id: 'a', name: 'Tidy up', picture: '🧹', colour: 'Berry', picker: 'globe', keepsDone: true, pickedId: null, items: [{ id: 'b', text: 'Sweep', done: false }] }],
});

test('brings lists back from a file, and refuses half of one', async ({ page }) => {
  await page.goto('');
  const choose = async (text: string) => {
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Restore from a backup' }).click();
    await (await chooser).setFiles({ name: 'muz-pickle.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  };
  await choose(BACKUP.slice(0, -30));
  await expect(page.getByRole('alert')).toContainText('Nothing was changed');
  await expect(page.getByText('Tidy up')).toHaveCount(0);
  await choose(BACKUP);
  await page.getByRole('button', { name: /^(Restore|Replace|Bring)/ }).last().click();
  await expect(page.getByText('Tidy up').first()).toBeVisible();
});

/** Opens Pickle with one list, and a stand-in for the share sheet that works or is cancelled. */
async function openWithList(page: Page, share: 'works' | 'cancelled') {
  await page.clock.install({ time: new Date('2026-12-28T10:00:00') });
  await page.addInitScript((kind) => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: () => (kind === 'works' ? Promise.resolve() : Promise.reject(new DOMException('', 'AbortError'))) });
  }, share);
  await page.goto('');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Restore from a backup' }).click();
  await (await chooser).setFiles({ name: 'muz-pickle.json', mimeType: 'application/json', buffer: Buffer.from(BACKUP) });
  await page.getByRole('button', { name: /^(Restore|Replace|Bring)/ }).last().click();
  await page.getByText('Tidy up').first().click();
  await page.getByPlaceholder(/./).first().fill('Mop');
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('button', { name: 'All lists' }).click();
  await expect(page.getByRole('button', { name: 'Backup: due' })).toBeVisible();
}

/** Four days pass, and the person comes back to Pickle, which was left open. */
async function comeBackLater(page: Page) {
  await page.clock.setFixedTime(new Date('2027-01-01T10:00:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
}

const bar = (page: Page) => page.getByRole('button', { name: /Backup overdue/ });

test('an overdue backup shows a red bar, and sharing clears it unless the file did not save', async ({ page }) => {
  await openWithList(page, 'works');
  await comeBackLater(page);
  await expect(page.getByText('Your backup is overdue.')).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await bar(page).click();
  await page.getByRole('button', { name: 'Back up now', exact: true }).click();
  await expect(page.getByText('Backed up', { exact: true })).toBeVisible();
  await expect(page.getByText('Did the file save?')).toHaveCount(0);
  await expect(bar(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'It didn’t save' }).click();
  await expect(page.getByText('There is no backup yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Back up now', exact: true }).click();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Backup: backed-up' })).toBeVisible();
});

test('the daily reminder stays open to show that it backed up', async ({ page }) => {
  await openWithList(page, 'works');
  await comeBackLater(page);
  await page.getByRole('button', { name: 'Back up now', exact: true }).click();
  await expect(page.getByText('Backed up', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'It didn’t save' })).toBeVisible();
});

test('a cancelled share is not a backup, and a download still asks', async ({ page }) => {
  await openWithList(page, 'cancelled');
  await page.getByRole('button', { name: 'Backup: due' }).click();
  await page.getByRole('button', { name: 'Back up now', exact: true }).click();
  await expect(page.getByText('There is no backup yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back up now', exact: true })).toBeVisible();
  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  await page.getByRole('button', { name: 'Back up now', exact: true }).click();
  await expect(page.getByText('Did the file save?')).toBeVisible();
  await expect(page.getByText('There is no backup yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Yes, it saved' }).click();
  await expect(page.getByText('Nothing has changed since your last backup.')).toBeVisible();
});
