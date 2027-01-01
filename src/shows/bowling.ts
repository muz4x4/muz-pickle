import { Body, ContactMaterial, Cylinder, Material, Plane, SAPBroadphase, Vec3, World } from 'cannon-es';
import type { Group } from 'three';
import { BALL, makeBall, makeLane, PIN, pinMaker } from './bowlingParts';
import { texturesReady } from './materials';
import { between, ease, mix, progress, shuffled } from './maths';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { loadSounds, playSound } from './sound';

const APART = 0.72;
const DEEP = 0.62;
const ROLLED = 0.7;
const BETWEEN_BALLS = 3.4;
const SPEED = 7.5;
const START = 11;
const ENDING = 2.4;

interface Pin {
  model: Group;
  body: Body;
  x: number;
  z: number;
  /** The ball that knocks it over, or none for the winner. */
  ball: { at: number; x: number } | undefined;
}

/** Rows of one more each time, as pins are set up, with the point to the front. */
function setUp(count: number): { x: number; z: number }[] {
  const places: { x: number; z: number }[] = [];
  for (let row = 0; places.length < count; row++) {
    const wide = Math.min(row + 1, count - places.length);
    for (let i = 0; i < wide; i++) places.push({ x: (i - (wide - 1) / 2) * APART, z: -row * DEEP });
  }
  return places;
}

/** A ball down each side of the winner. Every other pin goes flying. */
export const makeBowling: MakeShow = async (items, chosen) => {
  const places = setUp(items.length);
  const widest = Math.max(...places.map(({ x }) => Math.abs(x)));
  const back = -Math.min(...places.map(({ z }) => z));
  const wide = Math.max(3.4, widest * 2 + 1.6);
  const stage = await openStage({ light: 'hall', exposure: 0.9, behind: 0, blur: 0, turn: 4.7, view: [Math.max(4.2, wide + 0.9), Math.max(3.6, 2.6 + back * 0.5)] });
  const { scene } = stage;
  scene.environmentIntensity = 0.55;
  addLamp(scene, '#fff1dc', 2.6, [-3, 9, 5], Math.max(5, wide));
  scene.add(makeLane(wide, back + 1.1));

  const world = new World({ gravity: new Vec3(0, -14, 0) });
  world.broadphase = new SAPBroadphase(world);
  const wood = new Material();
  world.addContactMaterial(new ContactMaterial(wood, wood, { friction: 0.16, restitution: 0.42 }));
  const floor = new Body({ mass: 0, material: wood, shape: new Plane() });
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floor);

  const seat = Math.floor(between(0, items.length));
  const others = shuffled(items.filter((_, index) => index !== chosen));
  const makePin = pinMaker();
  const stands = places[seat] ?? { x: 0, z: 0 };
  // Each ball passes close by the winner, but never touches it.
  const sides = [-1, 1].filter((side) => places.some(({ x }, index) => index !== seat && (x >= stands.x ? 1 : -1) === side));
  const balls = sides.map((side, index) => ({ side, at: ROLLED + index * BETWEEN_BALLS, x: stands.x + side * (BALL + PIN.wide + 0.12), model: makeBall() }));
  scene.add(...balls.map(({ model }) => model));
  const pins = places.map(({ x, z }, index): Pin => {
    const item = index === seat ? items[chosen] : others.pop();
    if (!item) throw new Error('There are more places than items');
    const model = makePin(item);
    scene.add(model);
    const body = new Body({ mass: 0, material: wood, position: new Vec3(x, PIN.height / 2, z), linearDamping: 0.05, angularDamping: 0.12 });
    body.addShape(new Cylinder(0.17, 0.12, 0.6, 10), new Vec3(0, -0.3, 0));
    body.addShape(new Cylinder(0.09, 0.15, 0.58, 10), new Vec3(0, 0.3, 0));
    world.addBody(body);
    return { model, body, x, z, ball: index === seat ? undefined : balls.find(({ side }) => side === (x >= stands.x ? 1 : -1)) };
  });
  const lastHit = (balls.at(-1)?.at ?? ROLLED) + (START + back) / SPEED;
  const settledAt = lastHit + 1.2;

  const cues = [
    ...balls.flatMap(({ at }) => [
      { at, play: () => playSound('bump', { loudness: 0.7, rate: 0.7 }) },
      { at: at + 0.05, play: () => playSound('wind', { loudness: 0.8, rate: 0.55, lasting: START / SPEED + 1.5 }) },
      ...[0, 0.07, 0.16, 0.28].map((later) => ({ at: at + START / SPEED + later, play: () => playSound(`pins${1 + Math.floor(between(0, 3))}`, { loudness: 0.9 - later, rate: between(1.15, 1.6) }) })),
    ]),
    { at: settledAt, play: () => playSound('applause', { loudness: 0.7 }) },
  ].sort((a, b) => a.at - b.at);
  await Promise.all([loadSounds(['bump', 'wind', 'pins1', 'pins2', 'pins3', 'clack1', 'clack2', 'clack3', 'applause']), texturesReady()]);

  let clock = 0;
  let lastClack = 0;
  /** The ball, or a pin in front thrown back by it, sends this one flying. */
  function knock({ body, x, ball }: Pin): void {
    if (!ball) return;
    const off = x - ball.x;
    const close = Math.max(0.25, 1 - Math.abs(off) * 0.45);
    const away = Math.sign(off) || (Math.random() < 0.5 ? -1 : 1);
    body.type = Body.DYNAMIC;
    body.mass = 1;
    body.updateMassProperties();
    body.wakeUp();
    body.velocity.set(away * between(0.8, 2.6) * close, between(0.6, 3.2) * close, -between(2.5, 5.5) * close);
    body.angularVelocity.set(-between(4, 9) * close - 1.5, between(-3, 3), -away * between(1, 6));
    if (clock - lastClack < 0.05) return;
    lastClack = clock;
    void playSound(`clack${1 + Math.floor(between(0, 3))}`, { loudness: between(0.4, 0.8), rate: between(0.8, 1.2) });
  }

  const up = new Vec3();
  /** A loser left leaning or standing is tipped over, away from the winner, so that only one pin is ever up. */
  function topple({ body, x, ball }: Pin): void {
    if (!ball || !body.mass || clock < ball.at + (START + back) / SPEED + 0.5) return;
    body.quaternion.vmult(Vec3.UNIT_Y, up);
    if (up.y < 0.5) return;
    const away = x >= stands.x ? 1 : -1;
    body.wakeUp();
    body.velocity.set(away * 1.2, Math.max(body.velocity.y, 0.4), 0.4);
    body.angularVelocity.set(1, 0, -away * 5);
  }

  let played = 0;
  return {
    seconds: settledAt + ENDING,
    rounds: balls.slice(1).map(({ at }) => at - 0.1),
    draw(time, step, space) {
      clock = time;
      for (let cue = cues[played]; cue && cue.at <= time; cue = cues[++played]) void cue.play();
      for (const { model, at, x } of balls) {
        const gone = Math.max(0, time - at) * SPEED;
        model.visible = time >= at && gone < START + back + 3;
        const over = Math.max(0, gone - START - back - 1.1);
        model.position.set(x, BALL - over * over * 0.35, START - gone);
        model.rotation.x = -gone / BALL;
      }
      for (const pin of pins) {
        // Pins further from the ball fall a moment later, pushed by their neighbours.
        if (pin.ball && !pin.body.mass && time > pin.ball.at + (START - pin.z - BALL) / SPEED + Math.abs(pin.x - pin.ball.x) * 0.09) knock(pin);
      }
      pins.forEach(topple);
      if (step > 0) world.step(1 / 120, Math.min(step, 0.05), 8);
      for (const { model, body, x, z, ball } of pins) {
        if (body.mass) {
          model.position.copy(body.position);
          model.quaternion.copy(body.quaternion);
          continue;
        }
        // The wind of each ball rocks the winner, but it stays up.
        const rock = ball ? 0 : balls.reduce((sum, { at, side }) => {
          const since = time - at - (START - z) / SPEED;
          return since < 0 ? sum : sum + side * Math.sin(since * 11) * 0.13 * Math.exp(-since * 1.5);
        }, 0);
        model.position.set(x, PIN.height / 2, z);
        model.rotation.set(0, 0, rock);
      }
      const near = ease(progress(time, lastHit + 0.2, settledAt + 0.6));
      const far = mix(1, 0.6, near);
      stage.render(space, [Math.sin(time * 0.3) * 0.05, mix(0.4, 0.26, near) * far, far], [stands.x * near, mix(0.75, 0.7, near), mix(-back / 2, stands.z, near)]);
    },
    close: stage.close,
  };
};
