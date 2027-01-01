import { Group, Mesh, MeshPhysicalMaterial, SphereGeometry } from 'three';
import { drawnTexture } from './materials';
import { mix } from './maths';

const LENGTH = 0.62;
const GIRTH = 0.4;
/** It is on its way this long before it hits the table. */
export const COMES_IN = 0.75;

/** Red leather with stitched seams and white laces, as an Australian football has. */
function paintLeather() {
  return drawnTexture(1024, 512, (pen) => {
    pen.fillStyle = '#b3201c';
    pen.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 26000; i++) {
      pen.fillStyle = Math.random() < 0.5 ? 'rgba(60,0,0,.16)' : 'rgba(255,140,120,.1)';
      pen.beginPath();
      pen.arc(Math.random() * 1024, Math.random() * 512, 1 + Math.random() * 1.6, 0, 7);
      pen.fill();
    }
    for (const seam of [0, 256, 512, 768]) {
      pen.fillStyle = 'rgba(40,0,0,.75)';
      pen.fillRect(seam + 126, 0, 4, 512);
      pen.fillStyle = 'rgba(255,225,215,.55)';
      for (let y = 6; y < 512; y += 13) for (const side of [118, 136]) pen.fillRect(seam + side, y, 2.5, 7);
    }
    pen.fillStyle = '#f7f2e6';
    pen.fillRect(378, 196, 7, 120);
    pen.fillRect(387, 196, 7, 120);
    for (let y = 200; y < 316; y += 17) pen.fillRect(362, y, 48, 8);
  });
}

/** The reason the table is bumped: somebody is kicking a footy inside. */
export function makeFooty(kicks: readonly { at: number; side: number }[], front: number, height: number) {
  const shape = new SphereGeometry(1, 48, 32);
  const spots = shape.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    // Pulled in towards each end, which gives the points of a footy and not an egg.
    const pinch = 1 - 0.2 * Math.abs(spots.getY(i)) ** 1.6;
    spots.setXYZ(i, spots.getX(i) * GIRTH * pinch, spots.getY(i) * LENGTH, spots.getZ(i) * GIRTH * pinch);
  }
  shape.computeVertexNormals();
  const map = paintLeather();
  const ball = new Mesh(shape, new MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 }));
  ball.castShadow = true;
  const model = new Group().add(ball);

  return {
    model,
    /** In fast past the camera, a thud into the front of the table, then a tumble away along the floor. */
    move(time: number) {
      const kick = kicks.findLast(({ at }) => time > at - COMES_IN);
      model.visible = kick !== undefined;
      if (!kick) return;
      const since = time - kick.at;
      const edge = front + GIRTH;
      if (since < 0) {
        const away = -since / COMES_IN;
        model.position.set(kick.side * (1.1 + away * 1.6), height - 1.1 * away + 1.1 * Math.sin(away * Math.PI), edge + away * 7);
      } else {
        const bounce = Math.abs(Math.cos(Math.min(since * 2.6, 9))) * height * Math.exp(-since * 1.1);
        model.position.set(kick.side * (1.1 + since * 1.5), GIRTH + mix(bounce, 0, Math.min(1, since / 3)), edge + since * 1.3);
      }
      ball.rotation.set(since * 11, kick.side * 0.5, 0.9 + since * (since < 0 ? 1 : 3) * kick.side);
    },
  };
}
