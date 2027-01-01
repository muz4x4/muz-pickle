import { clamp, ease, mix } from './maths';

/** What a bird is doing at one moment. Places are metres from where it perches, for a bird that faces left. */
export interface Flying {
  frame: number;
  right: number;
  up: number;
  /** In radians. The film was taken on a sloping branch, so a perched bird is turned level. */
  turn: number;
}

const SPEED = 24;
const LEVEL = -0.36;
const APPROACH = 1.55;
/** Frames: 0 to 4 turn its head, 5 to 21 open its wings, and the last four are one wing beat. */
const PERCHED = 5;
const AIRBORNE = 22;
const LAST = 28;
const beatFrame = (beats: number) => LAST - 3 + (((Math.floor(beats) % 4) + 4) % 4);
/** Where the filmed bird really was in the first frames after it let go. */
const AWAY = [[0.11, 0.16], [0.17, 0.19], [0.36, 0.3], [0.5, 0.49], [0.56, 0.58], [0.7, 0.69], [0.86, 0.75]] as const;

/** From letting go to being well out of the picture, and from coming into the picture to folding its wings. */
export const LEAVING = 2.2;
export const ARRIVING = APPROACH + (AIRBORNE - PERCHED) / SPEED;

const look = (time: number, from: number, to: number) => ease(clamp((time - from) / 0.45)) - ease(clamp((time - to) / 0.5));

/** Looks round and back again every few seconds, breathing all the while. */
function perched(time: number, beat: number): Flying {
  const round = (time + beat) % 4.6;
  return { frame: mix(PERCHED + 1.9, 0, look(round, 0.9, 2.4)), right: 0, up: Math.sin((time + beat) * 2.6) * 0.004, turn: LEVEL };
}

/** The film of it taking off, played backwards. `left` is the time until it is down and still. */
function landing(left: number): Flying {
  const folding = ARRIVING - APPROACH;
  if (left < folding) {
    const high = clamp((left - folding + 7 / SPEED) * (SPEED / 7));
    return { frame: PERCHED + left * SPEED, right: 0, up: 0.3 * high * high, turn: LEVEL };
  }
  const far = (left - folding) / APPROACH;
  return { frame: beatFrame(1 - (left - folding) * 19), right: 3.4 * far ** 1.35, up: 0.3 + far ** 1.2 - 0.35 * Math.sin(far * Math.PI), turn: mix(LEVEL * 0.9, 0.12, clamp(far * 3)) };
}

function leaving(time: number): Flying {
  const frame = PERCHED + time * SPEED;
  const gone = frame - AIRBORNE;
  const [first] = AWAY;
  if (gone < 0) {
    const off = clamp((gone + 3) / 3);
    return { frame, right: -first[0] * off, up: first[1] * off, turn: LEVEL };
  }
  const at = Math.min(Math.floor(gone), AWAY.length - 1);
  const [x, y] = AWAY[at] ?? first;
  const [nextX, nextY] = AWAY[at + 1] ?? [x + 0.125, y + 0.05];
  const part = gone - at;
  return { frame: frame > LAST ? beatFrame(gone - 7) : frame, right: -mix(x, nextX, part), up: mix(y, nextY, part), turn: mix(LEVEL, -0.05, clamp(gone / 6)) };
}

/** A film with only two parts: `looks` frames of it perched, turning its head, and then `beat` frames of its wings from up to down. */
export interface Wings {
  looks: number;
  beat: number;
  /** The frames are a whole beat, down and up again, and are played round and round. */
  isWhole?: boolean;
}

/** It crouches for this long before it goes. */
export const CROUCH = 0.16;
const BEATS = 5.5;
/** How far it leans forward, in radians, when it is flying along and not climbing or braking. */
const LEAN = 0.42;

/** Wings down and up again. */
function beating({ looks, beat, isWhole }: Wings, time: number) {
  const part = (((time * BEATS) % 1) + 1) % 1;
  return looks + (isWhole ? part : 1 - Math.abs(1 - 2 * part)) * (beat - 0.01);
}

function winging(time: number, leaves: number, beat: number, wings: Wings): Flying {
  const still = { frame: wings.looks - 1, right: 0, turn: 0 };
  if (time < 0) {
    const left = -time / ARRIVING;
    return { frame: beating(wings, time), right: 4.2 * left ** 1.7, up: 0.9 * left ** 0.8 - 0.75 * left ** 2, turn: LEAN * clamp(left * 2.2 - 0.5) };
  }
  if (time < leaves - CROUCH) {
    // It dips as it takes its weight, and then looks round.
    const round = (time + beat) % 4.6;
    const looking = look(round, 0.9, 2.4) * clamp(time * 2) * clamp((leaves - CROUCH - time) * 4);
    return { ...still, frame: mix(wings.looks - 0.01, 0, looking), up: -0.035 * Math.sin(clamp(time / 0.35) * Math.PI) + Math.sin((time + beat) * 2.6) * 0.003 };
  }
  const gone = time - leaves;
  if (gone < 0) return { ...still, up: -0.05 * ease(1 + gone / CROUCH) };
  return { frame: beating(wings, gone), right: -(0.5 * gone + 1.3 * gone ** 1.7), up: -0.05 + 1.15 * gone ** 0.9, turn: LEAN * clamp(gone * 1.6) };
}

/** `time` is counted from when it has landed and is still, and `leaves` is when it goes. */
export function flyingAt(time: number, leaves: number, beat: number, wings?: Wings): Flying {
  if (wings) return winging(time, leaves, beat, wings);
  if (time < 0) return landing(-time);
  return time < leaves ? perched(time, beat) : leaving(time - leaves);
}
