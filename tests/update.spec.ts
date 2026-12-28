import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };

/** Serves the built app, and can publish a made-up new version of it. */
async function publish(): Promise<{ server: Server; address: string; release(): void }> {
  let isNew = false;
  const server = createServer((request, response) => {
    const name = (request.url ?? '').replace(/^\/muz-pickle\//, '').replace(/\?.*/, '') || 'index.html';
    readFile(join('dist', name)).then((file) => {
      let body: Buffer | string = file;
      if (isNew && name === 'index.html') body = file.toString().replace('<title>Pickle', '<title>New Pickle');
      if (isNew && name === 'sw.js') body = file.toString().replace(/("?url"?:"index\.html","?revision"?:")\w+/, '$1new').replace(/("?revision"?:")\w+(","?url"?:"index\.html")/, '$1new$2');
      response.writeHead(200, { 'content-type': TYPES[extname(name)] ?? 'application/octet-stream' }).end(body);
    }).catch(() => response.writeHead(404).end());
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  return { server, address: `http://localhost:${(server.address() as AddressInfo).port}/muz-pickle/`, release: () => (isNew = true) };
}

test('finds a new version by itself, switches only when tapped, and keeps the lists', async ({ page }) => {
  const { server, address, release } = await publish();
  await page.goto(address);
  await page.getByRole('button', { name: 'Set up my lists' }).click();
  await page.getByRole('button', { name: 'Later' }).click();
  await page.getByRole('button', { name: 'New list' }).click();
  await page.getByLabel('List name').fill('Chores');
  await page.getByRole('button', { name: 'Make the list' }).click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page).toHaveTitle('Pickle');

  release();
  // Coming back to the app is enough: nothing has to be tapped for the check.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('button', { name: 'Update' })).toBeVisible();
  await expect(page).toHaveTitle('Pickle');

  await page.getByRole('button', { name: 'Update' }).click();
  await page.getByRole('button', { name: 'Update without a backup' }).click();
  await expect(page).toHaveTitle('New Pickle');
  await expect(page.getByText('Chores').first()).toBeVisible();
  server.closeAllConnections();
  server.close();
});
