export const between = (from: number, to: number) => from + Math.random() * (to - from);
export const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** How far `time` has got from one moment to another, from 0 to 1. */
export const progress = (time: number, from: number, to: number) => clamp((time - from) / (to - from));
export const ease = (value: number) => value * value * (3 - 2 * value);
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
/** For looks only. Never use it to choose the winner: see domain/chance.ts. */
export const shuffled = <T>(values: readonly T[]) =>
  values.map((value) => ({ value, order: Math.random() })).sort((a, b) => a.order - b.order).map(({ value }) => value);
/** Gentle, irregular bumps between about -1 and 1. */
export const bumps = (x: number, y: number, z = 0) =>
  Math.sin(x * 5.1 + y * 3.3) * 0.5 + Math.sin(y * 7.7 - x * 2.9 + z * 4.1) * 0.3 + Math.sin(x * 13.7 + z * 11.3 + y * 9.1) * 0.2;
