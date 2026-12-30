import { createQuietMoment } from './quietMoment';
import { ANSWER_WITHIN, canUpdate, hasJustReopened, hasReopenedFrom, isNewer, noteReopening, publishedVersion, SWITCH_WITHIN, within } from './reopening';
import { createStore, type Store } from './store';

const CHECK_EVERY = 30 * 60_000;
/** How often a download is looked at. A device that slept can miss the event that says it finished. */
const LOOK_EVERY = 5_000;
const SLOW_AFTER = 60_000;
/** Waits this long after each failed download. After the last, it waits for the next check. */
const RETRY_AFTER = [10_000, 60_000, 5 * 60_000];

export type UpdateState =
  | { stage: 'current' }
  | { stage: 'downloading'; isSlow: boolean }
  | { stage: 'ready'; version: string | null };

/** `failed` covers no answer from the app's address, and a version that is there but couldn't be fetched. */
export type CheckResult = 'found' | 'newest' | 'failed';

export interface Updates {
  version: string;
  state: Store<UpdateState>;
  check(): Promise<CheckResult>;
  /** Reopens the app on the new version. Saved data stays. */
  switchNow(): void;
}

/**
 * New versions download by themselves in the background, and the app switches at the first quiet moment
 * when `mayReopen` says nothing is half done. The user can also switch at once.
 *
 * An iPhone or iPad that slept can lose touch with its downloads: one looks endless, a new version never takes
 * over, or the browser says nothing is new. So each check also reads the published version number and trusts that,
 * and the app opens itself afresh, which fixes it.
 */
export function createUpdates(version: string, mayReopen: () => boolean, reopen = () => location.reload()): Updates {
  const state = createStore<UpdateState>({ stage: 'current' });
  let registration: ServiceWorkerRegistration | undefined;
  let isSwitching = false;
  let watching: ReturnType<typeof setInterval> | undefined;
  let takingOver: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  /** A newer version is out, but the browser hasn't brought it. The app then says it is ready, and gets it by reopening. */
  let isCutOff = false;

  const quietMoment = createQuietMoment({
    isWanted: () => !isSwitching && (state.get().stage === 'ready' || isStuck()) && !hasJustReopened() && !(isCutOff && hasReopenedFrom(version)),
    isAllowed: () => !document.hidden && mayReopen(),
    run: () => (isStuck() ? reopenStuck() : switchNow()),
  });

  function isStuck(): boolean {
    const now = state.get();
    return now.stage === 'downloading' && now.isSlow;
  }

  function reopenStuck(): void {
    isSwitching = true;
    noteReopening(version);
    reopen();
  }

  /**
   * Opening afresh is the gentlest, so it comes first. If this version has already tried that, the browser lets go of
   * the version it holds and loads the app from its address. Saved data is kept apart from that, so it stays.
   */
  async function switchCutOff(): Promise<void> {
    if (hasReopenedFrom(version)) {
      // Without its stored copy the app needs the internet to open, so make sure that it is there.
      if ((await publishedVersion()) === null) {
        isSwitching = false;
        isCutOff = false;
        return state.set({ stage: 'current' });
      }
      await within(ANSWER_WITHIN, registration?.unregister());
    }
    reopenStuck();
  }

  function switchNow(): void {
    isSwitching = true;
    if (!registration?.waiting) return isCutOff ? void switchCutOff() : reopen();
    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    // The new version should take over at once. If not, opening afresh gives it another chance to.
    takingOver = setTimeout(reopenStuck, SWITCH_WITHIN);
  }

  /** Ready at once. The number is only for show, so nothing waits for it. */
  function announce(): void {
    clearInterval(watching);
    failures = 0;
    isCutOff = false;
    state.set({ stage: 'ready', version: null });
    void publishedVersion().then((published) => {
      if (published && state.get().stage === 'ready') state.set({ stage: 'ready', version: published });
    });
  }

  function follow(worker: ServiceWorker | null): void {
    // With no controller this is the first visit, so there is nothing to update from.
    if (!worker || !navigator.serviceWorker.controller) return;
    clearInterval(watching);
    isCutOff = false;
    const startedAt = Date.now();
    state.set({ stage: 'downloading', isSlow: false });

    const look = () => {
      if (state.get().stage !== 'downloading') return;
      if (registration?.waiting) return announce();
      if (worker.state === 'redundant') return retryLater();
      if (worker.state !== 'installing') return announce();
      if (Date.now() - startedAt >= SLOW_AFTER) state.set({ stage: 'downloading', isSlow: true });
    };
    worker.addEventListener('statechange', look);
    watching = setInterval(look, LOOK_EVERY);
  }

  function retryLater(): void {
    clearInterval(watching);
    // A newer version still has its own turn.
    if (registration?.installing) return follow(registration.installing);
    state.set({ stage: 'current' });
    const wait = RETRY_AFTER[failures];
    failures += 1;
    if (wait !== undefined) setTimeout(() => void check(), wait);
  }

  /** Asks for the browser's record of this app's versions. It may never answer, so nothing else waits for it. */
  async function connect(): Promise<void> {
    const found = await within(ANSWER_WITHIN, navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' }));
    if (!found || registration) return;
    registration = found;
    registration.addEventListener('updatefound', () => follow(registration?.installing ?? null));
    if (registration.waiting && navigator.serviceWorker.controller) announce();
    follow(registration.installing);
  }

  async function start(): Promise<void> {
    if (!canUpdate()) return;
    const hadController = navigator.serviceWorker.controller !== null;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (isSwitching) {
        clearTimeout(takingOver);
        return reopen();
      }
      // Another window switched, which leaves this one an old page on the new version's files.
      if (hadController) announce();
    });
    setInterval(() => void check(), CHECK_EVERY);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      void check();
      quietMoment.cameBack();
    });
    for (const event of ['pointerdown', 'pointermove', 'touchmove', 'keydown', 'wheel']) window.addEventListener(event, quietMoment.touched, { passive: true });
    quietMoment.start();
    await connect();
    // It opened itself afresh to get a new version, so see whether that worked.
    if (hasReopenedFrom(version)) void check();
  }

  async function check(): Promise<CheckResult> {
    if (!canUpdate()) return 'newest';
    if (!registration) await connect();
    const [, published] = await Promise.all([within(ANSWER_WITHIN, registration?.update()), publishedVersion()]);
    // A device that slept can miss the events that say a version is on its way or here.
    if (state.get().stage === 'current' && registration?.waiting && navigator.serviceWorker.controller) announce();
    if (state.get().stage === 'current') follow(registration?.installing ?? null);
    if (state.get().stage !== 'current') return 'found';

    if (published === null) return 'failed';
    if (!isNewer(published, version)) return 'newest';
    // A failed download has its own tries first.
    if (failures > 0 && failures <= RETRY_AFTER.length) return 'failed';
    isCutOff = true;
    state.set({ stage: 'ready', version: published });
    return 'found';
  }

  void start().catch(() => undefined);

  return { version, state, check, switchNow };
}
