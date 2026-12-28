import type { RacerId } from '../domain';
import type { Bend } from './cutout';
import { clamp } from './maths';

const { sin, cos, max, abs, PI } = Math;

/** Where a leg joins the photo, from tail (0) to nose (1), and how far through its step it is when the others start. */
type Leg = readonly [at: number, start: number];

/** Swings the legs below `hip`. Parts between two legs follow the nearer one more. */
function step(legs: readonly Leg[], hip: number, reach: number, lift: number, beat: number): Bend {
  return (u, v) => {
    const down = clamp((hip - v) / hip);
    if (!down) return [0, 0];
    let [weight, forward, up] = [1e-6, 0, 0];
    for (const [at, start] of legs) {
      const near = Math.exp(-(((u - at) / 0.07) ** 2));
      weight += near;
      forward += near * sin(beat + start * 2 * PI);
      up += near * max(0, cos(beat + start * 2 * PI));
    }
    return [(down * reach * forward) / weight, (down * lift * up) / weight];
  };
}

const add = (...bends: Bend[]): Bend => (u, v) =>
  bends.reduce<readonly [number, number]>(([x, y], bend) => { const [right, up] = bend(u, v); return [x + right, y + up]; }, [0, 0]);

/** Rocks from nose to tail, arches the back and stretches out, as a galloping body does. */
const gallop = (beat: number, rock: number, arch: number, stretch: number): Bend => (u, v) => {
  const across = u - 0.5;
  return [across * stretch * sin(beat), across * rock * cos(beat) + (across * across * 4 - 0.35) * arch * -sin(beat) * (0.4 + v) + max(0, sin(beat)) * 0.08];
};

const sway = (beat: number, amount: number): Bend => (_, v) => [(v - 0.3) * amount * sin(beat), abs(sin(beat)) * amount * 0.5];

/** Crouch, leap, fly, land. `ground` is how much of each hop is spent on the ground. */
function hop(beat: number, high: number, ground: number): Bend {
  const part = (beat / (2 * PI)) % 1;
  const air = clamp((part - ground) / (1 - ground));
  const fly = sin(air * PI);
  const crouch = air ? 0 : sin((part / ground) * PI) * 0.13;
  return (u, v) => [(u - 0.5) * (fly * 0.2 + crouch * 0.4) + (v - 0.4) * -0.12 * fly, fly * high - v * crouch + (u - 0.5) * 0.35 * cos(air * PI) * (air ? 1 : 0) - v * fly * 0.08];
}

export interface Racer {
  /** Its width in the race, in metres. The small ones are made bigger, so that everybody can be seen. */
  width: number;
  /** Where its number is pinned on the photo, and how big. */
  number: readonly [u: number, v: number, size: number];
  stepsPerMetre: number;
  isFlat?: boolean;
  /** What it calls out when it wins. */
  voice?: string;
  gait(beat: number): Bend;
}

export const RACERS = {
  cockroach: {
    width: 1.75, number: [0.26, 0.38, 0.24], stepsPerMetre: 3.2, isFlat: true,
    gait: (beat) => (u, v) => {
      const side = v - 0.38;
      const out = clamp((abs(side) - 0.13) / 0.14) * clamp((0.52 - u) * 12);
      const feeler = clamp((u - 0.5) * 2);
      return [out * 0.045 * sin(beat + u * 34 + (side > 0 ? PI : 0)), feeler * feeler * 0.12 * sin(beat * 0.31 + side * 3) + (0.25 - u) * 0.02 * sin(beat)];
    },
  },
  toad: { voice: 'toad', width: 0.85, number: [0.4, 0.55, 0.27], stepsPerMetre: 0.75, gait: (beat) => hop(beat, 0.5, 0.35) },
  rabbit: {
    width: 0.95, number: [0.36, 0.5, 0.25], stepsPerMetre: 0.7,
    gait: (beat) => add(gallop(beat, 0.28, 0.1, 0.16), step([[0.3, 0], [0.42, 0.06], [0.58, 0.5], [0.7, 0.56]], 0.42, 0.16, 0.05, beat)),
  },
  dog: {
    voice: 'dog', width: 1.35, number: [0.42, 0.68, 0.27], stepsPerMetre: 0.55,
    gait: (beat) => add(gallop(beat, 0.2, 0.13, 0.12), step([[0.28, 0], [0.38, 0.08], [0.52, 0.5]], 0.55, 0.13, 0.05, beat)),
  },
  cat: {
    voice: 'cat', width: 1.15, number: [0.3, 0.68, 0.26], stepsPerMetre: 0.9,
    gait: (beat) => add(sway(beat, 0.03), step([[0.09, 0], [0.24, 0.5], [0.5, 0.25], [0.84, 0.75]], 0.52, 0.085, 0.07, beat)),
  },
  chicken: {
    voice: 'rooster', width: 0.72, number: [0.58, 0.45, 0.25], stepsPerMetre: 1.5,
    gait: (beat) => add(sway(beat, 0.05), step([[0.64, 0]], 0.3, 0.16, 0.05, beat), (_, v) => [clamp((v - 0.68) * 4) * 0.07 * sin(beat * 2), 0]),
  },
  duck: {
    voice: 'duck', width: 0.85, number: [0.42, 0.45, 0.26], stepsPerMetre: 1.5,
    gait: (beat) => add(sway(beat, 0.08), step([[0.52, 0], [0.72, 0.5]], 0.27, 0.11, 0.09, beat)),
  },
  wombat: {
    width: 1.15, number: [0.36, 0.55, 0.27], stepsPerMetre: 1.1,
    gait: (beat) => add(gallop(beat, 0.07, 0.03, 0.02), step([[0.13, 0], [0.55, 0.5], [0.76, 0]], 0.3, 0.07, 0.07, beat)),
  },
  crab: {
    width: 0.95, number: [0.5, 0.72, 0.22], stepsPerMetre: 1.8,
    gait: (beat) => add(
      (_, v) => [0, v > 0.5 ? 0.025 * sin(beat * 2) : 0],
      step([[0.06, 0], [0.22, 0.5], [0.76, 0.25], [0.86, 0.75], [0.96, 0]], 0.62, 0.05, 0.11, beat),
    ),
  },
  lizard: {
    width: 1.9, number: [0.6, 0.72, 0.2], stepsPerMetre: 1.1,
    gait: (beat) => add(
      step([[0.47, 0], [0.81, 0.5]], 0.5, 0.045, 0.2, beat),
      (u) => [0.012 * sin(beat + u * 7), clamp(0.42 - u) * 0.55 * sin(beat + u * 9) + clamp(u - 0.82) * 0.7 * sin(beat)],
    ),
  },
} satisfies Record<RacerId, Racer>;
