import {
  BufferGeometry, CircleGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Mesh, MeshPhysicalMaterial, Object3D,
  SphereGeometry, Vector3, type Scene,
} from 'three';
import { softSpot } from './materials';
import { between, mix } from './maths';

export interface Point {
  x: number;
  y: number;
  z: number;
}

export interface Liquid {
  /** Runs out of a tipping glass. Calls with the same `stream` in a row join into one rope of drink. */
  pour(stream: number, at: Point, speed: Point): void;
  /** A splash that throws up a ring of drops, and leaves a puddle. */
  splash(at: Point, speed: Point): void;
  move(step: number): void;
}

interface Drop extends Point {
  vx: number;
  vy: number;
  vz: number;
  size: number;
  /** The rope it belongs to, or -1 for a loose drop. */
  stream: number;
  isGone: boolean;
  /** Part of an unbroken rope, which draws it. */
  isJoined: boolean;
}

const GRAVITY = 13;
const MOST_DROPS = 2400;
const MOST_LINKS = 1500;
const SIDES = 7;
/** A rope this stretched has broken into drops. */
const LONGEST_LINK = 0.42;
/** Clear and pale gold, bending what is behind it. */
const makeDrink = () =>
  new MeshPhysicalMaterial({
    color: '#fff6dc', emissive: '#e0a63a', emissiveIntensity: 0.2, transmission: 1, ior: 1.34, thickness: 0.05, roughness: 0.02,
    attenuationColor: new Color('#ffc95a'), attenuationDistance: 0.9, envMapIntensity: 1.9, side: DoubleSide,
  });

/** Champagne in the air: ropes that pour from the glasses, drops that stretch as they fly, and puddles. */
export function makeLiquid(scene: Scene, restingHeight: (point: Point) => number): Liquid {
  let drops: Drop[] = [];
  const mesh = new InstancedMesh(new SphereGeometry(1, 10, 8), makeDrink(), MOST_DROPS);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const ropes = makeRopes();
  scene.add(mesh, ropes.mesh);
  const wet = softSpot(128, 0.9, 0.75);
  const puddles: { mesh: Mesh; full: number }[] = [];
  const placer = new Object3D();
  const ahead = new Vector3();

  function add(at: Point, vx: number, vy: number, vz: number, size: number, stream = -1): void {
    if (drops.length < MOST_DROPS) drops.push({ x: at.x, y: at.y, z: at.z, vx, vy, vz, size, stream, isGone: false, isJoined: false });
  }

  function addPuddle(at: Point, low: number): void {
    const puddle = new Mesh(new CircleGeometry(1, 32), new MeshPhysicalMaterial({ color: '#c08a34', alphaMap: wet, map: wet, transparent: true, opacity: 0.55, roughness: 0.03, clearcoat: 1, depthWrite: false }));
    puddle.rotation.x = -Math.PI / 2;
    // Each puddle is a hair higher than the last, so that overlapping ones don't flicker.
    puddle.position.set(at.x, low + 0.012 + puddles.length * 0.0006, at.z);
    puddle.scale.set(0.1, 0.08, 1);
    scene.add(puddle);
    puddles.push({ mesh: puddle, full: between(0.5, 0.95) * (low > 0 ? 0.6 : 1) });
  }

  function fall(drop: Drop, step: number): void {
    drop.vy -= GRAVITY * step;
    drop.x += drop.vx * step;
    drop.y += drop.vy * step;
    drop.z += drop.vz * step;
    if (drop.y > restingHeight(drop) + 0.015) return;
    drop.isGone = true;
    // A drop that lands hard throws up a few smaller ones.
    if (drop.size < 0.022 || drop.vy > -2) return;
    const low = { x: drop.x, y: restingHeight(drop) + 0.03, z: drop.z };
    for (let i = 0; i < 2; i++) add(low, drop.vx * 0.3 + between(-1, 1), between(0.8, 2.6), drop.vz * 0.3 + between(-1, 1), drop.size * between(0.3, 0.5));
  }

  return {
    pour(stream, at, speed) {
      add(at, speed.x + between(-0.12, 0.12), speed.y, speed.z + between(-0.12, 0.12), between(0.075, 0.115), stream);
      if (Math.random() < 0.6) add(at, speed.x + between(-0.7, 0.7), speed.y + between(0, 1), speed.z + between(-0.7, 0.7), between(0.018, 0.05));
    },
    splash(at, speed) {
      const low = restingHeight(at);
      const from = { x: at.x, y: Math.max(low + 0.05, at.y), z: at.z };
      // The crown: a ring of taller jets with a fine spray between them.
      const jets = 17;
      for (let jet = 0; jet < jets; jet++) {
        const angle = ((jet + between(-0.3, 0.3)) / jets) * Math.PI * 2;
        const [out, up] = [between(1.3, 2.4), between(2.6, 5.2)];
        for (let bit = 0; bit < 6; bit++) {
          const reach = 0.45 + bit * 0.11;
          add(from, Math.cos(angle) * out * reach + speed.x * 0.3, up * reach, Math.sin(angle) * out * reach + speed.z * 0.3, 0.095 - bit * 0.012, 1000 + drops.length - bit);
        }
      }
      for (let i = 0; i < 60; i++) add(from, between(-3, 3) + speed.x * 0.3, between(0.5, 5.5), between(-3, 3) + speed.z * 0.3, between(0.012, 0.045));
      addPuddle(at, low);
    },
    move(step) {
      drops.forEach((drop) => fall(drop, step));
      drops = drops.filter((drop) => !drop.isGone);
      ropes.join(drops);
      const loose = drops.filter((drop) => !drop.isJoined);
      loose.forEach((drop, index) => {
        const speed = Math.hypot(drop.vx, drop.vy, drop.vz);
        const stretch = 1 + Math.min(1.6, speed * 0.17);
        placer.position.set(drop.x, drop.y, drop.z);
        placer.lookAt(ahead.set(drop.x + drop.vx, drop.y + drop.vy, drop.z + drop.vz));
        placer.scale.set(drop.size / Math.sqrt(stretch), drop.size / Math.sqrt(stretch), drop.size * stretch);
        placer.updateMatrix();
        mesh.setMatrixAt(index, placer.matrix);
      });
      mesh.count = loose.length;
      mesh.instanceMatrix.needsUpdate = true;
      for (const { mesh: puddle, full } of puddles) {
        const size = mix(puddle.scale.x, full, Math.min(1, step * 3));
        puddle.scale.set(size, size * 0.8, 1);
      }
    },
  };
}

/** Joins drops that left a glass one after the other with a smooth skin, thinner the further apart they are. */
function makeRopes() {
  const geometry = new BufferGeometry();
  const spots = new Float32BufferAttribute(new Float32Array(MOST_LINKS * SIDES * 6), 3).setUsage(DynamicDrawUsage);
  const facings = new Float32BufferAttribute(new Float32Array(MOST_LINKS * SIDES * 6), 3).setUsage(DynamicDrawUsage);
  const corners: number[] = [];
  for (let link = 0; link < MOST_LINKS; link++) {
    for (let side = 0; side < SIDES; side++) {
      const [a, b] = [link * SIDES * 2 + side, link * SIDES * 2 + ((side + 1) % SIDES)];
      corners.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  }
  geometry.setAttribute('position', spots);
  geometry.setAttribute('normal', facings);
  geometry.setIndex(corners);
  const mesh = new Mesh(geometry, makeDrink());
  mesh.frustumCulled = false;
  const along = new Vector3();
  const across = new Vector3();
  const over = new Vector3();

  function ring(at: number, { x, y, z }: Point, size: number): void {
    for (let side = 0; side < SIDES; side++) {
      const angle = (side / SIDES) * Math.PI * 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const [nx, ny, nz] = [across.x * cos + over.x * sin, across.y * cos + over.y * sin, across.z * cos + over.z * sin];
      spots.setXYZ(at + side, x + nx * size, y + ny * size, z + nz * size);
      facings.setXYZ(at + side, nx, ny, nz);
    }
  }

  return {
    mesh,
    join(drops: readonly Drop[]) {
      const streams = new Map<number, Drop[]>();
      for (const drop of drops) {
        drop.isJoined = false;
        if (drop.stream < 0) continue;
        const stream = streams.get(drop.stream);
        if (stream) stream.push(drop);
        else streams.set(drop.stream, [drop]);
      }
      let links = 0;
      for (const stream of streams.values()) {
        const holds = (index: number) => {
          const [a, b] = [stream[index], stream[index + 1]];
          return a && b ? Math.max(0, 1 - Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / LONGEST_LINK) : 0;
        };
        /** A smooth ring round one drop. The rope narrows where it is about to part, and ends in a point. */
        const ringAt = (index: number, at: number) => {
          const here = stream[index];
          if (!here) return;
          const [before, after] = [stream[index - 1] ?? here, stream[index + 1] ?? here];
          along.set(after.x - before.x, after.y - before.y, after.z - before.z).normalize();
          across.set(0, 0, 1).cross(along).normalize();
          over.crossVectors(along, across);
          ring(at, here, here.size * Math.min(1, 0.12 + 1.1 * Math.sqrt(holds(index - 1) * holds(index))));
        };
        stream.forEach((drop, index) => {
          const next = stream[index + 1];
          if (!next || holds(index) === 0 || links === MOST_LINKS) return;
          drop.isJoined = next.isJoined = true;
          ringAt(index, links * SIDES * 2);
          ringAt(index + 1, links * SIDES * 2 + SIDES);
          links += 1;
        });
      }
      geometry.setDrawRange(0, links * SIDES * 6);
      spots.needsUpdate = facings.needsUpdate = true;
    },
  };
}
