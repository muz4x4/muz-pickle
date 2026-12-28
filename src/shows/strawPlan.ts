import { shuffled } from './maths';

const FIRST = 1.4;
const LONGEST_GAP = 0.62;
const ALL = 7;

/** When each straw is drawn. The short one is always last. */
export function planDraws(count: number, chosen: number): number[] {
  const order = shuffled([...Array(count).keys()].filter((index) => index !== chosen));
  const gap = Math.min(LONGEST_GAP, ALL / Math.max(1, order.length));
  const draws = Array.from({ length: count }, () => FIRST + order.length * gap + 0.9);
  order.forEach((straw, place) => (draws[straw] = FIRST + place * gap));
  return draws;
}
