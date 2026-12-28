/** Drawn by hand on a 24 by 24 grid, to go beside the words on every button. */
const PATHS = {
  back: 'M15 5l-7 7 7 7',
  undo: 'M8 5L4 9l4 4M4.5 9H14a5.5 5.5 0 010 11H9',
  redo: 'M16 5l4 4-4 4M19.5 9H10a5.5 5.5 0 000 11h5',
  settings: 'M10.2 5.2L10.4 2.5L13.6 2.5L13.8 5.2L15.5 5.9L17.5 4.2L19.8 6.5L18.1 8.5L18.8 10.2L21.5 10.4L21.5 13.6L18.8 13.8L18.1 15.5L19.8 17.5L17.5 19.8L15.5 18.1L13.8 18.8L13.6 21.5L10.4 21.5L10.2 18.8L8.5 18.1L6.5 19.8L4.2 17.5L5.9 15.5L5.2 13.8L2.5 13.6L2.5 10.4L5.2 10.2L5.9 8.5L4.2 6.5L6.5 4.2L8.5 5.9zM12 9a3 3 0 100 6 3 3 0 000-6z',
  add: 'M12 5v14M5 12h14',
  tick: 'M4.5 13l5 5L20 6.5',
  cross: 'M6 6l12 12M18 6L6 18',
  pencil: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM14 6.5L17.5 10',
  bin: 'M4.5 7h15M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10.5 11v5.5M13.5 11v5.5',
  dice: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01',
  shake: 'M8.5 4.5h7v15h-7zM11 16.5h2M5 8l-1.5 2L5 12l-1.5 2L5 16M19 8l1.5 2-1.5 2 1.5 2-1.5 2',
  skip: 'M5 5.5l8 6.5-8 6.5zM17.5 5.5v13',
  play: 'M7 4.5l12 7.5-12 7.5z',
  again: 'M19.5 12a7.5 7.5 0 11-2.3-5.4M19.5 3.5v4h-4',
  soundOn: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11',
  soundOff: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 10l5 5M21 10l-5 5',
  backup: 'M8 6V3.5h8V6M7 6h10v2.5l2 2V20H5v-9.5l2-2zM12 11v5.5M9.5 14l2.5 2.5L14.5 14',
  restore: 'M8 6V3.5h8V6M7 6h10v2.5l2 2V20H5v-9.5l2-2zM12 17v-5.5M9.5 14L12 11.5l2.5 2.5',
  help: 'M9 9a3 3 0 115 2.2c-1.2 1-2 1.6-2 3.3M12 18.5h.01',
  demo: 'M9.5 3.5h5M10.5 3.5v6L5 19.5h14l-5.5-10v-6M7.5 15h9',
  setup: 'M12 3a9 9 0 100 18 9 9 0 000-18zM15.5 8.5l-2 5-5 2 2-5z',
  update: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14',
  top: 'M12 20V5M5.5 11.5L12 5l6.5 6.5',
  menu: 'M5 7h14M5 12h14M5 17h14',
  page: 'M6.5 3.5h8l3.5 3.5v13.5h-11.5zM9.5 11h5M9.5 15h5',
  heart: 'M12 19.5S4 14.5 4 9a4.2 4.2 0 018-1.7A4.2 4.2 0 0120 9c0 5.5-8 10.5-8 10.5z',
  jar: 'M8 6V3.5h8V6M7 6h10v2.5l2 2V20H5v-9.5l2-2z',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return <svg className="icon-drawing" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;
}
