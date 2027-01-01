import { between, shuffled } from './maths';
import { loadSounds, playSound } from './sound';

/** How long each kind's call lasts, in seconds. */
const CALLS = { corella: 2.7, galah: 1, cockatoo: 2, kookaburra: 5.4, lorikeet: 3.2, magpie: 2.6 };
/** Small birds all round chirp for this long. */
const CHIRPING = 12.8;
/** Seconds between one bird starting to call and the next. */
const GAP = [0.35, 0.8] as const;

export type BirdKind = keyof typeof CALLS;
export const loadBirdSounds = () => loadSounds([...Object.keys(CALLS), 'flap1', 'flap2', 'flap3', 'chirping']);

/** The birds in the tree call one after another, each with its own kind's voice. */
export function makeChorus() {
  let next = 0;
  const quietFrom = new Map<BirdKind, number>();
  let chirpsUntil = 0;

  function call(kind: BirdKind, time: number, loudness: number): void {
    quietFrom.set(kind, time + CALLS[kind]);
    void playSound(kind, { loudness, rate: between(0.95, 1.06) });
  }

  return {
    call,
    /** Lets one of the perched birds call, if it is time and its kind isn't already calling. */
    sing(perched: readonly BirdKind[], time: number): void {
      if (time >= chirpsUntil) {
        chirpsUntil = time + CHIRPING;
        void playSound('chirping', { loudness: 0.5, lasting: CHIRPING });
      }
      if (time < next) return;
      const [kind] = shuffled(perched.filter((one) => time >= (quietFrom.get(one) ?? 0)));
      if (!kind) return;
      next = time + between(...GAP);
      call(kind, time, 0.75);
    },
  };
}

/** Wings beating hard as a bird gets away. In a crowd each is a little quieter, so that it isn't one long roar. */
export const flap = (birds: number) =>
  void playSound(`flap${1 + Math.floor(between(0, 3))}`, { loudness: Math.max(0.6, 1.1 - birds * 0.025), rate: between(0.85, 1.2) });
