import type { ColourName } from './colours';
import { makeList, type TaskList } from './lists';

const DEMO: readonly (readonly [name: string, picture: string, colour: ColourName, items: readonly string[]])[] = [
  ['House inside', '🧹', 'Berry', ['Vacuum the lounge', 'Scrub the shower', 'Mop the hallway', 'Change the sheets', 'Dust the ceiling fans', 'Clean the louvres', 'Wipe mould off the bathroom ceiling']],
  ['House outside', '🌿', 'Gherkin', ['Mow the lawn', 'Sweep the deck', 'Clear the gutters', 'Hose the driveway', 'Pick up fallen mangoes', 'Clean the pool filter', 'Brush cobwebs off the eaves', 'Wash the car']],
  ['Kitchen', '🍳', 'Carrot', ['Clean the oven', 'Empty the dishwasher', 'Wipe out the fridge', 'Descale the kettle', 'Scrub the sink', 'Tidy the pantry', 'Clean the rangehood', 'Take out the bins']],
];

/** Made-up jobs around a Brisbane house, for trying the app. */
export function makeDemoLists(): TaskList[] {
  return DEMO.map(([name, picture, colour, items], index) => makeList(index, { name, picture, colour }, items));
}
