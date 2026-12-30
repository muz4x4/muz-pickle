const REOPENED_KEY = 'muz-pickle:reopened-at';
const REOPENED_FROM_KEY = 'muz-pickle:reopened-from';
/** Reopening by itself doesn't always help, so it waits this long before doing it again. */
const REOPEN_AGAIN_AFTER = 10 * 60_000;
/** A new version should take over well within this. */
export const SWITCH_WITHIN = 3_000;
export const ANSWER_WITHIN = 10_000;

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
  if (hasSwitched) location.reload();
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

/** Kept only until the app is closed. */
export function noteReopening(version: string): void {
  sessionStorage.setItem(REOPENED_KEY, String(Date.now()));
  sessionStorage.setItem(REOPENED_FROM_KEY, version);
}

/** True if this version has already opened itself afresh, and is still here. */
export function hasReopenedFrom(version: string): boolean {
  return sessionStorage.getItem(REOPENED_FROM_KEY) === version;
}

export function hasJustReopened(): boolean {
  return Date.now() - Number(sessionStorage.getItem(REOPENED_KEY)) < REOPEN_AGAIN_AFTER;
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
