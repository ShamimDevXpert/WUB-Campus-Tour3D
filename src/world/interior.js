import * as THREE from 'three';
import { Batch } from '../util.js';
import { sign } from '../textures.js';
import { palms } from './vegetation.js';
import { createPeople } from './life.js';
import { glassDoors } from './entrance.js';
import { FLOOR, ROOMS } from '../rooms.js';
import * as F from './furniture.js';

/*
 * One teaching floor. Heights here start at the floor (0) and the whole group is lifted to FLOOR.y.
 * The glass lobby and balcony follow a photograph taken there, and sit where the open terraces show on the
 * back of the building. The labs use fittings from WUB's lab photographs. The plan of the floor is an assumption.
 */
const { h: H, x0: X0, x1: X1, front: ZF, back: ZB, hall: C } = FLOOR;
const W = 0.07; // half a wall
const { kit, shade } = F;
const quarter = Math.PI / 2;

export function createInterior(M) {
  const I = F.indoor(), g = new THREE.Group(), roof = new THREE.Group(), solids = [], b = new Batch(), thin = new Batch(), top = new Batch(), sun = new Batch();
  g.position.y = FLOOR.y; g.add(roof);
  const box = (...a) => b.box(...a), fans = [];

  /** Wall along x at z, or along z at x, with openings [from, to, sill, head]. */
  const wall = (axis, at, a0, a1, holes = [], mat = I.wall) => {
    const put = (p, q, y0, y1) => q - p > 0.001 && y1 - y0 > 0.001 && (axis === 'x' ? box(mat, p, q, y0, y1, at - W, at + W) : box(mat, at - W, at + W, y0, y1, p, q));
    const stop = (p, q) => q > p && solids.push(axis === 'x' ? [p, q, at - W, at + W] : [at - W, at + W, p, q]);
    let a = a0, s = a0;
    for (const [p, q, y0, y1] of [...holes].sort((m, n) => m[0] - n[0])) { put(a, p, 0, H); put(p, q, 0, y0); put(p, q, y1, H); a = q; if (y0 < 0.3) { stop(s, p); s = q; } }
    put(a, a1, 0, H); stop(s, a1);
    if (mat === I.wall) for (let [p, q] = [a0, a0], i = 0, list = [...holes.filter((k) => k[2] < 0.3).sort((m, n) => m[0] - n[0]), [a1]]; i < list.length; i++) { q = list[i][0]; for (const d of [-1, 1]) { const o = at + d * W, e = o + d * 0.012; axis === 'x' ? box(I.black, p, q, 0, 0.09, Math.min(o, e), Math.max(o, e)) : box(I.black, Math.min(o, e), Math.max(o, e), 0, 0.09, p, q); } p = list[i][1]; }
  };
  /** Oak door set into a corridor wall. into is the side the leaf opens to. */
  const door = (x, z, into, hinge = -1) => {
    for (const s of [-1, 1]) box(I.oak, x + s * 0.5 - 0.035, x + s * 0.5 + 0.035, 0, 2.2, z - 0.1, z + 0.1);
    box(I.oak, x - 0.535, x + 0.535, 2.14, 2.2, z - 0.1, z + 0.1);
    leaves.push([x + hinge * 0.46, 0, z + into * 0.06, hinge < 0 ? -into * 1.62 : Math.PI + into * 1.62]);
  };
  const leaves = [];
  const tubesX = (x0, x1, zs, y = H - 0.5) => { for (const z of zs) { top.box(I.black, x0, x1, y + 0.02, y + 0.07, z - 0.035, z + 0.035); top.box(I.tube, x0, x1, y, y + 0.02, z - 0.03, z + 0.03); for (let x = x0 + 0.4; x < x1; x += 2.6) top.box(I.metal, x - 0.004, x + 0.004, y + 0.07, H, z - 0.004, z + 0.004); } };
  const tubesZ = (z0, z1, xs, y = H - 0.5) => { for (const x of xs) { top.box(I.black, x - 0.035, x + 0.035, y + 0.02, y + 0.07, z0, z1); top.box(I.tube, x - 0.03, x + 0.03, y, y + 0.02, z0, z1); for (let z = z0 + 0.4; z < z1; z += 2.6) top.box(I.metal, x - 0.004, x + 0.004, y + 0.07, H, z - 0.004, z + 0.004); } };
  const panel = (mat, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m); return m; };

  /** Glazed outer wall with a low sill, mullions, sun-shade blades outside and optional curtains. */
  const windows = (z, a0, a1, { sill = 0.72, head = 2.75, blades = true, curtains = true } = {}) => {
    const out = Math.sign(z), n = Math.round((a1 - a0) / 1.55), w = (a1 - a0) / n, zz = (p, q) => [Math.min(z + out * p, z + out * q), Math.max(z + out * p, z + out * q)];
    box(I.wall, a0, a1, 0, sill, ...zz(-0.08, 0.1)); box(I.wall, a0, a1, head, H, ...zz(-0.08, 0.1)); box(I.tread, a0, a1, sill, sill + 0.025, ...zz(-0.14, 0.1));
    thin.box(I.clear, a0, a1, sill, head, ...zz(0.02, 0.03));
    for (let i = 0; i <= n; i++) box(I.black, a0 + i * w - 0.03, a0 + i * w + 0.03, sill, head, ...zz(-0.02, 0.08));
    for (const y of [sill + 0.04, 1.95, head - 0.02]) box(I.black, a0, a1, y - 0.025, y + 0.025, ...zz(-0.02, 0.08));
    if (blades) for (let y = sill + 0.1; y < head + 0.3; y += 0.3) sun.box(M.frame, a0, a1, y, y + 0.025, ...zz(0.45, 0.62));
    if (curtains) { box(I.metal, a0 + 0.05, a1 - 0.05, head + 0.1, head + 0.125, ...zz(-0.2, -0.18)); for (let i = 0; i <= n; i += 2) { const x = Math.min(a1 - 0.62, Math.max(a0 + 0.06, a0 + i * w - 0.28)); box(I.curtain, x, x + 0.56, 0.28, head + 0.12, ...zz(-0.24, -0.15)); } }
    solids.push([a0, a1, ...zz(-0.1, 0.5)]);
  };
  const ceilingFans = (list) => { kit(roof, list.map(([x, z]) => [x, H, z]), (q) => F.fanRod(q, I), { cast: false }); const at = list.map(([x, z], i) => [x, H, z, i * 1.3]); for (const m of kit(roof, at, (q) => F.fanBlades(q, I), { cast: false })) fans.push({ m, at }); };

  // ---- Floors, ceilings and beams ------------------------------------------------
  const L0 = 12.5, L1 = 19.1, BZ = -9.8; // lobby
  box(I.gloss, X0, L0, -0.12, 0, ZB, -C); box(I.gloss, L1, X1, -0.12, 0, ZB, -C); box(I.gloss, X0, X1, -0.12, 0, C, ZF);
  box(I.greyTile, X0, X1, -0.12, 0, -C, C); box(I.greyTile, L0, L1, -0.12, 0, ZB, -C);
  top.box(I.ceiling, X0, L0, H, H + 0.25, ZB, -C); top.box(I.ceiling, L1, X1, H, H + 0.25, ZB, -C); top.box(I.ceiling, X0, X1, H, H + 0.25, C, ZF);
  top.box(I.ceiling, X0, X1, H - 0.35, H + 0.25, -C, C); top.box(I.darkCeiling, L0, L1, H - 0.1, H + 0.25, ZB, -C);
  for (const x of [-7.8, -4.4, 2, 5.4, 12, 15.4, 22, 25.6]) top.box(I.beam, x - 0.15, x + 0.15, H - 0.32, H, C + W, ZF - 0.1);
  for (const x of [-7.8, -4.8, 2, 8.9, 22.4, 25.7]) top.box(I.beam, x - 0.15, x + 0.15, H - 0.32, H, ZB + 0.1, -C - W);

  // ---- Walls ---------------------------------------------------------------------
  const D = { class1: -2.3, class2: 7.4, studio: 17.3, library: 20.4, computer: -9.9, power: 4.2, science: 6.6, canteen: 21.6 };
  const hole = (x) => [x - 0.48, x + 0.48, 0, 2.16];
  wall('x', C, X0, X1, ['class1', 'class2', 'studio', 'library'].map((k) => hole(D[k])));
  wall('x', -C, X0, L0, ['computer', 'power', 'science'].map((k) => hole(D[k])));
  wall('x', -C, L1, X1, [hole(D.canteen)]);
  for (const x of [-1, 8.6, 18.6]) wall('z', x, C, ZF);
  for (const x of [-1.6, 5.4]) wall('z', x, ZB, -C);
  wall('z', L0, ZB, -C, [], I.blueWall); wall('z', L1, BZ, -C); wall('z', L1, ZB, BZ, [], I.wall);
  wall('z', X0, ZB, ZF); wall('z', X1, ZB, ZF);
  for (const k of ['class1', 'class2', 'studio', 'library']) door(D[k], C, 1, k === 'library' ? -1 : 1);
  for (const k of ['computer', 'power', 'science', 'canteen']) door(D[k], -C, -1, k === 'computer' || k === 'science' || k === 'canteen' ? -1 : 1);
  kit(g, leaves, (q) => F.doorLeaf(q, I, 0.92));
  // Ends of the corridor: double doors to the stairs
  for (const [x, s] of [[X0 + W, 1], [X1 - W, -1]]) { const p = (q, r) => [Math.min(x + s * q, x + s * r), Math.max(x + s * q, x + s * r)]; for (const z of [-0.96, 0.01]) { box(I.oak, ...p(0, 0.05), 0, 2.15, z, z + 0.95); box(I.black, ...p(0.05, 0.055), 1.1, 1.85, z + (z < 0 ? 0.7 : 0.1), z + (z < 0 ? 0.84 : 0.24)); } box(I.tube, ...p(0, 0.05), 2.36, 2.54, -0.3, 0.3); }

  box(I.wall, L0 - W - 0.012, L0 - W, 0, H, ZB + 0.08, -C - W); // the lab side of the blue wall is white

  // ---- Corridor --------------------------------------------------------------------
  tubesX(X0 + 0.8, X1 - 0.8, [0], H - 0.4);
  box(I.blueWall, X0, X1, 0, 0.004, -C + W, -C + W + 0.12); box(I.blueWall, X0, X1, 0, 0.004, C - W - 0.12, C - W);
  kit(g, [[2.2, 1.15, C - W, Math.PI], [12.6, 1.15, C - W, Math.PI], [-5.8, 1.15, -C + W, 0]], (q) => { q.box(I.oak, -1.25, 1.25, 0, 1.06, 0, 0.03); F.screenFace(q, I.pin, -1.2, 1.2, 0.04, 1.02, 0.032); });
  kit(g, [[4.6, 0, C - 0.38, Math.PI], [-6, 0, C - 0.38, Math.PI], [25.5, 0, -C + 0.38, 0], [14.7, 0, C - 0.38, Math.PI]], (q) => { q.box(I.oak, -0.8, 0.8, 0.42, 0.46, -0.2, 0.2); for (const x of [-0.7, 0.66]) q.box(I.black, x, x + 0.04, 0, 0.42, -0.17, 0.17); });
  solids.push([3.8, 5.4, C - 0.6, C], [-6.8, -5.2, C - 0.6, C], [24.7, 26.3, -C, -C + 0.6], [13.9, 15.5, C - 0.6, C]);
  shade(g, I, { room: [X0 + W, X1 - W, -C + W, C - W, H - 0.35], open: ['z0'] });
  for (const r of ROOMS) if (r.door) {
    const [x, z] = r.door, s = Math.sign(z), t = new THREE.MeshStandardMaterial({ roughness: 0.4, map: sign(640, 128, (c, w, h) => { c.fillStyle = '#1c3f94'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '600 62px Figtree,sans-serif'; c.fillText(r.name, w / 2, 84, w - 40); }) });
    I.extra.push(t); panel(t, 1.05, 0.21, x, 2.36, z - s * (W + 0.006), s > 0 ? Math.PI : 0);
  }

  // ---- Lobby and balcony, from the photograph -----------------------------------------
  const glassTop = H - 0.1, dx = 15.75;
  for (const [p, q] of [[L0 + W, 13.4], [13.4, dx - 0.95], [dx + 0.95, 17.9], [17.9, L1 - W]]) thin.box(I.clear, p + 0.006, q - 0.006, 0.02, glassTop, BZ - 0.006, BZ + 0.006);
  thin.box(I.clear, dx - 0.95, dx + 0.95, 2.5, glassTop, BZ - 0.006, BZ + 0.006);
  for (const x of [13.4, dx - 0.95, dx + 0.95, 17.9]) thin.box(I.clear, x - 0.007, x + 0.007, 0.02, glassTop, BZ, BZ + 0.36); // glass fins
  for (const [p, q] of [[L0 + W, dx - 0.96], [dx + 0.96, L1 - W]]) box(I.red, p, q, 1.38, 1.4, BZ + 0.007, BZ + 0.009);
  for (const x of [dx - 1.06, dx + 1.06]) { box(I.black, x - 0.09, x + 0.09, 2.44, 2.56, BZ - 0.02, BZ + 0.02); box(I.black, x - 0.09, x + 0.09, 0, 0.09, BZ - 0.02, BZ + 0.02); }
  solids.push([L0, dx - 0.95, BZ - 0.05, BZ + 0.05], [dx + 0.95, L1, BZ - 0.05, BZ + 0.05]);
  const swing = [glassDoors(g, I, { x: dx, z: BZ, w: 0.95, h: 2.48, handle: 1.2 })];
  const word = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, side: THREE.DoubleSide, map: sign(1400, 300, (x, w) => { x.fillStyle = '#1f48b0'; x.textAlign = 'center'; x.font = '800 142px "Roboto Serif",Georgia,serif'; x.fillText('WORLD UNIVERSITY', w / 2, 140, w - 20); x.font = '500 84px Figtree,sans-serif'; x.fillText('O F   B A N G L A D E S H', w / 2, 256); }) });
  I.extra.push(word); const wm = panel(word, 1.86, 0.4, dx, 1.93, BZ + 0.016, 0); wm.renderOrder = 3;
  // Balcony rail, planters and the vent in the blue wall
  for (const y of [0.2, 0.4, 0.6, 0.8, 1.0]) box(I.black, L0 + W, L1, y - 0.014, y + 0.014, ZB + 0.12, ZB + 0.16); box(I.black, L0 + W, L1, 1.1, 1.14, ZB + 0.1, ZB + 0.18);
  for (let x = L0 + 0.3; x < L1; x += 1.28) box(I.black, x - 0.03, x + 0.03, 0, 1.12, ZB + 0.1, ZB + 0.18);
  box(I.beam, L0, L1, -0.2, 0.12, ZB - 0.1, ZB + 0.22); solids.push([L0, L1, ZB - 0.2, ZB + 0.25]);
  for (let y = 0; y < 5; y++) box(I.paper, L0 + W, L0 + W + 0.02, 2.2 + y * 0.05, 2.225 + y * 0.05, -11.5, -10.7);
  const pots = [13, 14.1, 15.05, 16.5, 17.5, 18.6].map((x, i) => [x, ZB + 0.55, [1.5, 1.35, 1.75, 1.15, 1.5, 1.8][i]]);
  kit(g, [...pots.map(([x, z]) => [x, 0, z]), [13.05, 0, -2.1], [28.4, 0, 0.9]], (q) => q.cyl(I.terracotta, 0, 0, 0, 0.13, 0.3, { top: 0.18 }).cyl(M.soil, 0, 0.27, 0, 0.16, 0.03));
  palms(g, [...pots, [13.05, -2.1, 1.7], [28.4, 0.9, 1.5]].map(([x, z, h]) => [x, z, h, 0.27]), true);
  F.liftDoors(b, I, L1 - W, 0, [-7.1, -4.5]);
  tubesZ(-9.2, -2, [14.6, 17], H - 0.14);
  kit(g, [[13, 0, -6.4, quarter], [13, 0, -4.1, quarter]], (q) => F.sofa(q, I)); solids.push([12.5, 13.5, -7.5, -3.1]);
  shade(g, I, { room: [L0 + W, L1 - W, BZ, -C, H - 0.1], open: ['z0', 'z1'], blobs: [[12.45, 13.6, -7.6, -5.2], [12.45, 13.6, -5.3, -2.9], ...pots.map(([x, z]) => [x - 0.3, x + 0.3, z - 0.3, z + 0.3])] });

  // ---- Classrooms (illustrative) --------------------------------------------------------
  const seats = [];
  const classroom = (x0, x1, kind) => {
    const z0 = C + W, z1 = ZF - 0.1, mid = (z0 + z1) / 2, a = x0 + W, c = x1 - W;
    windows(ZF, a, c);
    kit(g, [[a, 0, mid - 2.3, quarter]], (q) => F.whiteboard(q, I, 3.7)); kit(g, [[a, 0, mid + 2.2, quarter]], (q) => { q.box(I.paper, -1.62, 1.62, 2.52, 2.62, 0, 0.1); F.screenFace(q, I.slide, -1.55, 1.55, 0.62, 2.52, 0.05); q.box(I.black, -1.6, 1.6, 0.58, 0.62, 0.035, 0.06); });
    kit(g, [[x0 + 1.9, 0, z0 + 1.7, quarter]], (q) => F.desk(q, I)); kit(g, [[x0 + 1.25, 0, z0 + 1.7, quarter]], (q) => F.chair(q, I)); solids.push([x0 + 0.95, x0 + 2.3, z0 + 1.0, z0 + 2.4]);
    kit(g, [[x0 + 4.1, H - 0.62, mid + 2.2, -quarter]], (q) => F.projector(q, I));
    kit(g, [[c, 2.55, mid - 2, -quarter], [c, 2.55, mid + 2, -quarter]], (q) => F.aircon(q, I)); kit(g, [[c, 1.1, mid + 0.2, -quarter]], (q) => { q.box(I.oak, -1, 1, 0, 0.95, 0, 0.03); F.screenFace(q, I.pin, -0.96, 0.96, 0.04, 0.91, 0.032); });
    tubesX(a + 0.7, c - 0.7, [z0 + 1.9, mid, z1 - 1.9]); ceilingFans([[x0 + 3.4, mid - 1.7], [x0 + 3.4, mid + 1.7], [x1 - 2.6, mid - 1.7], [x1 - 2.6, mid + 1.7]].map(([x, z]) => [x + 0.6, z]));
    const blobs = [[x0 + 0.95, x0 + 2.4, z0 + 0.9, z0 + 2.5]], spots = [];
    if (kind === 'tablet') {
      for (let i = 0; i < 5; i++) for (const z of [3.2, 4, 4.8, 6.1, 6.9, 7.7, 9, 9.8, 10.6]) { const x = x0 + 3.7 + i * 1.08; if (x > x1 - 1.9 && z < 4.2) continue; spots.push([x, 0, z, -quarter]); blobs.push([x - 0.4, x + 0.35, z - 0.35, z + 0.4]); solids.push([x - 0.2, x + 0.2, z - 0.25, z + 0.25]); }
      kit(g, spots, (q) => F.tabletChair(q, I)); for (const i of [1, 4, 7, 10, 12, 14, 19, 22, 24, 30, 33, 38]) if (spots[i]) seats.push([spots[i][0], spots[i][2], -quarter]);
    } else {
      const tables = []; for (let i = 0; i < 4; i++) for (const z of [3.5, 6.6, 9.7]) { const x = x0 + 3.6 + i * 1.42; if (x > x1 - 1.9 && z < 4) continue; tables.push([x, 0, z, -quarter]); blobs.push([x - 0.45, x + 1.0, z - 1.15, z + 1.15]); solids.push([x - 0.25, x + 0.75, z - 1, z + 1]); for (const d of [-0.62, 0, 0.62]) spots.push([x + 0.55, 0, z + d, -quarter]); }
      kit(g, tables, (q) => F.table(q, I, { w: 2, d: 0.5 })); kit(g, spots, (q) => F.chair(q, I)); for (const i of [0, 2, 4, 9, 11, 13, 17, 20, 23, 27, 30]) if (spots[i]) seats.push([spots[i][0], spots[i][2], -quarter]);
    }
    shade(g, I, { room: [a, c, z0, z1, H], open: ['z1'], blobs });
  };
  classroom(X0, -1, 'tablet'); classroom(-1, 8.6, 'table');

  // ---- Design studio (illustrative) -----------------------------------------------------
  {
    const a = 8.6 + W, c = 18.6 - W, z0 = C + W, z1 = ZF - 0.1, spots = [], stools = [], blobs = [];
    windows(ZF, a, c, { curtains: false });
    for (let i = 0; i < 4; i++) for (const z of [4.3, 7, 9.7]) { const x = 10.6 + i * 1.75; if (x > 15.5 && z < 5) continue; spots.push([x, 0, z, 0]); stools.push([x + 0.05, 0, z + 0.72, 0]); blobs.push([x - 0.75, x + 0.75, z - 0.6, z + 1]); solids.push([x - 0.5, x + 0.5, z - 0.35, z + 0.8]); }
    kit(g, spots, (q) => F.draftingTable(q, I)); kit(g, stools, (q) => F.stool(q, I)); seats.push([stools[2][0], stools[2][2], Math.PI, 0.17], [stools[4][0], stools[4][2], Math.PI, 0.17], [stools[8][0], stools[8][2], Math.PI, 0.17]);
    kit(g, [[9.25, 0, 5.2, quarter], [9.25, 0, 8.6, quarter]], (q) => F.table(q, I, { w: 3, d: 0.9, h: 0.85, top: I.beech, screen: false })); solids.push([8.6, 9.75, 3.6, 10.2]); kit(g, [[9.25, 0.85, 4.5, quarter], [9.25, 0.85, 6, quarter], [9.25, 0.85, 8.2, quarter + 0.2], [9.25, 0.85, 9.4, quarter]], (q) => F.studyModel(q, I)); blobs.push([8.7, 9.9, 3.5, 6.9], [8.7, 9.9, 6.9, 10.3]);
    const plan = sign(1400, 420, (x, w, h) => { x.fillStyle = '#d9d6cf'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const p = 24 + i * 230; x.fillStyle = '#fdfcf8'; x.fillRect(p, 30, 205, 300 + (i % 2) * 50); x.strokeStyle = '#2a3140'; x.lineWidth = 3; x.strokeRect(p + 24, 60, 156, 110); x.lineWidth = 1.6; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(p + 24 + ((k * 37 + i * 20) % 150), 60); x.lineTo(p + 24 + ((k * 37 + i * 20) % 150), 170 - (k % 2) * 50); x.stroke(); } x.fillStyle = ['#c9d6b8', '#d8c3a5', '#b7c8dc'][i % 3]; x.fillRect(p + 24, 200, 156, 70); x.fillStyle = '#7d8594'; x.fillRect(p + 60, 215, 60, 55); x.fillRect(p + 126, 232, 30, 38); } });
    const pm = new THREE.MeshStandardMaterial({ map: plan, roughness: 0.95 }); I.extra.push(pm); panel(pm, 6.6, 1.98, c - 0.012, 1.65, 7.6, -quarter); panel(pm, 5, 1.5, a + 0.012, 1.95, 7, quarter);
    tubesX(a + 0.7, c - 0.7, [3.4, 7, 10.6]); ceilingFans([[11.5, 5.2], [11.5, 8.8], [16.2, 5.2], [16.2, 8.8]]);
    shade(g, I, { room: [a, c, z0, z1, H], open: ['z1'], blobs });
  }

  // ---- Library (illustrative) -------------------------------------------------------------
  {
    const a = 18.6 + W, c = X1 - W, z0 = C + W, z1 = ZF - 0.1, blobs = [], cases = [], side = [], chairs = [];
    windows(ZF, a, c, { curtains: false });
    for (const x of [22.7, 24.4, 26.1, 27.8]) for (const z of [3, 5.05]) cases.push([x, 0, z, quarter]);
    for (const [x, , z] of cases) { blobs.push([x - 0.6, x + 0.6, z - 1.2, z + 1.2]); solids.push([x - 0.3, x + 0.3, z - 1, z + 1]); }
    for (const z of [4.6, 6.62, 8.64, 10.66]) side.push([a + 0.17, 0, z, quarter]); solids.push([18.6, 19, 3.6, 11.7]); blobs.push([18.6, 19.4, 3.4, 11.8]);
    kit(g, cases, (q) => F.bookcase(q, I)); kit(g, side, (q) => F.bookcase(q, I, { double: false, shelves: 7 }));
    const tables = [[21.6, 0, 9.4, quarter], [24.4, 0, 9.4, quarter], [27.2, 0, 9.4, quarter]];
    kit(g, tables, (q) => { F.table(q, I, { w: 3.4, d: 1.1, top: I.oak, screen: false }); q.box(I.paper, -0.9, -0.55, 0.75, 0.78, 0.1, 0.36); q.box(I.blueWall, 0.4, 0.68, 0.75, 0.79, -0.34, -0.12); q.box(I.red, 0.42, 0.68, 0.79, 0.82, -0.33, -0.13); });
    for (const [x, , z] of tables) { blobs.push([x - 1.2, x + 1.2, z - 2, z + 2]); solids.push([x - 0.85, x + 0.85, z - 1.7, z + 1.7]); for (const d of [-1.15, 0, 1.15]) chairs.push([x - 0.72, 0, z + d, quarter], [x + 0.72, 0, z + d, -quarter]); }
    kit(g, chairs, (q) => F.chair(q, I)); for (const i of [0, 3, 8, 13, 16]) seats.push([chairs[i][0], chairs[i][2], chairs[i][3]]);
    tubesX(a + 0.6, c - 0.5, [3.9, 6.6, 9.4]); ceilingFans([[20.6, 6.6], [24.4, 8], [27.2, 8]]);
    shade(g, I, { room: [a, c, z0, z1, H], open: ['z1'], blobs });
  }

  // ---- Computer lab, from WUB's photograph --------------------------------------------------
  {
    const a = X0 + W, c = -1.6 - W, z0 = ZB + 0.1, z1 = -C - W, tables = [], pcs = [], chairs = [], blobs = [];
    windows(ZB, a, c, { blades: false });
    kit(g, [[-5.9, 0, z1, Math.PI]], (q) => { F.whiteboard(q, I, 3.4, false); F.screenFace(q, I.blank, -1.25, 1.1, 0.98, 2.08, 0.03); });
    for (const x of [-8.9, -6.2, -3.5]) {
      for (let i = 0; i < 5; i++) { const z = -10.7 + i * 1.42; tables.push([x - 0.36, 0, z, quarter], [x + 0.36, 0, z, -quarter]); for (const d of [-0.35, 0.35]) { pcs.push([x - 0.2, 0.75, z + d, -quarter], [x + 0.2, 0.75, z + d, quarter]); chairs.push([x - 0.98, 0, z + d, quarter], [x + 0.98, 0, z + d, -quarter]); } }
      blobs.push([x - 1.35, x + 1.35, -11.7, -4]); solids.push([x - 0.75, x + 0.75, -11.35, -4.3]);
    }
    kit(g, tables, (q) => F.table(q, I, { w: 1.4, d: 0.72, screen: false })); kit(g, pcs, (q) => F.monitor(q, I)); kit(g, chairs, (q) => F.chair(q, I));
    for (const i of [2, 5, 9, 14, 21, 24, 27, 33, 38, 41, 46, 52]) seats.push([chairs[i][0], chairs[i][2], chairs[i][3]]);
    kit(g, [[-5.9, H - 0.62, -4.6, 0]], (q) => F.projector(q, I));
    tubesZ(z0 + 0.8, z1 - 0.8, [-8.9, -6.2, -3.5].map((x) => x + 0.95)); ceilingFans([[-7.6, -9.6], [-4.9, -9.6], [-7.6, -6], [-4.9, -6]]);
    kit(g, [[a, 2.6, -7, quarter], [c, 2.6, -7, -quarter]], (q) => F.aircon(q, I));
    shade(g, I, { room: [a, c, z0, z1, H], open: ['z0'], blobs });
  }

  // ---- Electrical lab, from WUB's photograph ---------------------------------------------------
  {
    const a = -1.6 + W, c = 5.4 - W, z0 = ZB + 0.1, z1 = -C - W;
    windows(ZB, a, c, { blades: false });
    const racks = [[-0.6, 0, -11.55, 0], [1.9, 0, -11.55, 0], [4.85, 0, -9.6, -quarter], [4.85, 0, -6.1, -quarter]], benches = [[0.65, 0, -11.5, 0], [3.3, 0, -11.5, 0], [4.85, 0, -7.9, -quarter], [4.85, 0, -4.4, -quarter]];
    kit(g, racks, (q) => F.equipmentRack(q, I)); kit(g, benches, (q) => F.workbench(q, I)); kit(g, [[3.55, 0.82, -11.4, 0], [4.8, 0.82, -7.65, -quarter], [4.8, 0.82, -4.1, -quarter]], (q) => F.monitor(q, I));
    kit(g, [[1.6, 0, -6.2, quarter]], (q) => F.desk(q, I)); kit(g, [[1.0, 0, -6.3, quarter + 0.3]], (q) => F.chair(q, I));
    kit(g, [[-0.75, 0, -5.2, quarter]], (q) => { q.box(I.rackBody, -2, 2, 0.82, 0.87, -0.45, 0.45); q.box(I.black, -1.9, 1.9, 0.1, 0.82, -0.36, 0.34); }); solids.push([-1.6, -0.25, -7.3, -3.1], [-1.4, 4.2, ZB, -11.1], [4.4, 5.4, -10.3, -3.5], [0.7, 2, -6.9, -5.5]);
    const chart = sign(300, 460, (x, w, h) => { x.fillStyle = '#fbfbf9'; x.fillRect(0, 0, w, h); x.fillStyle = '#d04a2a'; x.fillRect(0, 0, w, 44); x.fillStyle = '#fff'; x.font = '600 26px Figtree,sans-serif'; x.textAlign = 'center'; x.fillText('Lab safety', w / 2, 31); x.fillStyle = 'rgba(40,44,60,.5)'; for (let i = 0; i < 20; i++) x.fillRect(24, 66 + i * 19, 250 - (i % 4) * 26, 7); });
    const cm = new THREE.MeshStandardMaterial({ map: chart, roughness: 0.7 }); I.extra.push(cm); panel(cm, 0.62, 0.95, c - 0.012, 2.05, -7.3, -quarter);
    kit(g, [[1.6, H - 0.62, -6.6, quarter]], (q) => F.projector(q, I)); tubesX(a + 0.5, c - 0.5, [-9.8, -6.9, -4]); ceilingFans([[0.3, -8.4], [3.4, -8.4], [0.3, -4.8], [3.4, -4.8]]);
    shade(g, I, { room: [a, c, z0, z1, H], open: ['z0'], blobs: [[-1.3, 4.3, -12.3, -10.8], [4.1, 5.4, -10.4, -3.3], [0.7, 2.1, -7, -5.4], [-1.5, -0.1, -7.5, -2.9]] });
  }

  // ---- Physics and chemistry lab, from WUB's photographs -------------------------------------------
  {
    const a = 5.4 + W, c = L0 - W, z0 = ZB + 0.1, z1 = -C - W;
    // High frosted strip windows, like the slits in the blue wall outside
    box(I.wall, a, c, 0, 2.2, ZB - 0.1, ZB + 0.08); box(I.wall, a, c, 2.85, H, ZB - 0.1, ZB + 0.08); solids.push([a, c, ZB - 0.3, ZB + 0.1]);
    for (let i = 0; i <= 5; i++) { const x = a + ((c - a) * i) / 5; box(I.wall, x - 0.16, x + 0.16, 2.2, 2.85, ZB - 0.1, ZB + 0.08); } thin.box(I.frosted, a, c, 2.2, 2.85, ZB, ZB + 0.01);
    kit(g, [[7.5, 0, -6.9, 0]], (q) => F.labBench(q, I, 6.6, true)); kit(g, [[10.6, 0, -6.9, 0]], (q) => F.labBench(q, I, 6.6, false)); solids.push([6.8, 8.2, -10.3, -3.5], [9.9, 11.3, -10.3, -3.5]);
    kit(g, [[7.13, 0.865, -9, 0], [7.88, 0.865, -7.8, 2], [7.12, 0.865, -6.2, 0.4], [7.9, 0.865, -5, 3]], (q) => F.glassware(q, I)); kit(g, [[7.5, 1.09, -9.4, 0.3], [7.5, 1.09, -7.1, 1], [7.5, 1.09, -4.9, 2]], (q) => { for (let i = 0; i < 6; i++) q.cyl(i % 2 ? I.orange : I.glassware, 0, 0, -0.45 + i * 0.17, 0.035, 0.12 + (i % 3) * 0.03); });
    kit(g, [[10.5, 0.865, -9, quarter], [10.7, 0.865, -6.8, quarter + 0.3], [10.5, 0.865, -4.7, quarter]], (q) => F.springStand(q, I));
    const stools = []; for (const z of [-9.4, -8.1, -6.8, -5.5, -4.2]) for (const x of [6.55, 8.45, 9.65, 11.55]) stools.push([x, 0, z, 0]); kit(g, stools, (q) => F.stool(q, I)); for (const i of [1, 6, 9, 10, 15, 18]) seats.push([stools[i][0], stools[i][2], i % 2 ? -quarter : quarter, 0.17]);
    kit(g, [[10.2, 0, z1, Math.PI]], (q) => F.whiteboard(q, I, 3.2)); kit(g, [[a + 0.17, 0, -8.6, quarter]], (q) => F.bookcase(q, I, { double: false, shelves: 5 }));
    tubesZ(z0 + 0.8, z1 - 0.8, [7.5, 10.6]); ceilingFans([[9.05, -9], [9.05, -5]]);
    shade(g, I, { room: [a, c, z0, z1, H], blobs: [[6.2, 8.8, -10.6, -3.2], [9.3, 11.9, -10.6, -3.2]] });
  }

  // ---- Canteen (illustrative) -------------------------------------------------------------------------
  {
    const a = L1 + W, c = X1 - W, z0 = ZB + 0.1, z1 = -C - W, tables = [], chairs = [], blobs = [];
    windows(ZB, a, c, { blades: false, curtains: false });
    for (const x of [20.9, 23.4, 25.9]) for (const z of [-10.6, -7.9, -5.2]) { tables.push([x, 0, z, 0]); blobs.push([x - 1, x + 1, z - 1, z + 1]); solids.push([x - 0.75, x + 0.75, z - 0.75, z + 0.75]); for (let i = 0; i < 4; i++) { const t = i * quarter + 0.785; chairs.push([x + Math.sin(t) * 0.78, 0, z + Math.cos(t) * 0.78, t + Math.PI]); } }
    kit(g, tables, (q) => F.cafeTable(q, I)); kit(g, chairs, (q) => F.chair(q, I)); for (const i of [0, 2, 9, 10, 17, 19, 28, 30]) seats.push([chairs[i][0], chairs[i][2], chairs[i][3]]);
    box(I.oak, 27.3, 27.7, 0, 1, -10.8, -3.6); box(I.tread, 27.2, 27.85, 1, 1.05, -10.9, -3.5); box(I.blueWall, 27.28, 27.3, 0.1, 0.95, -10.7, -3.7); solids.push([27.2, X1, -10.9, -3.5]);
    thin.box(I.clear, 27.25, 27.26, 1.05, 1.5, -9.4, -5); box(I.metal, 27.24, 27.6, 1.5, 1.52, -9.4, -5); for (let z = -9.2; z < -5.2; z += 0.55) { box(I.metal, 27.32, 27.58, 1.05, 1.1, z, z + 0.4); box(z % 1 < -0.5 ? I.orange : I.terracotta, 27.35, 27.55, 1.1, 1.14, z + 0.04, z + 0.36); }
    for (const y of [1.3, 1.75, 2.2]) { box(I.oak, c - 0.3, c, y, y + 0.03, -10.4, -4); for (let z = -10.2; z < -4.2; z += 0.34) b.cyl(y > 2 ? I.paper : z % 0.7 < -0.35 ? I.red : I.blueRod, c - 0.15, y + 0.03, z, 0.07, 0.2, { seg: 12 }); }
    tubesX(a + 0.6, c - 0.6, [-10.3, -7.2, -4.1]); ceilingFans([[22.1, -9.2], [24.7, -9.2], [22.1, -6.5], [24.7, -6.5]]);
    shade(g, I, { room: [a, c, z0, z1, H], open: ['z0'], blobs });
  }

  b.build(g); top.build(roof, { noCast: [I.tube, I.black, I.metal] }); sun.build(g); thin.build(g, { cast: false, receive: false });

  // Covers the open top of the building, which is sliced at this floor while visitors are upstairs
  const deck = new THREE.Group(), db = new Batch(); db.box(I.beam, -39, 38.6, -0.3, -0.13, -13, 12.8); db.box(I.beam, 14.3, 27.7, -0.3, -0.13, 12.8, 22.4); db.build(deck, { cast: false }); g.add(deck);

  // Nobody sits where a visitor arrives
  const free = seats.filter(([x, z]) => !ROOMS.some((r) => r.eye && Math.hypot(r.eye[0] - x, r.eye[1] - z) < 2));
  const people = createPeople([[X0 + 1.5, -0.4, X1 - 1.5, -0.4, 5], [15.6, -8.6, 15.6, -1.8, 2]], [[17.3, -2.9, 3], [9.6, 0.3, 2], [23.2, 0.5, 2], [3.1, -5.3, 2]], free, 0.012, I.cloth);
  g.add(people.group);

  const o = new THREE.Object3D(); let spin = 0;
  return {
    group: g, roof, deck, solids,
    update(t, dt, p, still) {
      people.update(t); for (const f of swing) f(p, dt, FLOOR.y);
      if (still) return;
      spin += dt * 5; for (const { m, at } of fans) { at.forEach(([x, y, z, r], i) => { o.position.set(x, y, z); o.rotation.y = r + spin; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }
    },
  };
}
