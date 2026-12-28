import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import { boldFont, drawnTexture, INK } from './materials';

const DEEP = 6.8;

/** A chequered line painted across the lawn, and a banner between two posts over it. */
export function makeFinish(): Group {
  const chequers = drawnTexture(64, 1024, (pen) => {
    for (let square = 0; square < 64; square++) {
      pen.fillStyle = (square + Math.floor(square / 2)) % 2 ? 'rgba(20,24,20,.82)' : 'rgba(255,255,255,.88)';
      pen.fillRect((square % 2) * 32, Math.floor(square / 2) * 32, 32, 32);
    }
  });
  const line = new Mesh(new PlaneGeometry(0.34, DEEP), new MeshBasicMaterial({ map: chequers, transparent: true, toneMapped: false, depthWrite: false }));
  line.renderOrder = -2;
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.002;
  const words = drawnTexture(1024, 128, (pen) => {
    pen.fillStyle = '#d8322a';
    pen.fillRect(0, 0, 1024, 128);
    pen.fillStyle = '#fff';
    pen.fillRect(0, 8, 1024, 5);
    pen.fillRect(0, 115, 1024, 5);
    pen.font = boldFont(84);
    pen.fillText('FINISH', 260, 69);
    pen.fillText('FINISH', 764, 69);
    pen.fillStyle = INK;
  });
  const banner = new Mesh(new PlaneGeometry(DEEP * 0.98, 0.5), new MeshBasicMaterial({ map: words, side: 2, toneMapped: false }));
  banner.rotation.y = -Math.PI / 2 + 0.5;
  banner.position.y = 2.1;
  const wood = new MeshStandardMaterial({ color: '#e9e4d8', roughness: 0.6 });
  const finish = new Group().add(line, banner);
  for (const side of [-1, 1]) {
    const post = new Mesh(new CylinderGeometry(0.035, 0.035, 2.4, 14), wood);
    post.position.set(side * -Math.cos(Math.PI / 2 - 0.5) * DEEP * 0.49, 1.2, side * Math.sin(Math.PI / 2 - 0.5) * DEEP * 0.49);
    post.castShadow = true;
    finish.add(post);
  }
  return finish;
}
