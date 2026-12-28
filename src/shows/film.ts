import { DoubleSide, Mesh, MeshBasicMaterial, MeshDepthMaterial, PlaneGeometry, RGBADepthPacking } from 'three';
import { picture } from './materials';

/** Frames of a real film with the background cut away, in rows on one picture in `public/film/`. */
interface Reel {
  columns: number;
  rows: number;
  frames: number;
}

const REELS = {
  dog: { columns: 5, rows: 4, frames: 18 },
  rabbit: { columns: 5, rows: 4, frames: 20 },
  cat: { columns: 5, rows: 4, frames: 20 },
  lizard: { columns: 4, rows: 5, frames: 20 },
  crab: { columns: 5, rows: 4, frames: 18 },
  corella: { columns: 6, rows: 5, frames: 29 },
  galah: { columns: 6, rows: 5, frames: 29 },
  cockatoo: { columns: 6, rows: 5, frames: 29 },
} satisfies Record<string, Reel>;

export type FilmName = keyof typeof REELS;

export interface Film {
  mesh: Mesh;
  height: number;
  frames: number;
  show(frame: number): void;
}

/** A filmed animal `width` metres across, standing on y = 0. */
export async function makeFilm(name: FilmName, width: number): Promise<Film> {
  const { columns, rows, frames } = REELS[name];
  const map = await picture(`film/${name}.webp`);
  const { width: across, height: up } = map.image as HTMLImageElement;
  const height = (width * up * columns) / (across * rows);
  map.repeat.set(1 / columns, 1 / rows);
  // The film has its own light in it, so the scene's lamps only cast its shadow.
  const mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.04, side: DoubleSide, toneMapped: false }));
  mesh.geometry.translate(0, height / 2, 0);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: 0.5 });
  const show = (frame: number) => {
    const at = Math.floor(frame);
    map.offset.set((at % columns) / columns, 1 - (Math.floor(at / columns) + 1) / rows);
  };
  show(0);
  return { mesh, height, frames, show };
}
