import { Group, Mesh, MeshPhysicalMaterial, PointLight, Quaternion, SphereGeometry, Vector3 } from 'three';
import { texturesReady } from './materials';
import { between, clamp, ease, mix, progress, shuffled } from './maths';
import { numberedBall, shiny } from './numbered';
import { makeParquet } from './parquet';
import { BALL, FRAME, type Sunk } from './poolBalls';
import { AIMING, planPool, type Shot } from './poolPlan';
import { EDGE, makeCue, makePoolTable, STANDS } from './poolTable';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { loadSounds, playSound } from './sound';

/** The plan is in balls. The scene is smaller, as in the other shows. */
const SCALE = 0.25;
const CUE = 13;
/** A long game is played a little faster, so that the whole show is never over 20 seconds. */
const LONGEST = 17.4;
const ENDING = 2.6;
const HIGH = 0.84;
const ACROSS = Math.sqrt(1 - HIGH * HIGH);

/** A cue hits the white ball and the rest drop into the pockets. The last one on the table wins. */
export const makePool: MakeShow = async (items, chosen) => {
  const plan = planPool(items.length);
  const { table, frames } = plan;
  const played = frames.length * FRAME;
  const rate = Math.max(1, played / LONGEST);
  const ends = played / rate;
  const wide = 2 * (table.x + EDGE + 0.6) * SCALE;
  const long = 2 * (table.z + EDGE + 0.6) * SCALE;
  const view: [number, number] = [wide, long];
  const stage = await openStage({ light: 'hall', exposure: 0.76, behind: 0.3, blur: 0.1, turn: 4.7, view });
  const { scene } = stage;
  scene.environmentIntensity = 0.45;
  addLamp(scene, '#fff0d6', 1.7, [-2.5, 11, 3], long * 0.6);
  // The lamp over the middle of a pool table leaves its ends a little darker.
  const over = new PointLight('#ffe2b0', long * long * 1.1, 0, 2);
  over.position.y = long * 0.45;
  scene.add(over);
  const floor = makeParquet();
  floor.position.y = -STANDS * SCALE;
  floor.material.roughness = 0.75; // or it would mirror the lamp, which the table should hide
  const root = new Group();
  root.scale.setScalar(SCALE);
  const cue = makeCue(CUE);
  root.add(makePoolTable(table), cue);
  scene.add(floor, root);

  const winner = items[chosen];
  if (!winner) throw new Error('The chosen item is not in the show');
  const others = shuffled(items.filter((item) => item !== winner));
  const shape = new SphereGeometry(BALL, 40, 28);
  const models = Array.from({ length: items.length + 1 }, (_, index) => {
    const item = index === plan.last ? winner : index < items.length && others.pop();
    const model = new Mesh(shape, item ? shiny(numberedBall(item, (pen, width, height) => {
      pen.fillStyle = item.colour;
      pen.fillRect(0, 0, width, height);
    })) : new MeshPhysicalMaterial({ color: '#fbf6e8', roughness: 0.2, clearcoat: 0.8 }));
    model.castShadow = model.receiveShadow = true;
    model.rotation.set(between(-1.9, -1.2), between(-0.3, 0.3), between(-0.5, 0.5));
    root.add(model);
    return model;
  });
  const last = models[plan.last] as Mesh;

  const cues = [
    ...plan.shots.map(({ at }) => ({ at, play: () => playSound('pool-cue', { loudness: 0.8 }) })),
    { at: (plan.hits.find(({ power }) => power > 20)?.at ?? 0), play: () => playSound('pool-break', { loudness: 1 }) },
    ...plan.hits.map(({ at, power }) => ({ at, play: () => playSound('pool-ball', { loudness: clamp(power / 30), rate: between(0.9, 1.1) }) })),
    ...plan.sunk.map(({ at }) => ({ at: at + 0.06, play: () => playSound(`pool-pocket${1 + Math.floor(between(0, 3))}`, { loudness: 0.9, rate: between(0.92, 1.08) }) })),
  ].map((one) => ({ ...one, at: one.at / rate })).concat({ at: ends + 0.2, play: () => playSound('applause', { loudness: 0.7 }) }).sort((a, b) => a.at - b.at);
  await Promise.all([loadSounds(['pool-cue', 'pool-break', 'pool-ball', 'pool-pocket1', 'pool-pocket2', 'pool-pocket3', 'applause']), texturesReady()]);

  const axis = new Vector3();
  const roll = new Quaternion();
  const turned = new Quaternion();
  /** The white spots are on the sides of a ball, so this brings one round to look at the camera. */
  const facing = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.asin(HIGH)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 4));
  let next = 0;

  /** Rolls a ball to where it is at this moment. */
  function place(model: Mesh, index: number, clock: number, drop: Sunk | undefined): void {
    const at = (drop ? Math.min(clock, drop.at) : clock) / FRAME;
    const before = frames[Math.min(Math.floor(at), frames.length - 1)] as Float32Array;
    const after = frames[Math.min(Math.floor(at) + 1, frames.length - 1)] as Float32Array;
    const where = (part: number) => mix(before[index * 2 + part] as number, after[index * 2 + part] as number, at % 1);
    let [x, z] = [where(0), where(1)];
    const fallen = drop ? Math.max(0, clock - drop.at) : 0;
    if (drop) [x, z] = [mix(x, drop.pocket.x, clamp(fallen / 0.14)), mix(z, drop.pocket.z, clamp(fallen / 0.14))];
    const [dx, dz] = [x - model.position.x, z - model.position.z];
    const far = Math.hypot(dx, dz);
    if (far > 0.0001 && clock > 0) model.quaternion.premultiply(roll.setFromAxisAngle(axis.set(dz / far, 0, -dx / far), far / BALL));
    model.position.set(x, BALL - 30 * fallen * fallen, z);
    model.visible = fallen < 0.33;
  }

  /** Lines up behind the white ball, draws back, hits it and is lifted away. */
  function moveCue(clock: number): void {
    const shot = plan.shots.find(({ at }) => clock < at + 0.55) as Shot | undefined;
    cue.visible = shot !== undefined && clock > shot.at - AIMING;
    if (!shot || !cue.visible) return;
    const [cos, sin] = [Math.cos(shot.angle), Math.sin(shot.angle)];
    const arrives = ease(progress(clock, shot.at - AIMING, shot.at - AIMING * 0.6));
    const drawn = ease(progress(clock, shot.at - 0.5, shot.at - 0.1));
    const hit = progress(clock, shot.at - 0.1, shot.at);
    const gone = ease(progress(clock, shot.at + 0.12, shot.at + 0.55));
    const back = BALL + 0.25 * (1 - arrives) * 12 + 0.3 + drawn * 2.2 - hit * hit * 2.5 - 0.8 * progress(clock, shot.at, shot.at + 0.08) + gone * 6;
    // It has to clear the wood behind the ball, so it is held steeper when the ball is close to a cushion.
    const toWood = Math.min((table.x - shot.from.x * -Math.sign(cos)) / Math.abs(cos), (table.z - shot.from.z * -Math.sign(sin)) / Math.abs(sin));
    const steep = Math.max(0.1, Math.atan(0.6 / Math.max(0.6, toWood)));
    cue.position.set(shot.from.x - cos * back * Math.cos(steep), BALL + back * Math.sin(steep) + gone * 3, shot.from.z - sin * back * Math.cos(steep));
    cue.rotation.set(0, -shot.angle, -steep, 'YXZ');
  }

  return {
    seconds: ends + ENDING,
    rounds: plan.shots.slice(1).map(({ at }) => (at - AIMING) / rate),
    draw(time, _step, space) {
      for (let cueing = cues[next]; cueing && cueing.at <= time; cueing = cues[++next]) void cueing.play();
      const clock = time * rate;
      models.forEach((model, index) => place(model, index, clock, plan.sunk.find(({ ball }) => ball === index)));
      moveCue(clock);
      // The long way of the table follows the long way of the space there is.
      const isAcross = space.width - space.left - space.right > space.height - space.top - space.bottom;
      root.rotation.y = isAcross ? Math.PI / 2 : 0;
      [view[0], view[1]] = isAcross ? [long * 1.07, wide] : [wide * 1.03, long];
      const near = ease(progress(time, ends - 0.5, ends + 1));
      if (near) last.quaternion.slerp(turned.copy(root.quaternion).invert().multiply(facing), near);
      const at = last.position.clone().applyMatrix4(root.matrixWorld).multiplyScalar(near);
      const far = mix(1, 0.3, near);
      stage.render(space, [0, HIGH * far, ACROSS * far], [at.x, at.y, at.z]);
    },
    close: stage.close,
  };
};
