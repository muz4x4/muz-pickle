import { type CanvasTexture, MeshPhysicalMaterial } from 'three';
import { boldFont, drawnTexture, INK } from './materials';
import type { ShowItem } from './show';

const DOTS = 1024;

/** Wraps a ball in `paint`, with its number in a white spot on every side so that it can always be read. */
export function numberedBall({ number }: ShowItem, paint: (pen: CanvasRenderingContext2D, width: number, height: number) => void): CanvasTexture {
  return drawnTexture(DOTS, DOTS / 2, (pen) => {
    paint(pen, DOTS, DOTS / 2);
    for (const x of [128, 384, 640, 896]) {
      pen.fillStyle = '#fffdf6';
      pen.beginPath();
      pen.arc(x, 256, 84, 0, 7);
      pen.fill();
      pen.strokeStyle = INK;
      pen.lineWidth = 4;
      pen.stroke();
      pen.fillStyle = INK;
      pen.font = boldFont(number > 99 ? 72 : 96);
      pen.fillText(String(number), x, 256);
      // A rolling 6 looks like a 9, so numbers that read upside down are underlined, as on real balls.
      if (/^[01689]*[69][01689]*$/.test(String(number))) pen.fillRect(x - 26, 304, 52, 7);
    }
  });
}

export const shiny = (map: CanvasTexture) => new MeshPhysicalMaterial({ map, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.12 });
