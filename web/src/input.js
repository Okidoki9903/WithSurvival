// Floating joystick (touch / mouse) plus WASD, arrows and ZQSD.
const KEY_FWD = new Set(['w', 'z', 'arrowup']);
const KEY_BACK = new Set(['s', 'arrowdown']);
const KEY_LEFT = new Set(['a', 'q', 'arrowleft']);
const KEY_RIGHT = new Set(['d', 'arrowright']);

export class Input {
  constructor(zone, joy, knob) {
    this.zone = zone;
    this.joy = joy;
    this.knob = knob;
    this.keys = new Set();
    this.pointerId = null;
    this.origin = { x: 0, y: 0 };
    this.point = { x: 0, z: 0 };
    this._onDown = (e) => this.down(e);
    this._onMove = (e) => this.move(e);
    this._onUp = (e) => this.up(e);
    this._onKeyDown = (e) => this.key(e, true);
    this._onKeyUp = (e) => this.key(e, false);
    zone.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  key(e, down) {
    const k = e.key.toLowerCase();
    if (KEY_FWD.has(k) || KEY_BACK.has(k) || KEY_LEFT.has(k) || KEY_RIGHT.has(k)) {
      e.preventDefault();
      if (down) this.keys.add(k);
      else this.keys.delete(k);
    }
  }

  down(e) {
    if (this.pointerId !== null) return;
    if (e.target.closest && e.target.closest('button, #journal, #menu, #start')) return;
    this.pointerId = e.pointerId;
    this.origin.x = e.clientX;
    this.origin.y = e.clientY;
    this.joy.style.left = `${e.clientX}px`;
    this.joy.style.top = `${e.clientY}px`;
    this.joy.classList.add('on');
    this.point.x = 0;
    this.point.z = 0;
    this.knob.style.transform = 'translate(-50%, -50%)';
  }

  move(e) {
    if (e.pointerId !== this.pointerId) return;
    const dx = e.clientX - this.origin.x;
    const dy = e.clientY - this.origin.y;
    const max = 54;
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, len / max);
    const nx = (dx / len) * k;
    const ny = (dy / len) * k;
    this.point.x = nx;
    this.point.z = -ny;
    this.knob.style.transform = `translate(calc(-50% + ${nx * max}px), calc(-50% + ${ny * max}px))`;
  }

  up(e) {
    if (e.pointerId !== this.pointerId) return;
    this.pointerId = null;
    this.point.x = 0;
    this.point.z = 0;
    this.joy.classList.remove('on');
  }

  read() {
    let x = this.point.x;
    let z = this.point.z;
    let f = 0;
    let r = 0;
    for (const k of this.keys) {
      if (KEY_FWD.has(k)) f += 1;
      if (KEY_BACK.has(k)) f -= 1;
      if (KEY_RIGHT.has(k)) r += 1;
      if (KEY_LEFT.has(k)) r -= 1;
    }
    x += r;
    z += f;
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z };
  }
}
