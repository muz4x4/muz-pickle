import { Body, Box, ContactMaterial, Material, Plane, Vec3, World } from 'cannon-es';
import { Quaternion, Vector3 } from 'three';
import { between } from './maths';

export const TRAY = 2;
const STEPS_PER_SECOND = 120;
const LONGEST = 3.2;
const TRIES = 60;
const WALLS = 20;

/** The way out of the cup each face of the die points, for the values 1 to 6. Opposite faces add up to seven. */
export const FACES = [[0, 1, 0], [0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 0, -1], [0, -1, 0]].map(([x, y, z]) => new Vector3(x, y, z));

/** A whole roll, worked out before it is shown, so that it can be played back at any speed. */
export interface Roll {
  seconds: number;
  /** When each die leaves the cup. */
  leaves: number[];
  /** When something is hit, and how hard. */
  knocks: { at: number; speed: number }[];
  place(die: number, time: number, position: Vector3, turn: Quaternion): void;
}

interface Tray {
  world: World;
  addDie(): Body;
}

function makeTray(size: number): Tray {
  const world = new World({ gravity: new Vec3(0, -26, 0) });
  const felt = new Material();
  const bone = new Material();
  world.addContactMaterial(new ContactMaterial(felt, bone, { friction: 0.32, restitution: 0.32 }));
  world.addContactMaterial(new ContactMaterial(bone, bone, { friction: 0.12, restitution: 0.4 }));
  const floor = new Body({ mass: 0, material: felt, shape: new Plane() });
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floor);
  for (let i = 0; i < WALLS; i++) {
    const angle = (i / WALLS) * Math.PI * 2;
    // Taller than the rim that is drawn, so that no die is ever lost over the side.
    const wall = new Body({ mass: 0, material: felt, shape: new Box(new Vec3(0.1, 3, 0.4)), position: new Vec3(Math.cos(angle) * (TRAY + 0.1), 3, Math.sin(angle) * (TRAY + 0.1)) });
    wall.quaternion.setFromEuler(0, -angle, 0);
    world.addBody(wall);
  }
  const half = size / 2;
  return {
    world,
    addDie() {
      const body = new Body({ mass: 1, material: bone, shape: new Box(new Vec3(half, half, half)), linearDamping: 0.12, angularDamping: 0.16 });
      return body;
    },
  };
}

/** Rolls the dice for real until they all lie flat, then turns the marks on each so that it shows its value. */
export function rollDice(values: readonly number[], size: number, mouth: Vector3): Roll {
  for (let tries = 1; ; tries++) {
    const roll = tryRoll(values, size, mouth, tries === TRIES);
    if (roll) return roll;
  }
}

function tryRoll(values: readonly number[], size: number, mouth: Vector3, takeAnything: boolean): Roll | null {
  const { world, addDie } = makeTray(size);
  const leaves = values.map((_, index) => index * 0.05);
  const knocks: Roll['knocks'] = [];
  let time = 0;
  const bodies = values.map(() => {
    const body = addDie();
    body.position.set(mouth.x - 0.1, mouth.y + between(-0.1, 0.1), mouth.z + between(-0.18, 0.18));
    body.velocity.set(between(3.2, 5.6), between(-1, 0.5), between(-1.8, 1.8));
    body.angularVelocity.set(between(-14, 14), between(-14, 14), between(-18, -4));
    body.quaternion.setFromEuler(between(0, 6), between(0, 6), between(0, 6));
    body.addEventListener('collide', ({ contact }: { contact: { getImpactVelocityAlongNormal(): number } }) => {
      const speed = Math.abs(contact.getImpactVelocityAlongNormal());
      if (speed > 1.2 && time - (knocks.at(-1)?.at ?? -1) > 0.05) knocks.push({ at: time, speed });
    });
    return body;
  });

  const path = bodies.map((): number[] => []);
  let steps = 0;
  const isStill = () => bodies.every(({ velocity, angularVelocity }) => velocity.length() < 0.05 && angularVelocity.length() < 0.08);
  for (; steps < LONGEST * STEPS_PER_SECOND; steps++) {
    time = steps / STEPS_PER_SECOND;
    bodies.forEach((body, index) => {
      if (!body.world && time >= (leaves[index] ?? 0)) world.addBody(body);
      const { position: p, quaternion: q } = body;
      path[index]?.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w);
    });
    if (time > 0.8 && isStill()) break;
    world.step(1 / STEPS_PER_SECOND);
  }

  const turns = bodies.map((body, index) => {
    const q = new Quaternion(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
    const height = (face: Vector3) => face.clone().applyQuaternion(q).y;
    const top = FACES.reduce((best, face) => (height(face) > height(best) ? face : best));
    const isFlat = height(top) > 0.999 && Math.abs(body.position.y - size / 2) < 0.02;
    const wanted = FACES[(values[index] ?? 1) - 1] ?? top;
    return { isFlat, turn: new Quaternion().setFromUnitVectors(wanted, top) };
  });
  if (!takeAnything && !(isStill() && turns.every(({ isFlat }) => isFlat))) return null;

  return {
    seconds: steps / STEPS_PER_SECOND,
    leaves,
    knocks,
    place(die, at, position, turn) {
      const moves = path[die] ?? [];
      const from = Math.min(Math.max(0, Math.floor(at * STEPS_PER_SECOND)), moves.length / 7 - 1) * 7;
      const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] = moves.slice(from, from + 7);
      position.set(x, y, z);
      turn.set(qx, qy, qz, qw).multiply(turns[die]?.turn ?? new Quaternion());
    },
  };
}
