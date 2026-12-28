import { DoubleSide, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Shape } from 'three';
import { feltTexture } from './cloth';
import { boldFont, drawnTexture, INK, texturesReady } from './materials';
import { between, ease, mix, progress } from './maths';
import { addLamp, openStage } from './scene';
import type { MakeShow, ShowItem } from './show';
import { loadSounds, playSound } from './sound';

const WIDTH = 0.95;
const HEIGHT = 1.35;
const THICK = 0.012;
const SHUFFLED = 1.6;
const SPREAD = 2.7;
/** Hovering over the cards, not quite deciding. */
const DECIDED = 6.2;
const TURNED = 7.6;
const ENDING = 2.6;

/** Lies on the unit square, so that one picture covers a whole side. */
function cardShape(): ExtrudeGeometry {
  const round = 0.075;
  const x = WIDTH / 2;
  const y = HEIGHT / 2;
  const outline = new Shape().moveTo(-x + round, -y).lineTo(x - round, -y).quadraticCurveTo(x, -y, x, -y + round).lineTo(x, y - round)
    .quadraticCurveTo(x, y, x - round, y).lineTo(-x + round, y).quadraticCurveTo(-x, y, -x, y - round).lineTo(-x, -y + round).quadraticCurveTo(-x, -y, -x + round, -y);
  const shape = new ExtrudeGeometry(outline, { depth: THICK, bevelEnabled: false, curveSegments: 10 });
  const spots = shape.getAttribute('position');
  const map = shape.getAttribute('uv');
  for (let i = 0; i < spots.count; i++) map.setXY(i, spots.getX(i) / WIDTH + 0.5, spots.getY(i) / HEIGHT + 0.5);
  return shape;
}

/** A red back with a woven pattern inside a white border. */
const paintBack = () => drawnTexture(380, 540, (pen) => {
  pen.fillStyle = '#fbf8f0';
  pen.fillRect(0, 0, 380, 540);
  pen.fillStyle = '#b01e28';
  pen.fillRect(22, 22, 336, 496);
  pen.save();
  pen.beginPath();
  pen.rect(34, 34, 312, 472);
  pen.clip();
  pen.strokeStyle = 'rgba(255,240,225,.75)';
  pen.lineWidth = 2.5;
  for (let line = -540; line < 940; line += 18) for (const way of [1, -1]) {
    pen.beginPath();
    pen.moveTo(line, 0);
    pen.lineTo(line + way * 540, 540);
    pen.stroke();
  }
  pen.restore();
  pen.fillStyle = '#b01e28';
  pen.beginPath();
  pen.ellipse(190, 270, 82, 82, 0, 0, 7);
  pen.fill();
  pen.lineWidth = 5;
  pen.strokeStyle = '#fbf0e0';
  pen.stroke();
  pen.fillStyle = '#fbf0e0';
  pen.font = boldFont(92);
  pen.fillText('P', 190, 276);
});

const paintFront = ({ number, text, colour }: ShowItem) => drawnTexture(760, 1080, (pen) => {
  pen.fillStyle = '#fdfbf4';
  pen.fillRect(0, 0, 760, 1080);
  pen.fillStyle = colour;
  pen.beginPath();
  pen.roundRect(120, 190, 520, 700, 40);
  pen.fill();
  pen.fillStyle = INK;
  for (const turn of [0, Math.PI]) {
    pen.save();
    pen.translate(380, 540);
    pen.rotate(turn);
    pen.font = boldFont(105);
    pen.fillText(String(number), -300, -450);
    pen.restore();
  }
  pen.font = boldFont(230);
  pen.fillText(String(number), 380, 380);
  pen.font = boldFont(76);
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (pen.measureText(longer).width > 460 && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  lines.slice(0, 4).forEach((line, index) => pen.fillText(line, 380, 570 + index * 86, 480));
});

/** A pack is shuffled and fanned face down. After some dithering, one card is drawn out and turned over. */
export const makeCards: MakeShow = async (items, chosen) => {
  const winner = items[chosen];
  if (!winner) throw new Error('The chosen item is not in the show');
  const stage = await openStage({ light: 'room', exposure: 0.95, behind: 0.16, blur: 0.3, turn: 2.2, view: [5.4, 4.4] });
  const { scene } = stage;
  scene.environmentIntensity = 0.65;
  addLamp(scene, '#ffeed8', 2.4, [-3.5, 8, 4], 4.5);
  const felt = feltTexture('#15533f', [14, 14]);
  const table = new Mesh(new PlaneGeometry(40, 40), new MeshStandardMaterial({ map: felt, bumpMap: felt, bumpScale: 1.5, roughness: 1 }));
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);

  const shape = cardShape();
  const gloss = { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: DoubleSide };
  const back = new MeshPhysicalMaterial({ map: paintBack(), ...gloss });
  const edge = new MeshStandardMaterial({ color: '#efe9da' });
  // Which place in the fan the winner takes is chance, and says nothing about the list.
  const place = Math.floor(between(0, items.length));
  const cards = items.map((_, index) => {
    const card = new Group();
    const body = new Mesh(shape, [back, edge]);
    body.castShadow = body.receiveShadow = true;
    card.add(body);
    if (index === place) {
      const front = new Mesh(shape, [new MeshPhysicalMaterial({ map: paintFront(winner), ...gloss }), edge]);
      front.scale.z = 0.3;
      front.rotation.y = Math.PI;
      front.position.z = -0.0005;
      card.add(front);
    }
    card.rotation.order = 'YXZ';
    scene.add(card);
    return card;
  });

  const middle = (items.length - 1) / 2;
  const reach = Math.min(0.5, 0.11 * items.length) / Math.max(1, middle);
  const RADIUS = 4.2;
  /** The cards that are nearly chosen, and when. The last is the one. */
  const dithers = [0, 1, 2].map(() => Math.floor(between(0, items.length))).concat(place).map((index, order) => ({ index, at: SPREAD + 0.35 + order * 0.8 }));
  const cues = [
    { at: 0.1, name: 'card-shuffle' },
    { at: SHUFFLED, name: 'card-fan' },
    ...dithers.map(({ at }) => ({ at, name: `card-slide${1 + Math.floor(between(0, 3))}` })),
    { at: DECIDED, name: 'card-place' },
    { at: TURNED, name: 'applause' },
  ];
  await Promise.all([loadSounds(cues.map(({ name }) => name)), texturesReady()]);

  function placeCard(card: Group, index: number, time: number): void {
    const spread = ease(progress(time, SHUFFLED + 0.1 + (index / items.length) * 0.35, SPREAD));
    // Two halves of the pack are riffled together, three times over.
    const riffle = time < SHUFFLED ? Math.abs(Math.sin((time / SHUFFLED) * Math.PI * 3)) : 0;
    const angle = (index - middle) * reach * spread;
    const nudge = dithers.reduce((most, { index: which, at }, order) => {
      const isLast = order === dithers.length - 1;
      return which === index ? Math.max(most, ease(progress(time, at, at + 0.3)) * (isLast ? 1 : 1 - ease(progress(time, at + 0.5, at + 0.8)))) : most;
    }, 0);
    const far = RADIUS + nudge * 0.32;
    card.position.set(Math.sin(angle) * far + (index % 2 ? 1 : -1) * riffle * 0.62, THICK * (index + 1) + nudge * 0.05 + riffle * 0.12 * (index % 3), RADIUS - Math.cos(angle) * far);
    card.rotation.set(-Math.PI / 2, -angle, 0);
    card.rotation.z = (index % 2 ? -1 : 1) * riffle * 0.3;
    if (index !== place || time < DECIDED - 0.6) return;
    const lift = ease(progress(time, DECIDED - 0.6, DECIDED + 0.5));
    const turn = ease(progress(time, DECIDED + 0.1, TURNED - 0.2));
    card.position.set(mix(card.position.x, 0, lift), mix(card.position.y, 1.35, lift), mix(card.position.z, 0.95, lift));
    card.rotation.set(mix(-Math.PI / 2, -0.72, lift), mix(-angle, 0, lift) + Math.PI * turn, 0);
    if (turn > 0) card.rotation.x *= Math.cos(Math.PI * turn);
  }

  let played = 0;
  return {
    seconds: TURNED + ENDING,
    draw(time, _step, space) {
      for (let cue = cues[played]; cue && cue.at <= time; cue = cues[++played]) void playSound(cue.name, { loudness: 0.8 });
      cards.forEach((card, index) => placeCard(card, index, time));
      const near = ease(progress(time, DECIDED - 0.4, TURNED));
      const far = mix(1, 0.5, near);
      stage.render(space, [Math.sin(time * 0.35) * 0.06, 0.78 * far, 0.66 * far], [0, mix(0, 1.35, near), mix(0.15, 0.95, near)]);
    },
    close: stage.close,
  };
};
