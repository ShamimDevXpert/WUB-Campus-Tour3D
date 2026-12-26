import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Batch } from '../util.js';
import * as T from '../textures.js';

/*
 * Materials and furniture for the rooms. Colours follow the photographs of the
 * entrance, the upper lobby and WUB's published lab pictures.
 * Furniture is drawn around the origin, facing +z, and placed with kit().
 */
let set = null;
export function indoor() {
  if (set) return set;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
  const lit = (o, k) => std({ emissive: 0xffffff, emissiveIntensity: k, ...o });
  const screen = T.sign(256, 150, (x, w, h) => {
    x.fillStyle = '#5b3a94'; x.fillRect(0, 0, w, h); x.fillStyle = '#efeaf8'; x.textAlign = 'center'; x.font = '800 54px "Roboto Serif",serif'; x.fillText('WUB', w / 2, 88);
    x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) x.fillRect(10 + j * 18, 12 + i * 22, 9, 9); x.fillStyle = '#e9e9ee'; x.fillRect(0, h - 9, w, 9);
  });
  const slide = T.sign(1024, 640, (x, w, h) => {
    x.fillStyle = '#f5f8fc'; x.fillRect(0, 0, w, h); x.fillStyle = '#1c3f94'; x.fillRect(0, 0, w, 96); x.fillStyle = '#fff'; x.font = '600 44px "Roboto Serif",serif'; x.fillText('World University of Bangladesh', 40, 64);
    x.fillStyle = '#1c2434'; x.font = '600 58px Figtree,sans-serif'; x.fillText('Welcome to class', 60, 210);
    x.fillStyle = '#9fb2d6'; for (const [i, l] of [620, 540, 660, 430].entries()) x.fillRect(60, 270 + i * 58, l, 20);
    x.fillStyle = '#cfdaf0'; x.fillRect(760, 250, 200, 230); x.fillStyle = '#1c3f94'; for (const [i, l] of [90, 150, 120, 190].entries()) x.fillRect(780 + i * 44, 470 - l, 30, l);
  });
  const rack = T.sign(256, 320, (x, w, h) => {
    x.fillStyle = '#5d646c'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) { x.fillStyle = '#23282d'; x.fillRect(8, 8 + j * 78, w - 16, 70); }
    for (let i = 0; i < 3; i++) { x.fillStyle = '#e9ece8'; x.beginPath(); x.arc(52 + i * 76, 43, 27, 0, 7); x.fill(); x.strokeStyle = '#2a6'; x.lineWidth = 5; x.beginPath(); x.arc(52 + i * 76, 43, 20, 3.5, 5.9); x.stroke(); x.strokeStyle = '#111'; x.lineWidth = 2; x.beginPath(); x.moveTo(52 + i * 76, 50); x.lineTo(44 + i * 80, 28); x.stroke(); }
    for (let i = 0; i < 3; i++) { x.fillStyle = '#d8a52a'; x.beginPath(); x.arc(52 + i * 76, 199, 24, 0, 7); x.fill(); x.fillStyle = '#3a3d40'; x.beginPath(); x.arc(52 + i * 76, 199, 11, 0, 7); x.fill(); }
    const c = ['#d33', '#3a5', '#eee', '#dc3', '#36c']; for (let i = 0; i < 26; i++) { x.fillStyle = c[i % 5]; x.beginPath(); x.arc(24 + (i % 13) * 17.5, (i < 13 ? 106 : 262) + (i % 3) * 14, 4.5, 0, 7); x.fill(); }
    x.fillStyle = '#a00'; x.fillRect(30, 285, 50, 18);
  });
  const board = T.sign(1024, 384, (x, w, h) => {
    x.fillStyle = '#fbfcfc'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(30,60,150,.75)'; x.lineWidth = 3; x.lineJoin = 'round';
    x.font = 'italic 34px Figtree,sans-serif'; x.fillStyle = 'rgba(30,60,150,.8)'; x.fillText('y = a sin(ωt + φ)', 60, 80); x.fillText('V = I R', 60, 140);
    x.beginPath(); x.moveTo(420, 200); x.lineTo(880, 200); x.moveTo(440, 60); x.lineTo(440, 330); x.stroke(); x.strokeStyle = 'rgba(190,40,40,.75)'; x.beginPath(); for (let i = 0; i < 420; i += 6) x.lineTo(440 + i, 200 - Math.sin(i / 34) * 90); x.stroke();
  });
  const pin = T.sign(1024, 420, (x, w, h) => {
    x.fillStyle = '#c9a87a'; x.fillRect(0, 0, w, h); const c = ['#fff', '#f7f2dc', '#e8f0fb', '#fdeaea', '#eaf6ea'];
    for (let i = 0; i < 15; i++) { const px = 24 + (i % 8) * 124, py = 22 + ((i / 8) | 0) * 200, q = 100, t = 150 - (i % 3) * 24; x.fillStyle = c[i % 5]; x.fillRect(px, py, q, t); x.fillStyle = ['#1c3f94', '#8a2a2a', '#2b6b4a'][i % 3]; x.fillRect(px + 8, py + 8, q - 16, 18); x.fillStyle = 'rgba(40,40,50,.35)'; for (let k = 0; k < (t - 44) / 12; k++) x.fillRect(px + 8, py + 36 + k * 12, q - 16 - (k % 3) * 14, 4); }
  });
  const books = T.books(), marble = T.marble();
  const M = {
    wall: std({ color: 0xeeeeec, roughness: 0.9 }),
    blueWall: std({ map: T.painted([52, 78, 170]), roughness: 0.75 }),
    redPanel: std({ map: T.tiles([176, 34, 30], { w: 1.25, h: 0.75, joint: 0.45, vary: 0.05 }), roughness: 0.45 }),
    bluePanel: std({ map: T.tiles([26, 84, 184], { w: 2.4, h: 0.75, joint: 0.5, vary: 0.05 }), roughness: 0.45 }),
    gloss: std({ map: T.tiles([212, 210, 205], { w: 0.6, joint: 0.86, vary: 0.03 }), roughness: 0.16 }),
    greyTile: std({ map: T.tiles([92, 95, 101], { w: 1.2, h: 0.6, joint: 0.7, vary: 0.06 }), roughness: 0.3 }),
    ceiling: std({ color: 0xf4f4f1, roughness: 0.95 }),
    darkCeiling: std({ color: 0x55565a, roughness: 0.9 }),
    beam: std({ map: T.plaster(), color: 0xb4b2ac, roughness: 0.95 }),
    oak: std({ map: T.wood([190, 142, 88]), roughness: 0.5 }),
    greyOak: std({ map: T.wood([196, 190, 180], { contrast: 0.12, seed: 8 }), roughness: 0.55 }),
    beech: std({ map: T.wood([204, 166, 118], { contrast: 0.09, seed: 9 }), roughness: 0.5 }),
    bench: std({ map: T.wood([134, 70, 34], { contrast: 0.22, seed: 10 }), roughness: 0.18 }),
    black: std({ color: 0x1c1e21, roughness: 0.55 }),
    metal: std({ color: 0xc3c7ca, roughness: 0.25, metalness: 0.9 }),
    tube: lit({ color: 0xffffff }, 3.2),
    clear: std({ color: 0xa9c4c2, roughness: 0.03, transparent: true, opacity: 0.13, depthWrite: false }),
    frosted: lit({ color: 0xe8eef0, transparent: true, opacity: 0.86 }, 0.25),
    redSeat: std({ color: 0xc2222c, roughness: 0.45 }),
    curtain: std({ map: T.folds([24, 66, 160]), roughness: 0.95, side: THREE.DoubleSide }),
    screen: lit({ color: 0x000000, emissiveMap: screen, roughness: 0.3 }, 0.95),
    slide: lit({ color: 0x222222, emissiveMap: slide }, 0.9),
    blank: lit({ color: 0x9aa4ac }, 0.55),
    board: std({ map: board, roughness: 0.25 }),
    pin: std({ map: pin, roughness: 0.95 }),
    books: std({ map: books, roughness: 0.8 }),
    rack: std({ map: rack, roughness: 0.5 }),
    rackBody: std({ color: 0x6d747b, roughness: 0.5, metalness: 0.2 }),
    terracotta: std({ color: 0xa8593a, roughness: 0.9 }),
    marble: std({ map: marble, roughness: 0.3 }),
    tread: std({ color: 0xd9cdbd, roughness: 0.35 }),
    carpet: std({ color: 0xb3141d, roughness: 1 }),
    red: std({ color: 0xc53030, roughness: 0.5 }),
    blueRod: std({ color: 0x2b3fae, roughness: 0.4 }),
    paper: std({ color: 0xf6f5f0, roughness: 0.95 }),
    glassware: std({ color: 0xd4e6ea, roughness: 0.04, transparent: true, opacity: 0.42 }),
    liquid: std({ color: 0x3f86c8, roughness: 0.1, transparent: true, opacity: 0.8 }),
    cloth: std({ roughness: 0.85 }),
    orange: std({ color: 0xe0832c, roughness: 0.6 }),
  };
  const fadeMat = (map, opacity) => new THREE.MeshBasicMaterial({ map, color: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  const list = Object.values(M), shadeMats = { edge: fadeMat(T.fade(), 0.3), blob: fadeMat(T.softSquare(), 0.42) };
  // extra holds one-off painted signs, so they take the same room light
  set = { ...M, extra: [], shadeMats };
  set.light = (env, k) => { for (const m of [...list, ...set.extra]) { if (!!m.envMap !== !!env) m.needsUpdate = true; m.envMap = env; m.envMapIntensity = k; } };
  return set;
}

/** Draws one piece of furniture at many places [x, y, z, turn]. */
export function kit(parent, places, draw, { cast = true } = {}) {
  const b = new Batch(), proto = new THREE.Group(), out = []; draw(b); b.build(proto);
  const o = new THREE.Object3D();
  for (const { geometry, material } of proto.children) {
    const m = new THREE.InstancedMesh(geometry, material, places.length);
    places.forEach(([x, y, z, ry = 0], i) => { o.position.set(x, y, z); o.rotation.y = ry; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = cast && !material.transparent; m.receiveShadow = true; m.computeBoundingSphere(); parent.add(m); out.push(m);
  }
  return out;
}

/** Soft darkening where walls meet and under furniture. open lists walls that are glass. */
export function shade(parent, I, { room, blobs = [], open = [] }) {
  const quads = { edge: [], blob: blobs.map(([x0, x1, z0, z1, y = 0.004]) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]) };
  if (room) {
    const [x0, x1, z0, z1, h] = room, e = 0.012, q = (...p) => quads.edge.push(p);
    for (const [y, w] of [[e * 0.4, 0.75], [h - e, 0.9]]) {
      q([x0, y, z0], [x0, y, z1], [x0 + w, y, z1], [x0 + w, y, z0]); q([x1, y, z0], [x1, y, z1], [x1 - w, y, z1], [x1 - w, y, z0]);
      q([x0, y, z0], [x1, y, z0], [x1, y, z0 + w], [x0, y, z0 + w]); q([x0, y, z1], [x1, y, z1], [x1, y, z1 - w], [x0, y, z1 - w]);
    }
    const c = 0.55, wall = { x0: (y0, y1, a, d) => [[x0 + e, y0, a], [x0 + e, y1, d]], x1: (y0, y1, a, d) => [[x1 - e, y0, a], [x1 - e, y1, d]], z0: (y0, y1, a, d) => [[a, y0, z0 + e], [d, y1, z0 + e]], z1: (y0, y1, a, d) => [[a, y0, z1 - e], [d, y1, z1 - e]] };
    for (const k of Object.keys(wall)) {
      if (open.includes(k)) continue;
      const [a, d] = k[0] === 'x' ? [z0, z1] : [x0, x1], p = (y, s) => wall[k](y, y, s, s)[0];
      q(p(h, a), p(h, d), p(h - c, d), p(h - c, a));
      q(p(0, a), p(h, a), p(h, a + c), p(0, a + c)); q(p(0, d), p(h, d), p(h, d - c), p(0, d - c));
    }
  }
  for (const [k, list] of Object.entries(quads)) {
    if (!list.length) continue;
    const pos = [], uv = [], idx = [];
    for (const p of list) { const i = pos.length / 3; for (const c of p) pos.push(...c); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, I.shadeMats[k]); m.renderOrder = k === 'blob' ? 1 : 2; parent.add(m);
  }
}

// ---- Pieces ---------------------------------------------------------------------
const T4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
const pad = (b, mat, w, h, d, m, r = 0.02) => b.geo(mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h / 2.1, d / 2.1)), m);
const rod = (b, mat, x0, y0, z0, x1, y1, z1, r = 0.011) => {
  const a = new THREE.Vector3(x0, y0, z0), c = new THREE.Vector3(x1, y1, z1), d = c.clone().sub(a), l = d.length();
  b.geo(mat, new THREE.CylinderGeometry(r, r, l, 7), new THREE.Matrix4().compose(a.add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
};

export function chair(b, I) {
  pad(b, I.black, 0.44, 0.05, 0.43, T4(0, 0.455, 0)); pad(b, I.black, 0.42, 0.4, 0.035, T4(0, 0.73, -0.225, -0.13));
  for (const s of [-1, 1]) { rod(b, I.black, s * 0.2, 0, 0.21, s * 0.2, 0.45, 0.18); rod(b, I.black, s * 0.2, 0, -0.25, s * 0.2, 0.45, -0.19); rod(b, I.black, s * 0.2, 0.45, -0.19, s * 0.2, 0.86, -0.25); }
}

/** Red chair with a folding writing tablet, as seen behind the microprocessor class. */
export function tabletChair(b, I) {
  pad(b, I.redSeat, 0.45, 0.045, 0.43, T4(0, 0.445, 0, -0.05), 0.02); pad(b, I.redSeat, 0.44, 0.34, 0.03, T4(0, 0.76, -0.225, -0.16), 0.014);
  for (const s of [-1, 1]) { rod(b, I.metal, s * 0.21, 0, 0.2, s * 0.21, 0.43, 0.16); rod(b, I.metal, s * 0.21, 0, -0.26, s * 0.21, 0.9, -0.24); rod(b, I.metal, s * 0.21, 0.04, 0.19, s * 0.21, 0.04, -0.25, 0.008); }
  rod(b, I.metal, 0.23, 0.43, 0, 0.27, 0.68, 0.05); rod(b, I.metal, 0.27, 0.67, -0.12, 0.27, 0.67, 0.36);
  pad(b, I.beech, 0.3, 0.022, 0.5, T4(0.19, 0.69, 0.27), 0.01);
}

export function table(b, I, { w = 1.4, d = 0.6, h = 0.75, top = I.greyOak, leg = I.black, screen = true } = {}) {
  pad(b, top, w, 0.03, d, T4(0, h - 0.015, 0), 0.008);
  for (const x of [-1, 1]) { b.box(leg, x * (w / 2 - 0.05) - 0.02, x * (w / 2 - 0.05) + 0.02, 0.02, h - 0.03, -0.02, 0.02); b.box(leg, x * (w / 2 - 0.05) - 0.025, x * (w / 2 - 0.05) + 0.025, 0, 0.04, -d / 2 + 0.05, d / 2 - 0.05); b.box(leg, x * (w / 2 - 0.05) - 0.02, x * (w / 2 - 0.05) + 0.02, h - 0.07, h - 0.03, -d / 2 + 0.05, d / 2 - 0.05); }
  if (screen) b.box(top, -w / 2 + 0.07, w / 2 - 0.07, 0.36, h - 0.05, d / 2 - 0.09, d / 2 - 0.072);
}

/** Teacher's desk with a side panel and drawer. */
export function desk(b, I) {
  pad(b, I.beech, 1.25, 0.03, 0.62, T4(0, 0.745, 0), 0.008); for (const x of [-0.6, 0.58]) b.box(I.beech, x, x + 0.025, 0, 0.73, -0.29, 0.29); b.box(I.beech, -0.58, 0.58, 0.22, 0.73, 0.22, 0.24); b.box(I.oak, 0.16, 0.575, 0.52, 0.71, -0.28, 0.2); b.box(I.metal, 0.33, 0.41, 0.6, 0.62, -0.3, -0.28);
}

export function monitor(b, I) {
  b.box(I.black, -0.265, 0.265, 0.12, 0.45, -0.02, 0.012); b.box(I.black, -0.12, 0.12, 0, 0.012, -0.12, 0.08); b.box(I.black, -0.025, 0.025, 0.01, 0.2, -0.05, -0.02);
  screenFace(b, I.screen, -0.253, 0.253, 0.142, 0.438, 0.0135);
  b.box(I.black, -0.21, 0.21, 0, 0.02, 0.17, 0.3); pad(b, I.black, 0.055, 0.03, 0.095, T4(0.3, 0.015, 0.24), 0.012);
}

/** A picture filling one rectangle that faces +z. */
export function screenFace(b, mat, x0, x1, y0, y1, z) { b._face(mat, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); }

export function whiteboard(b, I, w = 3.6, drawn = true) {
  b.box(I.metal, -w / 2 - 0.03, w / 2 + 0.03, 0.88, 2.16, 0, 0.022); b.box(I.metal, -w / 2, w / 2, 0.84, 0.87, 0, 0.09);
  if (drawn) screenFace(b, I.board, -w / 2, w / 2, 0.91, 2.13, 0.024); else b.box(I.paper, -w / 2, w / 2, 0.91, 2.13, 0.02, 0.024);
}

export function projector(b, I) {
  rod(b, I.metal, 0, 0.12, 0, 0, 0.62, 0, 0.02); pad(b, I.paper, 0.36, 0.12, 0.28, T4(0, 0.06, 0), 0.03); b.geo(I.black, new THREE.CylinderGeometry(0.04, 0.04, 0.03, 14), T4(0.08, 0.06, 0.14, Math.PI / 2));
}

/** Ceiling fan split in two so the blades can turn. Origin at the ceiling. */
export function fanRod(b, I) { rod(b, I.paper, 0, -0.42, 0, 0, 0, 0, 0.014); b.cyl(I.paper, 0, -0.5, 0, 0.11, 0.1, { top: 0.07, seg: 18 }); }
export function fanBlades(b, I) { for (let i = 0; i < 3; i++) pad(b, I.paper, 0.13, 0.012, 0.58, T4(0, -0.47, 0, 0, (i * Math.PI * 2) / 3).multiply(T4(0, 0, 0.38, 0, 0, 0.16)), 0.005); }

export function aircon(b, I) { pad(b, I.paper, 1.0, 0.3, 0.22, T4(0, 0, 0.11), 0.05); b.box(I.black, -0.42, 0.42, -0.125, -0.105, 0.16, 0.224); }

export function equipmentRack(b, I) {
  for (const x of [-0.42, 0.42]) for (const z of [-0.26, 0.26]) b.cyl(I.black, x, 0, z, 0.045, 0.09);
  b.box(I.rackBody, -0.47, 0.47, 0.09, 0.74, -0.31, 0.31); b.box(I.rackBody, -0.47, 0.47, 0.74, 1.76, -0.31, 0.16); b.box(I.rackBody, -0.5, 0.5, 0.72, 0.76, -0.33, 0.42);
  screenFace(b, I.rack, -0.45, 0.45, 0.78, 1.74, 0.163); b.box(I.black, -0.005, 0.005, 0.12, 0.7, 0.31, 0.313); for (const x of [-0.08, 0.06]) b.box(I.metal, x, x + 0.02, 0.38, 0.5, 0.31, 0.33);
}

/** Black workbench with an instrument shelf. */
export function workbench(b, I) {
  b.box(I.black, -0.8, 0.8, 0.78, 0.82, -0.36, 0.36); for (const x of [-0.77, 0.73]) for (const z of [-0.33, 0.29]) b.box(I.black, x, x + 0.04, 0, 0.78, z, z + 0.04); b.box(I.black, -0.77, 0.77, 0.16, 0.19, -0.3, 0.3);
  b.box(I.black, -0.77, 0.77, 1.32, 1.35, -0.34, -0.08); for (const x of [-0.76, 0.73]) b.box(I.black, x, x + 0.03, 0.82, 1.35, -0.34, -0.3);
  for (const [i, x] of [-0.6, -0.32, -0.04, 0.24, 0.52].entries()) { b.box(I.rackBody, x - 0.11, x + 0.11, 1.35, 1.5, -0.32, -0.12); b.box(i % 2 ? I.red : I.orange, x - 0.07, x - 0.03, 1.4, 1.44, -0.12, -0.115); b.box(I.paper, x + 0.0, x + 0.08, 1.4, 1.46, -0.12, -0.115); }
  b.box(I.paper, -0.62, -0.22, 0.82, 1.06, -0.28, 0.06); b.box(I.black, -0.59, -0.39, 0.88, 1.03, 0.06, 0.065); for (const y of [0.9, 0.96, 1.02]) b.box(I.red, -0.33, -0.29, y, y + 0.025, 0.06, 0.075);
}

/** Long polished lab bench along z with a raised reagent shelf. */
export function labBench(b, I, len = 6, shelf = true) {
  pad(b, I.bench, 1.3, 0.045, len, T4(0, 0.84, 0), 0.012); b.box(I.bench, -0.52, 0.52, 0.08, 0.82, -len / 2 + 0.12, len / 2 - 0.12); b.box(I.black, -0.48, 0.48, 0, 0.08, -len / 2 + 0.16, len / 2 - 0.16);
  for (let z = -len / 2 + 0.7; z < len / 2 - 0.3; z += 0.75) for (const x of [-0.525, 0.52]) { b.box(I.black, x, x + 0.005, 0.12, 0.78, z - 0.004, z + 0.004); b.box(I.metal, x - 0.01, x + 0.015, 0.62, 0.64, z + 0.1, z + 0.22); }
  if (shelf) { b.box(I.oak, -0.13, 0.13, 1.06, 1.09, -len / 2 + 0.5, len / 2 - 0.5); for (const x of [-0.13, 0.115]) b.box(I.oak, x, x + 0.015, 0.86, 1.14, -len / 2 + 0.5, len / 2 - 0.5); }
}

export function glassware(b, I) {
  const flask = (x, z, k = 1, fill = true) => { const p = [[0, 0], [0.055, 0], [0.058, 0.012], [0.018, 0.1], [0.018, 0.145], [0.022, 0.15]].map(([r, y]) => new THREE.Vector2(r * k, y * k)); b.geo(I.glassware, new THREE.LatheGeometry(p, 16), T4(x, 0, z)); if (fill) b.cyl(I.liquid, x, 0.004, z, 0.052 * k, 0.03 * k, { top: 0.038 * k }); };
  flask(0, 0); flask(0.16, 0.1, 0.8, false); flask(-0.14, 0.16, 1.15); b.cyl(I.glassware, 0.2, 0, -0.14, 0.038, 0.1); b.cyl(I.glassware, -0.18, 0, -0.1, 0.02, 0.26); b.cyl(I.liquid, -0.18, 0.004, -0.1, 0.018, 0.12);
  b.box(I.black, -0.02, 0.14, 0, 0.012, -0.3, -0.18); rod(b, I.metal, 0.06, 0, -0.24, 0.06, 0.62, -0.24, 0.006); rod(b, I.metal, 0.06, 0.5, -0.24, -0.05, 0.5, -0.24, 0.005); b.cyl(I.glassware, -0.05, 0.16, -0.24, 0.009, 0.44, { seg: 8 });
}

/** Spring balance stand with the blue upright seen in the physics class. */
export function springStand(b, I) {
  b.box(I.blueRod, -0.2, 0.2, 0, 0.03, -0.1, 0.1); rod(b, I.blueRod, 0.15, 0.03, 0, 0.15, 1.05, 0, 0.011); b.box(I.paper, -0.12, -0.07, 0.03, 1.0, -0.012, 0.012); rod(b, I.black, 0.15, 1.0, 0, -0.02, 1.0, 0, 0.008);
  const pts = []; for (let i = 0; i <= 90; i++) pts.push(new THREE.Vector3(Math.cos(i * 0.9) * 0.018, 0.98 - i * 0.0032, Math.sin(i * 0.9) * 0.018)); b.geo(I.metal, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.003, 4), T4(0.02, 0, 0));
  b.cyl(I.metal, 0.02, 0.56, 0, 0.03, 0.09);
}

export function draftingTable(b, I) {
  pad(b, I.beech, 1.15, 0.028, 0.8, T4(0, 0.92, 0, 0.24), 0.006); b.geo(I.paper, new THREE.BoxGeometry(0.75, 0.004, 0.52), T4(0.02, 0.94, 0.0, 0.24)); b.geo(I.metal, new THREE.BoxGeometry(1.05, 0.012, 0.045), T4(0, 0.952, 0.02, 0.24));
  for (const x of [-0.5, 0.5]) { rod(b, I.black, x, 0, -0.3, x, 0.98, -0.28, 0.016); rod(b, I.black, x, 0, 0.3, x, 0.83, 0.28, 0.016); rod(b, I.black, x, 0.25, -0.3, x, 0.25, 0.3, 0.012); } rod(b, I.black, -0.5, 0.25, 0, 0.5, 0.25, 0, 0.012);
}
export function stool(b, I) { b.cyl(I.black, 0, 0.6, 0, 0.17, 0.05, { seg: 20 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; rod(b, I.metal, Math.cos(a) * 0.12, 0.6, Math.sin(a) * 0.12, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, 0.011); } b.geo(I.metal, new THREE.TorusGeometry(0.165, 0.008, 6, 20), T4(0, 0.24, 0, Math.PI / 2)); }

/** White card study model of a building. */
export function studyModel(b, I) { b.box(I.oak, -0.45, 0.45, 0, 0.03, -0.32, 0.32); for (const [x, z, w, d, h] of [[-0.25, -0.05, 0.2, 0.32, 0.22], [0.02, -0.1, 0.24, 0.2, 0.36], [0.26, 0.02, 0.16, 0.36, 0.28], [0, 0.17, 0.3, 0.12, 0.1]]) { b.box(I.paper, x - w / 2, x + w / 2, 0.03, 0.03 + h, z - d / 2, z + d / 2); for (let y = 0.07; y < h; y += 0.055) b.box(I.beam, x - w / 2 - 0.003, x + w / 2 + 0.003, y, y + 0.012, z - d / 2 - 0.003, z + d / 2 + 0.003); } }

/** Bookcase 2 m wide with books on both faces when double. */
export function bookcase(b, I, { double = true, shelves = 6 } = {}) {
  const d = double ? 0.3 : 0.16, h = shelves * 0.34 + 0.12;
  for (const x of [-1, 0.975]) b.box(I.oak, x, x + 0.025, 0, h, -d, d); b.box(I.oak, -1, 1, h - 0.03, h, -d, d); b.box(I.oak, -1, 1, 0, 0.09, -d + 0.02, d - 0.02); b.box(I.oak, -1, 1, 0, h, -0.01, 0.01);
  for (let i = 0; i < shelves; i++) {
    const y = 0.09 + i * 0.34; b.box(I.oak, -0.98, 0.98, y, y + 0.022, -d, d);
    for (const s of double ? [1, -1] : [1]) {
      const z = s * (d - 0.05), u = i * 0.43 + (s > 0 ? 0 : 1.1), f = s > 0 ? [[-0.97, z], [0.97, z]] : [[0.97, z], [-0.97, z]];
      b._face(I.books, [[f[0][0], y + 0.022, z], [f[1][0], y + 0.022, z], [f[1][0], y + 0.31, z], [f[0][0], y + 0.31, z]], [0, 0, s], [[u, 0], [u + 1.94, 0], [u + 1.94, 0.3], [u, 0.3]]);
    }
  }
}

export function sofa(b, I) { pad(b, I.blueRod, 1.9, 0.2, 0.75, T4(0, 0.32, 0), 0.05); pad(b, I.blueRod, 1.9, 0.5, 0.2, T4(0, 0.6, -0.33, -0.1), 0.06); for (const s of [-1, 1]) pad(b, I.blueRod, 0.16, 0.42, 0.78, T4(s * 0.95, 0.4, 0), 0.05); b.box(I.black, -0.9, 0.9, 0.04, 0.22, -0.3, 0.3); }

export function cafeTable(b, I) { b.cyl(I.greyOak, 0, 0.72, 0, 0.45, 0.03, { seg: 28 }); b.cyl(I.black, 0, 0.02, 0, 0.035, 0.7); b.cyl(I.black, 0, 0, 0, 0.27, 0.025, { seg: 24 }); }

/** Oak door leaf hinged at the origin, with a glass panel. */
export function doorLeaf(b, I, w = 0.95) { b.box(I.oak, 0, w, 0.01, 2.12, -0.022, 0.022); b.box(I.black, w - 0.3, w - 0.16, 1.1, 1.85, -0.025, 0.025); for (const s of [-1, 1]) { b.box(I.metal, w - 0.1, w - 0.07, 0.85, 1.25, Math.min(s * 0.045, s * 0.06), Math.max(s * 0.045, s * 0.06)); b.box(I.metal, 0.05, w - 0.05, 0.04, 0.22, s > 0 ? 0.022 : -0.025, s > 0 ? 0.025 : -0.022); } }

/** Lift doors on a wall that faces -x, at the plane x. */
export function liftDoors(b, I, x, y, zs) {
  for (const z of zs) {
    b.box(I.metal, x - 0.05, x, y, y + 2.3, z - 0.72, z - 0.58); b.box(I.metal, x - 0.05, x, y, y + 2.3, z + 0.58, z + 0.72); b.box(I.metal, x - 0.05, x, y + 2.16, y + 2.3, z - 0.6, z + 0.6);
    b.box(I.metal, x - 0.02, x, y, y + 2.16, z - 0.575, z - 0.004); b.box(I.metal, x - 0.02, x, y, y + 2.16, z + 0.004, z + 0.575);
    b.box(I.black, x - 0.052, x, y + 2.36, y + 2.5, z - 0.18, z + 0.18); b.box(I.redSeat, x - 0.056, x - 0.05, y + 2.4, y + 2.46, z - 0.04, z + 0.04);
    b.box(I.black, x - 0.012, x, y + 1.0, y + 1.22, z + 0.9, z + 1.0); b.box(I.tube, x - 0.016, x - 0.012, y + 1.12, y + 1.15, z + 0.935, z + 0.965);
  }
}
