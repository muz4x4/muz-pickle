import { BoxGeometry, type CanvasTexture, CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector2 } from 'three';
import { boldFont, drawnTexture, INK } from './materials';
import { between, bumps } from './maths';
import type { ShowItem } from './show';

export const PIN = { height: 1.2, wide: 0.19 };
export const BALL = 0.36;
const OUTLINE = [[0, 0], [0.09, 0], [0.105, 0.03], [0.135, 0.16], [0.175, 0.3], [0.19, 0.42], [0.18, 0.54], [0.145, 0.68], [0.1, 0.8], [0.08, 0.89], [0.085, 0.97], [0.1, 1.06], [0.095, 1.13], [0.06, 1.185], [0, 1.2]] as const;

/** White pins with two red stripes round the neck, and a number on the belly. */
export function pinMaker(): (item: ShowItem) => Group {
  // Rounder than the points alone would give.
  const curve = OUTLINE.flatMap(([out, up], index) => {
    const [nextOut, nextUp] = OUTLINE[index + 1] ?? [out, up];
    return [new Vector2(out, up - PIN.height / 2), new Vector2((out + nextOut) / 2, (up + nextUp) / 2 - PIN.height / 2)];
  });
  const shape = new LatheGeometry(curve, 40);
  const map = drawnTexture(64, 512, (pen) => {
    pen.fillStyle = '#f8f5ec';
    pen.fillRect(0, 0, 64, 512);
    pen.fillStyle = '#c5201c';
    for (const up of [0.66, 0.72]) pen.fillRect(0, 512 * (1 - up), 64, 13);
  });
  const white = new MeshPhysicalMaterial({ map, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08 });
  const label = new CylinderGeometry(PIN.wide + 0.004, PIN.wide + 0.004, 0.26, 24, 1, true, -0.75, 1.5);
  return ({ number, colour }) => {
    const paint = drawnTexture(256, 232, (pen) => {
      pen.fillStyle = colour;
      pen.beginPath();
      pen.arc(128, 116, 112, 0, 7);
      pen.fill();
      pen.fillStyle = INK;
      pen.font = boldFont(number > 99 ? 104 : 140);
      pen.fillText(String(number), 128, 124);
    });
    const sticker = new Mesh(label, new MeshStandardMaterial({ map: paint, transparent: true, roughness: 0.4 }));
    sticker.position.y = 0.43 - PIN.height / 2;
    const body = new Mesh(shape, white);
    body.castShadow = body.receiveShadow = true;
    return new Group().add(body, sticker);
  };
}

/** A heavy marbled ball with three finger holes. */
export function makeBall(): Mesh {
  const map = drawnTexture(512, 256, (pen) => {
    const dots = pen.createImageData(512, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
      const turn = (x / 512) * Math.PI * 2;
      const vein = Math.abs(bumps(Math.sin(turn) * 1.3, y / 90, Math.cos(turn) * 1.3));
      dots.data.set([20 + vein * 60, 30 + vein * 90, 90 + vein * 150, 255], (y * 512 + x) * 4);
    }
    pen.putImageData(dots, 0, 0);
    pen.fillStyle = '#05060a';
    for (const [x, y] of [[120, 118], [140, 118], [130, 142]] as const) {
      pen.beginPath();
      pen.arc(x, y, 6, 0, 7);
      pen.fill();
    }
  });
  const ball = new Mesh(new SphereGeometry(BALL, 64, 48), new MeshPhysicalMaterial({ map, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }));
  ball.castShadow = true;
  return ball;
}

/** Long, narrow boards of pale maple, with the darker arrows that bowlers aim at. */
const makeMaple = () => drawnTexture(1024, 2048, (pen) => {
  const BOARDS = 26;
  const wide = 1024 / BOARDS;
  for (let board = 0; board < BOARDS; board++) {
    pen.fillStyle = `hsl(${between(30, 36)} ${between(46, 58)}% ${between(58, 67)}%)`;
    pen.fillRect(board * wide, 0, wide, 2048);
    for (let grain = 0; grain < 14; grain++) {
      pen.fillStyle = `rgba(110,60,15,${between(0.03, 0.13)})`;
      pen.fillRect((board + Math.random()) * wide, between(-300, 2000), between(1, 3), between(200, 1200));
    }
    pen.fillStyle = 'rgba(70,35,8,.45)';
    pen.fillRect(board * wide, 0, 1.5, 2048);
  }
  pen.fillStyle = '#5a2c12';
  for (let arrow = -3; arrow <= 3; arrow++) {
    const x = 512 + arrow * 130;
    const y = 1000 + Math.abs(arrow) * 40;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + 16, y + 90);
    pen.lineTo(x - 16, y + 90);
    pen.fill();
  }
});

/** A polished lane between two gutters, ending in a dark pit. */
export function makeLane(wide: number, back: number): Group {
  const lane = new Group();
  const add = (width: number, height: number, long: number, x: number, y: number, z: number, colour: string, roughness: number, map: CanvasTexture | null = null) => {
    const part = new Mesh(
      new BoxGeometry(width, height, long),
      new MeshStandardMaterial({ color: colour, roughness, map }),
    );
    part.position.set(x, y, z);
    part.receiveShadow = part.castShadow = true;
    lane.add(part);
  };
  const LENGTH = 26;
  const middle = LENGTH / 2 - back;
  add(wide, 0.3, LENGTH, 0, -0.15, middle, '#fff', 0.2, makeMaple());
  for (const side of [-1, 1]) {
    add(0.6, 0.1, LENGTH, side * (wide / 2 + 0.3), -0.3, middle, '#23262b', 0.4);
    add(0.25, 0.42, LENGTH, side * (wide / 2 + 0.72), -0.05, middle, '#5d1b17', 0.35);
    add(0.2, 3.4, 3, side * (wide / 2 + 0.95), 1.4, 0.7 - back, '#17191f', 0.6);
  }
  add(wide + 8, 0.3, 4, 0, -0.7, -back - 2, '#0c0d10', 0.9);
  const wall = new Mesh(new PlaneGeometry(60, 24), new MeshStandardMaterial({ color: '#0d0e13', roughness: 0.9 }));
  wall.position.set(0, 4, -back - 2.4);
  const sign = new Mesh(new PlaneGeometry(wide + 2, 1.3), new MeshStandardMaterial({
    color: '#000', emissive: '#fff', emissiveIntensity: 0.9, emissiveMap: drawnTexture(1024, 220, (pen) => {
      pen.fillStyle = '#7d1713';
      pen.fillRect(0, 0, 1024, 220);
      pen.fillStyle = '#ffd88a';
      pen.font = boldFont(120);
      pen.fillText('PICKLE BOWL', 512, 116);
    }),
  }));
  sign.position.set(0, 3.2, -back + 0.3);
  lane.add(wall, sign);
  return lane;
}
