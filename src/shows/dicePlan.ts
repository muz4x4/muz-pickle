import { between, shuffled } from './maths';

const SIDES = 6;
/** How often the first roll is too big, when one can be. */
const TOO_BIG = 0.3;

/** One die in the cup for every six items, so there are fewer as things get done. */
export const diceFor = (count: number) => Math.ceil(count / SIDES);

/** Values of `dice` dice that add up to `total`. */
export function split(total: number, dice: number): number[] {
  const values = Array.from({ length: dice }, () => 1);
  for (let left = total - dice; left > 0; left--) {
    const [index = 0] = shuffled([...values.keys()].filter((die) => (values[die] ?? SIDES) < SIDES));
    values[index] = (values[index] ?? 0) + 1;
  }
  return values;
}

/**
 * The rolls to show, the last of them adding up to `target`. Plain dice could not choose fairly: five can't make 3, and
 * middle totals come up far more often. So the item is chosen first, and fewer dice tip out for a number they can't make.
 */
export function planRolls(count: number, target: number, chance = Math.random()): number[][] {
  const dice = diceFor(count);
  const last = split(target, Math.min(dice, target));
  const most = dice * SIDES;
  return chance < TOO_BIG && most > count ? [split(Math.floor(between(count + 1, most + 1)), dice), last] : [last];
}
