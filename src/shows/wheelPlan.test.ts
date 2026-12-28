import { expect, it } from 'vitest';
import { itemAt, planSpin, slicesFor } from './wheelPlan';

it('gives every item the same number of slices, and stops on the winner', () => {
  for (let count = 2; count <= 40; count++) {
    expect(slicesFor(count) % count).toBe(0);
    for (let chosen = 0; chosen < count; chosen++) {
      const { angleAt, seconds } = planSpin(count, chosen);
      expect(itemAt(angleAt(seconds), count)).toBe(chosen);
      expect(angleAt(3)).toBeGreaterThan(angleAt(2));
      expect(angleAt(seconds + 1)).toBeCloseTo(angleAt(seconds));
    }
  }
});
