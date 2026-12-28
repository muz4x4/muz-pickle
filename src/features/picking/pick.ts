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
}

/** `last` is the picker used before this one, so that a surprise is always a different one. */
export function makePick(list: TaskList, last: PickerId | null): Pick {
  const pool = itemsToPickFrom(list);
  const winner = pickOne(pool);
  return {
    listId: list.id,
    winner,
    racers: list.racers,
    chosen: pool.indexOf(winner),
    picker: list.picker === 'surprise' ? pickOne(PICKER_IDS.filter((id) => id !== last)) : list.picker,
    items: pool.map((item) => {
      const index = list.items.indexOf(item);
      return { text: item.text, number: index + 1, colour: itemColour(index) };
    }),
  };
}
