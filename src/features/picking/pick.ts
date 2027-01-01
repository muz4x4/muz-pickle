import { itemColour, itemsToPickFrom, PICKER_IDS, pickOne, type Item, type PickerId, type RacerChoice, type TaskList } from '../../domain';
import type { ShowItem } from '../../shows';

/** One pick. The winner is settled before the show starts, and the show only plays it out. */
export interface Pick {
  listId: string;
  winner: Item;
  chosen: number;
  items: ShowItem[];
  picker: PickerId;
  racers: RacerChoice;
  /** Started by a shake, so the show needn't ask for one. */
  isShaken: boolean;
}

/** `last` is the picker used before this one, so that a surprise is always a different one. */
export function makePick(list: TaskList, last: PickerId | null, isShaken: boolean): Pick {
  const pool = itemsToPickFrom(list);
  const winner = pickOne(pool);
  const picker = list.picker === 'surprise' ? pickOne(PICKER_IDS.filter((id) => id !== last)) : list.picker;
  return {
    listId: list.id,
    winner,
    racers: list.racers,
    chosen: pool.indexOf(winner),
    picker,
    isShaken,
    items: pool.map((item, place) => {
      const index = list.items.indexOf(item);
      // Dice need numbers with no gaps, or they could add up to something already done.
      return { text: item.text, number: (picker === 'dice' ? place : index) + 1, colour: itemColour(index) };
    }),
  };
}
