import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clamp, lerp, smooth } from './util.js';

const EYE = 1.68, RADIUS = 0.45;

/** Camera behaviour: orbiting a place, flying between places, and walking. */
export class CameraRig {
  constructor(camera, dom, solids, reduced) {
    Object.assign(this, { camera, dom, solids, reduced });
    this.mode = 'orbit'; this.flight = null; this.keys = new Set(); this.stick = { x: 0, y: 0 };
    this.ground = () => 0; this.pace = 5; this.free = false; // set per mode: floor height, walking speed, no building hull
    this.yaw = 0; this.pitch = 0; this.vel = new THREE.Vector2(); this.bob = 0; this.drift = 0;
    const o = (this.orbit = new OrbitControls(camera, dom));
    Object.assign(o, { enableDamping: true, dampingFactor: 0.07, minDistance: 6, maxDistance: 330, maxPolarAngle: Math.PI * 0.6, zoomSpeed: 0.8, rotateSpeed: 0.55, panSpeed: 0.7, screenSpacePanning: false, zoomToCursor: false });
    o.addEventListener('start', () => this.onUserMove?.());
    this._look();
  }

  _look() {
    let id = null, px = 0, py = 0;
    this.dom.addEventListener('pointerdown', (e) => { if (this.mode !== 'walk' || id !== null) return; this.onUserMove?.(); id = e.pointerId; px = e.clientX; py = e.clientY; this.dom.setPointerCapture(id); });
    this.dom.addEventListener('pointermove', (e) => {
      if (this.mode !== 'walk' || e.pointerId !== id) return;
      const k = e.pointerType === 'touch' ? 0.0052 : 0.0034;
      this.yaw += (e.clientX - px) * k; this.pitch = clamp(this.pitch + (e.clientY - py) * k, -1.3, 1.35); px = e.clientX; py = e.clientY;
    });
    const end = (e) => { if (e.pointerId === id) id = null; };
    this.dom.addEventListener('pointerup', end); this.dom.addEventListener('pointercancel', end);
    addEventListener('blur', () => this.keys.clear());
  }

  /** Flies on an arc around the building, so the camera never cuts through it. */
  flyTo(cam, at, seconds = 2.8, done) {
    const from = this.camera.position.clone(), to = new THREE.Vector3(...cam);
    const dir = this.camera.getWorldDirection(new THREE.Vector3());
    const at0 = this.mode === 'walk' ? from.clone().addScaledVector(dir, 25) : this.orbit.target.clone();
    this.mode = 'orbit'; this.orbit.enabled = false;
    const a0 = Math.atan2(from.z, from.x), a1 = Math.atan2(to.z, to.x);
    let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
    const r0 = Math.hypot(from.x, from.z), r1 = Math.hypot(to.x, to.z);
    const swing = Math.abs(da) > 0.7 ? 1 : 0;
    this.flight = {
      t: 0, seconds: this.reduced ? 0.01 : seconds, at0, at1: new THREE.Vector3(...at), done, place: (k, out) => {
        const s = Math.sin(Math.PI * k), a = a0 + da * k;
        const r = lerp(r0, r1, k), rr = swing ? Math.max(r, lerp(r, Math.max(r, 68), Math.min(1, s * 1.6))) : r;
        const arc = out.set(Math.cos(a) * rr, lerp(from.y, to.y, k) + s * swing * Math.abs(da) * 9, Math.sin(a) * rr);
        if (!swing) arc.lerpVectors(from, to, k);
      },
    };
  }

  startWalk({ pos, look }, done) {
    const at = [look[0], 7, look[1]];
    this.flyTo([pos[0], EYE, pos[1]], at, 2.4, () => {
      this.mode = 'walk'; this.orbit.enabled = false; this.vel.set(0, 0);
      const d = this.camera.getWorldDirection(new THREE.Vector3());
      this.yaw = Math.atan2(-d.x, -d.z); this.pitch = Math.asin(d.y); done?.();
    });
  }

  /** Puts a visitor on their feet at once, for moving between rooms. */
  stand([x, z], look) {
    const c = this.camera, y = this.ground(x, z) + EYE;
    this.flight = null; this.mode = 'walk'; this.orbit.enabled = false; this.vel.set(0, 0);
    c.position.set(x, y, z); this.floor = y - EYE;
    const d = new THREE.Vector3(...look).sub(c.position).normalize();
    this.yaw = Math.atan2(-d.x, -d.z); this.pitch = Math.asin(d.y); c.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  /** Cuts straight to an orbit view. */
  cut(cam, at) {
    this.flight = null; this.mode = 'orbit'; this.orbit.enabled = true;
    this.camera.position.set(...cam); this.orbit.target.set(...at); this.orbit.update();
  }

  _blocked(x, z) {
    if (Math.abs(x) > 175 || Math.abs(z) > 175) return true;
    return this.solids.some(([x0, x1, z0, z1]) => x > x0 - RADIUS && x < x1 + RADIUS && z > z0 - RADIUS && z < z1 + RADIUS);
  }

  update(dt) {
    const c = this.camera, f = this.flight;
    if (f) {
      f.t = Math.min(1, f.t + dt / f.seconds);
      const k = smooth(f.t);
      f.place(k, c.position);
      this.orbit.target.lerpVectors(f.at0, f.at1, k); c.lookAt(this.orbit.target);
      if (f.t === 1) { this.flight = null; this.orbit.enabled = true; this.orbit.update(); f.done?.(); }
      return;
    }
    if (this.mode === 'walk') {
      const K = this.keys, on = (...n) => n.some((k) => K.has(k));
      if (on('KeyQ')) this.yaw += dt * 1.6; if (on('KeyE')) this.yaw -= dt * 1.6;
      const x = clamp((on('KeyD', 'ArrowRight') ? 1 : 0) - (on('KeyA', 'ArrowLeft') ? 1 : 0) + this.stick.x, -1, 1);
      const y = clamp((on('KeyW', 'ArrowUp') ? 1 : 0) - (on('KeyS', 'ArrowDown') ? 1 : 0) + this.stick.y, -1, 1);
      const l = Math.max(1, Math.hypot(x, y)), speed = this.pace * (on('ShiftLeft', 'ShiftRight') ? 2.2 : 1);
      const s = Math.sin(this.yaw), q = Math.cos(this.yaw), e = 1 - Math.exp(-dt * 9);
      this.vel.x += (((q * x - s * y) / l) * speed - this.vel.x) * e; this.vel.y += (((-s * x - q * y) / l) * speed - this.vel.y) * e;
      const steps = Math.max(1, Math.ceil((this.vel.length() * dt) / 0.3)); // small steps so nobody runs through a wall
      for (let i = 0; i < steps; i++) {
        const nx = c.position.x + (this.vel.x * dt) / steps, nz = c.position.z + (this.vel.y * dt) / steps;
        if (!this._blocked(nx, c.position.z)) c.position.x = nx; else this.vel.x = 0;
        if (!this._blocked(c.position.x, nz)) c.position.z = nz; else this.vel.y = 0;
      }
      this.bob += this.vel.length() * dt * 1.7;
      const floor = this.ground(c.position.x, c.position.z);
      this.floor = Math.abs(floor - (this.floor ?? floor)) > 3 ? floor : lerp(this.floor ?? floor, floor, 1 - Math.exp(-dt * 14));
      c.position.y = this.floor + EYE + (this.reduced ? 0 : Math.sin(this.bob) * 0.03);
      this.yaw += this.drift * dt * 0.12;
      c.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      return;
    }
    this.orbit.autoRotate = this.drift !== 0; this.orbit.autoRotateSpeed = this.drift;
    this.orbit.update(dt);
    const t = this.orbit.target; t.set(clamp(t.x, -140, 150), clamp(t.y, 0, 30), clamp(t.z, -140, 140));
    if (this.free) return;
    if (c.position.y < 1.4) c.position.y = 1.4;
    // Keep the lens out of the building
    if (Math.abs(c.position.x) < 42 && Math.abs(c.position.z) < 17 && c.position.y < 31) {
      if (c.position.y > 24) c.position.y = 31;
      else if (Math.abs(c.position.z) / 17 > Math.abs(c.position.x) / 42) c.position.z = Math.sign(c.position.z || 1) * 17;
      else c.position.x = Math.sign(c.position.x) * 42;
      c.lookAt(t);
    }
  }
}
