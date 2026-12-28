import { between, ease, shuffled } from './maths';

/** Metres from the start at each of the plan's times. Between them, a runner speeds up and slows down smoothly. */
export interface Run {
  times: readonly number[];
  metres: readonly number[];
  /** How far past the line it goes, in metres. */
  beyond: number;
}

/** When the chosen one crosses the line. */
export const FINISH = 13;
const ACTS = 6;
const LAST_ACT = 11.2;
/** How far the leader and the last are from the middle of the pack. More would leave a phone's screen. */
const SPREAD = 0.95;

/** The runners' order in each act. Each act has a new leader. */
function planOrders(count: number): number[][] {
  const orders: number[][] = [];
  while (orders.length < ACTS) {
    const order = shuffled(Array.from({ length: count }, (_, index) => index));
    if (count === 1 || order[0] !== orders.at(-1)?.[0]) orders.push(order);
  }
  return orders;
}

/** Bursts and slow patches put a new runner in front in every act. The chosen one always crosses first. */
export function planRace(count: number, chosen: number, length: number): Run[] {
  const orders = planOrders(count);
  return Array.from({ length: count }, (_, index) => {
    const behind = index === chosen ? 0 : between(0.2, 1.3);
    const acts = orders.map((order, act) => {
      const time = ((act + 1) * LAST_ACT) / ACTS + between(-0.12, 0.12);
      const place = count > 1 ? 1 - (2 * order.indexOf(index)) / (count - 1) : 0;
      return { time, metres: (time * length) / FINISH + place * SPREAD * Math.min(1, (act + 1) / 2) };
    });
    return {
      times: [0, ...acts.map(({ time }) => time), FINISH],
      metres: [0, ...acts.map(({ metres }) => metres), length - behind],
      beyond: index === chosen ? 2.4 : behind + between(0.1, 0.8),
    };
  });
}

/** Metres from the start. After the finish, a runner slows to a stop. */
export function whereAt({ times, metres, beyond }: Run, time: number): number {
  const next = times.findIndex((at) => at > time);
  const last = metres.at(-1) ?? 0;
  if (next < 0) return last + beyond * (1 - Math.exp((-(time - FINISH) * last) / FINISH / beyond));
  if (next === 0) return 0;
  const [from = 0, to = 0, start = 0, end = 1] = [metres[next - 1], metres[next], times[next - 1], times[next]];
  const part = (time - start) / (end - start);
  // Half steady and half eased, so that nobody ever stands still.
  return from + (to - from) * (part + ease(part)) / 2;
}
