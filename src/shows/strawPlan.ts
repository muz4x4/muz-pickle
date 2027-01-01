import { between, shuffled } from './maths';

/** The order the straws are drawn in. The short one comes out at any point, which ends it, and the rest stay in the cup. */
export function planDraws(count: number, chosen: number): number[] {
  const others = shuffled([...Array(count).keys()].filter((index) => index !== chosen));
  return [...others.slice(0, Math.floor(between(0, count))), chosen];
}
