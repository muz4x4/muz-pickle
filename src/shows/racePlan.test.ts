import { expect, it } from 'vitest';
import { FINISH, planRace, whereAt } from './racePlan';

const LENGTH = 30;
const races = Array.from({ length: 200 }, (_, race) => {
  const count = 2 + (race % 11);
  const chosen = race % count;
  return { chosen, plan: planRace(count, chosen, LENGTH) };
});
const leaderAt = (plan: ReturnType<typeof planRace>, time: number) => {
  const at = plan.map((run) => whereAt(run, time));
  return at.indexOf(Math.max(...at));
};

it('lets the chosen one cross the line first, and nobody goes backwards', () => {
  for (const { chosen, plan } of races) plan.forEach((run, index) => {
    expect(whereAt(run, 0)).toBe(0);
    for (let time = 0.1; time < FINISH; time += 0.1) {
      expect(whereAt(run, time)).toBeLessThan(LENGTH);
      expect(whereAt(run, time)).toBeGreaterThan(whereAt(run, time - 0.1));
    }
    expect(whereAt(run, FINISH) >= LENGTH).toBe(index === chosen);
  });
});

it('changes the leader again and again', () => {
  for (const { plan } of races) {
    let changes = 0;
    for (let time = 1.2; time < FINISH; time += 0.1) if (leaderAt(plan, time) !== leaderAt(plan, time - 0.1)) changes++;
    expect(changes).toBeGreaterThanOrEqual(4);
  }
});

it('gives no hint of the winner until the end', () => {
  const inFront = races.filter(({ chosen, plan }) => leaderAt(plan, FINISH - 2) === chosen).length;
  expect(inFront).toBeLessThan(races.length / 2);
});

it('has real bursts and slow patches', () => {
  for (const { plan } of races) {
    const speeds = plan.flatMap((run) => Array.from({ length: 100 }, (_, i) => (whereAt(run, 1 + i / 9) - whereAt(run, 0.9 + i / 9)) * 10));
    expect(Math.max(...speeds)).toBeGreaterThan(Math.min(...speeds) * 2);
  }
});
