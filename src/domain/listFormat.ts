import { COLOUR_NAMES, type ColourName } from './colours';
import type { Item, TaskList } from './lists';
import { isPickerId, RACER_IDS } from './pickers';

/** Goes up when the shape of saved lists changes. Older numbers must always open. */
export const LIST_FORMAT = 1;

export class UnreadableLists extends Error {}
export class NewerLists extends UnreadableLists {}

/** Checks everything before any of it is used, for saved lists and for backup files. */
export function readLists(format: unknown, lists: unknown): TaskList[] {
  if (typeof format === 'number' && format > LIST_FORMAT) throw new NewerLists('Made by a newer version of Pickle');
  if (format !== LIST_FORMAT || !Array.isArray(lists)) throw new UnreadableLists('Not a set of lists');
  return lists.map(readList);
}

function readList(value: unknown): TaskList {
  const list = record(value);
  if (!Array.isArray(list['items'])) throw new UnreadableLists('A list has no items');
  return {
    id: text(list['id']),
    name: text(list['name']),
    picture: text(list['picture']),
    colour: COLOUR_NAMES.find((name) => name === list['colour']) ?? ('Gherkin' satisfies ColourName),
    picker: isPickerId(list['picker']) ? list['picker'] : 'surprise',
    racers: RACER_IDS.find((id) => id === list['racers']) ?? 'mix',
    keepsDone: list['keepsDone'] !== false,
    pickedId: typeof list['pickedId'] === 'string' ? list['pickedId'] : null,
    takenOff: typeof list['takenOff'] === 'number' ? list['takenOff'] : 0,
    items: list['items'].map(readItem),
  };
}

function readItem(value: unknown): Item {
  const item = record(value);
  return { id: text(item['id']), text: text(item['text']), done: item['done'] === true };
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) throw new UnreadableLists('Something is missing');
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  if (typeof value !== 'string') throw new UnreadableLists('Some words are missing');
  return value;
}
