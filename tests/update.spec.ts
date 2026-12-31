import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };

const newPage = (file: Buffer) => file.toString().replace('<title>Pickle', '<title>New Pickle');
const checksum = (file: Buffer | string) => `sha384-${createHash('sha384').update(file).digest('base64')}`;

/** Serves the built app, and can publish a made-up new version of it. */
async function publish(): Promise<{ server: Server; address: string; release(): void; releaseWithOldPage(): void; pageArrives(): void }> {
  let isNew = false;
  let isPageOld = false;
  const server = createServer((request, response) => {
    const name = (request.url ?? '').replace(/^\/muz-pickle\//, '').replace(/\?.*/, '') || 'index.html';
    readFile(join('dist', name)).then(async (file) => {
      let body: Buffer | string = file;
      if (isNew && name === 'index.html') body = newPage(file);
      // Just after a release GitHub can still give the page of the version before, whose script is gone.
      if (isPageOld && name === 'index.html') body = file.toString().replace(/assets\/index-[^"]+\.js/, 'assets/index-gone.js');
      if (isNew && name === 'sw.js') body = file.toString().replace(checksum(await readFile(join('dist', 'index.html'))), checksum(newPage(await readFile(join('dist', 'index.html'))))).replace(/("?url"?:"index\.html","?revision"?:")\w+/, '$1new').replace(/("?revision"?:")\w+(","?url"?:"index\.html")/, '$1new$2');
      response.writeHead(200, { 'content-type': TYPES[extname(name)] ?? 'application/octet-stream' }).end(body);
    }).catch(() => response.writeHead(404).end());
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  return { server, address: `http://localhost:${(server.address() as AddressInfo).port}/muz-pickle/`, release: () => (isNew = true), releaseWithOldPage: () => (isNew = isPageOld = true), pageArrives: () => (isPageOld = false) };
}

const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

/** Opens a published copy with one list saved and nothing left to undo. */
async function openWithList(page: Page) {
  const site = await publish();
  await page.goto(site.address);
  await page.getByRole('button', { name: 'Set up my lists' }).click();
  await page.getByRole('button', { name: 'Later' }).click();
  await page.getByRole('button', { name: 'New list' }).click();
  await page.getByLabel('List name').fill('Chores');
  await page.getByRole('button', { name: 'Make the list' }).click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // stays on the list, with nothing to undo
  await expect(page.getByPlaceholder('Add something to do')).toBeVisible();
  await expect(page).toHaveTitle('Pickle');
  return { ...site, close: () => { site.server.closeAllConnections(); site.server.close(); } };
}

test('a new version arrives and switches by itself, on the same list, with the lists kept', async ({ page }) => {
  const { release, close } = await openWithList(page);
  release();
  await comeBack(page);
  await expect(page).toHaveTitle('New Pickle', { timeout: 30_000 });
  await expect(page.getByPlaceholder('Add something to do')).toBeVisible();
  await expect(page.getByText('Chores').first()).toBeVisible();
  close();
});

test('a new version waits for words not added yet and for Undo, says why, and switches when tapped', async ({ page }) => {
  test.setTimeout(60_000);
  const { release, close } = await openWithList(page);
  await page.getByPlaceholder('Add something to do').fill('Sweep');
  release();
  await comeBack(page);
  await page.waitForTimeout(12_000);
  await expect(page).toHaveTitle('Pickle');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('button', { name: 'All lists' }).click();
  await expect(page.getByText('waiting because you can still undo your last change')).toBeVisible();
  await page.waitForTimeout(12_000);
  await expect(page).toHaveTitle('Pickle');

  await page.getByRole('button', { name: 'Update now' }).click();
  await page.getByRole('button', { name: 'Update without a backup' }).click();
  await expect(page).toHaveTitle('New Pickle');
  await expect(page.getByText('Chores').first()).toBeVisible();
  close();
});

test('a new version that is ready takes over when Pickle is next opened', async ({ page }) => {
  const { address, release, close } = await openWithList(page);
  await page.getByPlaceholder('Add something to do').fill('Half typed');
  release();
  await comeBack(page);
  await expect.poll(() => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting)), { timeout: 20_000 }).toBe(true);
  await expect(page).toHaveTitle('Pickle');
  await page.goto(address);
  await expect(page).toHaveTitle('New Pickle');
  close();
});

test('a release that comes with the page of another version is refused, and arrives once it is whole', async ({ page }) => {
  test.setTimeout(60_000);
  const { releaseWithOldPage, pageArrives, close } = await openWithList(page);
  const look = () => page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())?.update(); });
  const held = () => page.evaluate(async () => { const found = await navigator.serviceWorker.getRegistration(); return Boolean(found?.installing ?? found?.waiting); });
  releaseWithOldPage();
  await look();
  await expect.poll(held, { timeout: 20_000 }).toBe(false);
  await page.reload();
  await expect(page.getByText('Chores').first()).toBeVisible();
  await expect(page).toHaveTitle('Pickle');
  pageArrives();
  await look().catch(() => undefined);
  await expect(page).toHaveTitle('New Pickle', { timeout: 30_000 });
  await expect(page.getByText('Chores').first()).toBeVisible();
  close();
});

test('a stored page whose script is gone repairs itself, and the lists stay', async ({ page }) => {
  const { close } = await openWithList(page);
  await page.evaluate(async () => {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        if (!new URL(request.url).pathname.endsWith('/index.html')) continue;
        const words = (await (await cache.match(request))?.text())?.replace(/assets\/index-[^"]+\.js/, 'assets/index-gone.js');
        await cache.put(request, new Response(words, { headers: { 'Content-Type': 'text/html' } }));
      }
    }
  });
  await page.reload();
  await expect(page.getByText('Chores').first()).toBeVisible({ timeout: 20_000 });
  close();
});
