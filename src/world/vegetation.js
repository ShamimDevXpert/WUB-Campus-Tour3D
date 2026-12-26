import * as THREE from 'three';
import { rng, lerp } from '../util.js';
import { leaves } from '../textures.js';

export const wind = { value: 0 };

/** Leaf-card material: soft bent normals, light passing through, gentle sway. */
function foliageMaterial(kind, sway = 1, smoothEdges = true) {
  const m = new THREE.MeshLambertMaterial({ map: leaves(kind), alphaTest: smoothEdges ? 0.42 : 0.3, alphaToCoverage: smoothEdges, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 iw = instanceMatrix[3].xyz;
          float sw = sin(uTime * 1.3 + iw.x * .35 + iw.z * .27 + position.y * .6) + .5 * sin(uTime * 2.9 + position.x * 2. + iw.x);
          transformed.xz += sw * ${(0.028 * sway).toFixed(3)} * max(position.y, 0.);
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>',
      THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - 1\.0/, '1.0'));
  };
  return m;
}

/** Builds crossed leaf cards around a list of blobs [x, y, z, radius]. */
function canopy(blobs, perBlob, size, seed, { flat = 0.75, dark = 0.45 } = {}) {
  const r = rng(seed), pos = [], nor = [], uv = [], col = [], idx = [];
  const top = Math.max(...blobs.map((b) => b[1] + b[3])), low = Math.min(...blobs.map((b) => b[1] - b[3]));
  const mid = new THREE.Vector3(0, lerp(low, top, 0.35), 0);
  const c = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  for (const [bx, by, bz, br] of blobs) for (let i = 0; i < perBlob; i++) {
    const u = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - u * u), d = br * Math.cbrt(0.35 + r() * 0.65);
    c.set(bx + Math.cos(a) * s * d, by + u * d * flat, bz + Math.sin(a) * s * d);
    n.copy(c).sub(mid).normalize().lerp(v.set(Math.cos(a) * s, u, Math.sin(a) * s), 0.5).normalize();
    q.setFromEuler(e.set((r() - 0.5) * 1.6, r() * 6.283, (r() - 0.5) * 1.2));
    const w = size * (0.75 + r() * 0.5), k = pos.length / 3;
    const shade = lerp(dark, 1.08, Math.min(1, ((c.y - low) / (top - low)) * 0.65 + (d / br) * 0.42));
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set(x * w * 0.5, y * w * 0.5, 0).applyQuaternion(q).add(c);
      pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push((x + 1) / 2, (y + 1) / 2); col.push(shade, shade, shade);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return geom(pos, nor, uv, col, idx);
}

function geom(pos, nor, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function blobsFor(kind, seed) {
  const r = rng(seed), out = [];
  if (kind === 'broad') { // spreading, layered crown; unit height 1
    out.push([0, 0.7, 0, 0.27]);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + r(), d = 0.24 + r() * 0.16; out.push([Math.cos(a) * d, 0.5 + r() * 0.26, Math.sin(a) * d, 0.15 + r() * 0.08]); }
  } else if (kind === 'casuarina') {
    for (let i = 0; i < 12; i++) { const t = i / 11, a = r() * 6.283, d = (1 - t) * 0.12; out.push([Math.cos(a) * d, 0.16 + t * 0.78, Math.sin(a) * d, lerp(0.19, 0.045, t)]); }
  } else if (kind === 'bush') {
    for (let i = 0; i < 6; i++) { const a = r() * 6.283, d = r() * 0.3; out.push([Math.cos(a) * d, 0.35 + r() * 0.25, Math.sin(a) * d, 0.32]); }
  }
  return out;
}

function trunk(kind) {
  const h = kind === 'casuarina' ? 0.85 : 0.6;
  const g = new THREE.CylinderGeometry(0.012, 0.026, h, 6, 1).translate(0, h / 2, 0);
  return g;
}

const mats = {};
const mat = (kind, sway, smoothEdges = true) => (mats[kind + sway + smoothEdges] ??= foliageMaterial(kind, sway, smoothEdges));
const bark = new THREE.MeshLambertMaterial({ color: 0x77664f });

/** Places instances: items are [x, z, height, (y), (tint)]. */
export function plant(parent, kind, items, { seed = 1, far = false, cast = true, texture } = {}) {
  if (!items.length) return;
  const conf = {
    broad: { tex: texture ?? 'feather', n: far ? 9 : 40, size: far ? 0.36 : 0.23, flat: 0.62 },
    casuarina: { tex: 'needle', n: far ? 7 : 36, size: far ? 0.24 : 0.2, flat: 1 },
    bush: { tex: texture ?? 'broad', n: far ? 8 : 26, size: far ? 0.55 : 0.36, flat: 0.85 },
  }[kind];
  const variants = far ? 2 : 3, r = rng(seed), o = new THREE.Object3D(), c = new THREE.Color();
  for (let k = 0; k < variants; k++) {
    const list = items.filter((_, i) => i % variants === k);
    if (!list.length) continue;
    const g = canopy(blobsFor(kind, seed * 7 + k), conf.n, conf.size, seed + k * 31, { flat: conf.flat });
    const crown = new THREE.InstancedMesh(g, mat(conf.tex, 1, !far), list.length);
    const stem = kind === 'bush' ? null : new THREE.InstancedMesh(trunk(kind), bark, list.length);
    list.forEach(([x, z, h, y = 0], i) => {
      o.position.set(x, y, z); o.rotation.set(0, r() * 6.283, 0);
      const w = h * (0.88 + r() * 0.3); o.scale.set(w, h, w); o.updateMatrix();
      crown.setMatrixAt(i, o.matrix); stem?.setMatrixAt(i, o.matrix);
      const t = 0.8 + r() * 0.35; crown.setColorAt(i, c.setRGB(t * (0.9 + r() * 0.18), t, t * (0.86 + r() * 0.2)));
    });
    for (const m of [crown, stem]) if (m) { m.castShadow = cast && !far; m.receiveShadow = !far; m.computeBoundingSphere(); parent.add(m); }
  }
}

/** Trailing plants over a planter edge. boxes: [x, y, z, width, drop] */
export function hanging(parent, boxes, texture = 'broad') {
  const r = rng(17), blobs = [];
  for (const [x, y, z, w, drop] of boxes) {
    for (let i = 0; i < w * 1.6; i++) blobs.push([x + (r() - 0.5) * w, y + 0.35 + r() * 0.4, z + (r() - 0.5) * 0.7, 0.55]);
    for (let i = 0; i < w * 1.5; i++) blobs.push([x + (r() - 0.5) * w, y - r() * drop, z, 0.38]);
  }
  const g = canopy(blobs, 15, 0.62, 5, { flat: 0.9, dark: 0.8 });
  const m = new THREE.InstancedMesh(g, mat(texture, 0), 1);
  m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, new THREE.Color(1, 1, 1));
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
}

/** Palms. potted ones fan out from the soil, with thin arching stems. */
export function palms(parent, items, potted = false) {
  const base0 = potted ? 0.06 : 0.68, half = potted ? 0.03 : 0.058;
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const r = rng(8), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let f = 0; f < 22; f++) {
    const a = (f / 22) * 12.566 + r() * 0.3, lift = potted ? 1.1 + r() * 2 : 0.1 + r() * 0.75, m = new THREE.Matrix4().makeRotationAxis(up, a), len = potted ? 0.5 - lift * 0.09 : 0.42, S = 5;
    const base = pos.length / 3;
    for (let i = 0; i <= S; i++) {
      const t = i / S;
      for (const s of [-1, 0, 1]) {
        v.set(t * len, base0 + lift * t * 0.3 - t * t * (potted ? 0.12 + lift * 0.08 : 0.42) - Math.abs(s) * 0.035, s * half * (potted ? Math.min(1, t * 2.4 + 0.12) : 1)).applyMatrix4(m);
        pos.push(v.x, v.y, v.z); nor.push(0, 1, 0); uv.push(t, 0.5 + s * 0.5); const k = 0.75 + t * 0.35; col.push(k, k, k);
      }
    }
    for (let i = 0; i < S; i++) for (const s of [0, 1]) { const p = base + i * 3 + s; idx.push(p, p + 3, p + 1, p + 1, p + 3, p + 4); }
  }
  const leaf = mat('frond', potted ? 0.4 : 0.6);
  if (potted) { leaf.emissive.set(0xffffff); leaf.emissiveMap = leaf.map; leaf.emissiveIntensity = 0.2; } // indoor plants stay visible at night
  const crown = new THREE.InstancedMesh(geom(pos, nor, uv, col, idx), leaf, items.length);
  const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.028, potted ? 0.12 : 0.7, 8).translate(0, potted ? 0.04 : 0.35, 0), bark, items.length);
  const o = new THREE.Object3D(), c = new THREE.Color(1, 1, 1);
  items.forEach(([x, z, h, y = 0], i) => {
    o.position.set(x, y, z); o.rotation.y = r() * 6; o.scale.setScalar(h); o.updateMatrix();
    crown.setMatrixAt(i, o.matrix); stem.setMatrixAt(i, o.matrix); crown.setColorAt(i, c);
  });
  for (const m of [crown, stem]) { m.castShadow = m.receiveShadow = true; parent.add(m); }
}

/** Tall kash-like grass for the open land behind the building. */
export function tallGrass(parent, count, place) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI, x = Math.cos(a) * 0.75, z = Math.sin(a) * 0.75, b = pos.length / 3;
    pos.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z);
    for (let i = 0; i < 4; i++) { nor.push(0, 1, 0); const s = i < 2 ? 0.55 : 1.1; col.push(s, s, s); }
    uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const m = new THREE.InstancedMesh(geom(pos, nor, uv, col, idx), mat('blade', 4, false), count);
  const r = rng(99), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const [x, z] = place(r); o.position.set(x, 0, z); o.rotation.y = r() * 6;
    const h = 0.8 + r() * 0.75; o.scale.set(1.3 + r() * 0.7, h, 1.3 + r() * 0.7); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    const t = 0.55 + r() * 0.22; m.setColorAt(i, c.setRGB(t * 0.62, t * 0.76, t * 0.6));
  }
  m.receiveShadow = true;
  parent.add(m);
}
