import { Quaternion, Vector3 } from 'three';
import { CUP, dieMaker, makeCup, makeSlate, makeTable, SLATE } from './diceParts';
import { planRolls } from './dicePlan';
import { rollDice } from './diceRoll';
import { texturesReady } from './materials';
import { between, clamp, ease, mix, progress } from './maths';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { loadSounds, playSound } from './sound';

const SHAKE = 1.9;
const TIP = 0.55;
/** The adding up takes this long for each die, but no longer than this in all. */
const COUNT_EACH = 0.4;
const COUNT_ALL = 2;
const TOO_BIG = 1.5;
const GATHER = 0.7;
const ENDING = 2.4;

const SHAKEN_AT = new Vector3(0, 1.75, 0.4);
const TIPPED_AT = new Vector3(-1.75, 1.15, 0.25);
const PUT_DOWN = new Vector3(-1.72, CUP.height / 2, -2.45);
const MOUTH = TIPPED_AT.clone().add(new Vector3(CUP.height / 2, -0.1, 0));
const TIPPED = -1.72;

const add = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);
const anyOf = (name: string) => `${name}${1 + Math.floor(between(0, 3))}`;

/** Dice shaken in a cup and tipped out. They add up to the number of the winner, sometimes after a total that is too big. */
export const makeDice: MakeShow = async (items, chosen) => {
  const stage = await openStage({ light: 'room', exposure: 0.95, behind: 0.16, blur: 0.3, turn: 2.2, view: [5.1, 5.2] });
  const { scene } = stage;
  scene.environmentIntensity = 0.65;
  addLamp(scene, '#ffeed8', 2.4, [-3.5, 8, 4], 4);
  const cup = makeCup();
  const { slate, write } = makeSlate();
  slate.position.set(0.66, SLATE.height / 2 + 0.05, -2.75);
  slate.rotation.x = -0.32;
  scene.add(makeTable(), cup, slate);

  const totals = planRolls(items.length, chosen + 1);
  const size = Math.min(0.46, 1.4 / Math.sqrt(Math.max(...totals.map((values) => values.length))));
  const makeDie = dieMaker(size);
  let from = 0;
  const rolls = totals.map((values, index) => {
    const roll = rollDice(values, size, MOUTH);
    const tips = from + (index ? GATHER : 0) + SHAKE;
    const rolling = tips + TIP * 0.6;
    const counting = rolling + roll.seconds + 0.15;
    const each = Math.min(COUNT_EACH, COUNT_ALL / values.length);
    const total = counting + each * values.length;
    const until = total + (index === totals.length - 1 ? ENDING : TOO_BIG);
    const dice = values.map(() => makeDie());
    scene.add(...dice);
    const timed = { roll, values, dice, from, tips, rolling, counting, each, total, until };
    from = until;
    return timed;
  });
  const [last] = rolls.slice(-1);
  if (!last) throw new Error('There is nothing to roll');

  /** Each sound is played once, as its moment passes. */
  const cues = rolls.flatMap(({ roll, tips, rolling, counting, each, values, total }) => [
    { at: tips - SHAKE + 0.1, play: () => playSound('dice-shake1') },
    { at: tips - SHAKE / 2 + 0.05, play: () => playSound('dice-shake2') },
    { at: rolling + 0.12, play: () => playSound(anyOf('dice-throw')) },
    ...roll.knocks.slice(1).map(({ at, speed }) => ({ at: rolling + at, play: () => playSound('knock', { loudness: clamp(speed / 12), rate: between(2, 2.7) }) })),
    ...values.map((_, index) => ({ at: counting + index * each, play: () => playSound('knock', { loudness: 0.25, rate: 3 }) })),
    { at: total, play: () => playSound(total === last.total ? 'applause' : 'bump', { loudness: 0.7 }) },
  ]).sort((a, b) => a.at - b.at);
  await Promise.all([loadSounds(['dice-shake1', 'dice-shake2', 'dice-throw1', 'dice-throw2', 'dice-throw3', 'knock', 'bump', 'applause']), texturesReady()]);

  const middle = last.dice.reduce((sum, _, index) => {
    const at = new Vector3();
    last.roll.place(index, Infinity, at, new Quaternion());
    return sum.addScaledVector(at, 1 / last.dice.length);
  }, new Vector3());

  function moveCup(time: number, { from: start, tips }: (typeof rolls)[number]): void {
    const shaking = progress(time, tips - SHAKE, tips - SHAKE + 0.3) * (1 - progress(time, tips - 0.25, tips));
    const tipping = ease(progress(time, tips, tips + TIP));
    const leaving = ease(progress(time, tips + TIP + 0.35, tips + TIP + 1.15));
    if (time < tips) cup.position.copy(PUT_DOWN).lerp(SHAKEN_AT, start ? ease(progress(time, start, start + GATHER * 0.6)) : 1);
    else cup.position.copy(SHAKEN_AT).lerp(TIPPED_AT, tipping).lerp(PUT_DOWN, leaving);
    cup.position.x += Math.sin(time * 27) * 0.16 * shaking;
    cup.position.y += Math.sin(time * 41) * 0.1 * shaking + Math.sin(leaving * Math.PI) * 0.7;
    cup.rotation.set(Math.sin(time * 31) * 0.12 * shaking, 0, Math.sin(time * 27 + 1) * 0.22 * shaking + TIPPED * tipping * (1 - leaving));
  }

  const inCup = new Vector3();
  /** In the cup they jump about. Once tipped out they follow the roll, and a roll that is too big goes back in. */
  function moveDice(time: number, { dice, roll, rolling, until }: (typeof rolls)[number], isLast: boolean): void {
    dice.forEach((die, index) => {
      const out = time - rolling - (roll.leaves[index] ?? 0);
      const back = isLast ? 0 : ease(progress(time, until + (index / dice.length) * 0.2, until + GATHER * 0.8));
      die.visible = back < 1;
      if (out < 0) {
        const angle = index * 2.4;
        inCup.set(Math.sin(angle) * 0.1, -0.16 + index * 0.05 + Math.abs(Math.sin(time * 19 + index * 2)) * 0.16, Math.cos(angle) * 0.1);
        die.position.copy(cup.localToWorld(inCup));
        die.rotation.set(time * 9 + index, time * 7 + index * 2, index);
        return;
      }
      roll.place(index, time - rolling, die.position, die.quaternion);
      if (!back) return;
      die.position.lerp(cup.localToWorld(inCup.set(0, CUP.height * 0.5 * (1 - back), 0)), back);
      die.position.y += Math.sin(back * Math.PI) * 1.1;
    });
  }

  function chalk(time: number, { values, counting, each, total }: (typeof rolls)[number], isLast: boolean): void {
    const counted = values.slice(0, Math.max(0, Math.floor((time - counting) / each) + 1));
    if (time < total) return write(counted.join(' + '), counted.length ? '' : ' ');
    const sum = values.length > 1 ? `${values.join(' + ')} = ${add(values)}` : `${add(values)}`;
    write(sum, isLast ? (items[chosen]?.text ?? '') : 'Too big! Roll again');
  }

  let played = 0;
  return {
    seconds: last.until,
    rounds: rolls.slice(1).map(({ from: start }) => start - 0.1), // while the slate still says why
    draw(time, _step, space) {
      for (let cue = cues[played]; cue && cue.at <= time; cue = cues[++played]) if (time - cue.at < 0.3) void cue.play();
      const now = rolls.find(({ until }) => time < until) ?? last;
      moveCup(time, now);
      cup.updateMatrixWorld();
      rolls.forEach((roll, index) => {
        if (roll === now || time > roll.from) moveDice(time, roll, roll === last);
        // The next roll's dice are the ones just put back.
        const isWaiting = index > 0 && time < roll.from + GATHER * 0.8;
        if (isWaiting) roll.dice.forEach((die) => (die.visible = false));
      });
      chalk(time, now, now === last);
      const near = ease(progress(time, last.total - 0.2, last.total + 1.2));
      const far = mix(1, 0.95, near);
      stage.render(space, [Math.sin(time * 0.35) * 0.05, 0.72 * far, 0.74 * far], [mix(-0.15, middle.x * 0.25, near), 0.15, -0.55]);
    },
    close: stage.close,
  };
};
