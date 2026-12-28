import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { makeCutout, makeNumber, type Bend } from './cutout';
import { makeGumTree } from './gumTree';
import { texture, texturesReady } from './materials';
import { between, clamp, ease, mix, progress, shuffled } from './maths';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { loadSounds, playSound } from './sound';

interface Bird {
  /** How wide it is sitting and flying, in metres, and how far down the sitting photo its feet are. */
  sits: number;
  flies: number;
  feet: number;
  /** Where its number goes on each photo. */
  number: readonly [u: number, v: number];
  numberFlying: readonly [u: number, v: number];
}

const BIRDS = {
  kookaburra: { sits: 1.12, flies: 1.15, feet: 0.09, number: [0.62, 0.36], numberFlying: [0.52, 0.5] },
  galah: { sits: 0.82, flies: 1.25, feet: 0.05, number: [0.72, 0.4], numberFlying: [0.72, 0.42] },
  cockatoo: { sits: 0.88, flies: 1.3, feet: 0.06, number: [0.7, 0.36], numberFlying: [0.62, 0.35] },
  lorikeet: { sits: 0.82, flies: 1, feet: 0.12, number: [0.5, 0.5], numberFlying: [0.5, 0.5] },
  magpie: { sits: 0.5, flies: 0.85, feet: 0.3, number: [0.45, 0.62], numberFlying: [0.6, 0.45] },
} satisfies Record<string, Bird>;

const SHAKEN_UNTIL = 1.8;
const LAST_LEAVES = 10.6;
const SECONDS = 14.2;
const FLIGHT = 1.9;
const ROOM = 1.12;
const APART = 1.18;

/** Breathing, looking about, and crouching just before it goes. */
const perch = (time: number, beat: number, crouch: number): Bend => (u, v) => {
  const head = clamp((v - 0.55) * 2.5);
  const look = Math.round(Math.sin(time * 0.9 + beat)) * 0.02;
  return [head * (look + crouch * 0.06), v * (Math.sin(time * 2.6 + beat) * 0.006 - crouch * 0.12) + (0.5 - u) * crouch * 0.12];
};

/** One wing beat squeezes and stretches the photo above the body, and the body bobs against it. */
const flap = (beat: number): Bend => (u, v) => {
  const wing = clamp((v - 0.42) * 2) * clamp((0.72 - u) * 4);
  return [wing * -0.06 * Math.sin(beat), wing * (-0.3 + 0.36 * Math.cos(beat)) - 0.05 * Math.cos(beat)];
};

/** Birds in a gum tree. Shake it, and they fly off one by one until the chosen item's bird is left. */
export const makeBirds: MakeShow = async (items, chosen) => {
  const isTall = innerHeight > innerWidth;
  const columns = Math.min(items.length, Math.ceil(Math.sqrt(items.length * (isTall ? 0.55 : 1.1))));
  const rows = Math.ceil(items.length / columns);
  const wide = columns * ROOM;
  const stage = await openStage({ light: 'hall', exposure: 1.05, behind: 0, blur: 0, turn: 0, view: [wide + 0.7, rows * APART + 0.5] });
  const { scene } = stage;
  scene.background = new Color('#26351d');
  const reach = Math.max(wide, rows * APART) / 2 + 2;
  addLamp(scene, '#fff8ea', 2.2, [-3, 7, 8], reach);
  const far = new Mesh(new PlaneGeometry(47.5, 20), new MeshBasicMaterial({ map: texture('park'), toneMapped: false }));
  far.position.set(-4, 1.5, -9);
  scene.add(far);
  const tree = makeGumTree(rows, wide, APART);
  scene.add(tree.group);

  const kinds = shuffled(Object.keys(BIRDS) as (keyof typeof BIRDS)[]);
  const leaveOrder = shuffled(items.map((_, index) => index).filter((index) => index !== chosen));
  const birds = await Promise.all(items.map(async (item, index) => {
    const name = kinds[index % kinds.length] ?? 'galah';
    const bird: Bird = BIRDS[name];
    const [sitting, flying] = await Promise.all([makeCutout(name, bird.sits), makeCutout(`${name}-fly`, bird.flies)]);
    const number = makeNumber(item, 0.2);
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, items.length - row * columns);
    const home = tree.topAt(row, ((index % columns) - (inRow - 1) / 2) * ROOM + between(-0.05, 0.05));
    home.y -= bird.feet * sitting.height;
    home.z += 0.02;
    const place = new Group().add(sitting.mesh, flying.mesh, number);
    place.position.copy(home);
    scene.add(place);
    const order = leaveOrder.indexOf(index);
    // Quick at first, then slower, so that the last few hold everybody up.
    const leaves = index === chosen ? SECONDS * 2 : SHAKEN_UNTIL + (LAST_LEAVES - SHAKEN_UNTIL) * ((order + 1) / leaveOrder.length) ** 1.35;
    const side = home.x + between(-1, 1) > 0 ? 1 : -1;
    const goal = new Vector3(home.x + side * between(4, 6.5), home.y + between(2.2, 4.5), between(1, 3));
    return { bird, sitting, flying, number, place, home, leaves, side, goal, beat: between(0, 9), hasLeft: false };
  }));
  const winner = birds[chosen];
  if (!winner) throw new Error('The chosen item is not in the show');

  await Promise.all([loadSounds(['leaves', 'wings', 'birdsong', 'applause']), texturesReady()]);
  let hasShaken = false;
  let hasCheered = false;
  return {
    seconds: SECONDS,
    draw(time, _, space) {
      const shake = progress(time, 0.2, 0.4) * (1 - progress(time, SHAKEN_UNTIL - 0.5, SHAKEN_UNTIL));
      if (!hasShaken && time > 0.2) {
        hasShaken = true;
        void playSound('leaves', { loudness: 0.9 });
      }
      tree.group.rotation.z = Math.sin(time * 21) * 0.008 * shake;
      tree.sway(time, shake);
      for (const one of birds) {
        const { bird, sitting, flying, number, place, home, leaves, side, goal, beat } = one;
        const away = (time - leaves) / FLIGHT;
        place.visible = away < 1;
        if (!place.visible) continue;
        const isFlying = away > 0;
        sitting.mesh.visible = !isFlying;
        flying.mesh.visible = isFlying;
        place.position.copy(home);
        const [cutout, width, [u, v], by] = isFlying
          ? [flying, bird.flies, bird.numberFlying, flap((time - leaves) * 34)] as const
          : [sitting, bird.sits, bird.number, perch(time, beat, progress(time, leaves - 0.35, leaves - 0.05))] as const;
        cutout.bend(by);
        const [right, up] = by(u, v);
        const turned = isFlying ? side : 1;
        cutout.mesh.scale.x = turned;
        number.position.set((u + right - 0.5) * width * turned, (v + up) * cutout.height, 0.03);
        if (isFlying) {
          place.position.lerp(goal, away ** 1.5);
          place.position.y += Math.sin(away * Math.PI) * 0.35;
          place.rotation.z = side * mix(0.35, 0.1, away);
          if (!one.hasLeft) {
            one.hasLeft = true;
            void playSound('wings', { loudness: 0.6, rate: between(0.85, 1.2) });
          }
        } else {
          place.position.y += Math.abs(Math.sin(time * 21 + beat)) * 0.05 * shake;
          place.rotation.z = Math.sin(time * 19 + beat) * 0.07 * shake;
        }
      }
      const near = ease(progress(time, LAST_LEAVES + 0.9, LAST_LEAVES + 2.4));
      if (near > 0 && !hasCheered) {
        hasCheered = true;
        void playSound('birdsong', { loudness: 0.8 });
        void playSound('applause', { loudness: 0.4 });
      }
      const closeness = mix(1, 2.4 / Math.max(wide + 0.7, 2.6), near);
      stage.render(space, [Math.sin(time * 0.3) * 0.05 * closeness, 0.02 * closeness, closeness], [winner.home.x * near, mix(0.2, winner.home.y + winner.sitting.height / 2, near), 0]);
    },
    close: stage.close,
  };
};
