import { RepeatWrapping, type CanvasTexture } from 'three';
import { drawnTexture } from './materials';
import { between } from './maths';

interface Specks {
  base: string;
  dark: string;
  light: string;
  count: number;
}

/** One colour broken up by many small specks, for cloth and leather. */
export function speckled(size: number, { base, dark, light, count }: Specks, repeat: readonly [number, number]): CanvasTexture {
  const map = drawnTexture(size, size, (pen) => {
    pen.fillStyle = base;
    pen.fillRect(0, 0, size, size);
    for (let i = 0; i < count; i++) {
      pen.fillStyle = i % 2 ? dark : light;
      pen.beginPath();
      pen.ellipse(between(0, size), between(0, size), between(0.6, 3.4), between(0.5, 1.6), between(0, 3), 0, 7);
      pen.fill();
    }
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(...repeat);
  return map;
}

export const feltTexture = (base: string, repeat: readonly [number, number]) =>
  speckled(1024, { base, dark: 'rgba(0,30,12,.16)', light: 'rgba(170,255,205,.08)', count: 90000 }, repeat);
