import { describe, expect, it } from 'vitest';
import { FRAME } from './poolBalls';
import { planPool } from './poolPlan';

describe('a game of pool', () => {
  it.each([2, 3, 8, 15, 30, 60])('sinks every ball of %i but one, each once, and never the white one', (count) => {
    const { sunk, last, frames } = planPool(count);
    const all = [...sunk.map(({ ball }) => ball), last].sort((a, b) => a - b);
    expect(all).toEqual(Array.from({ length: count }, (_, ball) => ball));
    expect(frames.every((frame) => frame.length === (count + 1) * 2 && frame.every(Number.isFinite))).toBe(true);
  });

  it('keeps the balls on the table, and leaves them still at the end', () => {
    const { table, frames, sunk, last } = planPool(12);
    for (const [at, frame] of frames.entries()) for (let ball = 0; ball <= 12; ball++) {
      // A hundredth of a frame more, because adding up the times leaves tiny differences.
      if (sunk.some((one) => one.ball === ball && one.at <= (at + 1.01) * FRAME)) continue;
      expect(Math.abs(frame[ball * 2] as number)).toBeLessThanOrEqual(table.x);
      expect(Math.abs(frame[ball * 2 + 1] as number)).toBeLessThanOrEqual(table.z);
    }
    const [before, after] = frames.slice(-2) as [Float32Array, Float32Array];
    expect(Math.abs((before[last * 2] as number) - (after[last * 2] as number))).toBeLessThan(0.02);
  });

  it('is over in time for a list of up to 15', () => {
    for (let game = 0; game < 10; game++) expect(planPool(15).frames.length * FRAME).toBeLessThan(24);
  });
});
