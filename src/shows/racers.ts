import type { RacerId } from '../domain';

export interface Racer {
  /** Its width in the race, in metres. The small ones are made bigger, so that everybody can be seen. */
  width: number;
  /** Where its number is pinned on the film, and how big. */
  number: readonly [u: number, v: number, size: number];
  stepsPerMetre: number;
  /** Seen from above. */
  isFlat?: boolean;
  /** How high it leaps in each step, in metres. It only gets along while it is in the air. */
  leap?: number;
  /** What it calls out when it wins. */
  voice?: string;
}

export const RACERS: Record<RacerId, Racer> = {
  cockroach: { width: 1.78, number: [0.27, 0.36, 0.24], stepsPerMetre: 2.8, isFlat: true },
  toad: { voice: 'toad', width: 1.58, number: [0.49, 0.54, 0.27], stepsPerMetre: 0.85, leap: 0.45 },
  rabbit: { width: 1.3, number: [0.5, 0.42, 0.22], stepsPerMetre: 0.62 },
  dog: { voice: 'dog', width: 2, number: [0.42, 0.56, 0.24], stepsPerMetre: 0.62 },
  cat: { voice: 'cat', width: 1.35, number: [0.42, 0.66, 0.25], stepsPerMetre: 1.1 },
  chicken: { voice: 'rooster', width: 0.98, number: [0.49, 0.47, 0.25], stepsPerMetre: 1.4 },
  duck: { voice: 'duck', width: 0.89, number: [0.5, 0.5, 0.26], stepsPerMetre: 2.2 },
  wombat: { width: 1.2, number: [0.4, 0.56, 0.27], stepsPerMetre: 1.5 },
  crab: { width: 1.1, number: [0.5, 0.72, 0.22], stepsPerMetre: 1.4 },
  lizard: { width: 2.1, number: [0.5, 0.68, 0.2], stepsPerMetre: 0.9 },
};
