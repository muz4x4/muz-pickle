import { Body, Box, ContactMaterial, Cylinder, Material, Plane, SAPBroadphase, Vec3, World } from 'cannon-es';
import { Mesh, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three';
import { makeFooty } from './footy';
import { makeLiquid } from './liquid';
import { texture, texturesReady } from './materials';
import { between, clamp, ease, mix, progress, shuffled } from './maths';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { makeSlivers } from './slivers';
import { loadSounds, playSound } from './sound';
import { GLASS_HEIGHT, glassMaker, type FullGlass, makeTablecloth, stackGlasses, TABLE_TOP } from './towerParts';

const DEEP = 2.3;
/** A little slower than life, so that the splashes can be seen. */
const PACE = 0.62;
const FIRST_BUMP = 1;
const BETWEEN_BUMPS = 2.3;
/** A glass still going this long after it started to fall breaks anyway, so the show always ends. */
const LONGEST_FALL = 2.1;

interface Glass {
  model: FullGlass;
  body: Body;
  home: Vec3;
  row: number;
  wobble: number;
  /** The moment it starts to fall. The winner never does. */
  fallsAt: number;
  hasBroken: boolean;
  wasHitHard: boolean;
  /** How much drink is left in it, from 0 to 1. */
  drink: number;
}

/** Gravity, a floor and a table top, for glasses that really knock into each other. */
function makeWorld(long: number) {
  const world = new World({ gravity: new Vec3(0, -13, 0) });
  world.broadphase = new SAPBroadphase(world);
  const hard = new Material();
  world.addContactMaterial(new ContactMaterial(hard, hard, { friction: 0.18, restitution: 0.22 }));
  const floor = new Body({ mass: 0, material: hard, shape: new Plane() });
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floor);
  world.addBody(new Body({ mass: 0, material: hard, shape: new Box(new Vec3(long / 2, 0.1, DEEP / 2)), position: new Vec3(0, TABLE_TOP - 0.1, 0) }));

  function addGlass(at: Vec3): Body {
    const body = new Body({ mass: 0, material: hard, position: at, linearDamping: 0.02, angularDamping: 0.05 });
    body.addShape(new Cylinder(0.29, 0.29, 0.04, 12), new Vec3(0, 0.02 - GLASS_HEIGHT / 2, 0));
    body.addShape(new Cylinder(0.05, 0.05, 0.4, 6), new Vec3(0, -0.25, 0));
    body.addShape(new Cylinder(0.48, 0.22, 0.52, 12), new Vec3(0, 0.26, 0));
    world.addBody(body);
    return body;
  }
  return { world, floor, addGlass };
}

const anyOf = (name: string) => `${name}${1 + Math.floor(between(0, 3))}`;

/** The champagne tower. The table is bumped, the glasses fall and smash, and one is left standing. */
export const makeTower: MakeShow = async (items, chosen) => {
  const { widest, places } = stackGlasses(items.length);
  const tall = ((places.at(-1)?.row ?? 0) + 1) * GLASS_HEIGHT;
  const long = Math.max(5.2, widest + 1.5);
  const view = [Math.max(4.6, widest + 1.6), Math.max(4.4, tall + 2.5)] as const;
  const stage = await openStage({ light: 'hall', exposure: 0.8, behind: 0.42, blur: 0.09, turn: 4.7, view });
  const { scene } = stage;
  scene.environmentIntensity = 0.75;
  addLamp(scene, '#ffe9c9', 2.4, [-4, 11, 6], Math.max(6, widest));
  const parquet = new Mesh(new PlaneGeometry(60, 40), new MeshStandardMaterial({ map: texture('floor', [12, 8]), color: '#8a6f5c', roughness: 0.3 }));
  parquet.rotation.x = -Math.PI / 2;
  parquet.receiveShadow = true;
  const cloth = makeTablecloth(long, DEEP);
  scene.add(parquet, cloth);

  const isOverTable = ({ x, z }: { x: number; z: number }) => Math.abs(x) < long / 2 && Math.abs(z) < DEEP / 2;
  const restingHeight = (point: { x: number; y: number; z: number }) => (isOverTable(point) && point.y > TABLE_TOP - 0.3 ? TABLE_TOP : 0);
  const slivers = makeSlivers(scene, items.length, restingHeight);
  const liquid = makeLiquid(scene, restingHeight);
  const { world, floor, addGlass } = makeWorld(long);
  const makeGlass = glassMaker();

  // The winner stands on the table, so that nothing is left hanging in the air. Which place it gets is chance.
  const seat = Math.floor(Math.random() * Math.min(widest, items.length));
  const others = shuffled(items.filter((_, index) => index !== chosen));
  const glasses = places.map((place, index): Glass => {
    const item = index === seat ? items[chosen] : others.pop();
    if (!item) throw new Error('There are more places than items');
    const home = new Vec3(place.x + between(-0.02, 0.02), TABLE_TOP + (place.row + 0.5) * GLASS_HEIGHT + 0.005, between(-0.03, 0.03));
    const model = makeGlass(item);
    scene.add(model.group);
    return { model, body: addGlass(home), home, row: place.row, wobble: between(0, 9), fallsAt: Infinity, hasBroken: false, wasHitHard: false, drink: 1 };
  });
  const winner = glasses[seat];
  if (!winner) throw new Error('The chosen item is not in the show');

  // The top rows go first, in up to three bumps of the table.
  const falling = shuffled(glasses.filter((glass) => glass !== winner)).sort((a, b) => b.row - a.row);
  const bumpCount = Math.min(3, falling.length);
  const perBump = Math.ceil(falling.length / bumpCount);
  const bumps = Array.from({ length: bumpCount }, (_, index) => FIRST_BUMP + index * BETWEEN_BUMPS);
  const settledAt = FIRST_BUMP + bumpCount * BETWEEN_BUMPS;
  falling.forEach((glass, index) => {
    glass.fallsAt = (bumps[Math.floor(index / perBump)] ?? FIRST_BUMP) + 0.06 + ((index % perBump) / perBump) * 0.3;
  });

  const footy = makeFooty(bumps.map((at, index) => ({ at, side: index % 2 ? -1 : 1 })), DEEP / 2, TABLE_TOP - 0.7);
  scene.add(footy.model);

  let clock = 0;
  let lastClink = 0;
  for (const glass of falling) {
    glass.body.addEventListener('collide', ({ body, contact }: { body: Body; contact: { getImpactVelocityAlongNormal(): number } }) => {
      if (glass.hasBroken || clock < glass.fallsAt) return;
      const knock = Math.abs(contact.getImpactVelocityAlongNormal());
      if (knock > (body === floor ? 2 : 5.2)) glass.wasHitHard = true;
      else if (knock > 0.7 && clock - lastClink > 0.06) {
        lastClink = clock;
        void playSound(anyOf('clink'), { loudness: clamp(knock / 5), rate: between(1.1, 1.7) });
      }
    });
  }

  function letGo({ body, home }: Glass): void {
    const side = Math.sign(home.x - (winner?.home.x ?? 0)) || 1;
    body.type = Body.DYNAMIC;
    body.mass = 0.3;
    body.updateMassProperties();
    body.wakeUp();
    body.velocity.set(side * between(0.4, 1.5), between(0.1, 0.6), between(1.1, 2.4));
    // The knock throws some of the drink straight up.
    for (let i = 0; i < 14; i++) liquid.pour(-1, { x: home.x + between(-0.3, 0.3), y: home.y + 0.5, z: home.z + between(-0.3, 0.3) }, { x: side * between(-0.4, 1.4), y: between(1.5, 3.6), z: between(-0.4, 1.6) });
    body.angularVelocity.set(between(1.5, 4), between(-1, 1), -side * between(0.5, 2.5));
  }

  function smash(glass: Glass): void {
    glass.hasBroken = true;
    glass.model.group.visible = false;
    slivers.smash(glass.body.position, glass.body.velocity);
    liquid.splash(glass.body.position, glass.body.velocity);
    world.removeBody(glass.body);
    void playSound(anyOf('smash'), { loudness: between(0.5, 0.95), rate: between(0.95, 1.35) });
    void playSound('splash', { loudness: 0.45, rate: between(0.9, 1.3) });
  }

  await Promise.all([loadSounds(['bump', 'clink1', 'clink2', 'clink3', 'smash1', 'smash2', 'smash3', 'splash', 'applause']), texturesReady()]);
  let bumped = 0;
  let hasCheered = false;

  /** How far the table is knocked at this moment: a quick shudder after each bump. */
  function jolt(time: number): number {
    if (time >= (bumps[bumped] ?? Infinity)) {
      bumped += 1;
      void playSound('bump', { rate: 0.8 });
      void playSound('clink2', { loudness: 0.5, rate: 0.9 });
    }
    const since = time - (bumps[bumped - 1] ?? -Infinity);
    return since > 9 ? 0 : Math.exp(-since * 5) * Math.sin(since * 38);
  }

  function place(glass: Glass, shudder: number): void {
    const { model: { group }, body, home, wobble } = glass;
    if (body.mass) {
      group.position.copy(body.position);
      group.quaternion.copy(body.quaternion);
    } else {
      group.position.set(home.x + shudder * 0.05, home.y + Math.abs(shudder) * 0.03, home.z + shudder * 0.03);
      group.rotation.set(shudder * 0.05 * Math.sin(wobble), 0, shudder * 0.06 * Math.cos(wobble));
    }
  }

  const up = new Vector3();
  const lip = new Vector3();
  const flow = new Vector3();
  /** Drink runs over the lowest part of the rim, faster the further the glass has tipped. */
  function spill(glass: Glass, step: number): void {
    up.set(0, 1, 0).applyQuaternion(glass.model.group.quaternion);
    if (glass.drink <= 0 || up.y > 0.75) return;
    glass.drink = Math.max(0, glass.drink - step * (1.1 - up.y) * 1.9);
    glass.model.fill(glass.drink);
    lip.set(up.x * up.y, up.y * up.y - 1, up.z * up.y).normalize().multiplyScalar(0.42).addScaledVector(up, 0.45).add(glass.model.group.position);
    const { velocity } = glass.body;
    flow.set(velocity.x, velocity.y, velocity.z).addScaledVector(up, 1.3);
    liquid.pour(glasses.indexOf(glass), lip, flow);
  }

  return {
    seconds: (settledAt + 1.9) / PACE,
    draw(realTime, realStep, space) {
      const time = realTime * PACE;
      const step = Math.min(realStep, 0.05) * PACE;
      clock = time;
      const shudder = jolt(time);
      const standing = glasses.filter((glass) => !glass.hasBroken);
      standing.filter((glass) => time >= glass.fallsAt && glass.body.mass === 0).forEach(letGo);
      if (step > 0) world.step(1 / 60, step, 6);
      for (const glass of standing) {
        if (glass.wasHitHard || time > glass.fallsAt + LONGEST_FALL) smash(glass);
        else place(glass, shudder);
        if (glass.body.mass && !glass.hasBroken) spill(glass, step);
      }
      cloth.position.set(shudder * 0.05, 0, shudder * 0.03);
      footy.move(time);
      slivers.move(step);
      liquid.move(step);
      const near = ease(progress(time, settledAt - 0.2, settledAt + 1.2));
      if (near > 0 && !hasCheered) {
        hasCheered = true;
        void playSound('applause', { loudness: 0.7 });
      }
      const far = mix(1.05, 2.4 / view[1], near);
      stage.render(
        space,
        [Math.sin(time * 0.4) * 0.1 * far, mix(0.2, 0.16, near) * far, far],
        [winner.home.x * near, mix(TABLE_TOP + tall / 2 - 0.55, winner.home.y + 0.1, near), 0],
      );
    },
    close: stage.close,
  };
};
