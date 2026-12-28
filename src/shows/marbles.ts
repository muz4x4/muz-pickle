import { CatmullRomCurve3, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, Vector3 } from 'three';
import { makeBag } from './marbleBag';
import { INK, texture, texturesReady } from './materials';
import { between, ease, mix, progress, shuffled } from './maths';
import { numberedBall, shiny } from './numbered';
import { addLamp, openStage } from './scene';
import type { MakeShow, ShowItem } from './show';
import { loadSounds, playSound } from './sound';

const SIZE = 0.3;
const SHAKEN = 2;
/** Each marble that nearly comes out takes this long to look out and roll back. */
const PEEK = 1.15;
const PEEKS = 3;
const ROLL = 2.3;
const ENDING = 2.4;
const BAG_AT = new Vector3(0, 0.62, -3.05);

/** Glass with ribbons of colour twisted through it. */
function swirl({ colour }: ShowItem) {
  return (pen: CanvasRenderingContext2D, width: number, height: number) => {
    pen.fillStyle = colour;
    pen.fillRect(0, 0, width, height);
    const paints = ['rgba(255,255,255,.8)', `${INK}99`, 'rgba(255,255,255,.35)'];
    for (let ribbon = 0; ribbon < 9; ribbon++) {
      pen.strokeStyle = paints[ribbon % 3] ?? INK;
      pen.lineWidth = between(10, 40);
      pen.beginPath();
      for (let x = -20; x <= width + 20; x += 16) pen.lineTo(x, (ribbon / 9) * height + Math.sin(x * ((Math.PI * 4) / width) + ribbon) * 60);
      pen.stroke();
    }
  };
}

/** A bag of marbles is shaken. A few nearly roll out, and then one does. */
export const makeMarbles: MakeShow = async (items, chosen) => {
  const stage = await openStage({ light: 'room', exposure: 0.95, behind: 0.6, blur: 0.3, turn: 2.2, view: [3.4, 3.6] });
  const { scene } = stage;
  scene.environmentIntensity = 0.7;
  addLamp(scene, '#ffeed8', 2.4, [-3.5, 7, 4], 5);
  const table = new Mesh(
    new PlaneGeometry(24, 14),
    new MeshStandardMaterial({ map: texture('table', [7, 7]), normalMap: texture('table-n', [7, 7], { isColour: false }), roughness: 0.5 }),
  );
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  const { bag, drape } = makeBag();
  bag.position.copy(BAG_AT);
  scene.add(table, bag);

  const winner = items[chosen];
  if (!winner) throw new Error('The chosen item is not in the show');
  const teasers = shuffled(items.filter((item) => item !== winner)).slice(0, PEEKS);
  const shape = new SphereGeometry(SIZE, 48, 32);
  const makeMarble = (item: ShowItem) => {
    const marble = new Mesh(shape, shiny(numberedBall(item, swirl(item))));
    marble.castShadow = marble.receiveShadow = true;
    marble.visible = false;
    scene.add(marble);
    return marble;
  };
  const peeks = teasers.map((item, index) => ({ marble: makeMarble(item), at: SHAKEN + 0.2 + index * PEEK, side: between(-0.18, 0.18), reach: 0.75 + index * 0.28 }));
  const rollsAt = SHAKEN + 0.2 + peeks.length * PEEK + 0.3;
  const stopsAt = rollsAt + ROLL;
  const marble = makeMarble(winner);
  const path = new CatmullRomCurve3([[0, SIZE, -2.4], [0.05, SIZE, -1.2], [0.5, SIZE, 0], [0.25, SIZE, 1], [0, SIZE, 1.45]].map(([x, y, z]) => new Vector3(x, y, z)));

  const cues = [
    { at: 0.1, play: () => playSound('cloth1') },
    ...[0.15, 0.4, 0.6, 0.85, 1.1, 1.3, 1.55, 1.8].map((at) => ({ at, play: () => playSound(`clink${1 + Math.floor(between(0, 3))}`, { loudness: between(0.3, 0.6), rate: between(1.7, 2.4) }) })),
    { at: 1, play: () => playSound('cloth2') },
    ...peeks.flatMap(({ at }) => [{ at: at + 0.35, play: () => playSound('knock', { loudness: 0.35, rate: 2.4 }) }, { at: at + PEEK - 0.15, play: () => playSound('clink1', { loudness: 0.6, rate: 2 }) }]),
    { at: rollsAt + 0.3, play: () => playSound('knock', { loudness: 0.6, rate: 2.1 }) },
    { at: stopsAt, play: () => playSound('applause', { loudness: 0.7 }) },
  ];
  cues.sort((a, b) => a.at - b.at);
  await Promise.all([loadSounds(['cloth1', 'cloth2', 'clink1', 'clink2', 'clink3', 'knock', 'applause']), texturesReady()]);

  const facing = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.45).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 4));
  const roll = new Quaternion();
  const ACROSS = new Vector3(1, 0, 0);
  let played = 0;
  return {
    seconds: stopsAt + ENDING,
    draw(time, _step, space) {
      for (let cue = cues[played]; cue && cue.at <= time; cue = cues[++played]) void cue.play();
      const shaking = progress(time, 0, 0.2) * (1 - progress(time, SHAKEN - 0.4, SHAKEN));
      const nudge = peeks.reduce((most, { at }) => Math.max(most, Math.sin(progress(time, at - 0.15, at + 0.4) * Math.PI)), Math.sin(progress(time, rollsAt - 0.2, rollsAt + 0.4) * Math.PI));
      drape(time, Math.max(shaking, nudge * 0.6));
      bag.position.set(BAG_AT.x + Math.sin(time * 23) * 0.09 * shaking, BAG_AT.y + Math.abs(Math.sin(time * 15)) * 0.28 * shaking, BAG_AT.z);
      bag.rotation.z = Math.sin(time * 19) * 0.07 * shaking;
      for (const { marble: teaser, at, side, reach } of peeks) {
        const out = Math.sin(progress(time, at, at + PEEK) * Math.PI);
        teaser.visible = out > 0.02;
        teaser.position.set(side, SIZE, -1.75 + out * reach);
        teaser.quaternion.setFromAxisAngle(ACROSS, (out * reach) / SIZE - 1).multiply(roll.setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 4));
      }
      const gone = 1 - (1 - progress(time, rollsAt, stopsAt)) ** 2.2;
      marble.visible = time > rollsAt;
      path.getPointAt(gone, marble.position);
      // It rolls backwards in time from facing the front, so it always stops with its number showing.
      marble.quaternion.copy(facing).premultiply(roll.setFromAxisAngle(ACROSS, (-(1 - gone) * path.getLength()) / SIZE));
      const near = ease(progress(time, rollsAt + 0.6, stopsAt + 0.5));
      const far = mix(1, 0.52, near);
      stage.render(space, [Math.sin(time * 0.3) * 0.06, 0.42 * far, 0.92 * far], [0, mix(0.35, SIZE, near), mix(-0.9, 1.3, near)]);
    },
    close: stage.close,
  };
};
