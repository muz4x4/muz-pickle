import {
  ACESFilmicToneMapping, DirectionalLight, InstancedMesh, Material, MathUtils, Mesh, PCFSoftShadowMap, PerspectiveCamera, Scene, Texture, WebGLRenderer,
} from 'three';
import { roomLight } from './materials';
import type { Space } from './show';

type Point = readonly [x: number, y: number, z: number];

interface SceneOptions {
  /** Which room's light, how bright it is overall, how strongly the room shows behind, how blurred, and which way it faces. */
  light: string;
  exposure: number;
  behind: number;
  blur: number;
  turn: number;
  /** The width and height that must stay in the picture. */
  view: readonly [number, number];
}

export interface Stage {
  scene: Scene;
  /** Looks at one point from another direction. The camera backs off until `view` fits in the free part of the screen. */
  render(space: Space, from: Point, at: Point): void;
  close(): void;
}

const LENS = MathUtils.degToRad(30);

/** Browsers allow few of these at once, so one renderer, and its canvas, serves every show. */
let renderer: WebGLRenderer | undefined;
function sharedRenderer(): WebGLRenderer {
  if (!renderer) {
    renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    renderer.toneMapping = ACESFilmicToneMapping;
  }
  return renderer;
}
export const stageCanvas = () => sharedRenderer().domElement;

export async function openStage({ light, exposure, behind, blur, turn, view }: SceneOptions): Promise<Stage> {
  const drawing = sharedRenderer();
  const room = await roomLight(light);
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  scene.environment = scene.background = room;
  scene.backgroundIntensity = behind;
  scene.backgroundBlurriness = blur;
  scene.environmentRotation.y = scene.backgroundRotation.y = turn;
  let size = '';

  return {
    scene,
    render({ width, height, left, right, top, bottom }, from, at) {
      if (size !== `${width} ${height}`) {
        size = `${width} ${height}`;
        drawing.setPixelRatio(Math.min(2, devicePixelRatio));
        drawing.setSize(width, height, false);
      }
      const freeWidth = width - left - right;
      const freeHeight = height - top - bottom;
      const tall = Math.max(view[1], (view[0] * freeHeight) / freeWidth);
      const distance = tall / 2 / Math.tan(LENS / 2);
      camera.aspect = width / height;
      camera.fov = MathUtils.radToDeg(2 * Math.atan((Math.tan(LENS / 2) * height) / freeHeight));
      camera.setViewOffset(width, height, (right - left) / 2, (bottom - top) / 2, width, height);
      camera.position.set(at[0] + from[0] * distance, at[1] + from[1] * distance, at[2] + from[2] * distance);
      camera.lookAt(...at);
      drawing.toneMappingExposure = exposure;
      drawing.render(scene, camera);
    },
    close() {
      scene.traverse((thing) => {
        if (thing instanceof DirectionalLight || thing instanceof InstancedMesh) thing.dispose(); // a lamp's shadow is a big picture
        if (!(thing instanceof Mesh)) return;
        thing.geometry.dispose();
        [thing.material].flat().forEach(dispose);
      });
      room.dispose();
    },
  };
}

function dispose(material: Material): void {
  Object.values(material).forEach((value) => value instanceof Texture && value.dispose());
  material.dispose();
}

/** The main lamp, which casts the shadows over an area `reach` wide each way. */
export function addLamp(scene: Scene, colour: string, strength: number, from: Point, reach: number): DirectionalLight {
  const lamp = new DirectionalLight(colour, strength);
  lamp.position.set(...from);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.radius = 4;
  lamp.shadow.normalBias = 0.02;
  Object.assign(lamp.shadow.camera, { left: -reach, right: reach, top: reach + 2, bottom: -reach, far: 40 });
  scene.add(lamp, lamp.target);
  return lamp;
}
