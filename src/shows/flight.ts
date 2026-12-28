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

/** `time` is counted from when it has landed and is still, and `leaves` is when it goes. */
export function flyingAt(time: number, leaves: number, beat: number): Flying {
  if (time < 0) return landing(-time);
  return time < leaves ? perched(time, beat) : leaving(time - leaves);
}
