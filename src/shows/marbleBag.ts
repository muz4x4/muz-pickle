import { Group, LatheGeometry, Mesh, MeshStandardMaterial, TorusGeometry, Vector2 } from 'three';
import { speckled } from './cloth';
import { bumps } from './maths';

/** How wide the bag is at each step along it, from its closed end to its mouth. */
const OUTLINE = [[0, 0], [0.55, 0.03], [0.95, 0.18], [1.18, 0.5], [1.25, 0.9], [1.15, 1.3], [0.88, 1.65], [0.62, 1.88], [0.52, 2], [0.6, 2.15], [0.76, 2.36], [0.82, 2.46]] as const;
const FOLDS = 13;
const NECK = 0.52;

/** A soft cloth bag with a drawstring, lying on the table with its mouth open towards +z. */
export function makeBag() {
  const shape = new LatheGeometry(OUTLINE.map(([out, along]) => new Vector2(out, along)), 120);
  const spots = shape.getAttribute('position');
  const start = Array.from(spots.array);
  const cloth = speckled(512, { base: '#2f3f7a', dark: 'rgba(5,8,30,.25)', light: 'rgba(190,205,255,.12)', count: 26000 }, [7, 4]);
  const body = new Mesh(shape, new MeshStandardMaterial({ map: cloth, bumpMap: cloth, bumpScale: 3, roughness: 0.95 }));
  const lining = new Mesh(shape, new MeshStandardMaterial({ map: cloth, color: '#9aa0c4', roughness: 1, side: 1 }));
  const string = new Mesh(new TorusGeometry(NECK + 0.12, 0.04, 12, 80), new MeshStandardMaterial({ color: '#d9b25c', roughness: 0.6 }));
  string.position.y = 2;
  string.rotation.x = Math.PI / 2;
  body.castShadow = body.receiveShadow = lining.receiveShadow = string.castShadow = true;
  const bag = new Group().add(body, lining, string);
  bag.rotation.x = Math.PI / 2;

  return {
    bag,
    /** Folds the cloth, and lets it sag onto the table. `stir` from 0 to 1 is how much the marbles inside push it about. */
    drape(time: number, stir: number) {
      for (let i = 0; i < spots.count; i++) {
        const x = start[i * 3] ?? 0;
        const along = start[i * 3 + 1] ?? 0;
        const z = start[i * 3 + 2] ?? 0;
        const angle = Math.atan2(z, x);
        const tight = Math.min(1, along / 2);
        const fold = 1 + Math.cos(angle * FOLDS + Math.sin(along * 3)) * 0.055 * tight ** 2 + bumps(x * 0.6, along * 0.7, z * 0.6) * 0.07;
        const push = 1 + Math.sin(time * 17 + angle * 3 + along * 4) * 0.055 * stir * (1 - tight * 0.7);
        // Turned on its side, the bag's own +z points down at the table.
        spots.setXYZ(i, x * fold * push * 1.08, along, Math.min(z * fold * push, 0.59));
      }
      spots.needsUpdate = true;
      shape.computeVertexNormals();
    },
  };
}
