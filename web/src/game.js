// Le Grand Gel — simulation, props and combat.
import * as THREE from 'three';
import {
  makeGround, makeDrift, makePine, makeStump, makePlayer, makeSurvivor, makeWolf, makeBear,
  makeBrazier, makeWall, makeBallista, makeBladeTrap, makeRailCart, makePad, makeBench, makeSaw,
  makeRock, makeCrate, makeSign, makeTower, makeMonolith, makeArrow, makePot, makeSnowMound,
  makeArrowMarker, makeBar, makeLog, makeNugget, makeCashBill, makeMeat, mat,
} from './models.js';
import { BEATS } from './story.js';

const RES = ['cash', 'wood', 'meat', 'gold'];
const CARRY_MAX = 22;
const SAVE_KEY = 'withsurvival-gel-v1';

const PAD_DEFS = [
  { id: 'expand1', x: 3.4, z: 4.5, cost: { cash: 6 }, kind: 'foot', req: null },
  { id: 'brazier', x: 0.15, z: -1.35, cost: { wood: 8 }, kind: 'fire', req: 'expand1' },
  { id: 'fence1', x: 0, z: -4.7, cost: { cash: 10, wood: 6 }, kind: 'fence', req: 'brazier' },
  { id: 'cantine', x: -3.5, z: 5.8, cost: { meat: 6 }, kind: 'meat', req: 'fence1' },
  { id: 'fence2', x: 5.6, z: -3.6, cost: { cash: 8, wood: 4 }, kind: 'fence', req: 'cantine' },
  { id: 'track', x: 10.6, z: -1.2, cost: { cash: 16 }, kind: 'cart', req: 'fence2' },
  { id: 'vein', x: 12.6, z: 2.5, cost: { wood: 6 }, kind: 'gold', req: 'track' },
  { id: 'cart', x: 9.4, z: -3.3, cost: { gold: 6 }, kind: 'cart', req: 'vein' },
  { id: 'ballista1', x: -5.4, z: -4.55, cost: { cash: 14, wood: 4 }, kind: 'bolt', req: 'cart' },
  { id: 'blade1', x: 0, z: -5.25, cost: { cash: 12, gold: 3 }, kind: 'blade', req: 'ballista1' },
  { id: 'brick', x: -2.4, z: -3.15, cost: { cash: 18, wood: 8 }, kind: 'brick', req: 'blade1' },
  { id: 'ballista2', x: 5.5, z: -4.55, cost: { cash: 14 }, kind: 'bolt', req: 'brick' },
  { id: 'blade2', x: 3.15, z: -5.25, cost: { cash: 14, gold: 4 }, kind: 'blade', req: 'ballista2' },
  { id: 'shaft', x: 0.2, z: -8.7, cost: { cash: 24, gold: 6 }, kind: 'ice', req: 'blade2' },
];

export const PAD_ORDER = PAD_DEFS.map((p) => p.id);

const TREE_SPOTS = [
  [-3.4, 1.6, 'start'], [-4.8, 3.1, 'start'], [-6.2, 1.5, 'start'], [-7.4, 3.4, 'start'],
  [-5.2, 5.1, 'start'], [-8.6, 5.2, 'start'], [-9.6, 2.4, 'start'], [-3.8, 6.4, 'start'],
  [-7.2, 6.8, 'start'], [-10.8, 4.4, 'start'], [-2.6, 3.8, 'start'], [-11.4, 6.6, 'start'],
  [-1.4, -2.2, 'expand'], [-3.2, -3.4, 'expand'], [-5.4, -2.6, 'expand'], [-6.8, -4.2, 'expand'],
  [1.6, -2.8, 'expand'], [3.4, -3.8, 'expand'], [4.8, -2.2, 'expand'], [-8.4, -1.2, 'expand'],
  [2.4, 5.6, 'expand'], [-12.2, 1.4, 'expand'],
];

const VEIN_SPOTS = [[12.4, 1.7], [14.5, 3.1], [13.1, 4.5]];

function costOf(src) {
  return {
    cash: src.cash || 0,
    wood: src.wood || 0,
    meat: src.meat || 0,
    gold: src.gold || 0,
  };
}

function hypot(x, z) {
  return Math.hypot(x, z);
}

function overlapWall(x, z, radius, w) {
  const dx = x - w.x;
  const dz = z - w.z;
  const c = Math.cos(w.rot);
  const s = Math.sin(w.rot);
  const lx = dx * c + dz * s;
  const lz = -dx * s + dz * c;
  return Math.abs(lx) < w.len / 2 + radius && Math.abs(lz) < w.thick / 2 + radius;
}

function trackPoint(u) {
  return {
    x: 8.2 + u * 8.2,
    z: -1.05 - Math.sin(u * Math.PI) * 2.5,
  };
}

export class Game {
  constructor({ scene, audio, fx, quality, fresh }) {
    this.scene = scene;
    this.audio = audio;
    this.fx = fx;
    this.quality = quality;
    this.fresh = fresh;
    this.time = 0;
    this.started = false;
    this.paused = false;
    this.chapter = 1;
    this.endless = false;
    this.blizzard = 0;
    this.shake = 0;
    this.resources = { cash: 0, wood: 0, meat: 0, gold: 0 };
    this.carry = { wood: 0, gold: 0 };
    this.incoming = 0;
    this.stats = { chopped: 0, sold: 0, kills: 0, built: 0, fed: 0, waves: 0 };
    this.player = { x: 0.35, z: 3.35, vx: 0, vz: 0, yaw: 0, hp: 100, inv: 0 };
    this.camRight = { x: 1, z: 0 };
    this.camFwd = { x: 0, z: -1 };
    this.guideAt = { x: -3.4, z: 1.6 };
    this.objective = { at: this.guideAt, hunt: false };
    this.done = new Set();
    this.seen = new Set();
    this.journal = [];
    this.bannerQueue = [];
    this.bubbleQueue = [];
    this.banner = null;
    this.bubble = null;
    this.floats = [];
    this.labels = [];
    this.bump = '';
    this.walls = [];
    this.pads = [];
    this.trees = [];
    this.veins = [];
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.blades = [];
    this.ballistas = [];
    this.combatOn = false;
    this.veinOpen = false;
    this.cartOn = false;
    this.lit = false;
    this.fed = false;
    this.meatEver = 0;
    this.warmth = 0;
    this.waveTime = 99;
    this.waveIndex = 0;
    this.finaleTimer = 0;
    this.finalePending = false;
    this.alphaAlive = false;
    this.reveals = { crate: 0, rails: 0, monolith: 0, tower: 0 };
    this.chopCd = 0;
    this.mineCd = 0;
    this.arrowCd = 0;
    this.padTick = 0;
    this.sway = 0;
    this.swayV = 0;
    this.swayX = 0;
    this.swayXV = 0;
    this.orbit = 0;
    this.stuck = 0;
    this.cartU = 0;
    this.cartPay = 2;
    this.sellHot = 0;
    this.saveT = 0;
    this.loaded = false;
    this._buildMap();
    if (!fresh) this.load();
  }

  _buildMap() {
    this.scene.add(makeGround());
    const drifts = [[-8, 0.5, 6, 2.4, 0.45, 1.6], [6.5, 0.35, 7.5, 1.8, 0.4, 1.4], [-14, 0.7, -2, 3, 0.5, 2], [16, 0.55, 6, 2.2, 0.4, 1.8], [11, 0.4, -8, 2, 0.35, 1.5]];
    for (const [x, y, z, sx, sy, sz] of drifts) {
      const d = makeDrift(sx, sy, sz);
      d.position.set(x, y * 0.2, z);
      this.scene.add(d);
    }

    this.playerMesh = makePlayer();
    this.scene.add(this.playerMesh);
    this._buildCarrySlots();

    this.brazier = makeBrazier(false);
    this.brazier.position.set(0.15, 0, -1.55);
    this.scene.add(this.brazier);

    this.saw = makeSaw();
    this.saw.position.set(2.35, 0, 1.15);
    this.scene.add(this.saw);
    this.cashPile = new THREE.Group();
    this.cashPile.position.set(2.15, 0.56, 0.55);
    this.scene.add(this.cashPile);
    this._fillPile(this.cashPile, 40, makeCashBill, (m, i) => {
      const col = i % 2;
      const layer = Math.floor(i / 2);
      m.position.set((col - 0.5) * 0.34, layer * 0.068, (layer % 2) * 0.02);
      m.rotation.y = col * 0.12;
    });

    this.woodBench = makeBench();
    this.woodBench.position.set(-2.55, 0, 1.05);
    this.scene.add(this.woodBench);
    this.woodPile = new THREE.Group();
    this.woodPile.position.set(-2.55, 0.56, 1.05);
    this.scene.add(this.woodPile);
    this._fillPile(this.woodPile, 20, makeLog, (m, i) => {
      const layer = Math.floor(i / 3);
      const k = i % 3;
      m.position.set((k - 1) * 0.22, layer * 0.16, 0);
      m.rotation.y = layer % 2 ? Math.PI / 2 : 0;
    });

    this.meatBench = makeBench();
    this.meatBench.position.set(-3.5, 0, 6.55);
    this.scene.add(this.meatBench);
    this.meatPile = new THREE.Group();
    this.meatPile.position.set(-3.5, 0.56, 6.55);
    this.scene.add(this.meatPile);
    this._fillPile(this.meatPile, 16, makeMeat, (m, i) => {
      m.position.set((i % 3 - 1) * 0.18, Math.floor(i / 3) * 0.1, ((i + 1) % 2) * 0.08);
      m.rotation.y = i;
    });

    this.goldPile = new THREE.Group();
    this.goldPile.position.set(11.6, 0.35, 0.35);
    this.scene.add(this.goldPile);
    this._fillPile(this.goldPile, 16, makeNugget, (m, i) => {
      m.position.set((i % 3 - 1) * 0.16, Math.floor(i / 3) * 0.12, ((i >> 1) % 2) * 0.12);
    });
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.38, 0.5), mat(0x8a5a2a, 0.7, 0.15));
    chest.position.set(11.6, 0.2, 0.35);
    chest.castShadow = true;
    this.scene.add(chest);

    this.survivors = [
      { id: 'lena', x: -5.3, z: 7.3, homeX: -5.3, homeZ: 7.3 },
      { id: 'pavel', x: -3.7, z: 8.35, homeX: -3.7, homeZ: 8.35 },
      { id: 'ivo', x: -2.05, z: 9.35, homeX: -2.05, homeZ: 9.35 },
      { id: 'hanna', x: -0.35, z: 10.25, homeX: -0.35, homeZ: 10.25 },
      { id: 'mira', x: 1.35, z: 11.05, homeX: 1.35, homeZ: 11.05 },
    ];
    this.survivors.forEach((s, i) => {
      s.mesh = makeSurvivor(i);
      s.mesh.position.set(s.x, 0, s.z);
      s.mesh.rotation.y = Math.PI;
      this.scene.add(s.mesh);
    });

    for (const [x, z, gate] of TREE_SPOTS) {
      const meshTree = makePine(true);
      meshTree.position.set(x, 0, z);
      meshTree.rotation.y = (x * 2.1 + z) % Math.PI;
      const stump = makeStump();
      stump.position.set(x, 0, z);
      stump.visible = false;
      this.scene.add(meshTree, stump);
      this.trees.push({ x, z, gate, hp: 3, phase: gate === 'start' ? 'up' : 'locked', mesh: meshTree, stump, fall: 0, timer: 0, wobble: 0 });
      if (gate !== 'start') meshTree.visible = false;
    }

    const farN = this.quality === 'low' ? 16 : 36;
    for (let i = 0; i < farN; i++) {
      const a = (i / farN) * Math.PI * 2;
      const r = 26 + (i % 5) * 1.7;
      const p = makePine(true);
      p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * 0.85);
      p.scale.setScalar(0.85 + (i % 3) * 0.15);
      this.scene.add(p);
    }

    for (const [x, z] of VEIN_SPOTS) {
      const meshRock = makeRock(false);
      meshRock.position.set(x, 0, z);
      this.scene.add(meshRock);
      this.veins.push({ x, z, hp: 3, phase: 'up', mesh: meshRock, timer: 0, wobble: 0 });
    }

    this._addWalls();
    for (const def of PAD_DEFS) {
      const meshPad = makePad(def.kind);
      meshPad.position.set(def.x, 0, def.z);
      meshPad.visible = false;
      this.scene.add(meshPad);
      this.pads.push({ ...def, left: costOf(def.cost), mesh: meshPad, done: false, repair: false, wall: null });
    }

    this.cartRoot = makeRailCart();
    this.cartRoot.visible = false;
    this.scene.add(this.cartRoot);
    this._buildRails();

    this.crate = makeCrate();
    this.crate.position.set(-6.4, 0, -0.4);
    this.crate.rotation.y = 0.4;
    this.crate.visible = false;
    this.scene.add(this.crate);

    this.campSign = makeSign('NORD-7', 'AVANT-POSTE');
    this.campSign.position.set(-1.7, 0, 0.15);
    this.campSign.rotation.y = -0.6;
    this.scene.add(this.campSign);

    this.warnSign = makeSign('PUITS 3', 'SCELLÉ');
    this.warnSign.position.set(1.85, 0, -8.15);
    this.warnSign.rotation.y = Math.PI;
    this.warnSign.visible = false;
    this.scene.add(this.warnSign);

    this.tower = makeTower();
    this.tower.position.set(6.4, 0, -9.4);
    this.tower.visible = false;
    this.scene.add(this.tower);

    this.mound = makeSnowMound();
    this.mound.scale.setScalar(0.42);
    this.mound.position.set(0.3, 0.15, -11.4);
    this.scene.add(this.mound);
    this.monolith = makeMonolith();
    this.monolith.position.set(0.3, 0, -11.1);
    this.monolith.scale.setScalar(0.001);
    this.scene.add(this.monolith);

    this.pot = makePot();
    this.pot.position.set(-3.5, 0, 5.35);
    this.pot.visible = false;
    this.scene.add(this.pot);

    this.arrowMark = makeArrowMarker();
    this.scene.add(this.arrowMark);

    const posts = [[-8.5, 6.2], [-8.5, 8.4], [-8.5, 10.6], [4.2, 8.2], [4.2, 10.4]];
    for (const [x, z] of posts) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.8, 5), mat(0x8a5a34, 0.85));
      post.position.set(x, 0.4, z);
      post.castShadow = true;
      this.scene.add(post);
    }
  }

  _fillPile(group, max, maker, place) {
    for (let i = 0; i < max; i++) {
      const m = maker();
      place(m, i);
      m.visible = false;
      group.add(m);
    }
  }

  _showPile(group, n) {
    const cap = group.children.length;
    const show = Math.max(0, Math.min(cap, n));
    for (let i = 0; i < cap; i++) group.children[i].visible = i < show;
  }

  _buildCarrySlots() {
    const anchor = this.playerMesh.userData.stack;
    this.woodSlots = [];
    this.goldSlots = [];
    for (let i = 0; i < 16; i++) {
      const m = makeLog();
      m.visible = false;
      anchor.add(m);
      this.woodSlots.push(m);
    }
    for (let i = 0; i < 8; i++) {
      const m = makeNugget();
      m.visible = false;
      anchor.add(m);
      this.goldSlots.push(m);
    }
  }

  _buildRails() {
    const rails = this.cartRoot.userData.rails;
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      const p = trackPoint(u);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.16), mat(0x6b4630, 0.85));
      tie.position.set(p.x, 0.05, p.z);
      const n = trackPoint(Math.min(1, u + 0.02));
      tie.rotation.y = Math.atan2(n.x - p.x, n.z - p.z);
      rails.add(tie);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 18; i++) {
        const a = trackPoint(i / 18);
        const b = trackPoint((i + 1) / 18);
        const mx = (a.x + b.x) / 2;
        const mz = (a.z + b.z) / 2;
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, len), mat(0xb7c0c8, 0.35, 0.7));
        rail.position.set(mx, 0.12, mz);
        rail.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        const yaw = rail.rotation.y;
        rail.position.x += Math.cos(yaw) * side * 0.22;
        rail.position.z += -Math.sin(yaw) * side * 0.22;
        rails.add(rail);
      }
    }
  }

  _addWalls() {
    const push = (x, z, rot, group) => {
      this.walls.push({ x, z, rot, len: 1.52, thick: 0.42, group, tier: 0, hp: 0, max: 120, mesh: null, broken: false });
    };
    for (const x of [-7.55, -6.0, -4.45, -2.9, 2.9, 4.45, 6.0, 7.55]) push(x, -6.55, 0, 'north');
    for (const x of [-9.1, -10.65, 9.1, 10.65]) push(x, -6.55, 0, 'north2');
    push(-8.35, -5.55, Math.PI / 2, 'stubs');
    push(8.35, -5.55, Math.PI / 2, 'stubs');
  }

  setCameraBasis(right, fwd) {
    this.camRight = right;
    this.camFwd = fwd;
  }

  worldToStick(dx, dz) {
    return {
      x: dx * this.camRight.x + dz * this.camRight.z,
      z: dx * this.camFwd.x + dz * this.camFwd.z,
    };
  }

  start() {
    this.started = true;
    if (!this.loaded) this.playBeat('intro');
  }

  togglePause() {
    this.paused = !this.paused;
    return this.paused;
  }

  playBeat(id, silent = false) {
    if (this.seen.has(id)) return;
    const beat = BEATS[id];
    if (!beat) return;
    this.seen.add(id);
    if (beat.chapter) this.chapter = Math.max(this.chapter, beat.chapter);
    if (beat.endless) this.endless = true;
    if (beat.entry) {
      this.journal.push({
        id,
        chapter: beat.chapter,
        speaker: beat.entry.speaker,
        role: beat.entry.role,
        text: beat.entry.text,
      });
    }
    if (silent) return;
    if (beat.banner) this.bannerQueue.push({ ...beat.banner });
    if (beat.bubble) this.bubbleQueue.push({ ...beat.bubble });
    if (beat.banner) this.audio.chime();
    else this.audio.radio();
  }

  update(dt, stick) {
    dt = Math.min(0.05, Math.max(0, dt));
    if (!this.started || this.paused) {
      this._animate(dt, false);
      return;
    }
    this.time += dt;
    this._move(dt, stick || { x: 0, z: 0 });
    this._harvest(dt);
    this._stations(dt);
    this._pads(dt);
    this._crank(dt);
    this._shoot(dt);
    this._enemies(dt);
    this._projectiles(dt);
    this._defenses(dt);
    this._waves(dt);
    this._cart(dt);
    this._storyHooks();
    this._queues(dt);
    this.guideAt = this.computeGuide();
    this.objective = { at: this.guideAt, hunt: this.combatOn && this.enemies.length > 0 };
    this._animate(dt, true);
    this.saveT += dt;
    if (this.saveT > 4) {
      this.saveT = 0;
      this.save();
    }
  }

  _move(dt, stick) {
    if (!(dt > 0)) return;
    const sx = Number.isFinite(stick.x) ? stick.x : 0;
    const sz = Number.isFinite(stick.z) ? stick.z : 0;
    let wx = sx * this.camRight.x + sz * this.camFwd.x;
    let wz = sx * this.camRight.z + sz * this.camFwd.z;
    const mag = Math.hypot(sx, sz);
    if (this.player.inv > 0) this.player.inv -= dt;
    if (this.stuck > 0.28 && mag > 0.2) {
      const side = this.stuck > 0.7 ? -1 : 1;
      wx += -wz * side;
      wz += wx * side * 0.2;
    }
    const len = Math.hypot(wx, wz) || 1;
    const speed = 7.15 * Math.min(1, mag || Math.hypot(wx, wz));
    const vx = (wx / len) * speed;
    const vz = (wz / len) * speed;
    const px = this.player.x;
    const pz = this.player.z;
    const nx = px + vx * dt;
    if (!this.blocked(nx, pz, 0.34)) this.player.x = nx;
    const nz = pz + vz * dt;
    if (!this.blocked(this.player.x, nz, 0.34)) this.player.z = nz;
    this.player.vx = (this.player.x - px) / dt;
    this.player.vz = (this.player.z - pz) / dt;
    const moved = Math.hypot(this.player.vx, this.player.vz);
    if (mag > 0.25 && moved < 0.35) this.stuck += dt;
    else this.stuck = 0;
    if (moved > 0.4) this.player.yaw = Math.atan2(this.player.vx, this.player.vz);
  }

  blocked(x, z, radius) {
    if (x < -20 || x > 20 || z < -16 || z > 16) return true;
    for (const w of this.walls) {
      if (w.tier > 0 && w.hp > 0 && overlapWall(x, z, radius, w)) return true;
    }
    for (const t of this.trees) {
      if (t.phase !== 'up') continue;
      if (hypot(t.x - x, t.z - z) < radius + 0.28) {
        if (hypot(t.x - this.player.x, t.z - this.player.z) < 1.9) continue;
        return true;
      }
    }
    return false;
  }

  _harvest(dt) {
    const cap = this.carry.wood + this.carry.gold + this.incoming;
    let chopping = false;
    if (cap < CARRY_MAX) {
      let best = null;
      let bestD = 1.72;
      for (const t of this.trees) {
        if (t.phase !== 'up') continue;
        const d = hypot(t.x - this.player.x, t.z - this.player.z);
        if (d < bestD) { best = t; bestD = d; }
      }
      if (best) {
        chopping = true;
        this.player.yaw = Math.atan2(best.x - this.player.x, best.z - this.player.z);
        this.chopCd -= dt;
        if (this.chopCd <= 0) {
          this.chopCd = 0.33;
          best.hp -= 1;
          best.wobble = 1;
          this.stats.chopped += 1;
          this.incoming += 1;
          this.audio.chop();
          this.fx.burst(best.x, 1.1, best.z, 0xf4f7fb, 6, 2.2, 0.08);
          this.fx.burst(best.x, 1.2, best.z, 0xc4844a, 4, 1.6, 0.07);
          const back = this._backPos();
          this.fx.fly('wood', { x: best.x, y: 1.3, z: best.z }, back, () => {
            this.incoming = Math.max(0, this.incoming - 1);
            this.carry.wood += 1;
          });
          if (best.hp <= 0) {
            best.phase = 'falling';
            best.fall = 0;
          }
        }
      } else this.chopCd = 0;
    }
    this.chopping = chopping;

    if (this.veinOpen && cap < CARRY_MAX && !chopping) {
      let rock = null;
      let bestD = 1.7;
      for (const v of this.veins) {
        if (v.phase !== 'up') continue;
        const d = hypot(v.x - this.player.x, v.z - this.player.z);
        if (d < bestD) { rock = v; bestD = d; }
      }
      if (rock) {
        this.player.yaw = Math.atan2(rock.x - this.player.x, rock.z - this.player.z);
        this.mineCd -= dt;
        this.chopping = true;
        if (this.mineCd <= 0) {
          this.mineCd = 0.4;
          rock.hp -= 1;
          rock.wobble = 1;
          this.incoming += 1;
          this.audio.chop();
          this.fx.burst(rock.x, 0.6, rock.z, 0xffd24a, 6, 1.8, 0.08);
          const back = this._backPos();
          this.fx.fly('gold', { x: rock.x, y: 0.7, z: rock.z }, back, () => {
            this.incoming = Math.max(0, this.incoming - 1);
            this.carry.gold += 1;
          });
          if (rock.hp <= 0) {
            rock.phase = 'down';
            rock.timer = 7.5;
            rock.mesh.visible = false;
          }
        }
      }
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.mesh.position.y = 0.25 + Math.sin(this.time * 4 + p.x) * 0.06;
      p.mesh.rotation.y += dt * 2;
      if (hypot(p.x - this.player.x, p.z - this.player.z) < 1.25) {
        const from = { x: p.x, y: 0.4, z: p.z };
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
        this.fx.fly('meat', from, { x: -3.5, y: 0.8, z: 6.55 }, () => {
          this.resources.meat += 1;
          this.meatEver += 1;
          this.stats.fed += 1;
          this.bump = 'meat';
          this.audio.deposit();
        });
        continue;
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  _backPos() {
    const yaw = this.player.yaw;
    const h = 1.2 + Math.min(16, this.carry.wood + this.carry.gold) * 0.06;
    return {
      x: this.player.x - Math.sin(yaw) * 0.3,
      y: h,
      z: this.player.z - Math.cos(yaw) * 0.3,
    };
  }

  _stations(dt) {
    this.sellHot = Math.max(0, this.sellHot - dt);
    const tick = (this._stationAcc = (this._stationAcc || 0) + dt);
    if (tick < 0.07) return;
    this._stationAcc = 0;
    const sell = hypot(this.player.x - 2.35, this.player.z - 1.15) < 1.65;
    const wood = hypot(this.player.x + 2.55, this.player.z - 1.05) < 1.6;
    const gold = this.veinOpen && hypot(this.player.x - 11.6, this.player.z - 0.35) < 1.7;
    const goal = this._goalPad();
    const def = goal ? this._deficit(goal) : { cash: 0, wood: 0, meat: 0, gold: 0 };
    if (this.carry.wood > 0 && wood && (def.wood > 0 || (!sell))) {
      if (def.wood > 0 || def.cash === 0) {
        this._dropWood();
        return;
      }
    }
    if (this.carry.wood > 0 && sell) {
      this.carry.wood -= 1;
      this.sellHot = 0.2;
      const from = this._backPos();
      this.fx.fly('wood', from, { x: 2.2, y: 0.9, z: 0.7 }, () => {
        this.resources.cash += 2;
        this.stats.sold += 2;
        this.bump = 'cash';
        this.audio.coin();
        this.floats.push({ text: '+2', x: 2.2, y: 1.6, z: 0.6, life: 0.7, color: '#8dff73' });
      });
      return;
    }
    if (this.carry.gold > 0 && gold && def.gold > 0 && def.cash === 0) {
      this.carry.gold -= 1;
      const from = this._backPos();
      this.fx.fly('gold', from, { x: 11.6, y: 0.6, z: 0.35 }, () => {
        this.resources.gold += 1;
        this.bump = 'gold';
        this.audio.deposit();
      });
      return;
    }
    if (this.carry.gold > 0 && sell && !(gold && def.gold > 0)) {
      this.carry.gold -= 1;
      this.sellHot = 0.2;
      const from = this._backPos();
      this.fx.fly('gold', from, { x: 2.2, y: 1.1, z: 0.7 }, () => {
        this.resources.cash += 8;
        this.stats.sold += 8;
        this.bump = 'cash';
        this.audio.coin();
        this.floats.push({ text: '+8', x: 2.2, y: 1.8, z: 0.6, life: 0.7, color: '#8dff73' });
      });
    } else if (this.carry.gold > 0 && gold) {
      this.carry.gold -= 1;
      const from = this._backPos();
      this.fx.fly('gold', from, { x: 11.6, y: 0.6, z: 0.35 }, () => {
        this.resources.gold += 1;
        this.bump = 'gold';
        this.audio.deposit();
      });
    }
  }

  _dropWood() {
    this.carry.wood -= 1;
    const from = this._backPos();
    this.fx.fly('wood', from, { x: -2.55, y: 0.8, z: 1.05 }, () => {
      this.resources.wood += 1;
      this.bump = 'wood';
      this.audio.deposit();
    });
  }

  _pads(dt) {
    this.padTick -= dt;
    let stood = null;
    for (const pad of this.pads) {
      if (!this._padActive(pad)) continue;
      if (hypot(pad.x - this.player.x, pad.z - this.player.z) < 1.32) stood = pad;
    }
    if (!stood || this.padTick > 0) return;
    const key = RES.find((k) => stood.left[k] > 0 && this.resources[k] > 0);
    if (!key) return;
    this.padTick = 0.07;
    this.resources[key] -= 1;
    stood.left[key] -= 1;
    this.bump = key;
    this.audio.coin();
    const from = this._pileOrigin(key);
    const flyKind = key === 'cash' ? 'cash' : key;
    this.fx.fly(flyKind, from, { x: stood.x, y: 0.7, z: stood.z });
    if (RES.every((k) => stood.left[k] <= 0)) this._finishPad(stood);
  }

  _pileOrigin(key) {
    if (key === 'wood') return { x: -2.55, y: 0.8, z: 1.05 };
    if (key === 'meat') return { x: -3.5, y: 0.8, z: 6.55 };
    if (key === 'gold') return { x: 11.6, y: 0.6, z: 0.35 };
    return { x: 2.2, y: 1.2 + Math.min(30, this.resources.cash) * 0.02, z: 0.55 };
  }

  _padActive(pad) {
    if (pad.done) return false;
    if (pad.repair) return true;
    if (pad.req && !this.done.has(pad.req)) return false;
    const next = this.pads.find((p) => !p.repair && !p.done && (!p.req || this.done.has(p.req)));
    return next === pad;
  }

  _finishPad(pad) {
    if (pad.repair) {
      const w = pad.wall;
      w.hp = w.max;
      w.broken = false;
      if (w.mesh) {
        w.mesh.rotation.z = 0;
        w.mesh.userData.pop = 0.01;
      }
      pad.done = true;
      pad.mesh.visible = false;
      this.audio.build();
      this.fx.smoke(w.x, 0.4, w.z);
      return;
    }
    this.completePad(pad.id, false);
  }

  completePad(id, silent = false) {
    const pad = this.pads.find((p) => p.id === id && !p.repair);
    if (!pad || pad.done) return;
    pad.done = true;
    pad.left = costOf({});
    this.done.add(id);
    pad.mesh.visible = false;
    this.stats.built += 1;
    this._applyPad(id, silent);
    if (!silent) {
      this.audio.build();
      this.fx.smoke(pad.x, 0.3, pad.z);
      this.shake = Math.max(this.shake, 0.12);
    }
  }

  _applyPad(id, silent) {
    switch (id) {
      case 'expand1':
        for (const t of this.trees) {
          if (t.gate === 'expand') {
            t.phase = 'up';
            t.mesh.visible = true;
            t.mesh.userData.pop = 0.01;
          }
        }
        this.crate.visible = true;
        this.crate.userData.pop = 0.01;
        this.reveals.crate = 1;
        if (!silent) this.playBeat('crate');
        break;
      case 'brazier':
        this.lit = true;
        this.brazier.userData.flame.visible = true;
        if (!silent) this.playBeat('brazier');
        break;
      case 'fence1':
        this._raiseWalls('north', 1);
        this.combatOn = true;
        this.waveTime = 3.2;
        this.playerMesh.userData.bow.visible = true;
        if (!silent) this.playBeat('chapter2');
        break;
      case 'cantine':
        this.fed = true;
        this.pot.visible = true;
        this.pot.userData.pop = 0.01;
        if (!silent) this.playBeat('fed');
        break;
      case 'fence2':
        this._raiseWalls('north2', 1);
        this._raiseWalls('stubs', 1);
        break;
      case 'track':
        this.cartRoot.visible = true;
        this.warnSign.visible = true;
        this.warnSign.userData.pop = 0.01;
        this.tower.visible = true;
        this.tower.userData.pop = 0.01;
        this.reveals.rails = 1;
        if (!silent) this.playBeat('chapter3');
        break;
      case 'vein':
        this.veinOpen = true;
        for (const v of this.veins) v.mesh.userData.gleam.visible = true;
        break;
      case 'cart':
        this.cartOn = true;
        if (!silent) this.playBeat('cart');
        break;
      case 'ballista1':
        this._addBallista(-5.4, -4.55);
        if (!silent) this.playBeat('ballista');
        break;
      case 'blade1':
        this._addBlade(0, -5.25);
        if (!silent) this.playBeat('chapter4');
        break;
      case 'brick':
        this._upgradeBrick();
        if (!silent) this.playBeat('brick');
        break;
      case 'ballista2':
        this._addBallista(5.5, -4.55);
        break;
      case 'blade2':
        this._addBlade(3.15, -5.25);
        break;
      case 'shaft':
        this.reveals.monolith = 0.001;
        if (!silent) {
          this.playBeat('chapter5');
          this.finaleTimer = 3;
          this.finalePending = true;
        }
        break;
      default:
        throw new Error(`dalle inconnue: ${id}`);
    }
  }

  _raiseWalls(group, tier) {
    let i = 0;
    for (const w of this.walls) {
      if (w.group !== group || w.tier > 0) continue;
      this._setWallTier(w, tier, i * 0.05);
      i += 1;
    }
  }

  _setWallTier(w, tier, delay) {
    w.tier = tier;
    w.max = tier === 2 ? 260 : 120;
    w.hp = w.max;
    w.broken = false;
    if (w.mesh) this.scene.remove(w.mesh);
    w.mesh = makeWall(tier);
    w.mesh.position.set(w.x, 0, w.z);
    w.mesh.rotation.y = w.rot;
    w.mesh.userData.pop = 0.001 - delay;
    this.scene.add(w.mesh);
  }

  _upgradeBrick() {
    for (const w of this.walls) {
      if (w.tier >= 1) this._setWallTier(w, 2, Math.random() * 0.2);
    }
  }

  _addBallista(x, z) {
    const meshB = makeBallista();
    meshB.position.set(x, 0, z);
    meshB.scale.setScalar(1.45);
    meshB.userData.pop = 0.01;
    this.scene.add(meshB);
    this.ballistas.push({ x, z, mesh: meshB, cd: 0.4, yaw: 0 });
  }

  _addBlade(x, z) {
    const meshB = makeBladeTrap();
    meshB.position.set(x, 0, z);
    meshB.userData.pop = 0.01;
    this.scene.add(meshB);
    this.blades.push({ x, z, mesh: meshB, spin: 0, angle: 0, occupied: false });
  }

  _crank(dt) {
    let driven = null;
    for (const b of this.blades) {
      const d = hypot(b.x - this.player.x, b.z - this.player.z);
      if (d < 1.22 && d > 0.05) {
        const ang = Math.atan2(this.player.x - b.x, this.player.z - b.z);
        let delta = ang - b.angle;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        b.angle = ang;
        b.spin += Math.abs(delta) * 2.4;
        b.spin += 0.4 * dt;
        b.occupied = true;
        driven = b;
        this.player.yaw = ang + Math.PI / 2;
      } else {
        b.occupied = false;
      }
      b.spin *= Math.exp(-0.45 * dt);
      b.spin = Math.min(12, b.spin);
    }
    const loud = this.blades.reduce((m, b) => Math.max(m, b.spin), 0);
    this.audio.setBlade(loud);
    if (driven) this.orbit = driven.angle;
  }

  _shoot(dt) {
    if (!this.combatOn) return;
    this.arrowCd -= dt;
    const target = this._nearestEnemy(ARROW_RANGE);
    if (!target || this.arrowCd > 0) return;
    this.arrowCd = 0.46;
    this._launchArrow(this.player.x, 1.15, this.player.z, target, 13, false, 0);
    this.audio.bow();
    this.player.yaw = Math.atan2(target.x - this.player.x, target.z - this.player.z);
  }

  _launchArrow(x, y, z, target, dmg, flaming, splash) {
    const meshA = makeArrow(flaming);
    meshA.position.set(x, y, z);
    this.scene.add(meshA);
    const dx = target.x - x;
    const dz = target.z - z;
    const len = Math.hypot(dx, dz) || 1;
    const speed = flaming ? 16 : 20;
    this.projectiles.push({
      mesh: meshA, x, y, z,
      vx: (dx / len) * speed,
      vz: (dz / len) * speed,
      dmg, flaming, splash, life: 2.2, target,
    });
  }

  _enemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) {
        e.dying -= dt;
        const s = Math.max(0.01, e.dying / 0.35);
        e.mesh.scale.setScalar(e.base * s);
        if (e.dying <= 0) {
          this.scene.remove(e.mesh);
          this.enemies.splice(i, 1);
        }
        continue;
      }
      const toPlayer = hypot(e.x - this.player.x, e.z - this.player.z);
      let tx = 0.1;
      let tz = -1.55;
      if (toPlayer < 5.2) { tx = this.player.x; tz = this.player.z; }
      let dx = tx - e.x;
      let dz = tz - e.z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      const nx = e.x + dx * e.speed * dt;
      const nz = e.z + dz * e.speed * dt;
      const rad = e.kind === 'wolf' ? 0.38 : e.kind === 'alpha' ? 0.85 : 0.6;
      if (!this.blocked(nx, nz, rad)) { e.x = nx; e.z = nz; }
      else if (!this.blocked(nx, e.z, rad)) e.x = nx;
      else if (!this.blocked(e.x, nz, rad)) e.z = nz;
      else this._chewWalls(e, dt);
      if (toPlayer < rad + 0.55 && this.player.inv <= 0) {
        const dmg = e.kind === 'wolf' ? 6 : e.kind === 'alpha' ? 16 : 10;
        this.player.hp -= dmg;
        this.player.inv = 0.55;
        this.shake = Math.max(this.shake, e.kind === 'wolf' ? 0.08 : 0.18);
        this.audio.hit();
        if (this.player.hp <= 0) {
          this.player.hp = 68;
          this.player.inv = 0.9;
          this.shake = Math.max(this.shake, 0.3);
        }
      }
      if (e.hit > 0) {
        e.hit = Math.max(0, e.hit - dt);
        this._flash(e.mesh, 0.75);
        e.wasHit = true;
      } else if (e.wasHit) {
        this._flash(e.mesh, 0);
        e.wasHit = false;
      }
      e.mesh.position.set(e.x, 0, e.z);
      e.mesh.rotation.y = Math.atan2(dx, dz);
      const bob = Math.sin(this.time * (e.kind === 'wolf' ? 14 : 8) + e.x) ;
      if (e.mesh.userData.legs) {
        e.mesh.userData.legs.forEach((leg, idx) => {
          leg.rotation.x = bob * (idx % 2 ? 0.5 : -0.5);
        });
      }
    }
    for (let a = 0; a < this.enemies.length; a++) {
      for (let b = a + 1; b < this.enemies.length; b++) {
        const A = this.enemies[a];
        const B = this.enemies[b];
        if (!A.alive || !B.alive) continue;
        const dx = B.x - A.x;
        const dz = B.z - A.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.01 && d < 0.85) {
          const p = (0.85 - d) * 0.5;
          A.x -= (dx / d) * p;
          A.z -= (dz / d) * p;
          B.x += (dx / d) * p;
          B.z += (dz / d) * p;
        }
      }
    }
  }

  _chewWalls(e, dt) {
    for (const w of this.walls) {
      if (w.tier <= 0 || w.hp <= 0) continue;
      if (!overlapWall(e.x, e.z, 0.7, w)) continue;
      const dps = e.kind === 'wolf' ? 8 : e.kind === 'alpha' ? 26 : 16;
      w.hp -= dps * dt;
      if (w.hp <= 0) this._breach(w);
      return;
    }
  }

  _breach(w) {
    w.hp = 0;
    w.broken = true;
    if (w.mesh) w.mesh.rotation.z = 1.15;
    this.shake = Math.max(this.shake, 0.22);
    this.audio.hit();
    const padMesh = makePad('wood');
    padMesh.position.set(w.x, 0, w.z + 0.9);
    this.scene.add(padMesh);
    this.pads.push({
      id: `repair-${w.x}-${w.z}`,
      x: w.x,
      z: w.z + 0.9,
      kind: 'wood',
      left: { cash: 0, wood: 4, meat: 0, gold: 0 },
      mesh: padMesh,
      done: false,
      repair: true,
      wall: w,
      req: null,
    });
  }

  _projectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.target && p.target.alive) {
        const dx = p.target.x - p.x;
        const dz = p.target.z - p.z;
        const len = Math.hypot(dx, dz) || 1;
        const speed = Math.hypot(p.vx, p.vz);
        const wantX = (dx / len) * speed;
        const wantZ = (dz / len) * speed;
        const k = 1 - Math.exp(-7 * dt);
        p.vx += (wantX - p.vx) * k;
        p.vz += (wantZ - p.vz) * k;
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.y = 1.05 + Math.sin(p.life * 18) * 0.05;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = Math.atan2(p.vx, p.vz);
      let hit = null;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (hypot(e.x - p.x, e.z - p.z) < (e.kind === 'wolf' ? 0.55 : 0.8)) { hit = e; break; }
      }
      if (hit || p.life <= 0 || p.z < -18) {
        if (hit) this._hurt(hit, p.dmg, p.flaming);
        if (p.splash > 0) {
          for (const e of this.enemies) {
            if (!e.alive || e === hit) continue;
            if (hypot(e.x - p.x, e.z - p.z) < p.splash) this._hurt(e, Math.ceil(p.dmg * 0.6), true);
          }
        }
        if (p.flaming) this.fx.burst(p.x, p.y, p.z, 0xff8844, 7, 2.4, 0.08);
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  _hurt(e, dmg, fire) {
    if (!e.alive) return;
    e.hp -= dmg;
    e.hit = 0.12;
    this.fx.burst(e.x, 0.6, e.z, fire ? 0xffaa55 : 0xff5566, 4, 1.8, 0.07);
    if (e.hp <= 0) this._kill(e);
  }

  _kill(e) {
    if (!e.alive) return;
    e.alive = false;
    e.dying = 0.35;
    this.stats.kills += 1;
    this.fx.splat(e.x, e.z);
    this.fx.burst(e.x, 0.5, e.z, 0xe23b3b, 8, 2.6, 0.1);
    this.fx.burst(e.x, 0.4, e.z, 0xf7f7f7, 5, 1.6, 0.08);
    const drops = e.kind === 'wolf' ? 2 : e.kind === 'alpha' ? 8 : 3;
    for (let i = 0; i < drops; i++) {
      const m = makeMeat();
      const ang = (i / drops) * Math.PI * 2;
      const x = e.x + Math.cos(ang) * 0.35;
      const z = e.z + Math.sin(ang) * 0.35;
      m.position.set(x, 0.25, z);
      this.scene.add(m);
      this.pickups.push({ x, z, mesh: m, life: 40 });
    }
    this.audio.beast(e.kind === 'wolf' ? 'wolf' : 'bear');
    this.shake = Math.max(this.shake, e.kind === 'wolf' ? 0.05 : 0.16);
    if (e.kind === 'alpha') {
      this.alphaAlive = false;
      this.playBeat('ending');
      this.blizzard = 0.28;
    }
  }

  _flash(root, amount) {
    root.traverse((o) => {
      if (!o.isMesh || !o.material || !o.material.emissive || !o.userData.baseEm) return;
      if (amount > 0) {
        o.material.emissive.set(0xffffff);
        o.material.emissiveIntensity = amount;
      } else {
        o.material.emissive.copy(o.userData.baseEm);
        o.material.emissiveIntensity = o.userData.baseEmI;
      }
    });
  }

  _defenses(dt) {
    for (const b of this.ballistas) {
      const target = this._nearestEnemyTo(b.x, b.z, 15);
      if (target) {
        const yaw = Math.atan2(target.x - b.x, target.z - b.z);
        b.yaw = yaw;
        b.mesh.userData.head.rotation.y = yaw;
      }
      b.cd -= dt;
      if (target && b.cd <= 0) {
        b.cd = 0.9;
        this._launchArrow(b.x, 1.15, b.z, target, 26, true, 1.35);
        this.audio.whoosh();
        b.mesh.userData.light.intensity = 4;
      } else if (b.mesh.userData.light.intensity > 1.2) {
        b.mesh.userData.light.intensity += (1.2 - b.mesh.userData.light.intensity) * Math.min(1, dt * 6);
      }
    }
    for (const blade of this.blades) {
      const dps = blade.spin * 16;
      blade.mesh.userData.blades.rotation.y += blade.spin * dt;
      blade.mesh.userData.crank.rotation.y = blade.angle;
      if (blade.spin > 2) {
        if (Math.random() < dt * 8) this.fx.burst(blade.x, 0.3, blade.z, 0xf4f7fb, 1, 2.2, 0.06);
        if (Math.random() < dt * 6) this.fx.burst(blade.x + (Math.random() - 0.5), 0.45, blade.z, 0xffdd99, 1, 1.5, 0.05);
      }
      if (dps < 8) continue;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (hypot(e.x - blade.x, e.z - blade.z) < 3.55) this._hurt(e, dps * dt, false);
      }
    }
  }

  _waves(dt) {
    if (this.finalePending) {
      this.finaleTimer -= dt;
      this.blizzard = Math.min(1, this.blizzard + dt * 0.45);
      if (this.finaleTimer <= 0) {
        this.finalePending = false;
        this.alphaAlive = true;
        this.playBeat('alpha');
        this._spawnWave(8, 3, true);
        this.shake = 0.55;
        this.audio.beast('alpha');
      }
      return;
    }
    if (!this.combatOn || this.alphaAlive) return;
    this.waveTime -= dt;
    if (this.waveTime > 0) return;
    if (this.enemies.filter((e) => e.alive).length >= 14) {
      this.waveTime = 4;
      return;
    }
    this.waveIndex += 1;
    this.stats.waves += 1;
    const n = this.waveIndex + this.chapter;
    const wolves = Math.min(12, 2 + Math.floor(n * 0.8));
    const bears = n >= 4 ? Math.min(4, Math.floor((n - 2) / 3)) : 0;
    this._spawnWave(wolves, bears, false);
    this.waveTime = this.endless ? 12 : Math.max(11, 20 - this.chapter * 1.4);
    if (this.chapter >= 4 && this.waveIndex % 2 === 0) this.blizzard = Math.min(0.55, this.blizzard + 0.08);
    else this.blizzard = Math.max(this.endless ? 0.22 : 0, this.blizzard - 0.05);
  }

  _spawnWave(wolves, bears, alpha) {
    for (let i = 0; i < wolves; i++) this._spawn('wolf', (Math.random() - 0.5) * 14, -12.5 - Math.random() * 2);
    for (let i = 0; i < bears; i++) this._spawn('bear', (Math.random() - 0.5) * 10, -13.5 - Math.random());
    if (this.chapter >= 4) {
      this._spawn('wolf', -12, -8);
      this._spawn('wolf', 12, -8);
    }
    if (alpha) this._spawn('alpha', 0.2, -13.2);
  }

  _spawn(kind, x, z) {
    const meshE = kind === 'wolf' ? makeWolf() : makeBear(kind === 'alpha');
    meshE.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material = o.material.clone();
        if (o.material.emissive) {
          o.userData.baseEm = o.material.emissive.clone();
          o.userData.baseEmI = o.material.emissiveIntensity || 0;
        }
      }
    });
    const base = kind === 'alpha' ? 1.35 : kind === 'wolf' ? 1.18 : 1.08;
    meshE.scale.setScalar(base);
    meshE.position.set(x, 0, z);
    const bar = makeBar();
    bar.position.y = kind === 'wolf' ? 1.05 : kind === 'alpha' ? 1.9 : 1.45;
    meshE.add(bar);
    this.scene.add(meshE);
    const hp = kind === 'wolf' ? 18 : kind === 'alpha' ? 360 : 68;
    const speed = kind === 'wolf' ? 4.35 : kind === 'alpha' ? 3.15 : 2.45;
    this.enemies.push({ kind, x, z, hp, max: hp, speed, mesh: meshE, bar, alive: true, dying: 0, hit: 0, base });
    if (kind !== 'wolf') this.audio.beast(kind === 'alpha' ? 'alpha' : 'bear');
  }

  _cart(dt) {
    if (!this.cartOn) return;
    this.cartU += dt * 0.18;
    const u = (Math.sin(this.cartU * Math.PI * 2) + 1) / 2;
    const p = trackPoint(u);
    const ahead = trackPoint(Math.min(1, u + 0.01));
    const cart = this.cartRoot.userData.cart;
    cart.position.set(p.x, 0, p.z);
    cart.rotation.y = Math.atan2(ahead.x - p.x, ahead.z - p.z);
    this.cartPay -= dt;
    if (this.cartPay <= 0) {
      this.cartPay = 3.1;
      this.fx.fly('gold', { x: p.x, y: 0.6, z: p.z }, { x: 11.6, y: 0.5, z: 0.35 }, () => {
        this.resources.gold += 1;
        this.bump = 'gold';
        this.audio.coin();
      });
    }
  }

  _storyHooks() {
    if (this.stats.chopped > 0) this.playBeat('firstWood');
    if (this.stats.kills > 0) this.playBeat('firstBlood');
  }

  _queues(dt) {
    if (!this.banner && this.bannerQueue.length) {
      const b = this.bannerQueue.shift();
      this.banner = { ...b, ttl: 4.5 };
    }
    if (this.banner) {
      this.banner.ttl -= dt;
      if (this.banner.ttl <= 0) this.banner = null;
    }
    if (!this.bubble && this.bubbleQueue.length) {
      const b = this.bubbleQueue.shift();
      this.bubble = { ...b, ttl: 3.7 };
    }
    if (this.bubble) {
      this.bubble.ttl -= dt;
      if (this.bubble.ttl <= 0) this.bubble = null;
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      this.floats[i].life -= dt;
      this.floats[i].y += dt * 0.8;
      if (this.floats[i].life <= 0) this.floats.splice(i, 1);
    }
  }

  _goalPad() {
    const repair = this.pads.find((p) => p.repair && !p.done);
    if (repair) return repair;
    return this.pads.find((p) => !p.repair && !p.done && (!p.req || this.done.has(p.req))) || null;
  }

  _deficit(pad) {
    return {
      cash: Math.max(0, pad.left.cash - this.resources.cash),
      wood: Math.max(0, pad.left.wood - this.resources.wood),
      meat: Math.max(0, pad.left.meat - this.resources.meat),
      gold: Math.max(0, pad.left.gold - this.resources.gold),
    };
  }

  _canAfford(pad) {
    const d = this._deficit(pad);
    return d.cash === 0 && d.wood === 0 && d.meat === 0 && d.gold === 0;
  }

  computeGuide() {
    const goal = this._goalPad();
    const def = goal ? this._deficit(goal) : { cash: 0, wood: 0, meat: 0, gold: 0 };
    const carried = this.carry.wood + this.carry.gold;
    if (goal && this._canAfford(goal) && carried < 10) return { x: goal.x, z: goal.z };
    if (this.carry.wood > 0) {
      if (def.wood > 0 && def.cash / 2 <= def.wood) return { x: -2.55, z: 1.05 };
      return { x: 2.35, z: 1.15 };
    }
    if (this.carry.gold > 0) {
      if (def.gold > 0 && def.cash / 2 < def.gold * 4) return { x: 11.6, z: 0.35 };
      return { x: 2.35, z: 1.15 };
    }
    const meat = this.pickups[0];
    if (meat && (def.meat > 0 || this.resources.meat < 2)) return { x: meat.x, z: meat.z };
    if (goal && this._canAfford(goal)) return { x: goal.x, z: goal.z };
    const threat = this.enemies.some((e) => e.alive && e.z > -8.2);
    if (threat && this.blades.length && this.carry.wood + this.carry.gold === 0 && !(goal && (def.wood > 0 || def.cash > 0 || def.gold > 0))) {
      return this._orbitPoint();
    }
    if (goal && def.gold > 0 && this.veinOpen) {
      const v = this._nearestVein();
      if (v) return { x: v.x, z: v.z };
    }
    if (goal && def.meat > 0 && this.combatOn) {
      const e = this._nearestEnemy(40);
      if (e) return { x: e.x, z: Math.min(e.z + 5.4, -1) };
    }
    if (threat && this.combatOn) {
      const e = this._nearestEnemy(40);
      if (e) return { x: e.x, z: e.z + 5.2 };
    }
    const tree = this._nearestTree();
    if (tree) return { x: tree.x, z: tree.z };
    if (goal) return { x: goal.x, z: goal.z };
    return { x: 0.3, z: 2.4 };
  }

  _orbitPoint() {
    this.orbit += 0.18;
    const b = this.blades[0];
    return { x: b.x + Math.cos(this.orbit) * 1.05, z: b.z + Math.sin(this.orbit) * 1.05 };
  }

  _nearestTree() {
    let best = null;
    let bestD = 1e9;
    for (const t of this.trees) {
      if (t.phase !== 'up') continue;
      const d = hypot(t.x - this.player.x, t.z - this.player.z);
      if (d < bestD) { best = t; bestD = d; }
    }
    return best;
  }

  _nearestVein() {
    let best = null;
    let bestD = 1e9;
    for (const v of this.veins) {
      if (v.phase !== 'up') continue;
      const d = hypot(v.x - this.player.x, v.z - this.player.z);
      if (d < bestD) { best = v; bestD = d; }
    }
    return best;
  }

  _nearestEnemy(range) {
    return this._nearestEnemyTo(this.player.x, this.player.z, range);
  }

  _nearestEnemyTo(x, z, range) {
    let best = null;
    let bestD = range;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = hypot(e.x - x, e.z - z);
      if (d < bestD) { best = e; bestD = d; }
    }
    return best;
  }

  _animate(dt, live) {
    const moving = Math.hypot(this.player.vx, this.player.vz);
    const meshP = this.playerMesh;
    meshP.position.set(this.player.x, Math.abs(Math.sin(this.time * 11)) * 0.045 * Math.min(1, moving / 3), this.player.z);
    const targetYaw = this.player.yaw;
    let dy = targetYaw - meshP.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    meshP.rotation.y += dy * Math.min(1, dt * 10);
    const ud = meshP.userData;
    const swing = this.chopping ? Math.sin(this.time * 22) : 0;
    ud.axe.rotation.x = -1.15 * Math.max(0, swing);
    ud.axe.rotation.z = 0.35 - Math.max(0, swing) * 0.4;
    ud.legL.position.y = 0.38 + Math.sin(this.time * 12) * 0.04 * Math.min(1, moving / 2);
    ud.legR.position.y = 0.38 + Math.sin(this.time * 12 + Math.PI) * 0.04 * Math.min(1, moving / 2);
    ud.tail.rotation.z = Math.sin(this.time * 4) * 0.25;

    this.swayV += -this.player.vx * dt * 4.2;
    this.swayXV += -this.player.vz * dt * 4.2;
    this.swayV += -this.sway * 16 * dt;
    this.swayXV += -this.swayX * 16 * dt;
    this.swayV *= Math.exp(-2.4 * dt);
    this.swayXV *= Math.exp(-2.4 * dt);
    this.sway += this.swayV * dt;
    this.swayX += this.swayXV * dt;
    const height = (this.carry.wood + this.carry.gold) / 9;
    ud.stack.rotation.z = this.sway * (0.22 + height * 0.55);
    ud.stack.rotation.x = this.swayX * (0.18 + height * 0.4);
    const shownW = Math.min(this.woodSlots.length, this.carry.wood);
    const shownG = Math.min(this.goldSlots.length, this.carry.gold);
    this.woodSlots.forEach((m, i) => {
      m.visible = i < shownW;
      m.position.set(Math.sin(i * 1.7) * 0.02, 0.12 + i * 0.095, 0);
      m.rotation.y = i * 0.5;
    });
    this.goldSlots.forEach((m, i) => {
      m.visible = i < shownG;
      m.position.set(0, 0.2 + shownW * 0.095 + i * 0.14, 0);
      m.rotation.y += dt;
    });

    this._showPile(this.cashPile, Math.min(40, Math.ceil(this.resources.cash / 2)));
    this._showPile(this.woodPile, Math.min(20, this.resources.wood));
    this._showPile(this.meatPile, Math.min(16, this.resources.meat));
    this._showPile(this.goldPile, Math.min(16, this.resources.gold));

    if (this.saw.userData.disc) this.saw.userData.disc.rotation.y += dt * (this.sellHot > 0 ? 18 : 0.4);

    if (this.lit) {
      const flick = 0.75 + Math.sin(this.time * 15) * 0.18 + Math.sin(this.time * 27) * 0.08;
      this.brazier.userData.light.intensity = 7 * flick;
      this.brazier.userData.flame.visible = true;
      this.brazier.userData.flame.scale.y = 0.85 + flick * 0.35;
      if (live && Math.random() < dt * 4) this.fx.burst(0.15, 0.8, -1.55, 0xffaa44, 1, 0.8, 0.05);
    } else {
      this.brazier.userData.light.intensity = 0;
    }

    for (const t of this.trees) {
      if (t.phase === 'falling') {
        t.fall += dt / 0.45;
        t.mesh.rotation.z = Math.min(1, t.fall) * 1.35;
        if (t.fall >= 1) {
          t.phase = 'stump';
          t.timer = 12;
          t.mesh.visible = false;
          t.stump.visible = true;
        }
      } else if (t.phase === 'stump') {
        t.timer -= dt;
        if (t.timer <= 0) {
          t.phase = 'regrow';
          t.timer = 0;
          t.mesh.visible = true;
          t.mesh.rotation.z = 0;
          t.mesh.scale.setScalar(0.05);
          t.stump.visible = false;
        }
      } else if (t.phase === 'regrow') {
        t.timer += dt / 1.3;
        t.mesh.scale.setScalar(Math.min(1, t.timer));
        if (t.timer >= 1) {
          t.phase = 'up';
          t.hp = 3;
          t.mesh.scale.setScalar(1);
        }
      }
      if (t.wobble > 0) {
        t.wobble = Math.max(0, t.wobble - dt * 2.2);
        t.mesh.rotation.x = Math.sin(this.time * 28) * 0.08 * t.wobble;
      }
      this._pop(t.mesh, dt);
    }
    for (const v of this.veins) {
      if (v.phase === 'down') {
        v.timer -= dt;
        if (v.timer <= 0) {
          v.phase = 'up';
          v.hp = 3;
          v.mesh.visible = true;
          v.mesh.userData.gleam.visible = this.veinOpen;
        }
      }
      if (v.wobble > 0) {
        v.wobble = Math.max(0, v.wobble - dt * 2);
        v.mesh.rotation.z = Math.sin(this.time * 30) * 0.06 * v.wobble;
      }
    }

    this.warmth = this.fed ? 1 : Math.min(0.72, this.meatEver / 8);
    this.survivors.forEach((s, i) => {
      const shiver = (1 - this.warmth) * Math.sin(this.time * 16 + i) * 0.05;
      s.mesh.rotation.z = shiver;
      if (this.fed && (i === 0 || i === 3)) {
        const t = (Math.sin(this.time * 0.35 + i) + 1) / 2;
        const gx = i === 0 ? 0.9 : 4.2;
        const gz = i === 0 ? -0.4 : 2.2;
        s.x = s.homeX + (gx - s.homeX) * t * 0.55;
        s.z = s.homeZ + (gz - s.homeZ) * t * 0.55;
        s.mesh.rotation.y = Math.atan2(gx - s.x, gz - s.z);
      }
      s.mesh.position.set(s.x, 0, s.z);
      if (s.mesh.userData.arm) {
        s.mesh.userData.arm.rotation.x = this.warmth * Math.sin(this.time * 2.2 + i) * 0.7;
      }
    });

    if (this.pot.visible && this.pot.userData.steam) {
      this.pot.userData.steam.position.y = 0.6 + Math.sin(this.time * 3) * 0.05;
      this.pot.userData.steam.material.opacity = 0.25 + Math.sin(this.time * 5) * 0.1;
    }

    if (this.reveals.monolith > 0) {
      this.reveals.monolith = Math.min(1, this.reveals.monolith + dt * 0.35);
      const u = this.reveals.monolith;
      this.monolith.scale.setScalar(u);
      this.mound.scale.setScalar(0.42 * (1 - u * 0.85));
      const pulse = 0.6 + Math.sin(this.time * (this.alphaAlive ? 6 : 2)) * 0.3;
      this.monolith.userData.light.intensity = (this.endless ? 2.2 : 6) * pulse * u;
      if (this.monolith.userData.core.material.emissiveIntensity !== undefined) {
        this.monolith.userData.core.material.emissiveIntensity = (this.endless ? 0.25 : 0.85) * pulse;
      }
    }

    const g = this.guideAt;
    if (g && this.started && hypot(g.x - this.player.x, g.z - this.player.z) > 1.6) {
      this.arrowMark.visible = true;
      this.arrowMark.position.set(g.x, 1.55 + Math.sin(this.time * 4) * 0.15, g.z);
    } else this.arrowMark.visible = false;

    for (const pad of this.pads) {
      const on = this._padActive(pad);
      pad.mesh.visible = on;
      if (!on) continue;
      pad.mesh.userData.icon.position.y = 1.15 + Math.sin(this.time * 3 + pad.x) * 0.08;
      pad.mesh.userData.icon.rotation.y += dt;
      this._pop(pad.mesh, dt);
    }
    for (const w of this.walls) if (w.mesh) this._pop(w.mesh, dt);
    for (const b of this.ballistas) this._pop(b.mesh, dt);
    for (const b of this.blades) this._pop(b.mesh, dt);
    this._pop(this.crate, dt);
    this._pop(this.tower, dt);
    this._pop(this.warnSign, dt);
    this._pop(this.pot, dt);

    if (this.camera) {
      for (const e of this.enemies) {
        if (!e.bar) continue;
        e.bar.visible = e.alive;
        const ratio = Math.max(0, e.hp / e.max);
        e.bar.userData.fg.scale.x = Math.max(0.02, ratio);
        e.bar.userData.fg.position.x = (ratio - 1) * 0.43;
        e.bar.lookAt(this.camera.position);
      }
    }

    this._collectLabels();
    this.fx.update(dt);
  }

  _pop(obj, dt) {
    if (!obj || obj.userData.pop === undefined || obj.userData.pop >= 1) return;
    obj.userData.pop += dt / 0.38;
    if (obj.userData.pop < 0) {
      obj.scale.setScalar(0.001);
      return;
    }
    const t = Math.min(1, obj.userData.pop);
    const s = Math.sin(t * Math.PI * 0.5);
    const over = Math.sin(t * Math.PI) * 0.14 * (1 - t);
    obj.scale.setScalar(Math.max(0.001, s + over));
  }

  _collectLabels() {
    const labels = [];
    for (const pad of this.pads) {
      if (!this._padActive(pad)) continue;
      const bits = [];
      for (const k of RES) {
        if (pad.left[k] > 0) bits.push(`<i class="mini ${k}"></i>${pad.left[k]}`);
      }
      labels.push({ x: pad.x, y: 1.85, z: pad.z, html: bits.join(' '), cls: 'tag' });
    }
    const carried = this.carry.wood + this.carry.gold;
    if (carried > 0) {
      const bits = [];
      if (this.carry.wood) bits.push(`<i class="mini wood"></i>${this.carry.wood}`);
      if (this.carry.gold) bits.push(`<i class="mini gold"></i>${this.carry.gold}`);
      labels.push({ x: this.player.x, y: 2.15 + Math.min(16, carried) * 0.05, z: this.player.z, html: bits.join(' '), cls: 'tag carry' });
    }
    if (this.bubble) {
      const who = this.survivors.find((s) => s.id === this.bubble.who) || this.survivors[0];
      labels.push({ x: who.x, y: 2.05, z: who.z, html: this.bubble.text, cls: 'bubble' });
    }
    this.labels = labels;
  }

  archReport() {
    const reachable = this._flood();
    const bad = [];
    const points = [{ id: 'spawn', x: 0.35, z: 3.35 }];
    for (const p of this.pads) {
      if (p.repair && p.done) continue;
      if (!p.repair && p.done) continue;
      points.push({ id: p.id, x: p.x, z: p.z });
    }
    points.push({ id: 'player', x: this.player.x, z: this.player.z });
    for (const p of points) {
      if (!reachable.has(this._cell(p.x, p.z))) bad.push({ id: p.id, x: round(p.x), z: round(p.z), unreachable: true });
    }
    return bad;
  }

  _cell(x, z) {
    const ix = Math.round((x + 18) / 0.55);
    const iz = Math.round((z + 18) / 0.55);
    return `${ix},${iz}`;
  }

  _flood() {
    const seen = new Set();
    const q = [[0.35, 3.35]];
    seen.add(this._cell(0.35, 3.35));
    const dirs = [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]];
    while (q.length) {
      const [x, z] = q.pop();
      for (const [dx, dz] of dirs) {
        const nx = x + dx;
        const nz = z + dz;
        if (nx < -19 || nx > 19 || nz < -15.5 || nz > 15.5) continue;
        const key = this._cell(nx, nz);
        if (seen.has(key)) continue;
        if (this._cellBlocked(nx, nz)) continue;
        seen.add(key);
        q.push([nx, nz]);
      }
    }
    return seen;
  }

  _cellBlocked(x, z) {
    for (const w of this.walls) {
      if (w.tier > 0 && w.hp > 0 && overlapWall(x, z, 0.28, w)) return true;
    }
    return false;
  }

  snapshot() {
    return {
      chapter: this.chapter,
      endless: this.endless,
      resources: { ...this.resources },
      carry: { ...this.carry },
      stats: { ...this.stats },
      done: [...this.done],
      beats: [...this.seen],
      journal: this.journal.length,
      enemies: this.enemies.filter((e) => e.alive).length,
      blades: this.blades.map((b) => ({ spin: b.spin })),
      ballistas: this.ballistas.length,
      brick: this.walls.filter((w) => w.tier === 2).length,
      woodWalls: this.walls.filter((w) => w.tier === 1).length,
      lit: this.lit,
      combatOn: this.combatOn,
    };
  }

  debugConquer() {
    for (const def of PAD_DEFS) {
      if (!this.done.has(def.id)) this.completePad(def.id, true);
    }
    for (const e of this.enemies) {
      if (e.alive) this._kill(e);
    }
    this.alphaAlive = false;
    this.finalePending = false;
    this.playBeat('ending');
  }

  save() {
    if (this.fresh) return;
    try {
      const data = {
        resources: this.resources,
        carry: this.carry,
        done: [...this.done],
        seen: [...this.seen],
        stats: this.stats,
        chapter: this.chapter,
        endless: this.endless,
        meatEver: this.meatEver,
        fed: this.fed,
        waveIndex: this.waveIndex,
        player: { x: this.player.x, z: this.player.z, hp: this.player.hp },
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch { /* ignore quota */ }
  }

  load() {
    let data = null;
    try {
      data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    } catch { data = null; }
    if (!data || !data.done) return;
    for (const id of data.done) {
      if (PAD_DEFS.some((p) => p.id === id)) this.completePad(id, true);
    }
    this.seen.clear();
    this.journal = [];
    for (const id of data.seen || []) this.playBeat(id, true);
    this.resources = { ...this.resources, ...data.resources };
    this.carry = { wood: 0, gold: 0, ...data.carry };
    this.stats = { ...this.stats, ...data.stats };
    this.chapter = data.chapter || this.chapter;
    this.endless = !!data.endless;
    this.meatEver = data.meatEver || 0;
    this.fed = !!data.fed;
    this.waveIndex = data.waveIndex || 0;
    if (data.player) {
      this.player.x = data.player.x;
      this.player.z = data.player.z;
      this.player.hp = data.player.hp ?? 100;
    }
    this.loaded = true;
    if (this.combatOn) this.waveTime = 6;
  }
}

const ARROW_RANGE = 12.5;

function round(n) {
  return Math.round(n * 10) / 10;
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}
