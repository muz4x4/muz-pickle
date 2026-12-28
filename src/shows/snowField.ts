import { Mesh, PlaneGeometry, type Material } from 'three';
import { bumps, clamp, ease, mix } from './maths';

/** Snow heaped over one sign. `up` goes from 0, bare ground, to 1, buried. */
export interface Mound {
  x: number;
  z: number;
  width: number;
  top: number;
  up: number;
}

export interface SnowField {
  mesh: Mesh;
  /** Moves the snow to match its mounds. */
  rise(): void;
}

const AROUND = 160;
const OUT = 60;
const DOWN = 14;
const FLOOR = -0.93;
/** The square of how far out the snow reaches, just inside the glass. */
const EDGE = 0.925;

/** The height of the bare snow: higher at the back, so that every row of signs shows. */
export const groundAt = (x: number, z: number) => -0.42 + 0.42 * ease(clamp((0.55 - z) / 1.1)) + bumps(x, z) * 0.025;

/** One skin of snow: over the top, then down inside the glass. */
export function makeSnowField(material: Material, mounds: readonly Mound[]): SnowField {
  const geometry = new PlaneGeometry(1, 1, AROUND, OUT + DOWN);
  const position = geometry.getAttribute('position');
  const spots: { x: number; z: number; down: number }[] = [];
  for (let ring = 0; ring <= OUT + DOWN; ring++) {
    for (let step = 0; step <= AROUND; step++) {
      const angle = (-step / AROUND) * Math.PI * 2;
      const x = Math.cos(angle);
      const z = Math.sin(angle);
      // How far out the snow meets the glass depends on its height there, and the other way round.
      let reach = 0.9;
      for (let i = 0; i < 8; i++) reach = Math.sqrt(EDGE - groundAt(x * reach, z * reach) ** 2);
      const out = Math.min(1, ring / OUT) * reach;
      spots.push({ x: x * out, z: z * out, down: Math.max(0, ring - OUT) / DOWN });
    }
  }

  function heightAt(x: number, z: number): number {
    let y = groundAt(x, z);
    for (const mound of mounds) {
      const away = Math.hypot((x - mound.x) / mound.width, (z - mound.z) / (mound.width * 0.62));
      if (mound.up === 0 || away > 1.5) continue;
      const top = mound.top + bumps(x * 1.6, z * 1.6, mound.x * 3) * 0.035;
      y = Math.max(y, mix(y, top, mound.up * ease(clamp((1.5 - away) / 0.95))));
    }
    return y;
  }

  function rise(): void {
    spots.forEach(({ x, z, down }, index) => {
      if (down === 0) {
        const y = Math.min(heightAt(x, z), Math.sqrt(Math.max(0, EDGE - x * x - z * z)));
        position.setXYZ(index, x, y, z);
        return;
      }
      const y = mix(groundAt(x, z), FLOOR, down);
      const lean = Math.sqrt(Math.max(0, EDGE - y * y)) / Math.max(0.01, Math.hypot(x, z));
      position.setXYZ(index, x * lean, y, z * lean);
    });
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  rise();
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = mesh.castShadow = true;
  return { mesh, rise };
}
