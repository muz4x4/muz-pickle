import {
  BoxGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Shape, ExtrudeGeometry, SphereGeometry, TorusGeometry,
} from 'three';
import { boldFont, drawnTexture, INK, texture } from './materials';
import type { ShowItem } from './show';

export const WHEEL = { radius: 2, height: 2.75 };
const DOTS = 2048;
const BULBS = 32;

/** The painted face, with a number in each slice and its words running in towards the middle. */
function paintFace(items: readonly ShowItem[], slices: number) {
  return drawnTexture(DOTS, DOTS, (pen) => {
    const half = DOTS / 2;
    const slice = (Math.PI * 2) / slices;
    pen.translate(half, half);
    for (let index = 0; index < slices; index++) {
      const item = items[index % items.length];
      if (!item) continue;
      const from = index * slice - Math.PI / 2;
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.arc(0, 0, half, from, from + slice);
      pen.closePath();
      pen.fillStyle = item.colour;
      pen.fill();
      pen.strokeStyle = '#fff6df';
      pen.lineWidth = 9;
      pen.stroke();
      pen.save();
      pen.rotate((index + 0.5) * slice);
      pen.fillStyle = INK;
      const size = Math.min(170, half * slice * 0.55);
      pen.font = boldFont(size);
      pen.fillText(String(item.number), 0, -half * 0.86);
      pen.rotate(-Math.PI / 2);
      pen.textAlign = 'right';
      const words = Math.min(66, half * slice * 0.24);
      pen.font = boldFont(words);
      let text = item.text;
      while (text.length > 4 && pen.measureText(text).width > half * 0.5) text = `${text.slice(0, -2).trimEnd()}…`;
      pen.fillText(text, half * 0.76, 0);
      pen.restore();
    }
    // Years of hands and dust, so that it isn't too clean.
    const age = pen.createRadialGradient(0, 0, half * 0.2, 0, 0, half);
    age.addColorStop(0, 'rgba(70,40,10,.18)');
    age.addColorStop(0.5, 'rgba(70,40,10,.02)');
    age.addColorStop(1, 'rgba(70,40,10,.22)');
    pen.fillStyle = age;
    pen.fillRect(-half, -half, DOTS, DOTS);
  });
}

const brass = () => new MeshStandardMaterial({ color: '#d9a441', metalness: 1, roughness: 0.24 });
const paint = (colour: string) => new MeshPhysicalMaterial({ color: colour, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 });

function add(group: Group, shape: ConstructorParameters<typeof Mesh>[0], material: ConstructorParameters<typeof Mesh>[1], x: number, y: number, z: number): Mesh {
  const part = new Mesh(shape, material);
  part.position.set(x, y, z);
  part.castShadow = part.receiveShadow = true;
  group.add(part);
  return part;
}

/** The part that turns: the face, a red rim, a brass peg between slices, and the hub. */
export function makeWheel(items: readonly ShowItem[], slices: number): Group {
  const { radius } = WHEEL;
  const wheel = new Group();
  add(wheel, new CircleGeometry(radius, 128), new MeshPhysicalMaterial({ map: paintFace(items, slices), roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.25 }), 0, 0, 0.09);
  add(wheel, new CylinderGeometry(radius, radius, 0.16, 128), new MeshStandardMaterial({ map: texture('table', [8, 1]), roughness: 0.6 }), 0, 0, 0).rotation.x = Math.PI / 2;
  add(wheel, new TorusGeometry(radius + 0.02, 0.09, 20, 160), paint('#b3221c'), 0, 0, 0.05);
  const peg = new CylinderGeometry(0.028, 0.028, 0.24, 14);
  const metal = brass();
  for (let index = 0; index < slices; index++) {
    const angle = (index / slices) * Math.PI * 2;
    add(wheel, peg, metal, Math.sin(angle) * (radius + 0.02), Math.cos(angle) * (radius + 0.02), 0.22).rotation.x = Math.PI / 2;
  }
  add(wheel, new CylinderGeometry(0.2, 0.26, 0.14, 48), metal, 0, 0, 0.16).rotation.x = Math.PI / 2;
  add(wheel, new SphereGeometry(0.1, 32, 20), metal, 0, 0, 0.24);
  return wheel;
}

/** The wooden stand, a ring of light bulbs, and the leather flapper that the pegs flick. */
export function makeStand() {
  const { radius, height } = WHEEL;
  const stand = new Group();
  const wood = new MeshStandardMaterial({ map: texture('table', [0.5, 2]), roughness: 0.5 });
  for (const side of [-1, 1]) add(stand, new BoxGeometry(0.22, height + 0.5, 0.16), wood, side * 0.62, height / 2, -0.42).rotation.z = side * 0.2;
  add(stand, new BoxGeometry(2.6, 0.18, 1.2), wood, 0, 0.09, -0.3);
  add(stand, new CylinderGeometry(0.07, 0.07, 0.6, 24), brass(), 0, height, -0.25).rotation.x = Math.PI / 2;
  add(stand, new CylinderGeometry(radius + 0.42, radius + 0.42, 0.12, 128), paint('#7d1713'), 0, height, -0.2).rotation.x = Math.PI / 2;

  const bulbs = Array.from({ length: BULBS }, (_, index) => {
    const angle = (index / BULBS) * Math.PI * 2;
    return add(stand, new SphereGeometry(0.055, 18, 12), new MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffb84a', roughness: 0.3 }), Math.sin(angle) * (radius + 0.28), height + Math.cos(angle) * (radius + 0.28), -0.1);
  });

  const outline = new Shape().moveTo(-0.13, 0.06).lineTo(0.13, 0.06).lineTo(0.035, -0.5).lineTo(-0.035, -0.5).closePath();
  const flapper = new Group();
  flapper.position.set(0, height + radius + 0.5, 0.2);
  add(flapper, new ExtrudeGeometry(outline, { depth: 0.05, bevelSize: 0.012, bevelThickness: 0.012 }), new MeshPhysicalMaterial({ color: '#f5efe0', roughness: 0.5, clearcoat: 0.4 }), 0, 0, 0);
  add(flapper, new CylinderGeometry(0.05, 0.05, 0.12, 24), brass(), 0, 0, 0.04).rotation.x = Math.PI / 2;
  add(stand, new BoxGeometry(0.3, 0.34, 0.34), paint('#b3221c'), 0, height + radius + 0.52, -0.02);
  stand.add(flapper);

  return {
    stand,
    flapper,
    /** The lights chase each other round, then all flash for the winner. */
    light(time: number, isWon: boolean) {
      bulbs.forEach(({ material }, index) => {
        const isOn = isWon ? Math.floor(time * 5) % 2 : (index + Math.floor(time * 7)) % 4 < 2;
        if (material instanceof MeshStandardMaterial) material.emissiveIntensity = isOn ? 2.4 : 0.12;
      });
    },
  };
}
