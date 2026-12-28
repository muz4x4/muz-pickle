import { Quaternion, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { FACES, rollDice } from './diceRoll';

it('lands every die flat in the tray, showing its value', () => {
  for (const values of [[4], [1, 1, 1], [6, 2, 5, 3, 1], [6, 5, 4, 3, 2, 1, 6, 5]]) {
    const roll = rollDice(values, 0.46, new Vector3(-1.1, 1.05, 0.25));
    expect(roll.seconds).toBeLessThan(3.3);
    values.forEach((value, die) => {
      const at = new Vector3();
      const turn = new Quaternion();
      roll.place(die, Infinity, at, turn);
      expect(at.y).toBeCloseTo(0.23, 1);
      expect(FACES[value - 1]?.clone().applyQuaternion(turn).y).toBeGreaterThan(0.999);
    });
  }
});
