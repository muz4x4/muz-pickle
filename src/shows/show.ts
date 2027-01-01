import type { RacerChoice } from '../domain';

/** An item as a show sees it. The number and colour match the list and the key. */
export interface ShowItem {
  text: string;
  number: number;
  colour: string;
}

/** The size of the screen, and how much of each edge the key and the buttons cover. */
export interface Space {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Who is shaking the show: the player, or the show itself when one shake, or none, is to do for it all. */
export type Shaken = 'by hand' | 'alone' | undefined;

export interface Show {
  /** How long it runs, in seconds. Not known until near the end if it goes at the player's pace. */
  seconds: number;
  /** When each round after the first begins. The show can be held there until the player is ready. */
  rounds?: readonly number[];
  /** Only in a show that moves along while it is shaken, and not by the clock: whether it is waiting for that now. */
  isWaiting?: boolean;
  /** Draws the moment `time`. `step` is the time since the last drawing. */
  draw(time: number, step: number, space: Space, shaken?: Shaken): void;
  close(): void;
}

export interface ShowOptions {
  /** Which animals race. */
  racers: RacerChoice;
}

/** Makes a show that ends with the item numbered `chosen` in `items` as the winner. */
export type MakeShow = (items: readonly ShowItem[], chosen: number, options: ShowOptions) => Promise<Show>;
