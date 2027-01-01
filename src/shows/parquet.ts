import { Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { texture } from './materials';

/** The polished floor of the hall. */
export function makeParquet(): Mesh<PlaneGeometry, MeshStandardMaterial> {
  const floor = new Mesh(new PlaneGeometry(60, 40), new MeshStandardMaterial({ map: texture('floor', [12, 8]), color: '#8a6f5c', roughness: 0.3 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  return floor;
}
