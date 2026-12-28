import { Mesh, MeshBasicMaterial, PlaneGeometry, type Texture } from 'three';
import { boldFont, drawnTexture, INK } from './materials';
import type { ShowItem } from './show';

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
