import * as THREE from 'three';
import { rng, Batch } from '../util.js';
import { sign, glow } from '../textures.js';
import { emblem } from './building.js';

/** University bus: navy over white over red, as in the campus photographs. Front is +x. */
export function createBus(M, lights) {
  const g = new THREE.Group(), Lb = 5.35, H = 3.15, y0 = 0.42;
  const s = new THREE.Shape();
  s.moveTo(-Lb, y0 + 0.15); s.lineTo(-Lb, H - 0.4); s.quadraticCurveTo(-Lb, H, -Lb + 0.4, H); s.lineTo(Lb - 0.75, H);
  s.quadraticCurveTo(Lb - 0.3, H, Lb - 0.2, H - 0.4); s.lineTo(Lb, 1.45); s.lineTo(Lb, y0 + 0.2); s.quadraticCurveTo(Lb, y0, Lb - 0.2, y0); s.lineTo(-Lb + 0.15, y0);
  const body = new THREE.ExtrudeGeometry(s, { depth: 2.22, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 3, curveSegments: 6 });
  body.translate(0, 0, -1.11);
  const p = body.attributes.position, uv = body.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 5.5) / 11, (p.getY(i) - 0.25) / 3.05);
  const livery = sign(1100, 305, (x, w, h) => {
    const Y = (m) => h - (m - 0.25) * 100;
    x.fillStyle = '#1e2c74'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e8e9ea'; x.fillRect(0, 0, w, Y(2.86));
    x.fillStyle = '#eceef0'; x.fillRect(0, Y(1.16), w, 13);
    x.fillStyle = '#c3322c'; x.fillRect(0, Y(1.03), w, h);
    x.fillStyle = '#1a1d22'; x.fillRect(0, Y(0.5), w, h);
  });
  const paint = new THREE.MeshStandardMaterial({ map: livery, roughness: 0.32, metalness: 0.15 });
  const shell = new THREE.Mesh(body, paint); shell.castShadow = shell.receiveShadow = true; g.add(shell);

  const b = new Batch();
  for (const z of [-1, 1]) {
    const zo = z * 1.255, a = Math.min(zo, zo + z * 0.02), c = Math.max(zo, zo + z * 0.02);
    for (let i = 0; i < 7; i++) b.box(M.glass, -4.95 + i * 1.14, -4.95 + i * 1.14 + 1.06, 1.78, 2.7, a, c);
    b.box(M.glass, 4.15, 4.75, 1.62, 2.7, a, c);
    b.box(M.frame, 3.1, 4.0, 0.6, 2.74, a, c); b.box(M.glass, 3.2, 3.9, 1.4, 2.62, a - 0.005, c + 0.005);
  }
  b.box(M.trim, -3.6, 1.2, 3.24, 3.42, -0.8, 0.8);
  b.box(M.lamp, 5.44, 5.5, 0.95, 1.13, -1.05, -0.7); b.box(M.lamp, 5.44, 5.5, 0.95, 1.13, 0.7, 1.05);
  b.box(M.frame, 5.42, 5.5, 0.78, 0.9, -0.6, 0.6);
  b.build(g);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.42), M.glass);
  ws.position.set(5.42, 2.08, 0); ws.rotation.set(0, Math.PI / 2, 0); ws.rotateX(-0.125); g.add(ws);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.24), new THREE.MeshBasicMaterial({ map: sign(512, 64, (x, w, h) => {
    x.fillStyle = '#14225c'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 40px "Roboto Serif",serif'; x.fillText('WORLD UNIVERSITY', w / 2, 46, w - 20);
  }), toneMapped: true }));
  plate.position.set(5.36, 2.72, 0); plate.rotation.y = Math.PI / 2; g.add(plate);
  const words = sign(1024, 160, (x, w) => {
    x.fillStyle = '#fff'; x.font = '600 84px "Roboto Serif",serif'; x.fillText('WORLD UNIVERSITY', 150, 80, w - 160);
    x.font = '500 44px "Roboto Serif",serif'; x.fillText('OF BANGLADESH', 330, 138); emblem(x, 64, 82, 120, '#4cc4c0');
  });
  const wm = new THREE.MeshStandardMaterial({ map: words, transparent: true, roughness: 0.5 });
  for (const z of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.78), wm);
    m.position.set(-0.4, 1.42, z * 1.275); m.rotation.y = z > 0 ? 0 : Math.PI; g.add(m);
  }
  const wheel = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 20).rotateX(Math.PI / 2), hub = new THREE.CylinderGeometry(0.24, 0.24, 0.32, 12).rotateX(Math.PI / 2);
  for (const x of [-3.1, 2.55]) for (const z of [-1.12, 1.12]) {
    const w = new THREE.Mesh(wheel, M.dark), k = new THREE.Mesh(hub, M.steel); w.position.set(x, 0.5, z); k.position.copy(w.position); w.castShadow = true; g.add(w, k);
  }
  return g;
}

const SHIRTS = [0xf2f2ee, 0x2c4a8c, 0x7c1f2b, 0x2f6e5a, 0xd9b44a, 0x6b3f78, 0x9cc3dc, 0x30343c, 0xc7683c, 0xb8c4a6];
const LEGS = [0x20242c, 0x2c3850, 0x4a4a4c, 0x6a5b48];
const SKIN = [0x8a5a3c, 0xa06a48, 0x74492f, 0xb07c58];

/** Students: walkers follow straight paths, others stand or sit in groups, or use chairs [x, z, turn, extra height]. */
export function createPeople(paths, groups, chairs = [], ground = 0.09, material = null) {
  const r = rng(1234), list = [];
  for (const [x0, z0, x1, z1, n] of paths) for (let i = 0; i < n; i++) list.push({ walk: true, x0, z0, x1, z1, len: Math.hypot(x1 - x0, z1 - z0), t: r(), v: 1.05 + r() * 0.5, side: (r() - 0.5) * 1.8, ph: r() * 6 });
  for (const [x, z, n, sit] of groups) for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.5, d = 0.45 + n * 0.13; list.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, ry: -a - Math.PI / 2, sit, ph: r() * 6 });
  }
  for (const [x, z, ry, up = 0] of chairs) list.push({ x, z, ry, up, sit: true, chair: true, ph: r() * 6 });
  const N = list.length, group = new THREE.Group();
  const lathe = (pts, seg = 10) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  const parts = {
    torso: lathe([[0, 0.82], [0.155, 0.82], [0.15, 1.0], [0.165, 1.2], [0.185, 1.36], [0.13, 1.45], [0.055, 1.48], [0.05, 1.56]]).scale(1.12, 1, 0.72),
    dress: lathe([[0.25, 0.42], [0.2, 0.7], [0.155, 0.98]]).scale(1.05, 1, 0.8),
    head: new THREE.SphereGeometry(0.105, 12, 10).scale(0.92, 1.18, 1).translate(0, 1.64, 0.01),
    hair: new THREE.SphereGeometry(0.115, 12, 8, 0, 6.3, 0, 1.75).scale(0.98, 1.15, 1.08).rotateX(-0.35).translate(0, 1.665, -0.012),
    leg: new THREE.CylinderGeometry(0.075, 0.055, 0.84, 7).translate(0, -0.42, 0),
    arm: new THREE.CylinderGeometry(0.048, 0.036, 0.6, 6).translate(0, -0.29, 0),
    shin: new THREE.CylinderGeometry(0.052, 0.045, 0.44, 7).translate(0, -0.22, 0), thigh: new THREE.CylinderGeometry(0.078, 0.062, 0.44, 7).translate(0, -0.2, 0),
    bag: new THREE.BoxGeometry(0.27, 0.38, 0.14).translate(0, 1.2, -0.2),
  };
  const mat = material ?? new THREE.MeshLambertMaterial();
  const mesh = (geo, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; group.add(m); return m; };
  const I = { torso: mesh(parts.torso, N), dress: mesh(parts.dress, N), head: mesh(parts.head, N), hair: mesh(parts.hair, N), leg: mesh(parts.leg, N * 2), arm: mesh(parts.arm, N * 2), bag: mesh(parts.bag, N), ...(chairs.length ? { shin: mesh(parts.shin, N * 2), thigh: mesh(parts.thigh, N * 2) } : {}) };
  const shadowMat = new THREE.MeshBasicMaterial({ map: glow(), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false });
  const shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), shadowMat, N); shadow.frustumCulled = false; group.add(shadow);
  const c = new THREE.Color(), pick = (a) => a[(r() * a.length) | 0];
  list.forEach((q, i) => {
    q.dress = r() < 0.4 && !q.sit; q.scarf = q.dress && r() < 0.5; q.bag = q.walk && r() < 0.6; q.h = 0.93 + r() * 0.1;
    const top = pick(SHIRTS), skin = pick(SKIN), legs = pick(LEGS);
    I.torso.setColorAt(i, c.set(top)); I.dress.setColorAt(i, c.set(top)); I.head.setColorAt(i, c.set(skin)); I.hair.setColorAt(i, c.set(q.scarf ? pick(SHIRTS) : 0x17130f)); I.bag.setColorAt(i, c.set(pick([0x23262c, 0x37465c, 0x5a2f2a])));
    for (const k of [0, 1]) { for (const p of [I.leg, I.shin, I.thigh]) p?.setColorAt(i * 2 + k, c.set(legs)); I.arm.setColorAt(i * 2 + k, c.set(top)); }
  });
  const o = new THREE.Object3D(), w = new THREE.Matrix4(), j = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const pose = (q, i, time) => {
    let swing = 0, y = 0;
    if (q.walk) {
      const span = q.len * 2, d = (q.t * span + time * q.v) % span, back = d > q.len, k = (back ? span - d : d) / q.len;
      const dx = (q.x1 - q.x0) / q.len, dz = (q.z1 - q.z0) / q.len, e = back ? -1 : 1;
      o.position.x = q.x0 + (q.x1 - q.x0) * k - dz * q.side; o.position.z = q.z0 + (q.z1 - q.z0) * k + dx * q.side; o.rotation.y = Math.atan2(dx * e, dz * e);
      swing = Math.sin(time * q.v * 4.6 + q.ph) * 0.52; y = Math.abs(Math.cos(time * q.v * 4.6 + q.ph)) * 0.025;
    } else { o.position.x = q.x; o.position.z = q.z; o.rotation.y = q.ry + Math.sin(time * 0.4 + q.ph) * 0.12; if (q.chair) y = -0.36 + q.up; else if (q.sit) y = -0.68; }
    o.position.y = y; o.scale.setScalar(q.h); o.updateMatrix();
    for (const k of ['torso', 'head', 'hair']) I[k].setMatrixAt(i, o.matrix);
    I.dress.setMatrixAt(i, q.dress ? o.matrix : zero); I.bag.setMatrixAt(i, q.bag ? o.matrix : zero);
    for (const k of [0, 1]) {
      const s = k ? 1 : -1;
      j.position.set(s * 0.085, 0.86, 0); j.rotation.set(q.sit ? -1.45 : s * swing, 0, q.sit ? s * 0.25 : 0); j.updateMatrix(); I.leg.setMatrixAt(i * 2 + k, q.chair ? zero : w.multiplyMatrices(o.matrix, j.matrix));
      if (I.shin) {
        if (q.chair) { j.rotation.set(-1.5, 0, s * 0.1); j.updateMatrix(); } I.thigh.setMatrixAt(i * 2 + k, q.chair ? w.multiplyMatrices(o.matrix, j.matrix) : zero);
        j.position.set(s * 0.11, 0.86, 0.4); j.rotation.set(0.05, 0, 0); j.updateMatrix(); I.shin.setMatrixAt(i * 2 + k, q.chair ? w.multiplyMatrices(o.matrix, j.matrix) : zero);
      }
      j.position.set(s * 0.215, 1.4, 0); j.rotation.set(q.chair ? -0.95 : q.sit ? -0.7 : -s * swing * 0.8, 0, s * 0.1); j.updateMatrix(); I.arm.setMatrixAt(i * 2 + k, w.multiplyMatrices(o.matrix, j.matrix));
    }
    w.makeTranslation(o.position.x, ground, o.position.z); shadow.setMatrixAt(i, w);
  };
  let first = true;
  return {
    group,
    update(time) {
      list.forEach((q, i) => { if (first || q.walk) pose(q, i, time); });
      first = false;
      for (const m of [...Object.values(I), shadow]) m.instanceMatrix.needsUpdate = true;
    },
  };
}
