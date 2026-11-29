// Procedural meshes for Le Grand Gel. Shared geometries, no external assets.
import * as THREE from 'three';

const geos = new Map();
const mats = new Map();

function g(key, build) {
  let geo = geos.get(key);
  if (!geo) {
    geo = build();
    geos.set(key, geo);
  }
  return geo;
}

export function mat(color, rough = 0.78, metal = 0, emissive = 0x000000, emissiveIntensity = 0) {
  const key = `${color}|${rough}|${metal}|${emissive}|${emissiveIntensity}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: rough,
      metalness: metal,
      emissive: new THREE.Color(emissive),
      emissiveIntensity,
    });
    mats.set(key, m);
  }
  return m;
}

export function basic(color, opacity = 1) {
  const key = `b|${color}|${opacity}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity >= 1,
      side: THREE.DoubleSide,
    });
    mats.set(key, m);
  }
  return m;
}

function box(w, h, d) {
  return g(`box${w}x${h}x${d}`, () => new THREE.BoxGeometry(w, h, d));
}
function cyl(rt, rb, h, n = 8) {
  return g(`cyl${rt}x${rb}x${h}x${n}`, () => new THREE.CylinderGeometry(rt, rb, h, n));
}
function sph(r, w = 12, h = 10) {
  return g(`sph${r}x${w}x${h}`, () => new THREE.SphereGeometry(r, w, h));
}

function mesh(geo, material, x, y, z, parent) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function makeSky() {
  const geo = new THREE.SphereGeometry(96, 22, 16);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(0x5c7eb4);
  const mid = new THREE.Color(0xf3cbb3);
  const low = new THREE.Color(0xd7e6f6);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 96;
    if (y > 0.02) c.copy(mid).lerp(top, Math.min(1, y * 1.35));
    else c.copy(low).lerp(mid, Math.max(0, (y + 0.35) / 0.37));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
  }));
}

export function makeGroundTexture() {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eef3f8';
  ctx.fillRect(0, 0, S, S);
  const img = ctx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const n = Math.sin(x * 0.07) * Math.cos(y * 0.05) + Math.sin((x + y) * 0.02);
      const speckle = ((x * 13 + y * 47) % 17) / 17;
      const shade = n * 7 + (speckle - 0.5) * 10;
      d[i] = 232 + shade;
      d[i + 1] = 238 + shade;
      d[i + 2] = 246 + shade * 0.6;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const worldTo = (x, z) => [(x + 40) / 80 * S, (z + 40) / 80 * S];
  const strokePath = (pts, width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
      const [u, v] = worldTo(p[0], p[1]);
      if (i === 0) ctx.moveTo(u, v);
      else ctx.lineTo(u, v);
    });
    ctx.stroke();
  };
  strokePath([[0, 14], [0, 3], [0.4, -1], [0, -8], [1, -12]], 78, '#d7c09a');
  strokePath([[0, 1.2], [4, 0.6], [9, -1.2], [14, -2.4], [16, -5]], 54, '#d2b48c');
  strokePath([[0, 14], [0, 3], [0, -8]], 26, '#e4d2ae');

  ctx.fillStyle = 'rgba(180, 210, 230, 0.45)';
  const ice = [[14, -9, 70], [-12, 6, 40], [8, 8, 34], [-6, -10, 50]];
  for (const [x, z, r] of ice) {
    const [u, v] = worldTo(x, z);
    ctx.beginPath();
    ctx.ellipse(u, v, r, r * 0.72, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeGround() {
  const geo = new THREE.PlaneGeometry(80, 80);
  geo.rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({
    map: makeGroundTexture(),
    roughness: 0.96,
    metalness: 0,
  });
  const meshGround = new THREE.Mesh(geo, material);
  meshGround.receiveShadow = true;
  meshGround.name = 'ground';
  return meshGround;
}

export function makeDrift(sx, sy, sz) {
  const m = new THREE.Mesh(sph(1, 14, 10), mat(0xf7fbff, 0.92));
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function makePine(snowy = true) {
  const root = new THREE.Group();
  const trunk = mesh(cyl(0.16, 0.24, 1.15, 6), mat(0x6b442c, 0.86), 0, 0.58, 0, root);
  trunk.name = 'trunk';
  const foliage = new THREE.Group();
  foliage.name = 'foliage';
  const greens = [0x1f6b45, 0x258255, 0x17623c];
  const heights = [1.15, 1.7, 2.2];
  const radii = [0.95, 0.72, 0.46];
  for (let i = 0; i < 3; i++) {
    mesh(cyl(0.02, radii[i], 0.85, 8), mat(greens[i], 0.82), 0, heights[i], 0, foliage);
    if (snowy) {
      mesh(cyl(0.02, radii[i] * 0.55, 0.22, 8), mat(0xf4f8fc, 0.7), 0, heights[i] + 0.28, 0, foliage);
    }
  }
  root.add(foliage);
  root.userData.foliage = foliage;
  return root;
}

export function makeStump() {
  const root = new THREE.Group();
  mesh(cyl(0.22, 0.28, 0.22, 7), mat(0x7a5134, 0.9), 0, 0.1, 0, root);
  mesh(cyl(0.16, 0.16, 0.05, 7), mat(0xe6c48a, 0.72), 0, 0.22, 0, root);
  return root;
}

export function makePlayer() {
  const root = new THREE.Group();
  const coat = mat(0x2b738c, 0.7);
  const coatDark = mat(0x1c556c, 0.74);
  const fur = mat(0xf4f0e6, 0.9);
  const skin = mat(0xf0c3a0, 0.62);
  const scarfM = mat(0xd24a3c, 0.58);
  const dark = mat(0x2a3038, 0.7);
  const wood = mat(0x8d5a32, 0.78);
  const steel = mat(0xd5dde4, 0.32, 0.72);

  const legL = mesh(box(0.2, 0.4, 0.24), dark, -0.15, 0.38, 0, root);
  const legR = mesh(box(0.2, 0.4, 0.24), dark, 0.15, 0.38, 0, root);
  mesh(box(0.22, 0.14, 0.32), mat(0x4a3428, 0.66), -0.15, 0.1, 0.03, root);
  mesh(box(0.22, 0.14, 0.32), mat(0x4a3428, 0.66), 0.15, 0.1, 0.03, root);

  const body = mesh(box(0.74, 0.7, 0.44), coat, 0, 0.96, 0, root);
  mesh(box(0.8, 0.16, 0.5), fur, 0, 1.28, 0, root);
  mesh(box(0.5, 0.12, 0.18), scarfM, 0, 1.3, 0.18, root);
  const tail = mesh(box(0.12, 0.36, 0.1), scarfM, 0.18, 1.1, 0.24, root);

  mesh(sph(0.22, 14, 12), skin, 0, 1.52, 0.02, root);
  const hood = new THREE.Mesh(g('hood', () => new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)), coatDark);
  hood.position.y = 1.6;
  hood.castShadow = true;
  root.add(hood);
  const eye = sph(0.035, 8, 8);
  mesh(eye, mat(0x1a1e24, 0.4), -0.08, 1.54, 0.18, root);
  mesh(eye, mat(0x1a1e24, 0.4), 0.08, 1.54, 0.18, root);

  const armL = mesh(box(0.16, 0.42, 0.18), coat, -0.46, 0.98, 0.04, root);
  const armR = mesh(box(0.16, 0.42, 0.18), coat, 0.46, 0.98, 0.04, root);

  const axe = new THREE.Group();
  mesh(cyl(0.035, 0.045, 0.72, 6), wood, 0, 0, 0, axe).rotation.z = 0.15;
  mesh(box(0.3, 0.18, 0.05), steel, 0.02, 0.34, 0, axe);
  axe.position.set(0.52, 0.92, 0.12);
  root.add(axe);

  const bow = new THREE.Group();
  const limb = mesh(box(0.06, 0.7, 0.06), wood, 0, 0, 0, bow);
  limb.scale.z = 0.6;
  mesh(box(0.02, 0.64, 0.02), mat(0xeee6d8, 0.5), 0, 0, 0.08, bow);
  bow.position.set(-0.1, 1.15, -0.28);
  bow.visible = false;
  root.add(bow);

  const stack = new THREE.Group();
  stack.position.set(0, 1.05, -0.32);
  root.add(stack);

  const ring = new THREE.Mesh(g('ring', () => new THREE.RingGeometry(0.42, 0.52, 20)), basic(0x7ef0ff, 0.85));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  root.add(ring);

  const blob = new THREE.Mesh(g('blob', () => new THREE.CircleGeometry(0.46, 16)), basic(0x1c3348, 0.28));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  root.add(blob);

  root.userData = { axe, bow, stack, tail, legL, legR, armL, armR, body };
  return root;
}

export function makeSurvivor(i) {
  const root = new THREE.Group();
  const coats = [0x3c86c8, 0x2f6eae, 0x4a98d4, 0x3478b0, 0x5aa4d8];
  const coat = mat(coats[i % coats.length], 0.7);
  const skin = mat(0xf0c3a0, 0.62);
  const dark = mat(0x243038, 0.75);
  mesh(box(0.16, 0.32, 0.18), dark, -0.1, 0.28, 0, root);
  mesh(box(0.16, 0.32, 0.18), dark, 0.1, 0.28, 0, root);
  mesh(box(0.52, 0.58, 0.34), coat, 0, 0.74, 0, root);
  mesh(box(0.56, 0.12, 0.38), mat(0xf3efe6, 0.9), 0, 1.02, 0, root);
  mesh(sph(0.16, 12, 10), skin, 0, 1.2, 0, root);
  const hood = new THREE.Mesh(g('hoodS', () => new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), coat);
  hood.position.y = 1.26;
  root.add(hood);
  const arm = mesh(box(0.12, 0.32, 0.14), coat, 0.34, 0.78, 0, root);
  arm.name = 'arm';
  root.userData.arm = arm;
  const blob = new THREE.Mesh(g('blobS', () => new THREE.CircleGeometry(0.32, 12)), basic(0x1c3348, 0.25));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  root.add(blob);
  return root;
}

export function makeWolf() {
  const root = new THREE.Group();
  const fur = mat(0xd5dee8, 0.58);
  const shade = mat(0xc5d0dc, 0.7);
  const spike = mat(0xeef3f8, 0.4, 0.15);
  mesh(box(0.42, 0.34, 0.95), fur, 0, 0.46, 0, root);
  mesh(box(0.26, 0.22, 0.34), fur, 0, 0.62, 0.55, root);
  mesh(box(0.1, 0.08, 0.16), mat(0x2a3038, 0.45), 0, 0.58, 0.72, root);
  mesh(box(0.1, 0.18, 0.07), shade, -0.12, 0.84, 0.46, root);
  mesh(box(0.1, 0.18, 0.07), shade, 0.12, 0.84, 0.46, root);
  const eyeM = mat(0xff4d4d, 0.35, 0, 0xff2233, 0.95);
  mesh(sph(0.045, 8, 8), eyeM, -0.08, 0.66, 0.68, root);
  mesh(sph(0.045, 8, 8), eyeM, 0.08, 0.66, 0.68, root);
  for (let i = 0; i < 5; i++) {
    const s = mesh(cyl(0.015, 0.07, 0.34, 5), spike, -0.16 + (i % 3) * 0.16, 0.72, -0.28 + Math.floor(i / 3) * 0.22, root);
    s.rotation.z = (i % 2 === 0 ? -0.35 : 0.35);
    s.rotation.x = -0.4;
  }
  const tail = mesh(box(0.1, 0.1, 0.36), shade, 0, 0.55, -0.58, root);
  const legs = [];
  for (const [x, z] of [[-0.14, 0.28], [0.14, 0.28], [-0.14, -0.28], [0.14, -0.28]]) {
    legs.push(mesh(box(0.1, 0.32, 0.12), shade, x, 0.16, z, root));
  }
  root.userData = { legs, tail };
  return root;
}

export function makeBear(alpha = false) {
  const root = new THREE.Group();
  const fur = mat(alpha ? 0xe7f4ff : 0xfbfbfb, 0.78);
  const shade = mat(alpha ? 0xb7d4ea : 0xd5dee8, 0.8);
  const scale = alpha ? 1.35 : 1;
  mesh(box(0.7 * scale, 0.55 * scale, 1.15 * scale), fur, 0, 0.55 * scale, 0, root);
  mesh(sph(0.28 * scale, 12, 10), fur, 0, 0.72 * scale, 0.62 * scale, root);
  mesh(sph(0.1 * scale, 8, 8), mat(0x1c1c1c, 0.5), 0, 0.62 * scale, 0.86 * scale, root);
  mesh(sph(0.1 * scale, 8, 8), fur, -0.16 * scale, 0.98 * scale, 0.52 * scale, root);
  mesh(sph(0.1 * scale, 8, 8), fur, 0.16 * scale, 0.98 * scale, 0.52 * scale, root);
  const eyeColor = alpha ? mat(0x9ee7ff, 0.3, 0, 0x7ad7ff, 1) : mat(0x222222, 0.4);
  mesh(sph(0.045 * scale, 6, 6), eyeColor, -0.1 * scale, 0.78 * scale, 0.82 * scale, root);
  mesh(sph(0.045 * scale, 6, 6), eyeColor, 0.1 * scale, 0.78 * scale, 0.82 * scale, root);
  const legs = [];
  for (const [x, z] of [[-0.22, 0.32], [0.22, 0.32], [-0.22, -0.36], [0.22, -0.36]]) {
    legs.push(mesh(box(0.16 * scale, 0.36 * scale, 0.16 * scale), shade, x * scale, 0.18 * scale, z * scale, root));
  }
  if (alpha) {
    const ice = mat(0xc6f3ff, 0.15, 0.1, 0x8fe7ff, 0.9);
    mesh(cyl(0.02, 0.12, 0.55, 5), ice, -0.18, 1.15, 0.15, root).rotation.z = 0.3;
    mesh(cyl(0.02, 0.12, 0.55, 5), ice, 0.18, 1.15, 0.15, root).rotation.z = -0.3;
    mesh(box(0.18, 0.45, 0.9), ice, 0, 0.95, -0.1, root);
  }
  root.userData = { legs };
  return root;
}

export function makeLog() {
  const m = new THREE.Mesh(cyl(0.09, 0.09, 0.34, 6), mat(0xc4844a, 0.8));
  m.rotation.z = Math.PI / 2;
  m.castShadow = true;
  const end = new THREE.Mesh(cyl(0.09, 0.09, 0.02, 6), mat(0xe6c48a, 0.7));
  end.rotation.z = Math.PI / 2;
  end.position.x = 0.16;
  const glog = new THREE.Group();
  glog.add(m, end);
  return glog;
}

export function makeCashBill() {
  const gbill = new THREE.Group();
  const bill = new THREE.Mesh(box(0.28, 0.06, 0.18), mat(0x3dce55, 0.45, 0.05));
  const band = new THREE.Mesh(box(0.1, 0.07, 0.12), mat(0xd9ffe0, 0.4));
  gbill.add(bill, band);
  return gbill;
}

export function makeNugget() {
  const m = new THREE.Mesh(g('nug', () => new THREE.DodecahedronGeometry(0.1, 0)), mat(0xffd24a, 0.28, 0.65, 0xffc14a, 0.18));
  m.castShadow = true;
  return m;
}

export function makeMeat() {
  const m = new THREE.Mesh(box(0.2, 0.1, 0.16), mat(0xe23b3b, 0.48, 0.05));
  m.castShadow = true;
  return m;
}

export function makeBrazier(lit) {
  const root = new THREE.Group();
  mesh(cyl(0.55, 0.7, 0.28, 8), mat(0x5c646e, 0.7, 0.2), 0, 0.16, 0, root);
  mesh(cyl(0.42, 0.48, 0.22, 8), mat(0x3a4148, 0.8), 0, 0.34, 0, root);
  for (let i = 0; i < 4; i++) {
    const log = mesh(cyl(0.06, 0.06, 0.5, 5), mat(0x6a3e28, 0.85), 0, 0.48, 0, root);
    log.rotation.y = (i / 4) * Math.PI;
    log.rotation.z = 0.6;
  }
  const flame = new THREE.Group();
  flame.name = 'flame';
  const f1 = mesh(cyl(0.02, 0.16, 0.45, 6), mat(0xffb03a, 0.4, 0, 0xff8a1e, 0.9), 0, 0.78, 0, flame);
  const f2 = mesh(cyl(0.01, 0.08, 0.28, 6), mat(0xfff1c2, 0.3, 0, 0xffe08a, 1), 0, 0.95, 0, flame);
  f1.material = mat(0xffb03a, 0.4, 0, 0xff8a1e, 0.9).clone();
  f2.material = mat(0xfff1c2, 0.3, 0, 0xffe08a, 1).clone();
  flame.visible = lit;
  root.add(flame);
  root.userData.flame = flame;
  const light = new THREE.PointLight(0xff9944, lit ? 6 : 0, 11, 1.6);
  light.position.y = 0.9;
  root.add(light);
  root.userData.light = light;
  return root;
}

export function makeWall(tier) {
  const root = new THREE.Group();
  if (tier === 1) {
    for (let i = -1; i <= 1; i++) {
      mesh(cyl(0.11, 0.13, 1.15, 6), mat(0x8a5a34, 0.82), i * 0.38, 0.58, 0, root);
    }
    mesh(box(1.35, 0.1, 0.28), mat(0xf4f7fb, 0.9), 0, 1.16, 0, root);
  } else {
    const brick = mesh(box(1.45, 1.05, 0.42), mat(0xa85a4c, 0.78), 0, 0.62, 0, root);
    brick.material = mat(0xa85a4c, 0.78).clone();
    mesh(box(1.5, 0.16, 0.5), mat(0xf2f5f8, 0.85), 0, 1.2, 0, root);
    mesh(box(0.28, 0.28, 0.48), mat(0x8d4a3e, 0.8), -0.45, 1.32, 0, root);
    mesh(box(0.28, 0.28, 0.48), mat(0x8d4a3e, 0.8), 0.45, 1.32, 0, root);
  }
  root.userData.tier = tier;
  return root;
}

export function makeBallista() {
  const root = new THREE.Group();
  mesh(box(0.7, 0.18, 0.7), mat(0x6b4630, 0.8), 0, 0.2, 0, root);
  mesh(cyl(0.08, 0.1, 0.7, 6), mat(0x5a3a28, 0.8), 0, 0.55, 0, root);
  const head = new THREE.Group();
  head.position.y = 0.9;
  mesh(box(0.9, 0.08, 0.12), mat(0x8d5a32, 0.75), 0, 0, 0.1, head);
  mesh(box(0.08, 0.08, 0.55), mat(0x8d5a32, 0.75), -0.4, 0.05, -0.05, head).rotation.y = 0.5;
  mesh(box(0.08, 0.08, 0.55), mat(0x8d5a32, 0.75), 0.4, 0.05, -0.05, head).rotation.y = -0.5;
  const bowl = mesh(sph(0.12, 8, 6), mat(0xff8844, 0.4, 0, 0xff6622, 0.8), 0, 0.12, -0.15, head);
  bowl.scale.y = 0.5;
  root.add(head);
  const light = new THREE.PointLight(0xff7733, 1.2, 5, 2);
  light.position.y = 1;
  root.add(light);
  root.userData = { head, light };
  return root;
}

export function makeBladeTrap() {
  const root = new THREE.Group();
  const base = mesh(cyl(1.35, 1.45, 0.16, 16), mat(0x6a5648, 0.8), 0, 0.08, 0, root);
  base.receiveShadow = true;
  mesh(cyl(0.9, 0.9, 0.06, 16), mat(0xc4553a, 0.6), 0, 0.16, 0, root);
  const axle = mesh(cyl(0.1, 0.1, 1.3, 8), mat(0x8d939a, 0.35, 0.7), 0, 0.7, 0, root);
  const crank = new THREE.Group();
  mesh(box(2.3, 0.1, 0.12), mat(0xd7dbe0, 0.3, 0.75), 0, 1.15, 0, crank);
  mesh(sph(0.14, 8, 8), mat(0xf2c14e, 0.4, 0.4), 1.05, 1.15, 0, crank);
  mesh(sph(0.14, 8, 8), mat(0xf2c14e, 0.4, 0.4), -1.05, 1.15, 0, crank);
  root.add(crank);
  const blades = new THREE.Group();
  blades.position.y = 0.42;
  const steel = mat(0xe8eef2, 0.22, 0.82);
  const edge = mat(0xd8453a, 0.4, 0.3);
  for (let i = 0; i < 4; i++) {
    const yaw = (i / 4) * Math.PI * 2;
    const b = mesh(box(1.35, 0.07, 0.26), steel, Math.cos(yaw) * 0.62, 0, Math.sin(yaw) * 0.62, blades);
    b.rotation.y = yaw;
    b.rotation.z = 0.12;
    const tip = mesh(box(0.18, 0.09, 0.28), edge, Math.cos(yaw) * 1.22, 0.02, Math.sin(yaw) * 1.22, blades);
    tip.rotation.y = yaw;
  }
  root.add(blades);
  root.userData = { crank, blades };
  return root;
}

export function makeRailCart() {
  const root = new THREE.Group();
  const rails = new THREE.Group();
  rails.name = 'rails';
  root.add(rails);
  const cart = new THREE.Group();
  mesh(box(0.7, 0.28, 0.48), mat(0x8a4e32, 0.7), 0, 0.32, 0, cart);
  mesh(box(0.55, 0.16, 0.36), mat(0xffd24a, 0.35, 0.5, 0xffc14a, 0.15), 0, 0.5, 0, cart);
  mesh(cyl(0.1, 0.1, 0.08, 8), mat(0x22262c, 0.5, 0.4), -0.22, 0.12, 0.2, cart).rotation.z = Math.PI / 2;
  mesh(cyl(0.1, 0.1, 0.08, 8), mat(0x22262c, 0.5, 0.4), 0.22, 0.12, 0.2, cart).rotation.z = Math.PI / 2;
  mesh(cyl(0.1, 0.1, 0.08, 8), mat(0x22262c, 0.5, 0.4), -0.22, 0.12, -0.2, cart).rotation.z = Math.PI / 2;
  mesh(cyl(0.1, 0.1, 0.08, 8), mat(0x22262c, 0.5, 0.4), 0.22, 0.12, -0.2, cart).rotation.z = Math.PI / 2;
  root.add(cart);
  root.userData.cart = cart;
  root.userData.rails = rails;
  return root;
}

export function makePad(kind) {
  const root = new THREE.Group();
  const color = kind === 'gold' ? 0xffd24a : kind === 'wood' ? 0xe0a15a : kind === 'meat' ? 0xff5a5a : 0x3ee86a;
  const ring = new THREE.Mesh(g('padRing', () => new THREE.RingGeometry(0.72, 0.98, 28)), basic(color, 0.95));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  const fill = new THREE.Mesh(g('padFill', () => new THREE.CircleGeometry(0.7, 24)), basic(color, 0.28));
  fill.rotation.x = -Math.PI / 2;
  fill.position.y = 0.035;
  root.add(ring, fill);
  const icon = new THREE.Group();
  icon.position.y = 1.15;
  if (kind === 'foot') {
    mesh(box(0.16, 0.06, 0.26), mat(0xf4fff6, 0.5), -0.1, 0, 0.05, icon);
    mesh(box(0.16, 0.06, 0.26), mat(0xf4fff6, 0.5), 0.1, 0, -0.05, icon);
  } else if (kind === 'fire') {
    mesh(cyl(0.02, 0.14, 0.32, 6), mat(0xffb03a, 0.4, 0, 0xff8a1e, 0.8), 0, 0.1, 0, icon);
  } else if (kind === 'wood') {
    const log = makeLog();
    log.scale.setScalar(1.3);
    icon.add(log);
  } else if (kind === 'fence') {
    mesh(cyl(0.05, 0.06, 0.4, 5), mat(0x8a5a34, 0.8), -0.12, 0.1, 0, icon);
    mesh(cyl(0.05, 0.06, 0.4, 5), mat(0x8a5a34, 0.8), 0.12, 0.1, 0, icon);
  } else if (kind === 'meat') {
    icon.add(makeMeat());
  } else if (kind === 'gold') {
    icon.add(makeNugget());
  } else if (kind === 'cart') {
    mesh(box(0.28, 0.16, 0.2), mat(0x8a4e32, 0.7), 0, 0, 0, icon);
  } else if (kind === 'bolt') {
    mesh(box(0.08, 0.08, 0.4), mat(0xff8844, 0.4, 0, 0xff6622, 0.7), 0, 0, 0, icon);
  } else if (kind === 'blade') {
    mesh(box(0.46, 0.06, 0.12), mat(0xe8eef2, 0.3, 0.8), 0, 0, 0, icon);
  } else if (kind === 'brick') {
    mesh(box(0.32, 0.2, 0.16), mat(0xa85a4c, 0.75), 0, 0, 0, icon);
  } else if (kind === 'ice') {
    mesh(cyl(0.02, 0.12, 0.4, 5), mat(0xc6f3ff, 0.2, 0.1, 0x8fe7ff, 0.8), 0, 0.1, 0, icon);
  } else {
    mesh(box(0.2, 0.2, 0.2), mat(0xffffff, 0.5), 0, 0, 0, icon);
  }
  root.add(icon);
  root.userData.icon = icon;
  root.userData.ring = ring;
  return root;
}

export function makeBench() {
  const root = new THREE.Group();
  mesh(box(1.3, 0.08, 0.46), mat(0xa86b3e, 0.75), 0, 0.48, 0, root);
  mesh(box(0.08, 0.48, 0.08), mat(0x6b442c, 0.8), -0.55, 0.24, 0.16, root);
  mesh(box(0.08, 0.48, 0.08), mat(0x6b442c, 0.8), 0.55, 0.24, 0.16, root);
  mesh(box(0.08, 0.48, 0.08), mat(0x6b442c, 0.8), -0.55, 0.24, -0.16, root);
  mesh(box(0.08, 0.48, 0.08), mat(0x6b442c, 0.8), 0.55, 0.24, -0.16, root);
  return root;
}

export function makeSaw() {
  const root = new THREE.Group();
  root.add(makeBench());
  const disc = mesh(cyl(0.28, 0.28, 0.04, 12), mat(0xd5dde3, 0.25, 0.8), 0.15, 0.66, 0, root);
  disc.material = mat(0xd5dde3, 0.25, 0.8).clone();
  root.userData.disc = disc;
  return root;
}

export function makeRock(gold) {
  const root = new THREE.Group();
  const rock = mesh(g('rock', () => new THREE.DodecahedronGeometry(0.55, 0)), mat(0x8d97a3, 0.85, 0.05), 0, 0.4, 0, root);
  rock.scale.set(1.1, 0.8, 0.95);
  const gleam = mesh(g('nug', () => new THREE.DodecahedronGeometry(0.1, 0)), mat(0xffd24a, 0.3, 0.6, 0xffc14a, 0.4), 0.2, 0.55, 0.2, root);
  gleam.visible = gold;
  root.userData.gleam = gleam;
  root.userData.rock = rock;
  return root;
}

export function makeCrate() {
  const root = new THREE.Group();
  mesh(box(0.8, 0.55, 0.6), mat(0x7c4e30, 0.8), 0, 0.32, 0, root);
  mesh(box(0.84, 0.08, 0.08), mat(0x5c3a24, 0.8), 0, 0.5, 0.2, root);
  mesh(box(0.84, 0.08, 0.08), mat(0x5c3a24, 0.8), 0, 0.2, -0.1, root);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4efe4';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#8a3a2a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(48, 64, 28, 0, Math.PI * 2);
  ctx.moveTo(28, 84);
  ctx.lineTo(68, 44);
  ctx.stroke();
  ctx.fillStyle = '#6b3a2a';
  ctx.font = 'bold 28px Trebuchet MS, sans-serif';
  ctx.fillText('CONVOI MÉTÉO', 88, 58);
  ctx.font = '18px Trebuchet MS, sans-serif';
  ctx.fillText('NE PAS OUVRIR', 88, 88);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
  label.position.set(0, 0.36, 0.31);
  root.add(label);
  return root;
}

export function makeSign(title, sub) {
  const root = new THREE.Group();
  mesh(cyl(0.05, 0.06, 1.1, 6), mat(0x6b442c, 0.85), 0, 0.55, 0, root);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f3e2c2';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#6b3a2a';
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.fillStyle = '#6b2a22';
  ctx.font = 'bold 54px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 110);
  ctx.font = 'bold 36px Trebuchet MS, sans-serif';
  ctx.fillText(sub, 256, 175);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }));
  board.position.y = 1.15;
  root.add(board);
  return root;
}

export function makeTower() {
  const root = new THREE.Group();
  mesh(cyl(0.08, 0.12, 3.2, 6), mat(0x6a727c, 0.5, 0.45), 0, 1.6, 0, root);
  mesh(cyl(0.06, 0.08, 2.4, 5), mat(0x8a929c, 0.45, 0.5), 0.5, 2.2, 0, root).rotation.z = 0.4;
  const dish = mesh(cyl(0.35, 0.1, 0.12, 10), mat(0xd0d6de, 0.35, 0.6), 0.15, 3.15, 0, root);
  dish.rotation.z = 0.8;
  root.rotation.z = 0.08;
  return root;
}

export function makeMonolith() {
  const root = new THREE.Group();
  const ice = mat(0xd7f4ff, 0.12, 0.05, 0x8fd4ff, 0.7);
  const a = mesh(cyl(0.15, 0.7, 3.2, 6), ice, 0, 1.7, 0, root);
  a.material = ice.clone();
  mesh(cyl(0.05, 0.28, 1.8, 5), mat(0xeffbff, 0.1, 0, 0xc8f0ff, 0.9), 0.35, 1.3, 0.1, root).rotation.z = 0.25;
  mesh(cyl(0.04, 0.2, 1.3, 5), mat(0xeffbff, 0.1, 0, 0xc8f0ff, 0.9), -0.4, 1.0, -0.1, root).rotation.z = -0.3;
  const light = new THREE.PointLight(0x9ad8ff, 0, 14, 1.8);
  light.position.y = 1.8;
  root.add(light);
  root.userData.light = light;
  root.userData.core = a;
  return root;
}

export function makeArrow(flaming) {
  const root = new THREE.Group();
  mesh(box(0.06, 0.06, 0.55), mat(0xe8d2a4, 0.6), 0, 0, 0, root);
  mesh(box(0.12, 0.12, 0.12), mat(0xd9e2ea, 0.3, 0.6), 0, 0, 0.28, root);
  if (flaming) {
    const flame = mesh(cyl(0.02, 0.08, 0.28, 6), mat(0xffb03a, 0.3, 0, 0xff6a1a, 1), 0, 0.02, -0.15, root);
    flame.material = mat(0xffb03a, 0.3, 0, 0xff6a1a, 1).clone();
    root.userData.flame = flame;
  }
  return root;
}

export function makePot() {
  const root = new THREE.Group();
  mesh(cyl(0.28, 0.34, 0.28, 10), mat(0x3e4650, 0.45, 0.45), 0, 0.34, 0, root);
  mesh(cyl(0.08, 0.08, 0.5, 6), mat(0x6a727a, 0.4, 0.5), 0, 0.48, 0, root).rotation.z = Math.PI / 2;
  const steamMat = basic(0xffffff, 0.35).clone();
  const steam = mesh(sph(0.12, 8, 8), steamMat, 0, 0.6, 0, root);
  root.userData.steam = steam;
  return root;
}

export function makeSnowMound() {
  const m = new THREE.Mesh(sph(1.4, 16, 12), mat(0xf5f8fc, 0.92));
  m.scale.set(1.6, 0.7, 1.3);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function makeArrowMarker() {
  const root = new THREE.Group();
  const cone = new THREE.Mesh(g('mark', () => new THREE.ConeGeometry(0.28, 0.55, 8)), basic(0x3ee86a, 0.95));
  cone.rotation.x = Math.PI;
  root.add(cone);
  return root;
}

export function makeBar() {
  const root = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.1), basic(0x1b2430, 0.8));
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.07), basic(0xe23b3b, 1));
  fg.position.z = 0.01;
  root.add(bg, fg);
  root.userData.fg = fg;
  return root;
}
