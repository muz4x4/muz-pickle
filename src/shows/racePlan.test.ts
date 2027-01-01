import { expect, it } from 'vitest';
import { FINISH, PACE, planRace, whereAt } from './racePlan';

const LENGTH = 30;
const races = Array.from({ length: 200 }, (_, race) => {
  const count = 2 + (race % 11);
  const chosen = race % count;
  return { chosen, plan: planRace(count, chosen, LENGTH) };
});
const leaderAt = (plan: ReturnType<typeof planRace>, time: number) => {
  const at = plan.map((run) => whereAt(run, time, LENGTH));
  return at.indexOf(Math.max(...at));
};

it('lets the chosen one cross the line first, and nobody goes backwards', () => {
  for (const { chosen, plan } of races) plan.forEach((run, index) => {
    expect(whereAt(run, 0, LENGTH)).toBe(0);
    for (let time = 0.1; time < FINISH; time += 0.1) {
      expect(whereAt(run, time, LENGTH)).toBeLessThan(LENGTH);
      expect(whereAt(run, time, LENGTH)).toBeGreaterThan(whereAt(run, time - 0.1, LENGTH));
    }
    expect(whereAt(run, FINISH, LENGTH) >= LENGTH).toBe(index === chosen);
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
  const fromTheBack = races.filter(({ chosen, plan }) => plan.every((run) => whereAt(run, FINISH - 3, LENGTH) >= whereAt(plan[chosen] ?? run, FINISH - 3, LENGTH)));
  expect(fromTheBack.length).toBeGreaterThan(5);
});

it('has real bursts and slow patches', () => {
  for (const { plan } of races) {
    const speeds = plan.flatMap((run) => Array.from({ length: 100 }, (_, i) => (whereAt(run, 1 + i / 9, LENGTH) - whereAt(run, 0.9 + i / 9, LENGTH)) * 10));
    expect(Math.max(...speeds)).toBeGreaterThan(Math.min(...speeds) * 2);
  }
});

const speedsOf = (run: Parameters<typeof whereAt>[0]) => Array.from({ length: 110 }, (_, i) => (whereAt(run, 1 + i / 10, LENGTH) - whereAt(run, 0.9 + i / 10, LENGTH)) * 10);
/** 1 when two runners always speed up and slow down together, and about 0 when they have nothing to do with each other. */
function inStep(one: readonly number[], other: readonly number[]): number {
  const middle = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const [a, b] = [middle(one), middle(other)];
  const together = (left: readonly number[], x: number, right: readonly number[], y: number) => middle(left.map((value, i) => (value - x) * ((right[i] ?? 0) - y)));
  return together(one, a, other, b) / Math.sqrt(together(one, a, one, a) * together(other, b, other, b));
}

it('never has the runners speeding up and slowing down together', () => {
  const pairs = races.flatMap(({ plan }) => {
    const speeds = plan.map(speedsOf);
    return speeds.flatMap((one, index) => speeds.slice(index + 1).map((other) => inStep(one, other)));
  });
  expect(pairs.reduce((sum, pair) => sum + pair, 0) / pairs.length).toBeLessThan(0.1);
  expect(pairs.filter((pair) => pair > 0.7).length / pairs.length).toBeLessThan(0.03);
});

it('keeps every runner within reach of the others', () => {
  for (const { plan } of races) for (const run of plan) {
    for (let time = 0; time < FINISH; time += 0.1) expect(Math.abs(whereAt(run, time, LENGTH) - whereAt(PACE, time, LENGTH))).toBeLessThan(2.51);
  }
});

it('has fast runs and slow spells of all lengths', () => {
  const lengths = { fast: [] as number[], slow: [] as number[] };
  for (const { plan } of races) for (const { times, ahead } of plan) {
    for (let i = 1; i < times.length - 1; i++) lengths[(ahead[i] ?? 0) > (ahead[i - 1] ?? 0) ? 'fast' : 'slow'].push((times[i] ?? 0) - (times[i - 1] ?? 0));
  }
  for (const all of Object.values(lengths)) {
    expect(all.filter((length) => length < 1).length / all.length).toBeGreaterThan(0.15);
    expect(all.filter((length) => length > 2.5).length / all.length).toBeGreaterThan(0.1);
  }
});
