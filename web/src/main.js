// WithSurvival — Le Grand Gel. Bootstrap, lights, loop.
import * as THREE from 'three';
import { makeSky } from './models.js';
import { AudioBus } from './audio.js';
import { FX } from './fx.js';
import { Input } from './input.js';
import { HUD } from './hud.js';
import { frameCamera } from './camera.js';
import { Game, PAD_ORDER, clearSave } from './game.js';

const params = new URLSearchParams(location.search);
const quality = params.get('q') || 'high';
const fresh = params.has('fresh');

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: quality !== 'low',
  powerPreference: 'high-performance',
  alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.75 : quality === 'medium' ? 1.25 : 1));
renderer.shadowMap.enabled = quality !== 'low';
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd5e4f4);
scene.fog = new THREE.Fog(0xd5e4f4, 28, 62);

const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 180);
scene.add(makeSky());

const hemi = new THREE.HemisphereLight(0xd5e4ff, 0x8ea4bf, 0.92);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0dc, 1.55);
sun.castShadow = renderer.shadowMap.enabled;
sun.shadow.mapSize.set(1024, 1024);
const sc = sun.shadow.camera;
sc.left = -18;
sc.right = 18;
sc.top = 18;
sc.bottom = -18;
sc.near = 2;
sc.far = 48;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0x9eb6e8, 0.55);
rim.position.set(8, 6, -10);
scene.add(rim);

const audio = new AudioBus();
const fx = new FX(scene);
const game = new Game({ scene, audio, fx, quality, fresh });
game.camera = camera;

const input = new Input(document.getElementById('touch'), document.getElementById('joy'), document.getElementById('joy-knob'));
const hud = new HUD();

const flakes = quality === 'low' ? 220 : quality === 'medium' ? 480 : 800;
const flakeGeo = new THREE.BufferGeometry();
const flakePos = new Float32Array(flakes * 3);
for (let i = 0; i < flakes; i++) {
  flakePos[i * 3] = (Math.random() - 0.5) * 36;
  flakePos[i * 3 + 1] = Math.random() * 18;
  flakePos[i * 3 + 2] = (Math.random() - 0.5) * 36;
}
flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
const snow = new THREE.Points(flakeGeo, new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.09,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
}));
snow.frustumCulled = false;
scene.add(snow);
const flakeBase = flakePos.slice();

const startEl = document.getElementById('start');
const journalEl = document.getElementById('journal');
const menuEl = document.getElementById('menu');
const loading = document.getElementById('loading');

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

function begin() {
  audio.unlock();
  game.start();
  document.body.classList.add('playing');
  startEl.classList.add('gone');
  if (loading) loading.textContent = '';
}

function openJournal() {
  journalEl.classList.add('on');
  hud.journalKey = '';
  hud.renderJournal(game);
}

function closeJournal() {
  journalEl.classList.remove('on');
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(() => startEl.classList.add('ready'));

startEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  begin();
});
document.getElementById('btn-sound').addEventListener('click', () => {
  audio.unlock();
  audio.toggle();
});
document.getElementById('btn-journal').addEventListener('click', () => {
  if (journalEl.classList.contains('on')) closeJournal();
  else openJournal();
});
document.getElementById('journal-close').addEventListener('click', closeJournal);
document.getElementById('banner').addEventListener('click', openJournal);
document.getElementById('btn-menu').addEventListener('click', () => {
  const paused = game.togglePause();
  menuEl.classList.toggle('on', paused);
});
document.getElementById('menu-resume').addEventListener('click', () => {
  if (game.paused) game.togglePause();
  menuEl.classList.remove('on');
});
document.getElementById('menu-reset').addEventListener('click', () => {
  clearSave();
  location.href = `${location.pathname}?fresh`;
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const paused = game.togglePause();
    menuEl.classList.toggle('on', paused);
  }
});

const clock = new THREE.Clock();
const sunOffset = new THREE.Vector3(-12, 24, 10);
const fogColor = new THREE.Color(0xd5e4f4);
const blizzardFog = new THREE.Color(0xc3ceda);

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  const w = window.innerWidth;
  const h = window.innerHeight;
  frameCamera(camera, game, w / Math.max(1, h), dt);
  game.update(dt, game.paused ? { x: 0, z: 0 } : input.read());

  sun.position.set(game.player.x, 0, game.player.z).add(sunOffset);
  sun.target.position.set(game.player.x, 0, game.player.z);
  const b = game.blizzard;
  scene.fog.near = 28 - b * 12;
  scene.fog.far = 62 - b * 22;
  scene.fog.color.copy(fogColor).lerp(blizzardFog, b);
  sun.intensity = 1.55 - b * 0.45;

  const pos = snow.geometry.attributes.position;
  const speed = (1.4 + b * 4.2) * dt;
  for (let i = 0; i < flakes; i++) {
    let y = pos.getY(i) - speed * (0.7 + (i % 5) * 0.15);
    if (y < 0) y = 16;
    const drift = Math.sin(now * 0.001 + i) * 0.35;
    pos.setXYZ(i, game.player.x + flakeBase[i * 3] + drift, y, game.player.z + flakeBase[i * 3 + 2]);
  }
  pos.needsUpdate = true;
  snow.position.x = 0;
  snow.position.z = 0;

  hud.sync(game, camera, w, h);
  if (journalEl.classList.contains('on')) hud.renderJournal(game);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

window.__ws = { game, input, start: begin, PAD_ORDER, THREE };

if (params.has('autostart')) begin();
