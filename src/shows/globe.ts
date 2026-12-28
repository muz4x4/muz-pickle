import {
  AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Sprite,
  SpriteMaterial, Vector2, Vector3, type Scene, type Texture,
} from 'three';
import { makeBase, makePine, makeSign, makeSnowCap } from './globeParts';
import { clearGlass, softSpot, texture, texturesReady } from './materials';
import { between, ease, mix, progress, shuffled } from './maths';
import { addLamp, openStage } from './scene';
import type { MakeShow } from './show';
import { groundAt, makeSnowField, type Mound } from './snowField';
import { makeSnowfall } from './snowfall';
import { loadSounds, playSound } from './sound';

const MIDDLE = 1.32;
const SHAKEN_UNTIL = 2.4;
const SECONDS = 12.5;
/** Above this many items, the signs are too small for words. */
const MOST_NAMED = 8;
const PINES = [[-0.5, -0.66, 0.82], [0.52, -0.64, 0.78], [0.04, -0.8, 0.9], [-0.24, -0.76, 0.66], [0.3, -0.76, 0.7], [-0.72, -0.38, 0.5], [0.74, -0.34, 0.46]] as const;

/** Fairy lights, far out of focus. */
function addFairyLights(scene: Scene, spot: Texture): void {
  for (let i = 0; i < 26; i++) {
    const colour = ['#ffb95e', '#ff7a4d', '#ffd98a', '#8fd0ff'][i % 4] ?? '#ffb95e';
    const light = new Sprite(new SpriteMaterial({ map: spot, color: colour, transparent: true, opacity: between(0.12, 0.4), blending: AdditiveBlending, depthWrite: false }));
    light.position.set(between(-5, 5), between(0.5, 5), between(-6, -4.5));
    light.scale.setScalar(between(0.25, 0.6));
    scene.add(light);
  }
}

/** Where each sign stands: in rows, with a short row at the front, and as big as will fit. */
function layOut(count: number) {
  const isNamed = count <= MOST_NAMED;
  const columns = count <= 3 ? count : Math.ceil(Math.sqrt(count * (isNamed ? 1.1 : 1.7)));
  const rows = Math.ceil(count / columns);
  const width = Math.min(0.62, 1.42 / columns - 0.05, rows > 1 ? 0.9 / rows + 0.12 : 1);
  const spots = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const across = Math.min(columns, count - row * columns);
    const z = rows === 1 ? 0.15 : mix(-0.42, 0.56, row / (rows - 1));
    const x = ((index % columns) - (across - 1) / 2) * (width + 0.05);
    return { x, z, y: groundAt(x, z) + (rows - 1 - row) * 0.06 };
  });
  return { isNamed, width, spots };
}

/** The snow globe. Shake it, and when the snow settles it has buried every sign but one. */
export const makeGlobe: MakeShow = async (items, chosen) => {
  const stage = await openStage({ light: 'room', exposure: 0.95, behind: 0.16, blur: 0.3, turn: 2.2, view: [2.35, 2.75] });
  const { scene } = stage;
  scene.environmentIntensity = 0.55;
  addLamp(scene, '#ffeed8', 2.1, [-2.6, 5, 3.6], 2);
  const spot = softSpot(64, 0.75, 0.55);
  addFairyLights(scene, spot);
  const table = new Mesh(
    new PlaneGeometry(14, 9),
    new MeshStandardMaterial({ map: texture('dark', [4, 2.6]), normalMap: texture('dark-n', [4, 2.6], { isColour: false }), roughness: 0.42 }),
  );
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);

  const globe = new Group().add(makeBase());
  const inside = new Group();
  inside.position.y = MIDDLE;
  globe.add(inside);
  scene.add(globe);

  const wood = new MeshStandardMaterial({ map: texture('table'), normalMap: texture('table-n', [1, 1], { isColour: false }), roughness: 0.5 });
  const snow = new MeshPhysicalMaterial({
    color: '#f1f5fb', roughness: 0.88, sheen: 0.5, sheenColor: new Color('#bcd4ff'), sheenRoughness: 0.5,
    normalMap: texture('table-n', [9, 9], { isColour: false }), normalScale: new Vector2(0.25, 0.25),
  });
  for (const [x, z, tall] of PINES) {
    const pine = makePine(tall);
    pine.position.set(x, groundAt(x, z) - 0.05, z);
    inside.add(pine);
  }

  const { isNamed, width, spots } = layOut(items.length);
  const buryOrder = shuffled(items.map((_, index) => index).filter((index) => index !== chosen));
  const mounds: Mound[] = [];
  const signs = items.map((item, index) => {
    const { x, y, z } = spots[index] ?? { x: 0, y: 0, z: 0 };
    const { post, height } = makeSign(item, width, isNamed, wood);
    post.position.set(x, y, z);
    post.rotation.set(between(-0.05, 0.02), between(-0.09, 0.09), between(-0.05, 0.05));
    const cap = makeSnowCap(snow, width);
    cap.position.y = height + 0.008;
    post.add(cap);
    inside.add(post);
    if (index === chosen) return { post, cap, height };
    const mound: Mound = { x, z: z + 0.02, width: width * 0.72, top: y + height + 0.07, up: 0 };
    mounds.push(mound);
    return { post, cap, height, mound, begins: 4.2 + (buryOrder.indexOf(index) / Math.max(1, items.length - 1)) * 3.4 };
  });
  const winner = signs[chosen];
  if (!winner) throw new Error('The chosen item is not in the show');

  const field = makeSnowField(snow, mounds);
  const snowfall = makeSnowfall();
  const cloud = new Mesh(new SphereGeometry(0.95, 48, 32), new MeshBasicMaterial({ color: '#c3cfdd', transparent: true, depthWrite: false, opacity: 0 }));
  cloud.renderOrder = 2;
  const shell = new Mesh(new SphereGeometry(1, 96, 64), clearGlass({ roughness: 0.09, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5 }));
  shell.renderOrder = 3;
  inside.add(field.mesh, snowfall.group, cloud, shell);

  await Promise.all([loadSounds(['wind', 'knock', 'clink1', 'applause']), texturesReady()]);
  const goal = new Vector3();
  let knocks = 0;
  let hasBlown = false;
  let hasCheered = false;

  function shake(time: number): number {
    const strength = progress(time, 0.15, 0.5) * (1 - progress(time, SHAKEN_UNTIL - 0.4, SHAKEN_UNTIL));
    const swing = time * 15;
    globe.position.set(Math.sin(swing) * 0.2 * strength, Math.abs(Math.sin(swing / 2)) * 0.22 * strength, Math.cos(swing * 0.8) * 0.05 * strength);
    globe.rotation.set(Math.sin(swing * 0.7) * 0.08 * strength, 0, -Math.sin(swing + 0.4) * 0.2 * strength);
    const swings = Math.floor(swing / Math.PI);
    if (strength > 0.3 && swings > knocks) {
      knocks = swings;
      void playSound(swings % 3 ? 'knock' : 'clink1', { loudness: 0.5 * strength, rate: between(0.75, 1) });
    }
    if (!hasBlown && time > 0.2) {
      hasBlown = true;
      void playSound('wind', { loudness: 0.8, lasting: 8 });
    }
    return strength;
  }

  function bury(time: number): void {
    const settled = Math.max(0.001, ease(progress(time, 2, 4.8)));
    let isRising = false;
    for (const { post, cap, mound, begins = 0 } of signs) {
      cap.scale.setScalar(settled);
      if (!mound) continue;
      const up = ease(progress(time, begins, begins + 1.8));
      isRising ||= up !== mound.up;
      mound.up = up;
      post.visible = up < 1;
    }
    if (isRising) field.rise();
  }

  return {
    seconds: SECONDS,
    draw(time, step, space) {
      const storm = shake(time);
      // Two small steps are steadier than one big one on a slow device.
      for (let i = 0; i < 2; i++) snowfall.move(Math.min(step, 0.05) / 2, storm, time);
      cloud.material.opacity = 0.5 * progress(time, 0.4, 1.4) * (1 - ease(progress(time, 2.6, 4.6)));
      bury(time);
      const near = ease(progress(time, 9.6, 11.6));
      if (near > 0 && !hasCheered) {
        hasCheered = true;
        void playSound('applause', { loudness: 0.7 });
      }
      winner.post.getWorldPosition(goal);
      goal.y += winner.height / 2;
      const far = mix(1.12, 0.4, near);
      stage.render(
        space,
        [Math.sin(time * 0.35) * 0.12 * (1 - near) * far, mix(0.2, 0.12, near) * far, far],
        [goal.x * near, mix(1.13, goal.y, near), goal.z * near * 0.3],
      );
    },
    close: stage.close,
  };
};
