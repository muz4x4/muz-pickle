import type { PickerId } from '../domain';
import type { MakeShow } from './show';

export { muteSound, stopSounds, wakeSound } from './sound';
export type { Show, ShowItem, Space } from './show';

/** The 3D parts are big, so each show loads only when it is wanted. */
export const loadShow: Record<PickerId, () => Promise<MakeShow>> = {
  birds: () => import('./birds').then((show) => show.makeBirds),
  dice: () => import('./dice').then((show) => show.makeDice),
  globe: () => import('./globe').then((show) => show.makeGlobe),
  race: () => import('./race').then((show) => show.makeRace),
  tower: () => import('./tower').then((show) => show.makeTower),
  wheel: () => import('./wheel').then((show) => show.makeChocolateWheel),
};

/** The one canvas that every show draws on. */
export const loadStageCanvas = () => import('./scene').then((scene) => scene.stageCanvas());
