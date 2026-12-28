import {
  CatmullRomCurve3, CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { mixBalls } from './ballMix';
import { boldFont, clearGlass, drawnTexture, INK, texturesReady } from './materials';
import { between, clamp, ease, mix, progress } from './maths';
import { makeParquet } from './parquet';
import { addLamp, openStage } from './scene';
import type { MakeShow, ShowItem } from './show';
import { loadSounds, playSound } from './sound';

const DRUM = 1.5;
const MIDDLE = 2.5;
const FAN_ON = 0.5;
/** When the winner is drawn towards the pipe, is in it, and has come out. */
const DRAWN = 5.6;
const CAUGHT = 6.4;
const OUT = 8.3;
const ENDING = 2.6;

/** A coloured ball with its number in a white spot on every side, so that it can always be read. */
function paintBall({ number, colour }: ShowItem) {
  return drawnTexture(1024, 512, (pen) => {
    pen.fillStyle = colour;
    pen.fillRect(0, 0, 1024, 512);
    for (const x of [128, 384, 640, 896]) {
      pen.fillStyle = '#fffdf6';
      pen.beginPath();
      pen.arc(x, 256, 84, 0, 7);
      pen.fill();
      pen.strokeStyle = INK;
      pen.lineWidth = 4;
      pen.stroke();
      pen.fillStyle = INK;
      pen.font = boldFont(number > 99 ? 72 : 96);
      pen.fillText(String(number), x, 262);
    }
  });
}

function makeMachine() {
  const machine = new Group();
  const metal = new MeshStandardMaterial({ color: '#d5d9dc', metalness: 1, roughness: 0.2, side: 2 });
  const black = new MeshPhysicalMaterial({ color: '#17191c', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const add = (shape: ConstructorParameters<typeof Mesh>[0], material: ConstructorParameters<typeof Mesh>[1], x: number, y: number, z: number) => {
    const part = new Mesh(shape, material);
    part.position.set(x, y, z);
    machine.add(part);
    return part;
  };
  const solid = [
    add(new CylinderGeometry(1.05, 1.3, 0.6, 72), black, 0, 0.3, 0),
    add(new CylinderGeometry(0.5, 0.85, 0.5, 72), metal, 0, 0.82, 0),
    add(new TorusGeometry(0.52, 0.05, 16, 72), metal, 0, 1.08, 0),
    add(new TorusGeometry(DRUM + 0.02, 0.035, 16, 120), metal, 0, MIDDLE, 0),
  ];
  if (solid[2]) solid[2].rotation.x = Math.PI / 2;
  solid.forEach((part) => (part.castShadow = part.receiveShadow = true));
  add(new SphereGeometry(DRUM, 72, 48), clearGlass({ opacity: 0.5 }), 0, MIDDLE, 0).renderOrder = 2;

  const top = MIDDLE + DRUM;
  const path = new CatmullRomCurve3([[0, top - 0.25, 0], [0, top + 0.25, 0], [0.45, top + 0.62, 0.05], [1.35, top + 0.3, 0.2], [1.95, MIDDLE + 0.5, 0.5], [1.95, 1.2, 0.8], [1.95, 0.62, 0.95]].map(([x, y, z]) => new Vector3(x, y, z)));
  machine.add(new Mesh(new TubeGeometry(path, 120, 0.27, 32), clearGlass({ opacity: 0.4, side: 2 })));
  for (const at of [0.02, 0.98]) {
    const ring = add(new TorusGeometry(0.28, 0.035, 14, 48), metal, 0, 0, 0);
    path.getPointAt(at, ring.position);
    ring.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), path.getTangentAt(at));
    ring.castShadow = true;
  }
  const dish = add(new LatheGeometry([[0, 0.05], [0.24, 0.06], [0.44, 0.24], [0.48, 0.24], [0.3, 0], [0, 0]].map(([x, y]) => new Vector2(x, y)), 64), metal, 1.95, 0, 1.15);
  dish.castShadow = dish.receiveShadow = true;
  return { machine, path };
}

/** Numbered balls blown about in a glass drum, until one is drawn up the pipe and rolls out. */
export const makeBalls: MakeShow = async (items, chosen) => {
  const stage = await openStage({ light: 'hall', exposure: 0.85, behind: 0.45, blur: 0.09, turn: 4.7, view: [5.2, 6] });
  const { scene } = stage;
  scene.environmentIntensity = 0.85;
  addLamp(scene, '#ffe9c9', 2.2, [-3, 9, 6], 4);
  const { machine, path } = makeMachine();
  scene.add(makeParquet(), machine);

  const size = Math.min(0.23, 0.95 / Math.cbrt(items.length + 6));
  const mixer = mixBalls(items.length, DRUM, size);
  const shape = new SphereGeometry(size, 40, 28);
  const models = items.map((item) => {
    const model = new Mesh(shape, new MeshPhysicalMaterial({ map: paintBall(item), roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.12 }));
    model.castShadow = true;
    model.rotation.set(between(0, 6), between(0, 6), between(0, 6));
    scene.add(model);
    return model;
  });
  const winner = models[chosen];
  if (!winner) throw new Error('The chosen item is not in the show');
  await Promise.all([loadSounds(['wind', 'clack1', 'clack2', 'clack3', 'whoosh', 'knock', 'applause']), texturesReady()]);

  const cues = [
    { at: FAN_ON, play: () => playSound('wind', { loudness: 0.5, rate: 1.7, lasting: CAUGHT - FAN_ON + 0.6 }) },
    { at: CAUGHT, play: () => playSound('whoosh', { loudness: 0.6 }) },
    { at: OUT + 0.15, play: () => playSound('knock', { loudness: 0.9, rate: 1.5 }) },
    { at: OUT + 0.4, play: () => playSound('applause', { loudness: 0.7 }) },
  ];
  const pipe = path.getPointAt(0);
  const drawnFrom = new Vector3();
  const caughtTurn = new Quaternion();
  const rest = new Vector3(1.95, 0.06 + size, 1.15);
  /** A white spot faces a quarter turn from the side of the ball, so this brings one round to the front. */
  const facing = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 4).premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.2));
  const axis = new Vector3();
  const roll = new Quaternion();
  let played = 0;
  let lastClack = 0;
  let isCaught = false;

  function moveWinner(time: number, model: Mesh): void {
    if (!isCaught) {
      isCaught = true;
      drawnFrom.copy(model.position);
      caughtTurn.copy(model.quaternion);
    }
    const along = progress(time, CAUGHT, OUT);
    const drop = progress(time, OUT, OUT + 0.18);
    if (time < CAUGHT) model.position.lerpVectors(drawnFrom, pipe, ease(progress(time, DRAWN, CAUGHT)));
    else path.getPointAt(along ** 1.35, model.position);
    if (drop) model.position.lerp(rest, drop);
    roll.setFromAxisAngle(axis.set(0.6, 0, -0.8), along * 14);
    model.quaternion.copy(caughtTurn).premultiply(roll).slerp(facing, ease(progress(time, OUT - 0.5, OUT + 0.5)));
  }

  return {
    seconds: OUT + ENDING,
    draw(time, step, space) {
      for (let cue = cues[played]; cue && cue.at <= time; cue = cues[++played]) void cue.play();
      const wind = progress(time, FAN_ON, FAN_ON + 0.8) * (1 - progress(time, CAUGHT, CAUGHT + 0.8));
      const knock = mixer.move(Math.min(step, 0.05), wind, (index) => index === chosen && time >= DRAWN);
      if (knock > 1.4 && time - lastClack > 0.07) {
        lastClack = time;
        void playSound(`clack${1 + Math.floor(between(0, 3))}`, { loudness: clamp(knock / 14), rate: between(1.7, 2.3) });
      }
      models.forEach((model, index) => {
        const ball = mixer.balls[index];
        if (!ball) return;
        if (index === chosen && time >= DRAWN) return moveWinner(time, model);
        model.position.set(ball.at.x, ball.at.y + MIDDLE, ball.at.z);
        const pace = ball.speed.length();
        if (pace > 0.05) model.quaternion.premultiply(roll.setFromAxisAngle(axis.set(ball.speed.z, 0, -ball.speed.x).normalize(), (Math.hypot(ball.speed.x, ball.speed.z) * step) / size));
      });
      const near = ease(progress(time, OUT - 0.7, OUT + 1));
      const far = mix(1, 0.4, near);
      stage.render(space, [Math.sin(time * 0.3) * 0.12 * far, mix(0.06, 0.14, near) * 1, far], [mix(0.35, rest.x, near), mix(MIDDLE - 0.05, 0.55, near), mix(0, rest.z, near)]);
    },
    close: stage.close,
  };
};
