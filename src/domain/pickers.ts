/**
 * Each picker is a show that ends with one item left. The item is chosen first, fairly, whichever show plays.
 * `again` is for a show that is shaken more than once: what each shake after the first does.
 */
export const PICKERS = {
  balls: { name: 'Number balls', start: 'Start the machine', about: 'about 10 seconds' },
  birds: { name: 'Last bird in the tree', start: 'Shake the tree', again: 'Shake it again', about: 'about 16 seconds' },
  bowling: { name: 'Bowling', start: 'Bowl the ball', again: 'Bowl again', about: 'about 10 seconds' },
  cards: { name: 'Pick a card', start: 'Shuffle the cards', about: 'about 10 seconds' },
  dice: { name: 'Dice in a cup', start: 'Shake the cup', again: 'Roll again', about: 'about 10 seconds' },
  globe: { name: 'Snow globe', start: 'Shake the globe', about: 'about 10 seconds' },
  marbles: { name: 'Marbles in a bag', start: 'Shake the bag', about: 'about 10 seconds' },
  pool: { name: 'Pool table', start: 'Break the balls', again: 'Next shot', about: 'about 16 seconds' },
  race: { name: 'Animal race', start: 'Start the race', about: 'about 15 seconds' },
  straws: { name: 'Draw straws', start: 'Draw a straw', again: 'Draw another', about: 'about 4 to 12 seconds' },
  tower: { name: 'Champagne tower', start: 'Bump the table', again: 'Bump it again', about: 'about 17 seconds' },
  wheel: { name: 'Chocolate wheel', start: 'Spin the wheel', about: 'about 12 seconds' },
} as const;

/** Who can race. */
export const RACER_NAMES = {
  cat: 'Cats', chicken: 'Chickens', cockroach: 'Cockroaches', crab: 'Crabs', dog: 'Dogs', duck: 'Ducks', lizard: 'Lizards', rabbit: 'Rabbits', toad: 'Toads', wombat: 'Wombats',
} as const;
export type RacerId = keyof typeof RACER_NAMES;
/** One kind of animal, or one of each. */
export type RacerChoice = RacerId | 'mix';
export const RACER_IDS = Object.keys(RACER_NAMES) as RacerId[];

export type PickerId = keyof typeof PICKERS;
export type PickerChoice = PickerId | 'surprise';
export const PICKER_IDS = Object.keys(PICKERS) as PickerId[];

export const SURPRISE = { name: 'Surprise me', start: 'Pick for me', about: 'a different one each time' };

export function isPickerId(value: unknown): value is PickerId {
  return PICKER_IDS.some((id) => id === value);
}

export function describePicker(choice: PickerChoice) {
  return choice === 'surprise' ? SURPRISE : PICKERS[choice];
}
