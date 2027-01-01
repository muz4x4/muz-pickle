import { between } from './maths';
import { FRAME, play, pocketsOf, tableFor, type Ball, type Hit, type Spot, type Sunk, type Table } from './poolBalls';

/** The cue takes its time over each shot. */
export const AIMING = 0.9;
/** After the break. */
const SHOTS = 4;
/** Shots looked at before settling for the best one, when twelve balls are left. It is quicker with fewer. */
const TRIES = 60;

export interface Shot { at: number; from: Spot; angle: number; power: number }
export interface PoolPlan {
  table: Table;
  /** Where every ball is in each frame, x then z, with the white one last. */
  frames: Float32Array[];
  shots: Shot[];
  sunk: Sunk[];
  hits: Hit[];
  /** The ball that is never sunk. */
  last: number;
}

/** A triangle, as balls are racked, with its point towards the white ball. */
function rack(count: number, { z }: Table): Ball[] {
  const balls: Ball[] = [];
  const rows = Math.ceil((Math.sqrt(8 * count + 1) - 1) / 2);
  const point = Math.max(-z * 0.3, -z + 1 + (rows - 1) * 0.87);
  for (let row = 0; balls.length < count; row++) {
    const wide = Math.min(row + 1, count - balls.length);
    for (let i = 0; i < wide; i++) balls.push({ x: (i - (wide - 1) / 2) * 1.004 + between(-0.002, 0.002), z: point - row * 0.872, vx: 0, vz: 0, isIn: false });
  }
  return balls;
}

/** Somewhere worth aiming: at a ball so that it goes towards a pocket, a little off, or hard into the crowd. */
function aim(table: Table, balls: readonly Ball[], isBreak: boolean): { angle: number; power: number } {
  const white = balls[balls.length - 1] as Ball;
  const left = balls.slice(0, -1).filter(({ isIn }) => !isIn);
  if (isBreak) return { angle: Math.atan2((balls[0] as Ball).z - white.z, (balls[0] as Ball).x - white.x) + between(-0.03, 0.03), power: between(55, 65) + left.length * 2 };
  const target = left[Math.floor(between(0, left.length))] as Ball;
  const pockets = pocketsOf(table);
  const pocket = pockets[Math.floor(between(0, pockets.length))] as Spot;
  const away = Math.hypot(target.x - pocket.x, target.z - pocket.z);
  const x = target.x + (target.x - pocket.x) / away;
  const z = target.z + (target.z - pocket.z) / away;
  return { angle: Math.atan2(z - white.z, x - white.x) + between(-0.02, 0.02), power: left.length > 4 ? between(40, 64) + left.length * 2 : between(14, 42) };
}

/** True if another ball is where the cue has to go. */
function isCueBlocked(balls: readonly Ball[], angle: number): boolean {
  const white = balls[balls.length - 1] as Ball;
  return balls.some((ball) => {
    const back = -(Math.cos(angle) * (ball.x - white.x) + Math.sin(angle) * (ball.z - white.z));
    const off = Math.abs(Math.cos(angle) * (ball.z - white.z) - Math.sin(angle) * (ball.x - white.x));
    return !ball.isIn && ball !== white && back > 0 && back < 4 && off < 0.75;
  });
}

/** Plays a whole game. The shots are good ones, but what the balls do is worked out, so which is last is chance. */
export function planPool(count: number): PoolPlan {
  const table = tableFor(count);
  let balls: Ball[] = [...rack(count, table), { x: between(-1, 1), z: table.z * 0.55, vx: 0, vz: 0, isIn: false }];
  const plan: PoolPlan = { table, frames: [], shots: [], sunk: [], hits: [], last: 0 };
  const still = Float32Array.from(balls.flatMap(({ x, z }) => [x, z]));
  const wait = (seconds: number) => {
    const now = plan.frames.at(-1) ?? still;
    for (let i = 0; i < seconds / FRAME; i++) plan.frames.push(now);
  };
  for (let left = count; left > 1;) {
    const most = Math.ceil(TRIES * 12 / left);
    const isBreak = plan.shots.length === 0;
    const wanted = isBreak && count < 16 ? Math.floor(count / 7) : Math.max(Math.ceil((left - 1) / Math.max(1, SHOTS + 1 - plan.shots.length)), Math.round((left - 1) * 0.55));
    let best: { angle: number; power: number; off: number } | undefined;
    for (let tries = 0; tries < most * 6 && (tries < most || !best); tries++) {
      const shot = aim(table, balls, isBreak);
      if (tries < most && isCueBlocked(balls, shot.angle)) continue;
      const { sunk } = play(table, balls, shot.angle, shot.power, false);
      const isWhiteIn = sunk.some(({ ball }) => ball === count);
      if (isWhiteIn || sunk.length >= left || (sunk.length === 0 && !isBreak)) continue;
      const off = left > 15 ? Math.max(0, wanted - sunk.length) : Math.abs(sunk.length - wanted);
      if (off < (best?.off ?? Infinity)) best = { ...shot, off };
      if (off === 0) break;
    }
    if (!best) throw new Error('No shot works');
    wait(AIMING);
    const at = plan.frames.length * FRAME;
    const white = balls[count] as Ball;
    plan.shots.push({ at, from: { x: white.x, z: white.z }, angle: best.angle, power: best.power });
    const played = play(table, balls, best.angle, best.power, true);
    plan.frames.push(...played.frames);
    plan.hits.push({ at, power: best.power / 3 }, ...played.hits.map((hit) => ({ ...hit, at: hit.at + at })));
    plan.sunk.push(...played.sunk.map((one) => ({ ...one, at: one.at + at })));
    balls = played.balls;
    left -= played.sunk.length;
  }
  plan.last = balls.findIndex(({ isIn }) => !isIn);
  return plan;
}
