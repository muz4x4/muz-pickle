import {
  CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, ShapeGeometry, TorusGeometry, Vector2, type BufferGeometry, type Material,
} from 'three';
import { feltTexture } from './cloth';
import { texture } from './materials';
import { CORNER, pocketsOf, SIDE, type Spot, type Table } from './poolBalls';

/** How far the cushions stick out from the wood, how wide the wood is, and how high it stands above the cloth. */
const DEEP = 1;
const WOOD = 1.9;
const HIGH = 0.85;
/** The cloth is this far above the floor. */
export const STANDS = 11;
export const EDGE = DEEP + WOOD;

const flat = (shape: BufferGeometry) => shape.rotateX(Math.PI / 2);

function rounded(x: number, z: number, round: number): Shape {
  return new Shape().moveTo(-x + round, -z).lineTo(x - round, -z).absarc(x - round, -z + round, round, -Math.PI / 2, 0, false)
    .lineTo(x, z - round).absarc(x - round, z - round, round, 0, Math.PI / 2, false).lineTo(-x + round, z)
    .absarc(-x + round, z - round, round, Math.PI / 2, Math.PI, false).lineTo(-x, -z + round).absarc(-x + round, -z + round, round, Math.PI, Math.PI * 1.5, false);
}

/** The inside edge of the wood, which curves out round each pocket. Each arc is the part of a pocket that the wood holds. */
function woodInside(table: Table, hole: number): { inside: Path; arcs: { pocket: Spot; from: number; to: number }[] } {
  const corner = Math.acos((DEEP - CORNER.out) / hole);
  const side = Math.acos((DEEP - SIDE.out) / hole);
  const quarter = Math.PI / 2;
  const { x, z } = table;
  const at = (px: number, pz: number) => pocketsOf(table).find((spot) => Math.sign(spot.x) === px && Math.sign(spot.z) === pz) as Spot;
  const arcs = [
    { pocket: at(1, 0), from: -side, to: side },
    { pocket: at(1, 1), from: -corner, to: quarter + corner },
    { pocket: at(-1, 1), from: quarter - corner, to: 2 * quarter + corner },
    { pocket: at(-1, 0), from: 2 * quarter - side, to: 2 * quarter + side },
    { pocket: at(-1, -1), from: 2 * quarter - corner, to: 3 * quarter + corner },
    { pocket: at(1, -1), from: 3 * quarter - corner, to: 4 * quarter + corner },
  ];
  const inside = new Path().moveTo(x + DEEP, -z / 2);
  arcs.forEach(({ pocket, from, to }) => inside.absarc(pocket.x, pocket.z, hole, from, to, false));
  return { inside: inside.closePath() as Path, arcs };
}

/** One length of cushion along the side of the cloth, between two pockets. Its ends are cut back at a slant. */
function cushion(along: number, until: number, out: number): Shape {
  const slant = 0.55;
  return new Shape().moveTo(along, out).lineTo(until, out).lineTo(until + slant, out + DEEP).lineTo(along - slant, out + DEEP);
}

/** A pool table in the units of the plan, with the top of its cloth at 0. */
export function makePoolTable(table: Table): Group {
  const { x, z, wide } = table;
  const group = new Group();
  const felt = new MeshStandardMaterial({ map: feltTexture('#14744a', [0.16, 0.16]), roughness: 0.95 });
  const wood = new MeshPhysicalMaterial({ map: texture('dark', [0.09, 0.09]), color: '#d9a882', roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const leather = new MeshStandardMaterial({ color: '#15110f', roughness: 0.6, side: 2 });
  const dark = new MeshStandardMaterial({ color: '#050404', roughness: 1, side: 2 });
  const brass = new MeshStandardMaterial({ color: '#c9a25c', metalness: 1, roughness: 0.28 });
  const pearl = new MeshPhysicalMaterial({ color: '#f6f0e2', roughness: 0.25, clearcoat: 1 });
  const add = (shape: BufferGeometry, material: Material, [px, py, pz]: readonly [number, number, number]) => {
    const part = new Mesh(shape, material);
    part.position.set(px, py, pz);
    part.castShadow = part.receiveShadow = true;
    group.add(part);
    return part;
  };

  const hole = 1.02 * wide;
  const bed = rounded(x + DEEP + 1.4, z + DEEP + 1.4, 1);
  bed.holes = pocketsOf(table).map((pocket) => new Path().absarc(pocket.x, pocket.z, hole, 0, Math.PI * 2, true));
  // Turned to lie flat, its face would look down, so it is seen from both sides.
  felt.side = 2;
  add(flat(new ShapeGeometry(bed, 40)), felt, [0, 0, 0]).castShadow = false;

  const { inside, arcs } = woodInside(table, hole);
  const frame = rounded(x + EDGE, z + EDGE, 1.5);
  frame.holes = [inside];
  add(flat(new ExtrudeGeometry(frame, { depth: 2.6, bevelSize: 0.12, bevelThickness: 0.12, bevelOffset: -0.12, bevelSegments: 4, curveSegments: 40 })), wood, [0, HIGH - 0.12, 0]);

  const soft = { depth: 0.6, bevelSize: 0.09, bevelThickness: 0.09, bevelOffset: -0.09, bevelSegments: 3 };
  const long = cushion(SIDE.gap * wide, z - CORNER.gap * wide, x);
  const short = cushion(-x + CORNER.gap * wide, x - CORNER.gap * wide, z);
  for (const side of [-1, 1]) {
    add(flat(new ExtrudeGeometry(short, soft)), felt, [0, 0.72, 0]).rotation.y = side > 0 ? 0 : Math.PI;
    for (const end of [-1, 1]) {
      const part = add(flat(new ExtrudeGeometry(long, soft)), felt, [0, 0.72, 0]);
      // The side cushions are drawn lying across, so they are turned to run along the table, and the near ones are mirrored.
      part.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      part.scale.x = end;
    }
  }

  for (const { pocket, from, to } of arcs) {
    const place = [pocket.x, 0, pocket.z] as const;
    add(new CylinderGeometry(hole, hole * 0.9, 3, 40, 1, true), dark, [pocket.x, -1.5, pocket.z]);
    add(new CylinderGeometry(hole, hole, 0.1, 40), dark, [pocket.x, -2.9, pocket.z]);
    // Cylinders start from the far side and go the other way round to circles.
    add(new CylinderGeometry(hole - 0.03, hole - 0.03, HIGH, 40, 1, true, Math.PI / 2 - to, to - from), leather, [place[0], HIGH / 2, place[2]]);
    const rim = add(new TorusGeometry(hole + 0.06, 0.13, 12, 40, to - from), leather, [place[0], HIGH + 0.02, place[2]]);
    rim.rotation.set(Math.PI / 2, 0, from);
  }

  const sight = new CylinderGeometry(0.11, 0.11, 0.03, 20);
  const middle = DEEP + WOOD * 0.55;
  for (const side of [-1, 1]) {
    for (const part of [0.25, 0.5, 0.75]) {
      add(sight, pearl, [side * (x + middle), HIGH, z * part]);
      add(sight, pearl, [side * (x + middle), HIGH, -z * part]);
      add(sight, pearl, [(part * 2 - 1) * x, HIGH, side * (z + middle)]);
    }
  }
  const leg = new LatheGeometry([[0, 0], [0.9, 0], [0.9, 0.5], [0.6, 0.8], [1, 3], [1.25, 6.2], [0.75, 6.8], [1.2, 7.4], [1.2, 9.4]].map(([px, py]) => new Vector2(px, py)), 40);
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    add(leg, wood, [side * (x + 0.6), -STANDS, end * (z + 0.6)]);
    add(new CylinderGeometry(0.96, 0.96, 0.25, 40), brass, [side * (x + 0.6), -STANDS + 0.13, end * (z + 0.6)]);
  }
  return group;
}

/** A cue that points along x, with its tip at 0. */
export function makeCue(long: number): Group {
  const cue = new Group();
  const maple = new MeshPhysicalMaterial({ color: '#dcb37a', roughness: 0.35, clearcoat: 0.6 });
  const butt = new MeshPhysicalMaterial({ map: texture('dark', [0.3, 1]), color: '#8c4a35', roughness: 0.3, clearcoat: 0.9 });
  const ring = new MeshStandardMaterial({ color: '#e9d9b0', metalness: 0.4, roughness: 0.3 });
  const thick = (at: number) => 0.13 + 0.17 * at;
  for (const [from, to, material] of [
    [0, 0.008, new MeshStandardMaterial({ color: '#2f6f9f', roughness: 0.9 })], [0.008, 0.03, new MeshStandardMaterial({ color: '#f5f1e6', roughness: 0.3 })],
    [0.03, 0.6, maple], [0.6, 0.615, ring], [0.615, 0.8, butt], [0.8, 0.81, ring], [0.81, 0.985, butt], [0.985, 1, ring],
  ] as const) {
    const part = new Mesh(new CylinderGeometry(thick(from), thick(to), (to - from) * long, 24), material);
    part.rotation.z = Math.PI / 2;
    part.position.x = (-(from + to) / 2) * long;
    part.castShadow = true;
    cue.add(part);
  }
  return cue;
}
