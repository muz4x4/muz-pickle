import { clamp, mix } from './maths';

/** Everything is measured in balls: each is 1 across. The table lies flat, long in z, with its middle at 0. */
export const BALL = 0.5;
export interface Table { x: number; z: number; /** How much bigger the pockets are than usual. */ wide: number }
export interface Spot { x: number; z: number }
export interface Ball extends Spot { vx: number; vz: number; isIn: boolean }

/** From the inside corner of the cushions: where each pocket's middle is, and how far back the cushions stop. */
export const CORNER = { out: 0.3, gap: 1.5 };
export const SIDE = { out: 0.62, gap: 1.2 };
/** A ball whose middle gets this close to a pocket's has nothing under it. */
const FALLS = 1;
/** With this many balls or more, the pockets are at their widest and each shot is at its hardest and longest. */
const CROWD = 40;

const STEP = 1 / 240;
const PER_FRAME = 4;
export const FRAME = STEP * PER_FRAME;
/** How near a pocket balls are helped in. */
const REACH = 14;
const BOUNCE = 0.95;
const CUSHION = 0.78;
/** The cloth slows a ball steadily, and more so once the shot has had its time. */
const CLOTH = 3.2;
const DRAG = 0.22;
/** How long a shot lasts, and how long it has run when the balls start to settle. */
const LASTS = 2.7;
const SETTLES = 1.1;

export interface Sunk { at: number; ball: number; pocket: Spot }
export interface Hit { at: number; power: number }

export function tableFor(count: number): Table {
  const x = 3.5 + Math.sqrt(count) * 0.65;
  return { x, z: x * 1.9, wide: mix(1, 1.6, clamp(count / CROWD)) };
}

export const pocketsOf = ({ x, z }: Table): Spot[] =>
  [-1, 1].flatMap((side) => [...[-1, 1].map((end) => ({ x: side * (x + CORNER.out), z: end * (z + CORNER.out) })), { x: side * (x + SIDE.out), z: 0 }]);

/** The ends of the cushions, which a ball can rattle against. */
const jawsOf = ({ x, z, wide }: Table): Spot[] =>
  [-1, 1].flatMap((side) => [-1, 1].flatMap((end) => [
    { x: side * (x - CORNER.gap * wide), z: end * z }, { x: side * x, z: end * (z - CORNER.gap * wide) }, { x: side * x, z: end * SIDE.gap * wide },
  ]));

export interface Played { balls: Ball[]; frames: Float32Array[]; sunk: Sunk[]; hits: Hit[]; time: number }

/** What really happens when the white ball, which is the last one, is hit. */
export function play(table: Table, from: readonly Ball[], angle: number, power: number, isKept: boolean): Played {
  const balls = from.map((ball) => ({ ...ball }));
  const white = balls[balls.length - 1] as Ball;
  white.vx = Math.cos(angle) * power;
  white.vz = Math.sin(angle) * power;
  const pockets = pocketsOf(table);
  const jaws = jawsOf(table);
  const played: Played = { balls, frames: [], sunk: [], hits: [], time: 0 };
  // A crowd of balls knocks hundreds of times a second, far more than anyone could hear apart.
  const note = (strength: number) => void (isKept && strength > 1.5 && played.time > (played.hits.at(-1)?.at ?? -1) + 0.035 && played.hits.push({ at: played.time, power: strength }));

  const onTable = balls.filter(({ isIn }) => !isIn);
  const crowd = clamp((onTable.length - 8) / CROWD);
  const longest = LASTS + crowd * 1.8;
  for (let step = 1; played.time < longest; step++) {
    played.time = step * STEP;
    const slowing = CLOTH * (1 - crowd * 0.7) * (played.time > longest - SETTLES ? 1 + (played.time - longest + SETTLES) * 12 : 1);
    const help = clamp((onTable.length - 3 - played.sunk.length) / 12);
    let isMoving = false;
    for (const ball of onTable) {
      const pace = Math.hypot(ball.vx, ball.vz);
      if (pace === 0 || ball.isIn) continue;
      isMoving = true;
      const keeps = Math.max(0, pace - (slowing + pace * DRAG * (1 - crowd * 0.5)) * STEP) / pace;
      ball.vx *= keeps;
      ball.vz *= keeps;
      ball.x += ball.vx * STEP;
      ball.z += ball.vz * STEP;
      cushions(ball, table, jaws, note);
      for (const pocket of pockets) {
        const away = Math.hypot(ball.x - pocket.x, ball.z - pocket.z);
        const isPast = (Math.abs(ball.x) > table.x || Math.abs(ball.z) > table.z) && away < 3 * table.wide;
        if (away > FALLS * table.wide && !isPast) {
          if (ball !== white && away < REACH) helpIn(ball, pocket, away, help);
          continue;
        }
        ball.isIn = true;
        played.sunk.push({ at: played.time, ball: balls.indexOf(ball), pocket });
        break;
      }
    }
    for (let i = 1; i < onTable.length; i++) for (let j = 0; j < i; j++) {
      const meet = collide(onTable[i] as Ball, onTable[j] as Ball);
      if (meet) note(meet);
    }
    if (isKept && step % PER_FRAME === 0) played.frames.push(Float32Array.from(balls.flatMap(({ x, z }) => [x, z])));
    if (!isMoving) break;
  }
  balls.forEach((ball) => (ball.vx = ball.vz = 0));
  return played;
}

/** Nobody could sink this many balls in 20 seconds, so one that is nearly on line for a pocket is bent towards it. */
function helpIn(ball: Ball, pocket: Spot, away: number, help: number): void {
  const pace = Math.hypot(ball.vx, ball.vz);
  const [x, z] = [(pocket.x - ball.x) / away, (pocket.z - ball.z) / away];
  if (pace === 0 || ball.vx * x + ball.vz * z < pace * 0.75) return;
  const [vx, vz] = [ball.vx + x * pace * pace * help * STEP, ball.vz + z * pace * pace * help * STEP];
  const keeps = pace / Math.hypot(vx, vz);
  ball.vx = vx * keeps;
  ball.vz = vz * keeps;
}

function cushions(ball: Ball, { x, z, wide }: Table, jaws: readonly Spot[], note: (strength: number) => void): void {
  const inSide = Math.abs(ball.z);
  if (Math.abs(ball.x) > x - BALL && inSide > SIDE.gap * wide && inSide < z - CORNER.gap * wide && ball.vx * ball.x > 0) {
    ball.x = Math.sign(ball.x) * (x - BALL);
    note(Math.abs(ball.vx) * 0.25);
    ball.vx *= -CUSHION;
  }
  if (Math.abs(ball.z) > z - BALL && Math.abs(ball.x) < x - CORNER.gap * wide && ball.vz * ball.z > 0) {
    ball.z = Math.sign(ball.z) * (z - BALL);
    note(Math.abs(ball.vz) * 0.25);
    ball.vz *= -CUSHION;
  }
  for (const jaw of jaws) {
    const [dx, dz] = [ball.x - jaw.x, ball.z - jaw.z];
    const apart = Math.hypot(dx, dz);
    const into = (ball.vx * dx + ball.vz * dz) / apart;
    if (apart > BALL || into >= 0) continue;
    ball.vx -= (1 + CUSHION) * into * (dx / apart);
    ball.vz -= (1 + CUSHION) * into * (dz / apart);
  }
}

/** Gives back how hard they met. */
function collide(one: Ball, two: Ball): number {
  const dx = two.x - one.x;
  if (dx >= 1 || dx <= -1) return 0;
  const dz = two.z - one.z;
  const square = dx * dx + dz * dz;
  if (square >= 1 || one.isIn || two.isIn || square === 0) return 0;
  const apart = Math.sqrt(square);
  const [nx, nz] = [dx / apart, dz / apart];
  const push = (1 - apart) / 2;
  one.x -= nx * push;
  one.z -= nz * push;
  two.x += nx * push;
  two.z += nz * push;
  const meet = (one.vx - two.vx) * nx + (one.vz - two.vz) * nz;
  if (meet <= 0) return 0;
  const swap = (meet * (1 + BOUNCE)) / 2;
  one.vx -= swap * nx;
  one.vz -= swap * nz;
  two.vx += swap * nx;
  two.vz += swap * nz;
  return meet;
}
