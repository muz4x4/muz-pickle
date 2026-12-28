import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector2, type Material,
} from 'three';
import { boldFont, drawnTexture, INK, texture } from './materials';
import { between, bumps, clamp } from './maths';
import type { ShowItem } from './show';

const BASE_OUTLINE = [[0, 0], [0.92, 0], [0.94, 0.03], [0.93, 0.1], [0.86, 0.13], [0.84, 0.17], [0.83, 0.33], [0.8, 0.37], [0.77, 0.4], [0.77, 0.47], [0.72, 0.5], [0, 0.5]] as const;

/** Polished timber, turned on a lathe, with a brass collar and name plate. */
export function makeBase(): Group {
  const outline = BASE_OUTLINE.map(([x, y]) => new Vector2(x, y));
  const base = new Mesh(
    new LatheGeometry(outline, 96),
    new MeshPhysicalMaterial({ map: texture('dark', [3, 1]), color: '#b98a66', roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.15 }),
  );
  base.castShadow = base.receiveShadow = true;
  const collar = new Mesh(new TorusGeometry(0.755, 0.022, 16, 96), new MeshStandardMaterial({ color: '#d9a94a', metalness: 1, roughness: 0.28 }));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.49;
  const name = drawnTexture(512, 110, (pen) => {
    pen.fillStyle = '#e0b45c';
    pen.fillRect(0, 0, 512, 110);
    pen.strokeStyle = '#6b4a14';
    pen.lineWidth = 5;
    pen.strokeRect(9, 9, 494, 92);
    pen.fillStyle = '#3d2a0a';
    pen.font = '700 72px Georgia, serif';
    pen.fillText('Pickle', 256, 59);
  });
  const plate = new Mesh(new CylinderGeometry(0.846, 0.851, 0.125, 40, 1, true, -0.3, 0.6), new MeshStandardMaterial({ metalness: 0.9, roughness: 0.3, map: name }));
  plate.position.y = 0.25;
  return new Group().add(base, collar, plate);
}

/** A pine tree: ragged skirts of needles, green underneath and white where the snow lies. */
export function makePine(tall: number): Group {
  const SKIRTS = 11;
  const tree = new Group();
  const needles = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide });
  const snow = new Color('#f2f6fa');
  for (let skirt = 0; skirt < SKIRTS; skirt++) {
    const radius = tall * 0.3 * (1 - skirt / (SKIRTS + 1));
    const cone = new ConeGeometry(radius, tall * 0.2, 66, 5, true);
    const position = cone.getAttribute('position');
    const colours: number[] = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const out = Math.hypot(x, z) / radius;
      const branch = Math.sin(Math.atan2(z, x) * 17 + skirt * 2);
      const ragged = 1 + (branch * 0.13 + between(-0.05, 0.05)) * out;
      position.setXYZ(i, x * ragged, position.getY(i) - out * out * tall * 0.045 + branch * 0.012 * out, z * ragged);
      const colour = new Color('#1c4527').lerp(snow, clamp(-0.05 + out * 0.25 + branch * 0.35 + between(-0.25, 0.35)));
      colours.push(colour.r, colour.g, colour.b);
    }
    cone.setAttribute('color', new Float32BufferAttribute(colours, 3));
    cone.computeVertexNormals();
    const layer = new Mesh(cone, needles);
    layer.position.y = tall * (0.18 + skirt * 0.074);
    layer.castShadow = layer.receiveShadow = true;
    tree.add(layer);
  }
  return tree;
}

/** The snow lying along the top of a sign. */
export function makeSnowCap(snow: Material, width: number): Mesh {
  const lump = new SphereGeometry(1, 32, 16);
  const position = lump.getAttribute('position');
  const seed = between(0, 9);
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const swell = 1 + bumps(x * 1.3 + seed, y, z) * 0.16;
    position.setXYZ(i, x * width * 0.5, y * 0.034 * swell, z * 0.042 * swell);
  }
  lump.computeVertexNormals();
  const cap = new Mesh(lump, snow);
  cap.castShadow = cap.receiveShadow = true;
  return cap;
}

/** Breaks words into up to three lines of about the same length. */
function wrap(text: string): string[] {
  const longest = Math.max(13, text.length / 2.4);
  return text.split(' ').reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    if (last === undefined || (`${last} ${word}`.length > longest && lines.length < 3)) return [...lines, word];
    return [...lines.slice(0, -1), `${last} ${word}`];
  }, []);
}

function paintSign(pen: CanvasRenderingContext2D, item: ShowItem, height: number, isNamed: boolean): void {
  const WIDTH = 512;
  pen.fillStyle = item.colour;
  pen.fillRect(0, 0, WIDTH, height);
  for (let i = 0; i < 60; i++) {
    // The grain of the timber, showing through the paint.
    pen.fillStyle = `rgba(40,25,10,${Math.random() * 0.09})`;
    pen.fillRect(0, Math.random() * height, WIDTH, 1 + Math.random() * 4);
  }
  pen.strokeStyle = 'rgba(20,33,27,.55)';
  pen.lineWidth = 12;
  pen.strokeRect(20, 20, WIDTH - 40, height - 40);
  pen.fillStyle = INK;
  const write = (text: string, y: number, largest: number) => {
    let size = largest;
    do pen.font = boldFont(size);
    while (pen.measureText(text).width > WIDTH - 70 && (size -= 4) > 20);
    pen.fillText(text, WIDTH / 2, y);
  };
  if (!isNamed) return write(String(item.number), height * 0.53, 300);
  write(String(item.number), height * 0.2, 82);
  const lines = wrap(item.text);
  lines.forEach((line, index) => write(line, height * (0.6 + (index - (lines.length - 1) / 2) * 0.23), 72));
}

/** A painted sign on a post. With many items there is room only for the number. */
export function makeSign(item: ShowItem, width: number, isNamed: boolean, wood: Material): { post: Group; height: number } {
  const height = width * (isNamed ? 0.62 : 0.8);
  const dots = Math.round((512 * height) / width);
  const face = new MeshStandardMaterial({ map: drawnTexture(512, dots, (pen) => paintSign(pen, item, dots, isNamed)), roughness: 0.65 });
  const board = new Mesh(new BoxGeometry(width, height, 0.035), [wood, wood, wood, wood, face, wood]);
  board.position.y = height / 2 + 0.09;
  board.castShadow = board.receiveShadow = true;
  const leg = new Mesh(new CylinderGeometry(0.016, 0.018, 0.34, 10), wood);
  leg.position.set(0, 0.03, -0.03);
  return { post: new Group().add(board, leg), height: height + 0.09 };
}
