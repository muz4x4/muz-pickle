import type { PickerId } from '../domain';
import type { MakeShow } from './show';

export { cheer, loadSounds, muteSound, playSound, restSound, stopSounds, wakeSound } from './sound';
export type { Shaken, Show, ShowItem, Space } from './show';

/** The 3D parts are big, so each show loads only when it is wanted. */
export const loadShow: Record<PickerId, () => Promise<MakeShow>> = {
  balls: () => import('./balls').then((show) => show.makeBalls),
  birds: () => import('./birds').then((show) => show.makeBirds),
  bowling: () => import('./bowling').then((show) => show.makeBowling),
  cards: () => import('./cards').then((show) => show.makeCards),
  dice: () => import('./dice').then((show) => show.makeDice),
  globe: () => import('./globe').then((show) => show.makeGlobe),
  marbles: () => import('./marbles').then((show) => show.makeMarbles),
  pool: () => import('./pool').then((show) => show.makePool),
  race: () => import('./race').then((show) => show.makeRace),
  straws: () => import('./straws').then((show) => show.makeStraws),
  tower: () => import('./tower').then((show) => show.makeTower),
  wheel: () => import('./wheel').then((show) => show.makeChocolateWheel),
};

/** The one canvas that every show draws on. */
export const loadStageCanvas = () => import('./scene').then((scene) => scene.stageCanvas());
