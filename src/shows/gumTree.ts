import {
  BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, TubeGeometry, Vector3, Color,
} from 'three';
import { texture } from './materials';
import { between, bumps } from './maths';

const RINGS = 90;
const SIDES = 14;

/** A limb of a gum tree along `path`, thick at the start and thinner at the end, with a few lumps. */
function makeLimb(path: CatmullRomCurve3, thick: number, thin: number, bark: MeshStandardMaterial): Mesh {
  const tube = new TubeGeometry(path, RINGS, 1, SIDES);
  const position = tube.getAttribute('position');
  const centre = new Vector3();
  const point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    const along = Math.floor(i / (SIDES + 1)) / RINGS;
    path.getPointAt(along, centre);
    point.fromBufferAttribute(position, i).sub(centre);
    const lumps = 1 + bumps(point.x * 0.4 + along * 5, point.y * 0.4, along * 3) * 0.13;
    point.multiplyScalar((thick + (thin - thick) * along) * lumps).add(centre);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  tube.computeVertexNormals();
  const limb = new Mesh(tube, bark);
  limb.castShadow = limb.receiveShadow = true;
  return limb;
}

/** One gum leaf: long, curved like a sickle and folded a little along its middle. It hangs from the origin. */
function makeLeaf(): BufferGeometry {
  const ROWS = 9;
  const points: number[] = [];
  const faces: number[] = [];
  for (let row = 0; row <= ROWS; row++) {
    const part = row / ROWS;
    const wide = Math.sin(Math.PI * part ** 0.75) * 0.034 + 0.002;
    const bow = Math.sin(part * Math.PI * 0.9) * 0.07;
    points.push(bow - wide, -part * 0.42, 0.008, bow, -part * 0.42, 0, bow + wide, -part * 0.42, 0.008);
    if (row < ROWS) for (const side of [0, 1]) {
      const at = row * 3 + side;
      faces.push(at, at + 3, at + 1, at + 1, at + 3, at + 4);
    }
  }
  const leaf = new BufferGeometry();
  leaf.setAttribute('position', new Float32BufferAttribute(points, 3));
  leaf.setIndex(faces);
  leaf.computeVertexNormals();
  return leaf;
}

export interface GumTree {
  group: Group;
  /** The top of branch `row` at `x`. */
  topAt(row: number, x: number): Vector3;
  /** `shake` is how hard it is being shaken, from 0 to 1. */
  sway(time: number, shake: number): void;
}

/** Smooth-barked gum branches, one above the other `apart` metres, each `wide` metres long, off a trunk on the left. */
export function makeGumTree(rows: number, wide: number, apart: number): GumTree {
  const bark = new MeshStandardMaterial({ map: texture('gum', [6, 1]), normalMap: texture('gum-n', [6, 1], { isColour: false }), roughness: 0.75, color: '#d5dedd' });
  const trunkBark = new MeshStandardMaterial({ map: texture('gum', [3, 2]), normalMap: texture('gum-n', [3, 2], { isColour: false }), roughness: 0.75, color: '#d5dedd' });
  const group = new Group();
  const left = -wide / 2 - 0.75;
  const tall = rows * apart;
  const trunk = new CatmullRomCurve3([[left - 0.15, -4], [left, -tall * 0.4], [left - 0.12, tall * 0.5], [left + 0.1, tall + 4]].map(([x = 0, y = 0]) => new Vector3(x, y, -0.35)));
  group.add(makeLimb(trunk, 0.36, 0.25, trunkBark));

  const branches = Array.from({ length: rows }, (_, row) => {
    const y = ((rows - 1) / 2 - row) * apart;
    const path = new CatmullRomCurve3([
      new Vector3(left, y - 0.5, -0.35), new Vector3(left + 0.55, y - 0.1, -0.1), new Vector3(-wide * 0.2, y + between(-0.05, 0.06), 0),
      new Vector3(wide * 0.2, y + between(-0.07, 0.05), 0), new Vector3(wide / 2 + 0.25, y + between(0, 0.1), 0), new Vector3(wide / 2 + 1.7, y + 0.45, -0.15),
    ]);
    group.add(makeLimb(path, 0.095, 0.035, bark));
    return path;
  });

  const branch = (row: number) => {
    const path = branches[row];
    if (!path) throw new Error(`The tree has no branch ${row}`);
    return path;
  };

  const LEAVES = 210;
  const leaves = new InstancedMesh(makeLeaf(), new MeshStandardMaterial({ side: DoubleSide, roughness: 0.42 }), LEAVES * rows);
  leaves.castShadow = true;
  const stem = new Object3D();
  const spots = Array.from({ length: LEAVES * rows }, (_, index) => {
    const path = branch(index % rows);
    // Most hang from the far end, some near the trunk, so that no bird is hidden.
    const cluster = Math.floor(index / rows / 21);
    const along = cluster < 7 ? 0.8 + cluster * 0.029 : 0.1 + (cluster - 7) * 0.025;
    const at = path.getPointAt(Math.min(1, along)).add(new Vector3(between(-0.26, 0.26), between(-0.24, 0.06), between(-0.2, 0.22)));
    leaves.setColorAt(index, new Color().setHSL(between(0.21, 0.3), between(0.25, 0.45), between(0.07, 0.2)));
    return { at, turn: between(0, 6.3), lean: between(-0.7, 0.7), size: between(0.75, 1.25), beat: between(0, 6.3) };
  });

  const point = new Vector3();
  return {
    group,
    topAt(row, x) {
      const path = branch(row);
      let [low, high] = [0, 1];
      for (let i = 0; i < 18; i++) {
        const middle = (low + high) / 2;
        if (path.getPointAt(middle, point).x < x) low = middle;
        else high = middle;
      }
      return path.getPointAt(low).add(new Vector3(0, 0.095 - 0.06 * low, 0));
    },
    sway(time, shake) {
      spots.forEach(({ at, turn, lean, size, beat }, index) => {
        stem.position.copy(at);
        stem.rotation.set(Math.sin(time * 1.3 + beat) * 0.09 + Math.sin(time * 23 + beat) * 0.4 * shake, turn + Math.sin(time * 0.9 + beat) * 0.15, lean + Math.sin(time * 1.7 + beat) * 0.08);
        stem.scale.setScalar(size);
        stem.updateMatrix();
        leaves.setMatrixAt(index, stem.matrix);
      });
      leaves.instanceMatrix.needsUpdate = true;
      if (!leaves.parent) group.add(leaves);
    },
  };
}
