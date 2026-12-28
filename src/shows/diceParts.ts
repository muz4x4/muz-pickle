import {
  BoxGeometry, CanvasTexture, CircleGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TorusGeometry, Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TRAY } from './diceRoll';
import { drawnTexture, texture } from './materials';
import { between } from './maths';

const SIDE = 256;
/** Where the spots of each value go, in thirds of the face. */
const SPOTS: readonly (readonly [number, number])[][] = [
  [[0, 0]],
  [[-1, -1], [1, 1]],
  [[-1, -1], [0, 0], [1, 1]],
  [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
];
/** The value on each side, in the order that three.js keeps the sides of a box. It matches `FACES`. */
const SIDES = [3, 4, 1, 6, 2, 5];

function face(value: number, paint: string, spot: (pen: CanvasRenderingContext2D, x: number, y: number, radius: number) => void) {
  return drawnTexture(SIDE, SIDE, (pen) => {
    pen.fillStyle = paint;
    pen.fillRect(0, 0, SIDE, SIDE);
    for (const [x, y] of SPOTS[value - 1] ?? []) spot(pen, SIDE * (0.5 + x * 0.24), SIDE * (0.5 + y * 0.24), SIDE * (value === 1 ? 0.12 : 0.088));
  });
}

function blob(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, stops: readonly (readonly [number, string])[]) {
  const fill = pen.createRadialGradient(x, y - radius * 0.15, 0, x, y, radius);
  stops.forEach(([at, colour]) => fill.addColorStop(at, colour));
  pen.fillStyle = fill;
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

/** Ivory dice with drilled, painted spots. */
export function dieMaker(size: number): () => Mesh {
  const shape = new RoundedBoxGeometry(size, size, size, 5, size * 0.13);
  const materials = SIDES.map((value) => {
    const ink = value === 1 ? '#a3150f' : '#15130f';
    const bumpMap = face(value, '#fff', (pen, x, y, radius) => blob(pen, x, y, radius, [[0, '#000'], [0.75, '#222'], [1, '#fff']]));
    const map = face(value, '#f3ead2', (pen, x, y, radius) => blob(pen, x, y, radius, [[0, ink], [0.9, ink], [1, `${ink}00`]]));
    return new MeshPhysicalMaterial({ map, bumpMap, bumpScale: 3, roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.18 });
  });
  return () => {
    const die = new Mesh(shape, materials);
    die.castShadow = die.receiveShadow = true;
    return die;
  };
}

function grain(width: number, height: number, base: string, dots: number, dark: string, light: string, repeat: readonly [number, number]) {
  const map = drawnTexture(width, height, (pen) => {
    pen.fillStyle = base;
    pen.fillRect(0, 0, width, height);
    for (let i = 0; i < dots; i++) {
      pen.fillStyle = i % 2 ? dark : light;
      pen.beginPath();
      pen.ellipse(between(0, width), between(0, height), between(0.6, 3.4), between(0.5, 1.6), between(0, 3), 0, 7);
      pen.fill();
    }
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(...repeat);
  return map;
}

function leather(base: string, repeat: readonly [number, number]) {
  const map = grain(512, 512, base, 16000, 'rgba(20,8,2,.2)', 'rgba(255,205,150,.09)', repeat);
  return new MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 2.5, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45, side: 2 });
}

export const CUP = { height: 1.35, radius: 0.62 };

/** A stitched leather cup, lined with red felt. Its middle is at the origin, with the mouth up. */
export function makeCup(): Group {
  const { height, radius } = CUP;
  const half = height / 2;
  const low = radius * 0.84;
  const outside = [[0, -half], [low - 0.05, -half], [low, -half + 0.05], [radius, half - 0.04], [radius + 0.025, half], [radius - 0.02, half + 0.03], [radius - 0.06, half]] as const;
  const inside = [[radius - 0.06, half], [low - 0.07, -half + 0.08], [0, -half + 0.08]] as const;
  const turned = (points: readonly (readonly [number, number])[]) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 64);
  const lining = grain(256, 256, '#6d1420', 9000, 'rgba(0,0,0,.2)', 'rgba(255,120,120,.12)', [6, 4]);
  const cup = new Group().add(
    new Mesh(turned(outside), leather('#7a4322', [3, 2])),
    new Mesh(turned(inside), new MeshStandardMaterial({ map: lining, roughness: 1, side: 2 })),
  );
  const thread = new MeshStandardMaterial({ color: '#e8cf9f', roughness: 0.8 });
  const stitch = new BoxGeometry(0.052, 0.012, 0.012);
  for (const level of [half - 0.12, -half + 0.14]) {
    const around = low + ((level + half) / height) * (radius - low) + 0.004;
    for (let i = 0; i < 44; i++) {
      const angle = (i / 44) * Math.PI * 2;
      const piece = new Mesh(stitch, thread);
      piece.position.set(Math.sin(angle) * around, level, Math.cos(angle) * around);
      piece.rotation.y = angle;
      cup.add(piece);
    }
  }
  cup.traverse((part) => (part.castShadow = part.receiveShadow = true));
  return cup;
}

/** A round tray with a padded leather rim and green felt, on a wooden table. */
export function makeTable(): Group {
  const felt = grain(1024, 1024, '#1c6a43', 90000, 'rgba(0,30,12,.16)', 'rgba(170,255,205,.08)', [2, 2]);
  const base = new Mesh(new CircleGeometry(TRAY + 0.05, 96), new MeshStandardMaterial({ map: felt, bumpMap: felt, bumpScale: 1.5, roughness: 1 }));
  const rim = new Mesh(new TorusGeometry(TRAY + 0.13, 0.17, 24, 120), leather('#4a2413', [26, 2]));
  const table = new Mesh(
    new CircleGeometry(30, 64),
    new MeshStandardMaterial({ map: texture('dark', [9, 9]), normalMap: texture('dark-n', [9, 9], { isColour: false }), color: '#d9c3b0', roughness: 0.38 }),
  );
  table.position.z = -0.06;
  const group = new Group().add(base, rim, table);
  group.rotation.x = -Math.PI / 2;
  group.children.forEach((part) => (part.receiveShadow = true));
  rim.castShadow = true;
  return group;
}

const BOARD = { width: 1024, height: 384 };
export const SLATE = { width: 2.8, height: 1.05 };

/** A small framed blackboard, for adding the dice up in chalk. */
export function makeSlate() {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, BOARD);
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('This browser can’t draw');
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  let shown = '';

  /** One line of sums, and one below it. */
  function write(sum: string, below: string): void {
    const text = `${sum}|${below}`;
    if (!pen || text === shown) return;
    shown = text;
    pen.fillStyle = '#20282a';
    pen.fillRect(0, 0, BOARD.width, BOARD.height);
    // Old chalk that never quite rubs off.
    for (let i = 0; i < 9; i++) blob(pen, (i * 397) % BOARD.width, (i * 211) % BOARD.height, 190, [[0, 'rgba(225,235,230,.045)'], [1, 'rgba(225,235,230,0)']]);
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = '#f4f2e8';
    const line = (words: string, y: number, largest: number) => {
      const font = (size: number) => (pen.font = `700 ${size}px "Shantell Sans Variable", cursive`);
      font(largest);
      font(Math.min(largest, (largest * (BOARD.width - 90)) / Math.max(1, pen.measureText(words).width)));
      pen.fillText(words, BOARD.width / 2, y);
    };
    line(sum, below ? 135 : BOARD.height / 2, 150);
    line(below, 290, 92);
    map.needsUpdate = true;
  }
  write('', ' ');

  const { width, height } = SLATE;
  const board = new Mesh(new BoxGeometry(width, height, 0.05), new MeshStandardMaterial({ map, roughness: 0.92 }));
  const wood = new MeshStandardMaterial({ map: texture('table', [2, 0.2]), roughness: 0.55 });
  const slate = new Group().add(board);
  for (const side of [-1, 1]) {
    const long = new Mesh(new BoxGeometry(width + 0.24, 0.12, 0.12), wood);
    long.position.y = (side * (height + 0.12)) / 2;
    const short = new Mesh(new BoxGeometry(0.12, height, 0.12), wood);
    short.position.x = (side * (width + 0.12)) / 2;
    slate.add(long, short);
  }
  slate.children.forEach((part) => (part.castShadow = part.receiveShadow = true));
  return { slate, write };
}
