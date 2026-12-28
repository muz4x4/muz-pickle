import {
  AdditiveBlending, CanvasTexture, DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter,
  MeshPhysicalMaterial, RepeatWrapping, RGBAFormat, SRGBColorSpace, TextureLoader, type MeshPhysicalMaterialParameters, type Texture,
} from 'three';

const FOLDER = `${import.meta.env.BASE_URL}textures/`;
export const INK = '#14211b';

const loader = new TextureLoader();
const loading = new Set<Promise<unknown>>();
/** Settles when every texture asked for has arrived, so that nothing is shown half painted. */
export const texturesReady = () => Promise.all(loading);

export function texture(name: string, repeat: readonly [number, number] = [1, 1], { isColour = true } = {}): Texture {
  let finish: (value?: unknown) => void = () => undefined;
  const ready: Promise<unknown> = new Promise((resolve) => (finish = resolve)).then(() => loading.delete(ready));
  loading.add(ready);
  const map = loader.load(`${FOLDER}${name}.jpg`, finish, undefined, finish);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(...repeat);
  map.anisotropy = 8;
  if (isColour) map.colorSpace = SRGBColorSpace;
  return map;
}

/** A photo from the public folder, once it has loaded. */
export async function picture(path: string): Promise<Texture> {
  const map = await loader.loadAsync(`${import.meta.env.BASE_URL}${path}`);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/**
 * The light of a real room, from a photo that keeps how bright each lamp was.
 * The file is 512 by 256 dots, each of red, green, blue and a shared scale.
 */
export async function roomLight(name: string): Promise<DataTexture> {
  const WIDTH = 512;
  const HEIGHT = 256;
  const BRIGHTEST = 500;
  const response = await fetch(`${FOLDER}${name}.bin`);
  if (!response.ok) throw new Error(`The light of the ${name} could not be loaded`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const half = new Uint16Array(WIDTH * HEIGHT * 4);
  const one = DataUtils.toHalfFloat(1);
  for (let dot = 0; dot < WIDTH * HEIGHT; dot++) {
    const from = dot * 4;
    const to = ((HEIGHT - 1 - Math.floor(dot / WIDTH)) * WIDTH + (dot % WIDTH)) * 4;
    const scale = 2 ** ((bytes[from + 3] ?? 0) - 136);
    for (let part = 0; part < 3; part++) half[to + part] = DataUtils.toHalfFloat(Math.min((bytes[from + part] ?? 0) * scale, BRIGHTEST));
    half[to + 3] = one;
  }
  const map = new DataTexture(half, WIDTH, HEIGHT, RGBAFormat, HalfFloatType);
  map.mapping = EquirectangularReflectionMapping;
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** Draws on a small canvas and gives it back as a picture to stick on something. */
export function drawnTexture(width: number, height: number, draw: (pen: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('This browser can’t draw');
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  draw(pen);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** A soft white spot that fades to nothing at its edge. */
export function softSpot(size: number, middle: number, edge: number): CanvasTexture {
  return drawnTexture(size, size, (pen) => {
    const half = size / 2;
    const fade = pen.createRadialGradient(half, half, 0, half, half, half - 1);
    fade.addColorStop(0, `rgba(255,255,255,${middle})`);
    fade.addColorStop(0.8, `rgba(255,255,255,${edge})`);
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, size, size);
  });
}

export const boldFont = (size: number) => `800 ${size}px ui-rounded, system-ui, sans-serif`;

/** Clear glass: only what shines off it is drawn, over whatever is behind. */
export const clearGlass = (options: MeshPhysicalMaterialParameters) =>
  new MeshPhysicalMaterial({ color: 0, roughness: 0.02, metalness: 0, ior: 1.6, transparent: true, blending: AdditiveBlending, depthWrite: false, ...options });
