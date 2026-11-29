// Isometric follow camera. Screen-up is world forward.
import * as THREE from 'three';

const desired = new THREE.Vector3();
const look = new THREE.Vector3();
const fwd = new THREE.Vector3();

export function frameCamera(camera, game, aspect, dt) {
  const portrait = aspect < 0.92;
  const zoom = 1 + Math.min(4, game.chapter - 1) * 0.055 + (game.endless ? 0.1 : 0);
  const dist = (portrait ? 19.5 : 16.5) * zoom;
  const height = (portrait ? 21.5 : 15.2) * zoom;
  const px = Number.isFinite(game.player.x) ? game.player.x : 0;
  const pz = Number.isFinite(game.player.z) ? game.player.z : 0;
  const pvx = Number.isFinite(game.player.vx) ? game.player.vx : 0;
  const tx = px + pvx * 0.12;
  const tz = pz - 1.2;
  desired.set(tx + dist * 0.22, height, tz + dist);
  const lerp = 1 - Math.exp(-4.2 * Math.max(0, dt));
  if (!camera.userData.ready) {
    camera.position.copy(desired);
    camera.userData.ready = true;
  } else if (lerp > 0) {
    camera.position.lerp(desired, lerp);
  }
  look.set(tx, 1.05, tz);
  camera.lookAt(look);
  const fov = portrait ? 46 : 34;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  if (game.shake > 0.001) {
    camera.position.x += (Math.random() - 0.5) * game.shake;
    camera.position.y += (Math.random() - 0.5) * game.shake * 0.5;
    game.shake *= Math.exp(-3.2 * dt);
  } else {
    game.shake = 0;
  }
  camera.getWorldDirection(fwd);
  let fx = fwd.x;
  let fz = fwd.z;
  const fl = Math.hypot(fx, fz) || 1;
  fx /= fl;
  fz /= fl;
  if (!Number.isFinite(fx) || !Number.isFinite(fz)) {
    fx = 0;
    fz = -1;
  }
  game.setCameraBasis({ x: -fz, z: fx }, { x: fx, z: fz });
}
