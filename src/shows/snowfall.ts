import { DoubleSide, Group, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry } from 'three';
import { drawnTexture } from './materials';
import { between } from './maths';
import { groundAt } from './snowField';

const KINDS = 4;
const EACH = 230;
const GLASS = 0.92;

export interface Snowfall {
  group: Group;
  /** `storm` is how hard the globe is being shaken, from 0 to 1. */
  move(step: number, storm: number, time: number): void;
}

/** A six-armed snow crystal. Every kind has its own twigs, and no two arms of one crystal differ. */
function drawCrystal(kind: number) {
  return drawnTexture(128, 128, (pen) => {
    const twigs = Array.from({ length: 2 + (kind % 3) }, (_, index) => ({ at: 18 + index * 13 + kind * 1.5, long: 17 - index * 4 }));
    pen.translate(64, 64);
    pen.strokeStyle = pen.fillStyle = '#fff';
    pen.lineCap = 'round';
    for (let arm = 0; arm < 6; arm++) {
      pen.lineWidth = 6;
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.lineTo(0, -57);
      pen.stroke();
      pen.lineWidth = 4.5;
      for (const { at, long } of twigs) {
        pen.beginPath();
        pen.moveTo(-long * 0.8, -at - long * 0.6);
        pen.lineTo(0, -at);
        pen.lineTo(long * 0.8, -at - long * 0.6);
        pen.stroke();
      }
      pen.rotate(Math.PI / 3);
    }
    pen.beginPath();
    pen.arc(0, 0, 9 + kind * 2, 0, Math.PI * 2);
    pen.fill();
  });
}

/** Real flakes, big enough to see one by one. They fly up in a shake, then tumble down on their own way. */
export function makeSnowfall(): Snowfall {
  const group = new Group();
  const placer = new Object3D();
  const square = new PlaneGeometry(1, 1);
  const swarms = Array.from({ length: KINDS }, (_, kind) => {
    const material = new MeshStandardMaterial({
      map: drawCrystal(kind), color: '#ffffff', emissive: '#c9dcf5', emissiveIntensity: 0.45, roughness: 0.4, transparent: true, side: DoubleSide, depthWrite: false,
    });
    const mesh = new InstancedMesh(square, material, EACH);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    group.add(mesh);
    const flakes = Array.from({ length: EACH }, () => {
      const angle = between(0, Math.PI * 2);
      const out = Math.sqrt(Math.random()) * 0.85;
      const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out];
      return {
        x, y: groundAt(x, z) + 0.004, z, vx: 0, vy: 0, vz: 0, isResting: true,
        size: between(0.04, 0.1), fall: between(0.09, 0.26), sway: between(0, 6), turn: between(0, 6), tilt: between(0, 6), spin: between(-2.4, 2.4),
      };
    });
    return { mesh, flakes };
  });
  type Flake = (typeof swarms)[number]['flakes'][number];

  function fly(flake: Flake, step: number, storm: number, time: number): void {
    const drag = 1 - Math.min(1, step * 2.6);
    const swirl = Math.sin(time * 5 + flake.sway) * 7 * storm;
    flake.vx = flake.vx * drag + (-flake.z * swirl + between(-14, 14) * storm + Math.sin(time * 1.3 + flake.sway) * 0.16) * step;
    flake.vz = flake.vz * drag + (flake.x * swirl + between(-14, 14) * storm + Math.cos(time * 1.1 + flake.sway) * 0.16) * step;
    flake.vy = flake.vy * drag + (between(-15, 19) * storm - flake.fall * 2.6 * (1 - storm)) * step;
    flake.x += flake.vx * step;
    flake.y += flake.vy * step;
    flake.z += flake.vz * step;
    flake.turn += flake.spin * step * (1 + storm * 5);
    flake.tilt += flake.spin * 0.7 * step;
    const out = Math.hypot(flake.x, flake.y, flake.z) / GLASS;
    if (out > 1) {
      flake.x /= out;
      flake.y /= out;
      flake.z /= out;
      flake.vx *= -0.3;
      flake.vy *= -0.3;
      flake.vz *= -0.3;
    }
    const ground = groundAt(flake.x, flake.z);
    if (flake.y > ground) return;
    flake.y = ground + 0.004;
    if (storm > 0.3) flake.vy = between(0.4, 1.6);
    else flake.isResting = true;
  }

  return {
    group,
    move(step, storm, time) {
      for (const { mesh, flakes } of swarms) {
        flakes.forEach((flake, index) => {
          if (flake.isResting && storm > 0.5) {
            flake.isResting = false;
            flake.vy = between(1, 3);
          }
          if (!flake.isResting) fly(flake, step, storm, time);
          placer.position.set(flake.x, flake.y, flake.z);
          placer.rotation.set(flake.isResting ? -Math.PI / 2 : Math.sin(flake.tilt) * 0.7, flake.isResting ? 0 : Math.cos(flake.tilt) * 0.7, flake.turn);
          placer.scale.setScalar(flake.size);
          placer.updateMatrix();
          mesh.setMatrixAt(index, placer.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
