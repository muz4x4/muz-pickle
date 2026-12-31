/** Long enough for a slow connection, so that a page on its way isn't cut off. */
const STILL_HERE_AFTER = 10_000;
const MORE_TRIES = 3;
const REOPENED_KEY = 'muz-pickle:reopened-at';
const REOPENED_FROM_KEY = 'muz-pickle:reopened-from';
const REOPENED_TO_SWITCH_KEY = 'muz-pickle:reopened-to-switch';
/** Reopening by itself doesn't always help, so it waits this long before doing it again. */
const REOPEN_AGAIN_AFTER = 10 * 60_000;
/** A new version should take over well within this. */
export const SWITCH_WITHIN = 3_000;
export const ANSWER_WITHIN = 10_000;

/**
 * Opens the page afresh, and tries again while this page is still here. In Muz Core, Safari's engine once took on a new version and
 * then never opened the page again, which left "Updating…" up for good (seen once in several hundred runs, 31 December 2026).
 */
export function reopenForSure(reload = () => location.reload()): void {
  reload();
  let triesLeft = MORE_TRIES;
  const again = setInterval(() => {
    reload();
    triesLeft -= 1;
    if (triesLeft === 0) clearInterval(again);
  }, STILL_HERE_AFTER);
}

/**
 * Moves to a version that has already downloaded, before the app shows anything. True if the page is about to reopen.
 */
export async function switchBeforeStart(): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return false;
  const waiting = (await within(SWITCH_WITHIN, navigator.serviceWorker.getRegistration()))?.waiting;
  if (!waiting) return false;
  const hasSwitched = await new Promise<boolean>((resolve) => {
    navigator.serviceWorker.addEventListener('controllerchange', () => resolve(true), { once: true });
    setTimeout(() => resolve(false), SWITCH_WITHIN);
    waiting.postMessage({ type: 'SKIP_WAITING' });
  });
  if (hasSwitched) reopenForSure();
  return hasSwitched;
}

/** Gives undefined if there is no answer in time, or it fails. A phone that has slept may never answer. */
export function within<T>(time: number, answer: Promise<T> | undefined): Promise<T | undefined> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(undefined), time);
    Promise.resolve(answer).then(resolve, () => resolve(undefined));
  });
}

export function canUpdate(): boolean {
  return 'serviceWorker' in navigator && import.meta.env.PROD;
}

/** Compares numbers such as 0.9.1 and 0.10.0 part by part. */
export function isNewer(published: string, current: string): boolean {
  return published.localeCompare(current, 'en', { numeric: true }) > 0;
}

/** Kept only until the app is closed. `isToSwitch` is false when the new version wasn't here yet, so opening afresh was to get it. */
export function noteReopening(version: string, isToSwitch: boolean): void {
  sessionStorage.setItem(REOPENED_KEY, String(Date.now()));
  sessionStorage.setItem(REOPENED_FROM_KEY, version);
  sessionStorage.setItem(REOPENED_TO_SWITCH_KEY, String(isToSwitch));
}

/** True if this version has already opened itself afresh, and is still here. */
export function hasReopenedFrom(version: string): boolean {
  return sessionStorage.getItem(REOPENED_FROM_KEY) === version;
}

export function wasReopenedToSwitch(): boolean {
  return sessionStorage.getItem(REOPENED_TO_SWITCH_KEY) !== 'false';
}

/** An older version's try brought this one, so it worked, and must not delay the next version. */
export function hasJustReopenedFrom(version: string): boolean {
  return hasReopenedFrom(version) && Date.now() - Number(sessionStorage.getItem(REOPENED_KEY)) < REOPEN_AGAIN_AFTER;
}

export async function publishedVersion(): Promise<string | null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store', signal: AbortSignal.timeout(ANSWER_WITHIN) });
    const { version } = (await response.json()) as { version?: unknown };
    return typeof version === 'string' ? version : null;
  } catch {
    return null;
  }
}

/**
 * True if the site gives a page and that page's script. Just after a release it can still give the page of the version
 * before, whose script is gone. `start-help.js` asks the same, but can't share this, because it runs when the app can't.
 */
export async function isWholeOnline(): Promise<boolean> {
  // The stored files answer for the usual address, so this adds something they don't know.
  const ask = (address: string, method: string) => fetch(`${address}?fresh=${Date.now()}`, { cache: 'no-store', method, signal: AbortSignal.timeout(ANSWER_WITHIN) });
  try {
    const page = await ask(import.meta.env.BASE_URL, 'GET');
    const script = page.ok && /<script type="module"[^>]* src="([^"]+)"/.exec(await page.text())?.[1];
    return Boolean(script) && (await ask(script || '', 'HEAD')).ok;
  } catch {
    return false;
  }
}
