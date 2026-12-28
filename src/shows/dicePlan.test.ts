import { describe, expect, it } from 'vitest';
import { diceFor, planRolls } from './dicePlan';

const add = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);

describe('the dice', () => {
  it('uses one die for every six items', () => {
    expect([1, 6, 7, 26, 30, 31].map(diceFor)).toEqual([1, 1, 2, 5, 5, 6]);
  });

  it('always ends on the number chosen, with real faces', () => {
    for (let count = 2; count <= 40; count++) {
      for (let target = 1; target <= count; target++) {
        const roll = planRolls(count, target, 1).at(-1) ?? [];
        expect(add(roll)).toBe(target);
        expect(roll.length).toBeLessThanOrEqual(diceFor(count));
        expect(roll.every((value) => value >= 1 && value <= 6)).toBe(true);
      }
    }
  });

  it('may roll a total that is too big first, but only one the dice can make', () => {
    for (let count = 2; count <= 40; count++) {
      const rolls = planRolls(count, 1, 0);
      expect(rolls).toHaveLength(count % 6 === 0 ? 1 : 2);
      if (rolls[1]) expect(add(rolls[0] ?? [])).toBeGreaterThan(count);
    }
  });
});
