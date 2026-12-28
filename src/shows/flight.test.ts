import { expect, test } from 'vitest';
import { ARRIVING, flyingAt, LEAVING } from './flight';

const LEAVES = 6;
const FILMS = [{ frames: 29 }, { frames: 16, wings: { looks: 5, beat: 11 } }, { frames: 9, wings: { looks: 5, beat: 4, isWhole: true } }, { frames: 18, wings: { looks: 7, beat: 11 } }];

test.each(FILMS)('a bird flies in, sits and flies off without a jump', ({ frames, wings }) => {
  let before = flyingAt(-ARRIVING, LEAVES, 1, wings);
  for (let time = -ARRIVING; time < LEAVES + LEAVING; time += 1 / 60) {
    const now = flyingAt(time, LEAVES, 1, wings);
    expect(Math.hypot(now.right - before.right, now.up - before.up)).toBeLessThan(0.12);
    expect(now.frame).toBeGreaterThanOrEqual(0);
    expect(now.frame).toBeLessThan(frames);
    before = now;
  }
});

test.each(FILMS)('it starts and ends out of the picture, and sits still between', ({ wings }) => {
  expect(Math.abs(flyingAt(-ARRIVING, LEAVES, 0, wings).right)).toBeGreaterThan(3);
  expect(flyingAt(3, LEAVES, 0, wings).right).toBe(0);
  expect(Math.abs(flyingAt(LEAVES + LEAVING, LEAVES, 0, wings).right)).toBeGreaterThan(3);
});
