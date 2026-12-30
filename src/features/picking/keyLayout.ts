import type { Space } from '../../shows';

/** The title above the key and the buttons below it. */
const TITLE = 56;
const BUTTONS = 70;
const TALLEST_ROW = 26;
const SHORTEST_ROW = 15;
/** The narrowest column that still shows a few words, and the width that suits most names. */
const NARROW = 105;
const GOOD_WIDTH = 200;
/** Rows get this short before the key takes another column, because narrow columns cut off long names. */
const GOOD_ROW = 16;

export interface KeyLayout {
  columns: number;
  rows: number;
  row: number;
  wide: number;
  /** What the key and the buttons leave free: beside them on a wide screen, below them on a tall one. */
  space: Space;
}

/** Fits every item of a pick on the screen. A long list takes more of it, and the show gets what is left. */
export function layOutKey(count: number, width: number, height: number): KeyLayout {
  const isWide = width >= height;
  const room = isWide ? height - TITLE - BUTTONS - 10 : (height - TITLE - BUTTONS) * 0.5;
  const widest = isWide ? width * 0.45 : width;
  const most = Math.max(2, Math.floor(widest / NARROW));
  let columns = isWide ? 1 : 2;
  while (columns < most && room / Math.ceil(count / columns) < GOOD_ROW) columns++;
  const rows = Math.ceil(count / columns);
  const row = Math.min(TALLEST_ROW, Math.max(SHORTEST_ROW, Math.floor(room / rows)));
  const wide = isWide ? Math.max(width * 0.22, Math.min(widest, columns * GOOD_WIDTH)) : width;
  const free = isWide
    ? { left: wide + width * 0.02, top: 10, bottom: 10 }
    : { left: 0, top: TITLE + Math.min(room, Math.max(4, rows) * row) + 10, bottom: BUTTONS };
  return { columns, rows, row, wide, space: { width, height, right: 0, ...free } };
}
