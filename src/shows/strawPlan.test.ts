import { expect, it } from 'vitest';
import { planDraws } from './strawPlan';

it('draws the short straw last, and never takes too long', () => {
  for (let count = 2; count <= 60; count++) {
    const draws = planDraws(count, 1);
    expect(draws.filter((at) => at >= (draws[1] ?? 0))).toHaveLength(1);
    expect(draws[1]).toBeLessThan(10);
  }
});
