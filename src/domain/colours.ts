/** The colours a list can have, named after things that go in a jar. */
export const COLOURS = {
  Gherkin: '#8fc33a',
  Mustard: '#f2bd2c',
  Carrot: '#f58a3c',
  Chilli: '#f4705d',
  Beetroot: '#ea74a4',
  Cabbage: '#b096f0',
  Berry: '#62b6f2',
  Mint: '#4fcaa6',
} as const;

export type ColourName = keyof typeof COLOURS;
export const COLOUR_NAMES = Object.keys(COLOURS) as ColourName[];

/** An item's number and colour are the same in the list, in every picker and in its key. */
export function itemColour(index: number): string {
  return COLOURS[COLOUR_NAMES[index % COLOUR_NAMES.length] ?? 'Gherkin'];
}
