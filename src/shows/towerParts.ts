import {
  CircleGeometry, Color, DoubleSide, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, TorusGeometry,
  Vector2,
} from 'three';
import { boldFont, clearGlass, drawnTexture, INK, texture } from './materials';
import { clamp } from './maths';
import type { ShowItem } from './show';

/** A glass is about 1 high and 1 across. The table's top is this high off the floor. */
export const GLASS_HEIGHT = 1.05;
export const TABLE_TOP = 2.6;
const CLOTH_DROP = 2.35;

const outline = (points: readonly (readonly [number, number])[]) => points.map(([x, y]) => new Vector2(x, y));
const COUPE = outline([
  [0, 0], [0.29, 0], [0.3, 0.012], [0.27, 0.026], [0.12, 0.045], [0.045, 0.09], [0.03, 0.18], [0.027, 0.32], [0.034, 0.42], [0.06, 0.48],
  [0.12, 0.505], [0.25, 0.54], [0.37, 0.62], [0.445, 0.74], [0.475, 0.88], [0.485, 1.02], [0.48, 1.045], [0.468, 1.03],
]);
const DRINK = outline([[0, 0.53], [0.12, 0.533], [0.24, 0.565], [0.355, 0.64], [0.425, 0.75], [0.452, 0.87], [0, 0.87]]);

export interface Place {
  x: number;
  row: number;
}

/** The rows of a pyramid, biggest at the bottom, stacked until every glass has a place. */
export function stackGlasses(count: number): { widest: number; places: Place[] } {
  const widest = Math.ceil((Math.sqrt(8 * count + 1) - 1) / 2);
  const places: Place[] = [];
  for (let row = 0; places.length < count; row++) {
    const across = widest - row;
    for (let k = 0; k < across && places.length < count; k++) places.push({ x: k - (across - 1) / 2, row });
  }
  return { widest, places };
}

/** A white cloth, flat on top and hanging in folds, `long` by `deep`. */
export function makeTablecloth(long: number, deep: number): Mesh {
  const TOP = 0.4; // how much of the sheet lies on the table
  const cloth = new PlaneGeometry(1, 1, 220, 24);
  const position = cloth.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const angle = (position.getX(i) + 0.5) * Math.PI * 2;
    const along = 0.5 - position.getY(i);
    const drop = clamp((along - TOP) / (1 - TOP));
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    // A rectangle with its corners rounded off.
    const corner = Math.min(0.985 / Math.max(0.001, Math.abs(cos)), 0.985 / Math.max(0.001, Math.abs(sin)), 1.32);
    const out = corner * Math.min(1, along / TOP);
    const fold = drop * (0.035 + 0.035 * Math.sin(angle * 26) + 0.02 * Math.sin(angle * 11 + 2));
    const y = TABLE_TOP - drop * CLOTH_DROP - (drop > 0 ? 0.02 : 0);
    position.setXYZ(i, (cos * out * long * (1 + fold)) / 2, y, (sin * out * deep * (1 + fold * 2.2)) / 2);
  }
  cloth.computeVertexNormals();
  const linen = new MeshPhysicalMaterial({
    color: '#fdfbf7', roughness: 0.85, sheen: 0.4, sheenRoughness: 0.6, side: DoubleSide,
    normalMap: texture('table-n', [30, 8], { isColour: false }), normalScale: new Vector2(0.12, 0.12),
  });
  const mesh = new Mesh(cloth, linen);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export interface FullGlass {
  group: Group;
  /** Sets how much drink is in it, from 0 to 1. */
  fill(level: number): void;
}

/** Full champagne glasses. They share their shapes and materials, so that many cost little to draw. */
export function glassMaker(): (item: ShowItem) => FullGlass {
  const coupe = new LatheGeometry(COUPE, 56);
  const drinkShape = new LatheGeometry(DRINK, 48);
  const rim = new TorusGeometry(0.443, 0.012, 8, 48);
  const clear = clearGlass({ side: DoubleSide, envMapIntensity: 0.75 });
  const champagne = new MeshPhysicalMaterial({
    color: '#fff1c4', emissive: '#c98a1c', emissiveIntensity: 0.16, transmission: 1, ior: 1.34, thickness: 0.55, roughness: 0.02,
    attenuationColor: new Color('#ffcf66'), attenuationDistance: 1.5, envMapIntensity: 1.2,
  });
  const foam = new MeshStandardMaterial({ color: '#fff3cf', roughness: 0.6, transparent: true, opacity: 0.85 });

  return (item) => {
    const drink = new Mesh(drinkShape, champagne);
    drink.castShadow = true;
    const bubbles = new Mesh(rim, foam);
    bubbles.rotation.x = Math.PI / 2;
    bubbles.position.y = 0.87;
    const shine = new Mesh(coupe, clear);
    shine.renderOrder = 3;
    const tag = new Mesh(new CircleGeometry(0.2, 40), new MeshStandardMaterial({ roughness: 0.4, transparent: true, map: paintTag(item) }));
    tag.position.set(0, 0.72, 0.47);
    tag.rotation.x = -0.12;
    tag.renderOrder = 4;
    const glass = new Group().add(drink, bubbles, shine, tag);
    // Turns about its middle, as the falling body does.
    glass.position.y = -GLASS_HEIGHT / 2;
    return {
      group: new Group().add(glass),
      fill(level) {
        drink.visible = level > 0.05;
        bubbles.visible = level > 0.7;
        drink.scale.y = Math.max(0.05, level);
        drink.position.y = 0.53 * (1 - drink.scale.y);
      },
    };
  };
}

function paintTag({ number, colour }: ShowItem) {
  return drawnTexture(160, 160, (pen) => {
    const disc = (radius: number, fill: string) => {
      pen.beginPath();
      pen.arc(80, 80, radius, 0, Math.PI * 2);
      pen.fillStyle = fill;
      pen.fill();
    };
    disc(78, '#d9a94a');
    disc(69, colour);
    pen.fillStyle = INK;
    pen.font = boldFont(number > 9 ? 78 : 96);
    pen.fillText(String(number), 80, 86);
  });
}
