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

export interface Show {
  /** How long it runs, in seconds. */
  seconds: number;
  /** When each round after the first begins. The show can be held there until the player is ready. */
  rounds?: readonly number[];
  /** Draws the moment `time`. `step` is the time since the last drawing. */
  draw(time: number, step: number, space: Space): void;
  close(): void;
}

export interface ShowOptions {
  /** Which animals race. */
  racers: RacerChoice;
}

/** Makes a show that ends with the item numbered `chosen` in `items` as the winner. */
export type MakeShow = (items: readonly ShowItem[], chosen: number, options: ShowOptions) => Promise<Show>;
