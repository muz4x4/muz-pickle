import type { Shaken, Show } from '../../shows';

/** What the message over the show asks for, if anything. */
export type Asking = 'start' | 'again' | null;

interface Player {
  /** The show was opened by a shake. */
  isShaken: boolean;
  /** A computer can't be shaken, so nothing is asked there. */
  canShake: boolean;
  isShaking(): boolean;
  shakesOnce(): boolean;
  ask(asking: Asking): void;
}

/** One tap does as much as this many seconds of shaking. */
const ONE_TAP = 1.5;
/** The message stays away this long after the shaking stops, so that what is left can be seen. */
const PATIENCE = 1.5;

/** Decides when a show waits for the player. Some wait between rounds, and some move along only while they are shaken. */
export function takeTurns(show: Show, { isShaken, canShake, isShaking, shakesOnce, ask }: Player) {
  const isPlayedByShaking = 'isWaiting' in show;
  let asking: Asking = null;
  let hasShaken = false;
  let round = 0;
  let tapped = isShaken ? ONE_TAP : 0;
  let stopped = PATIENCE;
  const say = (next: Asking) => {
    if (next !== asking) ask(next);
    asking = next;
  };
  if (!isPlayedByShaking && canShake && !isShaken) say('start');

  function shakenNow(step: number): Shaken {
    if (!canShake || (shakesOnce() && (isShaken || hasShaken))) return 'alone';
    tapped -= step;
    return tapped > 0 || isShaking() ? 'by hand' : undefined;
  }

  return {
    isHeld: () => !isPlayedByShaking && asking !== null,
    /** The player has shaken, or tapped the button. */
    go(isTap: boolean): void {
      hasShaken = true;
      if (isTap) tapped = ONE_TAP;
      say(null);
    },
    next(time: number, step: number): Shaken {
      if (!isPlayedByShaking) {
        if (time >= (show.rounds?.[round] ?? Infinity)) {
          round++;
          if (canShake && !shakesOnce()) say('again');
        }
        return undefined;
      }
      const shaken = shakenNow(step);
      stopped = shaken ? 0 : stopped + step;
      if (shaken && show.isWaiting) hasShaken = true;
      say(show.isWaiting && stopped >= PATIENCE ? (hasShaken ? 'again' : 'start') : null);
      return shaken;
    },
  };
}
