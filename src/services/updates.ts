import { createQuietMoment } from './quietMoment';
import { ANSWER_WITHIN, canUpdate, hasJustReopenedFrom, hasReopenedFrom, isNewer, isWholeOnline, noteReopening, publishedVersion, reopenForSure, SWITCH_WITHIN, wasReopenedToSwitch, within } from './reopening';
import { createStore, type Store } from './store';

const CHECK_EVERY = 30 * 60_000;
/** How often a download is looked at. A device that slept can miss the event that says it finished. */
const LOOK_EVERY = 5_000;
const SLOW_AFTER = 60_000;
/** Waits this long after each failed download. After the last, it waits for the next check. */
const RETRY_AFTER = [10_000, 60_000, 5 * 60_000];
/**
 * When a newer version is out but the browser finds nothing, it looks again 1, 5 and 10 minutes after the first time. For up to
 * 10 minutes after a release GitHub can give the new number with the old files, and that needs only a later look.
 */
const LOOK_AGAIN_AFTER = [60_000, 4 * 60_000, 5 * 60_000];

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
export function createUpdates(version: string, mayReopen: () => boolean, reopen: () => void = reopenForSure): Updates {
  const state = createStore<UpdateState>({ stage: 'current' });
  let registration: ServiceWorkerRegistration | undefined;
  let isSwitching = false;
  let watching: ReturnType<typeof setInterval> | undefined;
  let takingOver: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let looks = 0;
  let lookingAgain: ReturnType<typeof setTimeout> | undefined;
  /** A newer version is out, but the browser hasn't brought it. The app then says it is ready, and gets it by reopening. */
  let isCutOff = false;

  /** Opening afresh can be what brought the new version here. Letting it take over is then a step not tried yet. */
  const isNewStep = () => Boolean(registration?.waiting) && !isCutOff && !wasReopenedToSwitch();

  const quietMoment = createQuietMoment({
    isWanted: () => !isSwitching && (state.get().stage === 'ready' || isStuck()) && (isNewStep() || !hasJustReopenedFrom(version)) && !(isCutOff && hasReopenedFrom(version)),
    isAllowed: () => !document.hidden && mayReopen(),
    run: () => (isStuck() ? reopenStuck() : switchNow()),
  });

  function isStuck(): boolean {
    const now = state.get();
    return now.stage === 'downloading' && now.isSlow;
  }

  function reopenStuck(): void {
    isSwitching = true;
    noteReopening(version, registration?.waiting != null);
    reopen();
  }

  /**
   * Opening afresh is the gentlest, so it comes first. If this version has already tried that, the browser lets go of
   * the version it holds and loads the app from its address. Saved data is kept apart from that, so it stays.
   */
  async function switchCutOff(): Promise<void> {
    if (hasReopenedFrom(version)) {
      // Without its stored copy the app needs the internet to open, so make sure that all of it is there.
      if ((await publishedVersion()) === null || !(await isWholeOnline())) {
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
    if (!registration?.waiting) return isCutOff ? void switchCutOff() : reopenStuck();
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

  /**
   * False while the first version ever is being stored, because there is nothing to update from. After that, a page can
   * still have no controller: a new copy of the app has none until it is opened a second time (seen on an iPhone with
   * Muz Core, 31 December 2026).
   */
  const isStored = () => navigator.serviceWorker.controller !== null || Boolean(registration?.active);

  function follow(worker: ServiceWorker | null | undefined): void {
    if (!worker) return;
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
    if (wait !== undefined) setTimeout(() => void look(), wait);
  }

  /** Asks for the browser's record of this app's versions. It may never answer, so nothing else waits for it. */
  async function connect(): Promise<void> {
    const found = await within(ANSWER_WITHIN, navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' }));
    if (!found || registration) return;
    registration = found;
    registration.addEventListener('updatefound', () => { if (isStored()) follow(registration?.installing); });
    if (!isStored()) return;
    if (registration.waiting) announce();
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
    setInterval(() => void look(), CHECK_EVERY);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      void look();
      quietMoment.cameBack();
    });
    for (const event of ['pointerdown', 'pointermove', 'touchmove', 'keydown', 'wheel']) window.addEventListener(event, quietMoment.touched, { passive: true });
    quietMoment.start();
    await connect();
    // Always, because a new version can take over just as this page opens. Nothing here hears of that, so an old page would
    // stay until the next look, half an hour later (seen in Muz Core, 31 December 2026). It also shows whether opening afresh worked.
    void look(true);
  }

  /** `isPatient` is for a look that the user didn't ask for. It waits for later ones before it says that something is wrong. */
  async function find(isPatient: boolean): Promise<CheckResult> {
    if (!canUpdate()) return 'newest';
    if (!registration) await connect();
    const [, published] = await Promise.all([within(ANSWER_WITHIN, registration?.update()), publishedVersion()]);
    // A device that slept can miss the events that say a version is on its way or here.
    if (state.get().stage === 'current' && registration?.waiting && isStored()) announce();
    if (state.get().stage === 'current' && isStored()) follow(registration?.installing);
    if (state.get().stage !== 'current') return 'found';

    if (published === null) return 'failed';
    if (!isNewer(published, version)) return 'newest';
    // A failed download has its own tries first.
    if (failures > 0 && failures <= RETRY_AFTER.length) return 'failed';
    // The first version to be stored can be newer than this page. Opening afresh before it is here would only bring this one back.
    if (registration?.installing) {
      follow(registration.installing);
      return 'found';
    }
    if (isPatient && lookAgainLater()) return 'found';
    isCutOff = true;
    state.set({ stage: 'ready', version: published });
    return 'found';
  }

  /** False once it has looked often enough. */
  function lookAgainLater(): boolean {
    if (lookingAgain) return true;
    const wait = LOOK_AGAIN_AFTER[looks];
    if (wait === undefined) return false;
    looks += 1;
    lookingAgain = setTimeout(() => {
      lookingAgain = undefined;
      void look();
    }, wait);
    return true;
  }

  /** The app's own look. On its first find it opens afresh at once, but not while it is still opening, or if that was tried. */
  const look = (isOpening = false) => find(isOpening || hasReopenedFrom(version));
  const check = () => find(false);

  void start().catch(() => undefined);

  return { version, state, check, switchNow };
}
