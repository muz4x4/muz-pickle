import { COLOUR_NAMES, type ColourName } from './colours';
import type { PickerChoice, RacerChoice } from './pickers';

export interface Item {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskList {
  id: string;
  name: string;
  picture: string;
  colour: ColourName;
  picker: PickerChoice;
  /** Which animals run when the race picks. */
  racers: RacerChoice;
  /** When something is done, it is either ticked off and kept, or taken off the list. */
  keepsDone: boolean;
  /** The item Pickle chose, until it is done or another is picked. */
  pickedId: string | null;
  /** How many finished items were taken off since the list was last empty, so that progress still counts them. */
  takenOff: number;
  items: Item[];
}

export const LONGEST_ITEM = 120;

const makeItem = (text: string): Item => ({ id: crypto.randomUUID(), text, done: false });

export function makeList(howMany: number, details: Partial<TaskList> = {}, texts: readonly string[] = []): TaskList {
  return {
    id: crypto.randomUUID(),
    name: '',
    picture: '',
    colour: COLOUR_NAMES[howMany % COLOUR_NAMES.length] ?? 'Gherkin',
    picker: 'surprise',
    racers: 'mix',
    keepsDone: true,
    pickedId: null,
    takenOff: 0,
    items: texts.map(makeItem),
    ...details,
  };
}

export const itemsToDo = (list: TaskList): Item[] => list.items.filter((item) => !item.done);
export const itemsDone = (list: TaskList): Item[] => list.items.filter((item) => item.done);

export function progressOf(list: TaskList): { left: number; total: number } {
  return { left: itemsToDo(list).length, total: list.items.length + list.takenOff };
}

/** Several lines, such as a pasted note, become several items. */
export function addItems(list: TaskList, text: string): TaskList {
  const texts = text.split('\n').map((line) => line.trim().slice(0, LONGEST_ITEM)).filter(Boolean);
  // Adding to an empty list starts it afresh.
  return { ...list, takenOff: list.items.length > 0 ? list.takenOff : 0, items: [...list.items, ...texts.map(makeItem)] };
}

export function removeItem(list: TaskList, id: string): TaskList {
  return { ...list, items: list.items.filter((item) => item.id !== id), pickedId: list.pickedId === id ? null : list.pickedId };
}

/** Clearing the words removes the item. */
export function renameItem(list: TaskList, id: string, text: string): TaskList {
  const words = text.trim().slice(0, LONGEST_ITEM);
  if (!words) return removeItem(list, id);
  return { ...list, items: list.items.map((item) => (item.id === id ? { ...item, text: words } : item)) };
}

export function finishItem(list: TaskList, id: string): TaskList {
  if (!list.keepsDone) return { ...removeItem(list, id), takenOff: list.takenOff + 1 };
  return { ...setDone(list, id, true), pickedId: list.pickedId === id ? null : list.pickedId };
}

export function setDone(list: TaskList, id: string, done: boolean): TaskList {
  return { ...list, items: list.items.map((item) => (item.id === id ? { ...item, done } : item)) };
}

export function putAllBack(list: TaskList): TaskList {
  return { ...list, items: list.items.map((item) => ({ ...item, done: false })) };
}

/** What the next pick chooses from. "Not now, pick again" never gives the same item twice in a row. */
export function itemsToPickFrom(list: TaskList): Item[] {
  const todo = itemsToDo(list);
  return todo.length > 1 ? todo.filter((item) => item.id !== list.pickedId) : todo;
}
