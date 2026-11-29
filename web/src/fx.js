// Particles, flying loot and cartoon splatters.
import * as THREE from 'three';
import { makeLog, makeCashBill, makeNugget, makeMeat } from './models.js';

const MAKERS = { wood: makeLog, cash: makeCashBill, gold: makeNugget, meat: makeMeat };

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.parts = [];
    this.flyers = [];
    this.splats = [];
    this.partPool = [];
    this.flyPool = { wood: [], cash: [], gold: [], meat: [] };
    this.splatPool = [];
  }

  grabPart() {
    const mesh = this.partPool.pop() || new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    mesh.visible = true;
    this.scene.add(mesh);
    return mesh;
  }

  burst(x, y, z, color, count, speed, size = 0.1) {
    for (let i = 0; i < count; i++) {
      const mesh = this.grabPart();
      mesh.material.color.set(color);
      mesh.scale.setScalar(size * (0.6 + Math.random() * 0.8));
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const up = 1.5 + Math.random() * 3;
      this.parts.push({
        mesh,
        life: 0.35 + Math.random() * 0.35,
        max: 0.55,
        vx: Math.cos(a) * speed * (0.4 + Math.random()),
        vy: up * speed,
        vz: Math.sin(a) * speed * (0.4 + Math.random()),
      });
    }
  }

  smoke(x, y, z) {
    this.burst(x, y, z, 0xf4f7fb, 10, 1.4, 0.16);
    this.burst(x, y + 0.2, z, 0xd5dde6, 6, 0.8, 0.2);
  }

  fly(kind, from, to, onArrive) {
    let mesh = this.flyPool[kind].pop();
    if (!mesh) mesh = MAKERS[kind]();
    mesh.visible = true;
    mesh.position.set(from.x, from.y, from.z);
    this.scene.add(mesh);
    this.flyers.push({
      mesh,
      kind,
      t: 0,
      dur: 0.32 + Math.random() * 0.08,
      from: { ...from },
      to: { ...to },
      onArrive,
      spin: Math.random() * 6,
    });
  }

  splat(x, z) {
    let mesh = this.splatPool.pop();
    if (!mesh) {
      mesh = new THREE.Mesh(
        new THREE.CircleGeometry(0.45, 10),
        new THREE.MeshBasicMaterial({ color: 0xc42828, transparent: true, opacity: 0.85, depthWrite: false }),
      );
      mesh.rotation.x = -Math.PI / 2;
    }
    mesh.visible = true;
    mesh.position.set(x, 0.04, z);
    mesh.scale.setScalar(0.4);
    mesh.material.opacity = 0.85;
    this.scene.add(mesh);
    this.splats.push({ mesh, life: 0.8 });
  }

  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      p.vy -= 9 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 6;
      const k = Math.max(0, p.life / p.max);
      p.mesh.material.opacity = k;
      p.mesh.material.transparent = true;
      if (p.life <= 0 || p.mesh.position.y < 0.02) {
        this.scene.remove(p.mesh);
        p.mesh.visible = false;
        this.partPool.push(p.mesh);
        this.parts.splice(i, 1);
      }
    }
    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      f.t += dt;
      const u = Math.min(1, f.t / f.dur);
      const e = 1 - (1 - u) * (1 - u);
      const arc = Math.sin(u * Math.PI) * 1.3;
      f.mesh.position.set(
        f.from.x + (f.to.x - f.from.x) * e,
        f.from.y + (f.to.y - f.from.y) * e + arc,
        f.from.z + (f.to.z - f.from.z) * e,
      );
      f.mesh.rotation.y += dt * f.spin;
      f.mesh.rotation.x += dt * 2;
      if (u >= 1) {
        if (f.onArrive) f.onArrive();
        this.scene.remove(f.mesh);
        f.mesh.visible = false;
        this.flyPool[f.kind].push(f.mesh);
        this.flyers.splice(i, 1);
      }
    }
    for (let i = this.splats.length - 1; i >= 0; i--) {
      const s = this.splats[i];
      s.life -= dt;
      const u = 1 - s.life / 0.8;
      s.mesh.scale.setScalar(0.4 + u * 1.3);
      s.mesh.material.opacity = Math.max(0, 0.85 * (1 - u));
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        s.mesh.visible = false;
        this.splatPool.push(s.mesh);
        this.splats.splice(i, 1);
      }
    }
  }
}
