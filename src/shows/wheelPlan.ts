import { between, mix } from './maths';

/** Short lists go round more than once, so that a wheel never has only a few huge slices. */
const FEWEST_SLICES = 12;
const SPEED_UP = 0.7;
const SLOW_DOWN = 9;
/** Above 2, the last few pegs go by more and more slowly. */
const DRAG = 2.5;
const TURNS = 5;

export const slicesFor = (count: number) => count * Math.ceil(FEWEST_SLICES / count);

/** A spin that stops on `chosen`, clear of the pegs. Angles are clockwise, and slices are numbered clockwise from the top. */
export function planSpin(count: number, chosen: number) {
  const slices = slicesFor(count);
  const slice = (Math.PI * 2) / slices;
  const copy = Math.floor(between(0, slices / count)) * count;
  const end = slice * (TURNS * slices + slices - 1 - (chosen + copy) + between(0.2, 0.6));
  const fastest = end / (SPEED_UP / 2 + SLOW_DOWN / DRAG);
  return {
    slices,
    seconds: SPEED_UP + SLOW_DOWN,
    angleAt(time: number): number {
      if (time < SPEED_UP) return (fastest * Math.max(0, time) ** 2) / (2 * SPEED_UP);
      const left = Math.max(0, 1 - (time - SPEED_UP) / SLOW_DOWN);
      return mix((fastest * SPEED_UP) / 2, end, 1 - left ** DRAG);
    },
  };
}

/** The item under the pointer, once the wheel has turned this far. */
export function itemAt(angle: number, count: number): number {
  const slices = slicesFor(count);
  const passed = Math.floor((angle / (Math.PI * 2)) * slices);
  return (((-passed - 1) % slices) + slices) % slices % count;
}
