import * as THREE from 'three';

/**
 * Computes a uniform scale + offset so the object stands at `targetHeight`
 * with its feet on y = 0 and its footprint centred on the origin.
 */
export function computeGroundFit(object: THREE.Object3D, targetHeight: number) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object, true);
  const size = box.getSize(new THREE.Vector3());
  const scale = size.y > 1e-6 ? targetHeight / size.y : 1;
  const center = box.getCenter(new THREE.Vector3());
  return {
    scale,
    offset: new THREE.Vector3(-center.x * scale, -box.min.y * scale, -center.z * scale),
  };
}
