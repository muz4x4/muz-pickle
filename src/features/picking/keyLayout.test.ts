import { expect, it } from 'vitest';
import { layOutKey } from './keyLayout';

const SCREENS = { 'a phone': [390, 844], 'a small phone': [320, 568], 'a phone on its side': [844, 390], 'an iPad': [820, 1180], 'an iPad on its side': [1180, 820], 'a computer': [1920, 1080] } as const;

for (const [name, [width, height]] of Object.entries(SCREENS)) {
  it.each([2, 8, 15, 30, 40])(`shows all %i items on ${name}, and leaves the show at least a third of the screen`, (count) => {
    const { columns, rows, row, wide, space } = layOutKey(count, width, height);
    expect(columns * rows).toBeGreaterThanOrEqual(count);
    expect(56 + rows * row).toBeLessThanOrEqual(height - 70);
    expect(wide / columns).toBeGreaterThan(100);
    const free = (width - space.left - space.right) * (height - space.top - space.bottom);
    expect(free / (width * height)).toBeGreaterThan(1 / 3);
    // The show starts where the key ends.
    if (width >= height) expect(space.left).toBeGreaterThan(wide);
    else expect(space.top).toBeGreaterThan(56 + rows * row);
  });
}

it('is no bigger than it needs to be for a short list', () => {
  expect(layOutKey(8, 390, 844).space.top).toBe(170);
});
