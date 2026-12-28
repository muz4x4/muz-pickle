import { expect, it } from 'vitest';
import { runTimes, whereAt } from './racePlan';

it('lets the chosen one cross the line first, whatever the surges', () => {
  for (let race = 0; race < 200; race++) {
    const chosen = race % 12;
    const plan = runTimes(12, chosen);
    const first = plan[chosen]?.seconds ?? 0;
    expect(first).toBeGreaterThan(0);
    plan.forEach((run, index) => {
      for (let time = 0; time < first; time += 0.1) expect(whereAt(run, time, 24)).toBeLessThan(24);
      expect(whereAt(run, first, 24) >= 24).toBe(index === chosen);
      expect(whereAt(run, 0, 24)).toBe(0);
    });
  }
});
