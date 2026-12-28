/** A whole number from 0 up to, but not including, `count`. Every one is equally likely. */
export function randomIndex(count: number): number {
  const range = 2 ** 32;
  // The last, incomplete run of numbers would favour the first items, so it is drawn again.
  const limit = range - (range % count);
  const draw = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(draw);
    value = draw[0] ?? 0;
  } while (value >= limit);
  return value % count;
}

export function pickOne<T>(from: readonly T[]): T {
  const chosen = from[randomIndex(from.length)];
  if (chosen === undefined) throw new Error('There is nothing to pick from');
  return chosen;
}
