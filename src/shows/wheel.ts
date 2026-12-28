import { texturesReady } from './materials';
import { between, clamp, ease, mix, progress } from './maths';
import { makeParquet } from './parquet';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { loadSounds, playSound } from './sound';
import { makeStand, makeWheel, WHEEL } from './wheelParts';
import { planSpin } from './wheelPlan';

const FIRST = 0.5;
const ENDING = 2.4;
/** How far through the gap between two pegs the next one starts to push the flapper. */
const TOUCHES = 0.72;
const PUSHED = 0.62;
/** Clacks closer together than this blur into a buzz, so some are left out. */
const APART = 0.045;

/** The chocolate wheel from a school fete. Pegs clack past a flapper, slower and slower, until it stops on the winner. */
export const makeChocolateWheel: MakeShow = async (items, chosen) => {
  const stage = await openStage({ light: 'hall', exposure: 0.85, behind: 0.5, blur: 0.07, turn: 4.7, view: [5.2, 5.9] });
  const { scene } = stage;
  scene.environmentIntensity = 0.8;
  addLamp(scene, '#ffe9c9', 2.2, [-3, 8, 8], 4);
  const { slices, seconds, angleAt } = planSpin(items.length, chosen);
  const wheel = makeWheel(items, slices);
  wheel.position.y = WHEEL.height;
  const { stand, flapper, light } = makeStand();
  scene.add(makeParquet(), stand, wheel);
  await Promise.all([loadSounds(['clack1', 'clack2', 'clack3', 'applause']), texturesReady()]);

  const stopsAt = FIRST + seconds;
  let passed = 0;
  let lastClack = -1;
  let hasCheered = false;

  return {
    seconds: stopsAt + ENDING,
    draw(time, step, space) {
      const angle = angleAt(time - FIRST);
      wheel.rotation.z = -angle;
      const pegs = (angle / (Math.PI * 2)) * slices;
      if (Math.floor(pegs) > passed && time - lastClack > APART) {
        lastClack = time;
        void playSound(`clack${1 + Math.floor(between(0, 3))}`, { loudness: between(0.45, 0.7), rate: between(1.15, 1.35) });
      }
      passed = Math.floor(pegs);
      // The peg pushes it aside, then it springs back. At speed it only shivers, held off by one peg after another.
      const speed = step ? clamp((angle - angleAt(time - FIRST - step)) / step / 6) : 0;
      const push = (progress(pegs % 1, TOUCHES, 1) + (passed ? Math.exp(-(pegs % 1) * 9) * 0.5 : 0)) * PUSHED;
      flapper.rotation.z = mix(push, PUSHED * between(0.6, 0.85), speed);
      const isWon = time > stopsAt;
      light(time, isWon);
      if (isWon && !hasCheered) {
        hasCheered = true;
        void playSound('applause', { loudness: 0.7 });
      }
      const near = ease(progress(time, stopsAt - 3, stopsAt + 0.6));
      const far = mix(1, 0.5, near);
      stage.render(space, [Math.sin(time * 0.3) * 0.12 * far, 0.05 * far, far], [0, mix(WHEEL.height - 0.05, WHEEL.height + WHEEL.radius * 0.62, near), 0]);
    },
    close: stage.close,
  };
};
