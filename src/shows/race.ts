import {
  CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, MirroredRepeatWrapping, PlaneGeometry, ShadowMaterial, type Scene,
} from 'three';
import type { RacerId } from '../domain';
import { makeCutout, makeNumber, type Bend } from './cutout';
import { makeFinish } from './finish';
import { makeFilm } from './film';
import { RACERS, type Racer } from './gaits';
import { drawnTexture, texture, texturesReady } from './materials';
import { between, clamp, ease, mix, progress, shuffled } from './maths';
import { FINISH, planRace, whereAt } from './racePlan';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { loadSounds, playSound } from './sound';

const START = 1.6;
const LENGTH = 30;
const YARD_WIDTH = 38;
const BACK = -5.6;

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
  scene.add(garden);
}

/** An animal to race. `move` shows it `steps` steps along, and says how far the point `u`, `v` on it has moved. */
async function makeRacer(kind: RacerId, { film, gait, width }: Racer) {
  if (film) {
    const { mesh, height, frames, show } = await makeFilm(film, width);
    return { mesh, height, move: (steps: number): readonly [number, number] => { show((steps % 1) * frames); return [0, 0]; } };
  }
  const { mesh, height, bend } = await makeCutout(kind, width);
  return { mesh, height, move: (steps: number, u: number, v: number) => {
    const by: Bend = gait?.(steps * Math.PI * 2) ?? (() => [0, 0]);
    bend(by);
    return by(u, v);
  } };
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
    const racer: Racer = RACERS[kind];
    const { mesh, height, move } = await makeRacer(kind, racer);
    const [u, v, size] = racer.number;
    const number = makeNumber(item, size);
    mesh.add(number);
    const lane = ((lanes[index] ?? 0) - (items.length - 1) / 2) * gap;
    const place = new Group().add(mesh);
    place.position.z = lane;
    if (racer.isFlat) mesh.rotation.x = -1.05;
    scene.add(place);
    const start = between(0, 9);
    const pose = (metres: number) => {
      const [right, up] = move(start + metres * racer.stepsPerMetre, u, v);
      number.position.set((u + right - 0.5) * racer.width, (v + up) * height, 0.012);
      place.position.x = metres;
    };
    return { place, pose, voice: racer.voice, height: racer.isFlat ? height * 0.5 : height };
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
  return {
    seconds: crossed + 3.2,
    draw(time, _, space) {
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
      const at = plan.map((run) => whereAt(run, Math.max(0, time - START)));
      runners.forEach(({ pose }, index) => pose(at[index] ?? 0));
      const front = Math.max(...at);
      const middle = at.reduce((sum, x) => sum + x, 0) / at.length;
      const near = ease(progress(time, crossed + 0.3, crossed + 1.6));
      const x = mix(mix(front - 0.9, middle, 0.35) + 0.25 * clamp(time / 3), at[chosen] ?? 0, near);
      lamp.position.x = x + 2;
      lamp.target.position.x = x;
      const steep = space.height > space.width ? 0.62 : 0.46;
      const far = mix(1, 0.6, near);
      stage.render(space, [0, mix(steep, 0.3, near) * far, Math.sqrt(1 - steep * steep) * 1.15 * far], [x, mix(0.3, winner.height * 0.55, near), mix(0, winner.place.position.z, near)]);
    },
    close: stage.close,
  };
};
