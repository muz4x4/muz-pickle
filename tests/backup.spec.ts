import { expect, test } from '@playwright/test';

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
