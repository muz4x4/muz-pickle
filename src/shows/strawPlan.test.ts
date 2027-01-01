import { expect, it } from 'vitest';
import { planDraws } from './strawPlan';

it('ends with the short straw, which can come at any point, first and last included', () => {
  const lengths = new Set<number>();
  for (let game = 0; game < 300; game++) {
    const order = planDraws(5, 2);
    expect(order.indexOf(2)).toBe(order.length - 1);
    expect(new Set(order).size).toBe(order.length);
    lengths.add(order.length);
  }
  expect([...lengths].sort()).toEqual([1, 2, 3, 4, 5]);
});
