import { DoubleSide, Mesh, MeshBasicMaterial, MeshDepthMaterial, PlaneGeometry, RGBADepthPacking, type Texture } from 'three';
import { boldFont, drawnTexture, INK, picture } from './materials';
import type { ShowItem } from './show';

/** A point on a photo: `u` runs from tail to nose and `v` from the ground up, both 0 to 1. */
export type Bend = (u: number, v: number) => readonly [right: number, up: number];

const ACROSS = 28;
const UP = 18;
const STILL: Bend = () => [0, 0];

/** A cut-out photo of an animal on a fine net, so that bending the net moves its legs, wings and tail. It stands on y = 0. */
export interface Cutout {
  mesh: Mesh;
  height: number;
  bend(by: Bend): void;
}

export async function makeCutout(name: string, width: number): Promise<Cutout> {
  const map = await picture(`animals/${name}.webp`);
  const { width: across, height: up } = map.image as HTMLImageElement;
  const height = (width * up) / across;
  const net = new PlaneGeometry(width, height, ACROSS, UP);
  const position = net.getAttribute('position');
  const uv = net.getAttribute('uv');
  // The photo has its own light in it, so the scene's lamps only cast its shadow.
  const mesh = new Mesh(net, new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.04, shadowSide: DoubleSide, toneMapped: false }));
  mesh.castShadow = true;
  mesh.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: 0.5 });
  const bend = (by: Bend) => {
    for (let i = 0; i < position.count; i++) {
      const [u, v] = [uv.getX(i), uv.getY(i)];
      const [right, up] = by(u, v);
      position.setXY(i, (u - 0.5 + right) * width, (v + up) * height);
    }
    position.needsUpdate = true;
  };
  bend(STILL);
  return { mesh, height, bend };
}

/** A racing number to pin on an animal. */
export function makeNumber(item: ShowItem, size: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const map: Texture = drawnTexture(128, 128, (pen) => {
    pen.fillStyle = '#fff';
    pen.beginPath();
    pen.roundRect(4, 4, 120, 120, 34);
    pen.fill();
    pen.fillStyle = item.colour;
    pen.beginPath();
    pen.roundRect(12, 12, 104, 104, 27);
    pen.fill();
    pen.fillStyle = INK;
    pen.font = boldFont(item.number > 99 ? 50 : 72);
    pen.fillText(String(item.number), 64, 69);
  });
  return new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5, toneMapped: false }));
}
