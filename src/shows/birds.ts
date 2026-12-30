import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { type BirdKind, flap, loadBirdSounds, makeChorus } from './birdCalls';
import { makeFilm } from './film';
import { ARRIVING, flyingAt, LEAVING, type Wings } from './flight';
import { makeGumTree } from './gumTree';
import { texture, texturesReady } from './materials';
import { between, ease, mix, progress, shuffled } from './maths';
import { makeNumber } from './number';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { loadSounds, playSound } from './sound';

interface Bird {
  /** How wide the film is, in metres. */
  width: number;
  /** Where its feet are in the film, as parts of its width and height, and where its number goes from there, in metres. */
  feet: readonly [number, number];
  chest: readonly [number, number];
  /** Only for a film in two parts. The others follow the corella's. */
  wings?: Wings;
}

/** The galah and the cockatoo are the corella's film in other colours. */
const CORELLA: Bird = { width: 2.3, feet: [0.6, 0.158], chest: [-0.1, 0.2] };
const BIRDS = {
  corella: CORELLA,
  galah: CORELLA,
  cockatoo: CORELLA,
  kookaburra: { width: 1.4, feet: [0.607, 0.225], chest: [0.02, 0.18], wings: { looks: 5, beat: 11 } },
  lorikeet: { width: 1.6, feet: [0.536, 0.325], chest: [0.09, 0.13], wings: { looks: 5, beat: 4, isWhole: true } },
  magpie: { width: 1.7, feet: [0.616, 0.2875], chest: [0, 0.27], wings: { looks: 7, beat: 11 } },
} satisfies Record<BirdKind, Bird>;
const KINDS = Object.keys(BIRDS) as BirdKind[];
const TALL = 0.6;

const LAST_LANDED = 3;
/** Time first for the birds to call from the branches. */
const SHAKEN = 5.4;
const SHAKEN_UNTIL = 6.6;
const LAST_LEAVES = 14.4;
const SECONDS = 18.4;
const ROOM = 1.12;
const APART = 1.18;

/** Birds land in a gum tree. Shake it, and they fly off one by one until the chosen item's bird is left. */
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

  const kinds = shuffled(KINDS);
  const leaveOrder = shuffled(items.map((_, index) => index).filter((index) => index !== chosen));
  const birds = await Promise.all(items.map(async (item, index) => {
    const kind = kinds[index % kinds.length] ?? 'corella';
    const { width, feet, chest, wings }: Bird = BIRDS[kind];
    const film = await makeFilm(kind, width);
    film.mesh.geometry.translate((0.5 - feet[0]) * width, -feet[1] * film.height, 0);
    const number = makeNumber(item, 0.2);
    number.position.z = 0.03;
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, items.length - row * columns);
    const home = tree.topAt(row, ((index % columns) - (inRow - 1) / 2) * ROOM + between(-0.05, 0.05));
    home.y -= 0.02;
    home.z += 0.05 + index * 0.002;
    const place = new Group().add(film.mesh, number);
    scene.add(place);
    const order = leaveOrder.indexOf(index);
    // Quick at first, then slower, so that the last few hold everybody up.
    const leaves = index === chosen ? SECONDS * 2 : SHAKEN_UNTIL + (LAST_LEAVES - SHAKEN_UNTIL) * ((order + 1) / leaveOrder.length) ** 1.35;
    return { kind, film, number, place, home, chest, wings, leaves, lands: between(ARRIVING + 0.1, LAST_LANDED), facing: Math.random() < 0.5 ? 1 : -1, beat: between(0, 9), hasLeft: false };
  }));
  const winner = birds[chosen];
  if (!winner) throw new Error('The chosen item is not in the show');

  await Promise.all([loadBirdSounds(), loadSounds(['leaves', 'applause']), texturesReady()]);
  const chorus = makeChorus();
  let hasArrived = false;
  let hasShaken = false;
  let hasCheered = false;
  return {
    seconds: SECONDS,
    draw(time, _, space) {
      const shake = progress(time, SHAKEN, SHAKEN + 0.2) * (1 - progress(time, SHAKEN_UNTIL - 0.5, SHAKEN_UNTIL));
      if (!hasArrived && time > 0.6) {
        hasArrived = true;
        flap(birds.length);
      }
      if (!hasShaken && time > SHAKEN) {
        hasShaken = true;
        void playSound('leaves', { loudness: 0.9 });
      }
      if (time < LAST_LEAVES) chorus.sing(birds.filter(({ lands, leaves }) => time > lands && time < leaves).map(({ kind }) => kind), time);
      tree.group.rotation.z = Math.sin(time * 21) * 0.008 * shake;
      tree.sway(time, shake);
      for (const one of birds) {
        const { film, number, place, home, chest, wings, leaves, lands, facing, beat } = one;
        place.visible = time > lands - ARRIVING && time < leaves + LEAVING;
        if (!place.visible) continue;
        const { frame, right, up, turn } = flyingAt(time - lands, leaves - lands, beat, wings);
        film.show(frame);
        film.mesh.scale.x = facing;
        const jolt = time < leaves ? shake : 0;
        place.position.set(home.x + right * facing, home.y + up + Math.abs(Math.sin(time * 21 + beat)) * 0.05 * jolt, home.z);
        film.mesh.rotation.z = facing * turn;
        place.rotation.z = Math.sin(time * 19 + beat) * 0.07 * jolt;
        const [x, y] = [chest[0] * Math.cos(turn) - chest[1] * Math.sin(turn), chest[0] * Math.sin(turn) + chest[1] * Math.cos(turn)];
        number.position.setX(facing * x).setY(y);
        if (!one.hasLeft && time > leaves) {
          one.hasLeft = true;
          flap(birds.length);
        }
      }
      const near = ease(progress(time, LAST_LEAVES + 1.3, LAST_LEAVES + 2.8));
      if (near > 0 && !hasCheered) {
        hasCheered = true;
        chorus.call(winner.kind, time, 1);
        void playSound('applause', { loudness: 0.4 });
      }
      const closeness = mix(1, 2.4 / Math.max(wide + 0.7, 2.6), near);
      stage.render(space, [Math.sin(time * 0.3) * 0.05 * closeness, 0.02 * closeness, closeness], [winner.home.x * near, mix(0.2, winner.home.y + TALL / 2, near), 0]);
    },
    close: stage.close,
  };
};
