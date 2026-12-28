import { expect, test } from 'vitest';
import { ARRIVING, flyingAt, LEAVING } from './flight';

const LEAVES = 6;

test('a bird flies in, sits and flies off without a jump', () => {
  let before = flyingAt(-ARRIVING, LEAVES, 1);
  for (let time = -ARRIVING; time < LEAVES + LEAVING; time += 1 / 60) {
    const now = flyingAt(time, LEAVES, 1);
    expect(Math.hypot(now.right - before.right, now.up - before.up)).toBeLessThan(0.12);
    expect(now.frame).toBeGreaterThanOrEqual(0);
    expect(now.frame).toBeLessThan(29);
    before = now;
  }
});

test('it starts and ends out of the picture, and sits still between', () => {
  expect(Math.abs(flyingAt(-ARRIVING, LEAVES, 0).right)).toBeGreaterThan(3);
  expect(flyingAt(3, LEAVES, 0).right).toBe(0);
  expect(Math.abs(flyingAt(LEAVES + LEAVING, LEAVES, 0).right)).toBeGreaterThan(3);
});
