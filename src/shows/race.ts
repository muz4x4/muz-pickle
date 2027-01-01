import {
  CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, MirroredRepeatWrapping, PlaneGeometry, ShadowMaterial, type Scene,
} from 'three';
import type { RacerId } from '../domain';
import { makeFinish } from './finish';
import { makeFilm } from './film';
import { drawnTexture, texture, texturesReady } from './materials';
import { between, clamp, ease, mix, progress, shuffled } from './maths';
import { makeNumber } from './number';
import { FINISH, PACE, planRace, whereAt } from './racePlan';
import { RACERS } from './racers';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { loadSounds, playSound } from './sound';

const START = 1.6;
const LENGTH = 30;
const YARD_WIDTH = 38;
const BACK = -5.6;
/** The middle of the picture is this far behind the leader, in metres. */
const BEHIND_LEADER = 0.85;

/** A real back yard: a photo of the garden standing behind real lawn, blended where they meet. */
function addYard(scene: Scene): void {
  const yard = texture('yard', [3, 1]);
  yard.wrapS = MirroredRepeatWrapping;
  const fade: CanvasTexture = drawnTexture(4, 256, (pen) => {
    const slope = pen.createLinearGradient(0, 256, 0, 0);
    slope.addColorStop(0, '#000');
    slope.addColorStop(0.09, '#000');
    slope.addColorStop(0.2, '#fff');
    pen.fillStyle = slope;
    pen.fillRect(0, 0, 4, 256);
  });
  const height = (YARD_WIDTH * 944) / 3072;
  const garden = new Mesh(new PlaneGeometry(YARD_WIDTH * 3, height), new MeshBasicMaterial({ map: yard, alphaMap: fade, transparent: true, toneMapped: false, depthTest: false }));
  garden.position.set(YARD_WIDTH / 2 - 4.5, height * 0.5 - height * 0.17, BACK);
  garden.renderOrder = -1;
  const lawn = new Mesh(new PlaneGeometry(90, 44), new MeshBasicMaterial({ map: texture('lawn', [45, 22]), toneMapped: false }));
  const shade = new Mesh(new PlaneGeometry(90, 44), new ShadowMaterial({ opacity: 0.42, depthWrite: false }));
  shade.receiveShadow = true;
  for (const flat of [lawn, shade]) {
    flat.rotation.x = -Math.PI / 2;
    flat.position.set(12, flat === shade ? 0.004 : 0, 0);
    scene.add(flat);
  }
  lawn.renderOrder = -2;
  shade.renderOrder = -1;
  scene.add(garden);
}

/** A leap starts from a crouch: how high the animal is, and how far through its step it has got, `part` of the way through. */
function leapAt(part: number): readonly [up: number, along: number] {
  const air = progress(part, 0.23, 0.9);
  return [Math.sin(air ** 0.8 * Math.PI), air];
}

/** The animal race. The chosen item's animal is first over the line. */
export const makeRace: MakeShow = async (items, chosen, { racers }) => {
  const stage = await openStage({ light: 'hall', exposure: 1, behind: 0, blur: 0, turn: 0, view: [3.3, 3.4] });
  const { scene } = stage;
  scene.background = new Color('#82b3d1');
  addYard(scene);
  const finish = makeFinish();
  finish.position.x = LENGTH;
  scene.add(finish);

  const gap = Math.min(0.75, 5.6 / items.length);
  const lanes = shuffled(items.map((_, index) => index));
  const kinds = Object.keys(RACERS) as RacerId[];
  const mixed = shuffled(kinds);
  const runners = await Promise.all(items.map(async (item, index) => {
    const kind = racers === 'mix' ? (mixed[index % mixed.length] ?? 'dog') : racers;
    const { number: [u, v, size], isFlat, leap, voice } = RACERS[kind];
    // No two are quite the same size, so that two of a kind don't step together. A bigger one takes longer steps.
    const build = between(0.92, 1.08);
    const width = RACERS[kind].width * build;
    const stepsPerMetre = RACERS[kind].stepsPerMetre / build;
    const { mesh, height, walk } = await makeFilm(kind, width);
    const number = makeNumber(item, size);
    number.position.set((u - 0.5) * width, v * height, 0.012);
    mesh.add(number);
    const lane = ((lanes[index] ?? 0) - (items.length - 1) / 2) * gap;
    const place = new Group().add(mesh);
    place.position.z = lane;
    if (isFlat) mesh.rotation.x = -1.05;
    scene.add(place);
    // Each film starts at a random point in its step.
    const start = between(0, 9);
    const pose = (metres: number) => {
      const steps = start + metres * stepsPerMetre;
      walk(steps);
      place.position.x = metres;
      if (!leap) return;
      const [up, along] = leapAt(steps % 1);
      place.position.y = up * leap;
      // Level with its place in the race again by the finish, so that the order there is the true one.
      place.position.x += ((along - (steps % 1)) / stepsPerMetre) * clamp((LENGTH - metres) / 3);
    };
    return { place, pose, voice, height: isFlat ? height * 0.5 : height };
  }));
  const plan = planRace(items.length, chosen, LENGTH);
  const winner = runners[chosen];
  if (!winner) throw new Error('The chosen item is not in the show');
  const lamp = addLamp(scene, '#ffffff', 2, [2, 9, 5], 7);
  const crossed = START + FINISH;

  await Promise.all([loadSounds(['popper', 'applause', 'gallop', ...(winner.voice ? [winner.voice] : [])]), texturesReady()]);
  let hasStarted = false;
  let hasCheered = false;
  let hasCalled = false;
  /** How far the leader is ahead of the steady pace, smoothed, so that a new leader doesn't jerk the picture. */
  let lead = 0;
  return {
    seconds: crossed + 3.2,
    draw(time, step, space) {
      if (!hasStarted && time > START) {
        hasStarted = true;
        void playSound('popper', { loudness: 0.8 });
        void playSound('gallop', { loudness: 0.5, lasting: crossed - START + 1.5 });
      }
      if (!hasCheered && time > crossed - 0.4) {
        hasCheered = true;
        void playSound('applause', { loudness: 0.8 });
      }
      if (!hasCalled && winner.voice && time > crossed + 1) {
        hasCalled = true;
        void playSound(winner.voice);
      }
      const raced = Math.max(0, time - START);
      const at = plan.map((run) => whereAt(run, raced, LENGTH));
      runners.forEach(({ pose }, index) => pose(at[index] ?? 0));
      const near = ease(progress(time, crossed + 0.3, crossed + 1.6));
      // Stays with the leader and those close behind, and lets the stragglers drop out of the picture.
      const pace = whereAt(PACE, raced, LENGTH);
      lead += (Math.max(...at) - pace - lead) * Math.min(1, step * 4);
      const x = mix(pace + lead - BEHIND_LEADER * clamp(raced / 2.5), at[chosen] ?? 0, near);
      lamp.position.x = x + 2;
      lamp.target.position.x = x;
      const steep = space.height > space.width ? 0.62 : 0.46;
      const far = mix(1, 0.6, near);
      stage.render(space, [0, mix(steep, 0.3, near) * far, Math.sqrt(1 - steep * steep) * 1.15 * far], [x, mix(0.3, winner.height * 0.55, near), mix(0, winner.place.position.z, near)]);
    },
    close: stage.close,
  };
};
