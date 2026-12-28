import { BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedMesh, MeshPhysicalMaterial, Object3D, type Scene } from 'three';
import type { Point } from './liquid';
import { between } from './maths';

interface Sliver extends Point {
  vx: number;
  vy: number;
  vz: number;
  turn: number;
  facing: number;
  spin: number;
  size: number;
  isStill: boolean;
}

const GRAVITY = 13;
const PER_GLASS = 46;
/** Two triangles, slightly folded, like a curved piece of glass. */
const SHAPE = [-0.5, 0, 0, 0.5, 0.05, 0.1, 0.1, 0.12, 0.55, -0.5, 0.03, 0, 0.1, 0.15, 0.55, 0.5, 0.08, 0.1];

/** Broken glass, drawn in one go. `restingHeight` says how high the surface is below a point. */
export function makeSlivers(scene: Scene, glasses: number, restingHeight: (point: Point) => number) {
  const most = Math.min(1100, glasses * PER_GLASS);
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(SHAPE, 3));
  shape.computeVertexNormals();
  const glass = new MeshPhysicalMaterial({ color: '#dfeaea', roughness: 0.04, transparent: true, opacity: 0.55, side: DoubleSide, envMapIntensity: 2.2, clearcoat: 1 });
  const mesh = new InstancedMesh(shape, glass, most);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const slivers: Sliver[] = [];
  const placer = new Object3D();

  function fall(sliver: Sliver, step: number): void {
    sliver.vy -= GRAVITY * step;
    sliver.x += sliver.vx * step;
    sliver.y += sliver.vy * step;
    sliver.z += sliver.vz * step;
    sliver.turn += sliver.spin * step;
    sliver.facing += sliver.spin * 0.7 * step;
    const low = restingHeight(sliver) + 0.02;
    if (sliver.y >= low) return;
    sliver.y = low;
    sliver.vy *= -0.3;
    sliver.vx *= 0.55;
    sliver.vz *= 0.55;
    sliver.spin *= 0.4;
    if (Math.abs(sliver.vy) > 0.35) return;
    sliver.isStill = true;
    sliver.turn = 0;
  }

  return {
    /** A glass bursts at `at`, moving at `speed`. */
    smash(at: Point, speed: Point) {
      for (let i = 0; i < PER_GLASS && slivers.length < most; i++) {
        slivers.push({
          x: at.x + between(-0.2, 0.2), y: Math.max(restingHeight(at) + 0.03, at.y + between(-0.2, 0.2)), z: at.z + between(-0.2, 0.2),
          vx: speed.x * 0.35 + between(-2.2, 2.2), vy: between(0.6, 3.6), vz: speed.z * 0.35 + between(-2.2, 2.2),
          turn: between(0, 6), facing: between(0, 6), spin: between(-14, 14), size: between(0.06, 0.3), isStill: false,
        });
      }
    },
    move(step: number) {
      slivers.forEach((sliver, index) => {
        if (!sliver.isStill) fall(sliver, step);
        placer.position.set(sliver.x, sliver.y, sliver.z);
        placer.rotation.set(sliver.turn, sliver.facing, sliver.turn * 0.6);
        placer.scale.setScalar(sliver.size);
        placer.updateMatrix();
        mesh.setMatrixAt(index, placer.matrix);
      });
      mesh.count = slivers.length;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
