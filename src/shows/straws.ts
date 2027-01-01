import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, TorusGeometry } from 'three';
import { speckled } from './cloth';
import { CUP, makeCup } from './diceParts';
import { boldFont, drawnTexture, INK, texture, texturesReady } from './materials';
import { between, ease, mix, progress } from './maths';
import { addLamp, openStage } from './scene';
import type { MakeShow, ShowItem } from './show';
import { loadSounds, playSound } from './sound';
import { planDraws } from './strawPlan';

const LONG = 2.5;
const SHORT = 1.15;
const THIN = 0.036;
const TOP = 2.05;
/** Drawing one out, holding it up, and dropping it. */
const PULL = 0.55;
const HOLD = 0.25;
const FALL = 0.55;
/** Drawing out the short one and holding it up. */
const SHOW = 1.1;
const ENDING = 2.4;
/** From one straw to the next: for a player who shakes for each, and the longest when nobody does. */
const BY_HAND = 1.6;
const ALONE = 0.62;
/** A long list isn't allowed to take more than this in all. */
const ALL = 8;
const READY = 0.5;

const paintTag = ({ number, colour }: ShowItem) => drawnTexture(256, 176, (pen) => {
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 256, 176);
  pen.fillStyle = INK;
  pen.font = boldFont(130);
  pen.fillText(String(number), 128, 96);
});

/** Straws held in a cup, all the same height. Each shake draws one, until somebody gets the short one. */
export const makeStraws: MakeShow = async (items, chosen) => {
  const stage = await openStage({ light: 'room', exposure: 0.95, behind: 0.6, blur: 0.3, turn: 2.2, view: [4, 4.5] });
  const { scene } = stage;
  scene.environmentIntensity = 0.7;
  addLamp(scene, '#ffeed8', 2.4, [-3.5, 7, 5], 4);
  const table = new Mesh(new PlaneGeometry(24, 14), new MeshStandardMaterial({ map: texture('table', [7, 7]), normalMap: texture('table-n', [7, 7], { isColour: false }), roughness: 0.5 }));
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  const cup = makeCup();
  cup.position.y = CUP.height / 2;
  scene.add(table, cup);

  const dry = new MeshStandardMaterial({ map: speckled(256, { base: '#dcb765', dark: 'rgba(110,70,10,.22)', light: 'rgba(255,245,200,.3)', count: 5000 }, [1, 4]), roughness: 0.55, side: 2 });
  const joint = new TorusGeometry(THIN, 0.011, 8, 18);
  const straws = items.map((item, index) => {
    const long = index === chosen ? SHORT : LONG;
    // The origin is the top, because that is all that shows until it is drawn.
    const straw = new Group();
    const stem = new Mesh(new CylinderGeometry(THIN, THIN * 1.12, long, 14, 1, true), dry);
    stem.position.y = -long / 2;
    straw.add(stem);
    for (let down = 0.62; down < long - 0.1; down += 0.85) {
      const ring = new Mesh(joint, dry);
      ring.position.y = -down;
      ring.rotation.x = Math.PI / 2;
      straw.add(ring);
    }
    const tag = new Mesh(new PlaneGeometry(0.36, 0.25), new MeshStandardMaterial({ map: paintTag(item), roughness: 0.8, side: 2 }));
    tag.position.set(0.18, -0.14, 0.045);
    straw.add(tag);
    straw.traverse((part) => (part.castShadow = part.receiveShadow = true));
    scene.add(straw);
    const angle = index * 2.4;
    const out = Math.sqrt((index + 0.5) / items.length) * (CUP.radius - 0.14);
    const side = index % 2 ? 1 : -1;
    return {
      straw,
      drawnAt: Infinity,
      isShort: index === chosen,
      home: { x: Math.sin(angle) * out, z: Math.cos(angle) * out, lean: Math.sin(angle) * out * -0.32, tip: Math.cos(angle) * out * 0.28, turn: between(-0.25, 0.25) },
      lies: { x: side * between(0.75, 1.15), z: between(0.35, 1.7), turn: between(-0.5, 0.5), lean: (side * Math.PI) / 2, height: 0.05 + (index % 5) * 0.02 },
    };
  });
  const order = planDraws(items.length, chosen);
  const gapAlone = Math.min(ALONE, ALL / order.length);
  let drawn = 0;
  let readyAt = READY;
  /** When the short one comes out, and when it is held up for all to see. */
  let shortAt = Infinity;
  let shownAt = Infinity;
  const cues: { at: number; play(): void }[] = [];
  await Promise.all([loadSounds(['leaves', 'clack1', 'applause']), texturesReady()]);

  function drawNext(time: number): void {
    const straw = straws[order[drawn++] ?? 0];
    if (!straw) return;
    straw.drawnAt = time;
    cues.push({ at: time, play: () => void playSound('leaves', { loudness: 0.35, rate: between(1.7, 2.2), lasting: 0 }) });
    if (straw.isShort) {
      shortAt = time;
      shownAt = time + SHOW;
      cues.push({ at: shownAt, play: () => void playSound('applause', { loudness: 0.7 }) });
    } else cues.push({ at: time + PULL + HOLD + FALL, play: () => void playSound('clack1', { loudness: 0.35, rate: between(1.9, 2.4) }) });
  }

  function place({ straw, drawnAt, isShort, home, lies }: (typeof straws)[number], time: number): void {
    const isDrawn = time >= drawnAt;
    const shiver = isDrawn ? 0 : Math.sin(time * 50 + home.x * 40) * 0.02 * shake;
    const pull = isDrawn ? ease(progress(time, drawnAt, drawnAt + (isShort ? SHOW : PULL))) : 0;
    straw.position.set(home.x + shiver, TOP + pull * (isShort ? 0.75 : 1.55), home.z);
    straw.rotation.set(home.tip * (1 - pull), home.turn * (1 - pull), home.lean * (1 - pull));
    if (!isDrawn) return;
    if (isShort) {
      straw.position.set(mix(home.x, 0, pull), straw.position.y, mix(home.z, CUP.radius + 0.35, pull));
      return;
    }
    const fall = progress(time, drawnAt + PULL + HOLD, drawnAt + PULL + HOLD + FALL);
    if (!fall) return;
    const drop = fall ** 2;
    straw.position.set(mix(home.x, lies.x + Math.sign(lies.lean) * -0.3, fall), mix(TOP + 1.55, lies.height, drop), mix(home.z, lies.z, fall));
    straw.rotation.set(0, lies.turn * fall, lies.lean * ease(fall));
  }

  let shake = 0;
  return {
    get seconds() { return shownAt + ENDING; },
    get isWaiting() { return shortAt === Infinity; },
    draw(time, step, space, shaken) {
      shake += ((shaken && shortAt === Infinity ? 1 : 0) - shake) * Math.min(1, step * 9);
      if (shaken && shortAt === Infinity && time >= readyAt) {
        readyAt = time + (shaken === 'alone' ? gapAlone : BY_HAND);
        drawNext(time);
      }
      for (const cue of cues.filter(({ at }) => at <= time)) cues.splice(cues.indexOf(cue), 1)[0]?.play();
      straws.forEach((straw) => place(straw, time));
      const near = shortAt === Infinity ? 0 : ease(progress(time, shortAt, shownAt));
      const far = mix(1, 0.62, near);
      stage.render(space, [Math.sin(time * 0.3) * 0.08, 0.22 * far, far], [0, mix(1.75, 2.1, near), mix(0, 0.5, near)]);
    },
    close: stage.close,
  };
};
