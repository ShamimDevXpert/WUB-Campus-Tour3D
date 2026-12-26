import * as THREE from 'three';
import { Batch } from '../util.js';
import { sign } from '../textures.js';
import { palms, plant } from './vegetation.js';
import { indoor, shade, kit, chair, sofa, liftDoors } from './furniture.js';

/** The entrance hall and the stairs up to it. Metres; the hall runs from the glass doors to the back of the building. */
export const HALL = { x0: 15, x1: 24, z0: -9.7, z1: 12.8, floor: 1.8, ceil: 5.2 };
export const STAIR = { x0: 17.2, x1: 24.2, top: 14.3, foot: 18.38, steps: 12 };

/** Height of the ground a visitor stands on. */
export function groundHeight(x, z) {
  if (x > HALL.x0 && x < HALL.x1 && z >= HALL.z0 && z <= HALL.z1) return HALL.floor;
  if (x > STAIR.x0 - 0.1 && x < STAIR.x1 + 0.1 && z > HALL.z1 && z < STAIR.foot) return z < STAIR.top ? HALL.floor : (HALL.floor * (STAIR.foot - z)) / (STAIR.foot - STAIR.top);
  return 0;
}

const serif = '"Roboto Serif", Georgia, serif';

/** Glass doors that swing open when someone comes near. */
export function glassDoors(parent, I, { x, z, w, h, handle = 1.1 }) {
  const leaves = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); pivot.position.set(x + s * w, 0, z);
    const b = new Batch(), a = s > 0 ? -w + 0.012 : 0, c = s > 0 ? 0 : w - 0.012;
    b.box(I.clear, a, c, 0.02, h, -0.006, 0.006);
    const inner = s > 0 ? a : c, k = Math.sign(-s);
    for (const y of [0.02, h - 0.12]) b.box(I.metal, s > 0 ? -0.34 : 0, s > 0 ? 0 : 0.34, y, y + 0.1, -0.016, 0.016);
    b.box(I.metal, Math.min(inner, inner - k * 0.18), Math.max(inner, inner - k * 0.18), 0.02, 0.12, -0.016, 0.016);
    for (const d of [-0.055, 0.055]) b.box(I.black, inner - k * 0.11 - 0.018, inner - k * 0.11 + 0.018, handle - 0.4, handle + 0.4, d - 0.014, d + 0.014);
    b.build(pivot, { cast: false }); parent.add(pivot);
    return { pivot, s };
  });
  let open = 0;
  return (p, dt, base) => {
    const near = Math.hypot(p.x - x, p.z - z) < 2.3 && Math.abs(p.y - base - 1.7) < 2 ? 1 : 0;
    open += (near - open) * (1 - Math.exp(-dt * 5));
    const away = p.z > z ? 1 : -1; for (const l of leaves) { if (open < 0.02) l.way = away; l.pivot.rotation.y = l.s * (l.way ?? 1) * -open * 1.45; }
  };
}

export function createEntrance(M) {
  const I = indoor(), g = new THREE.Group(), b = new Batch(), thin = new Batch();
  const { x0, x1, z0, z1, floor: Y, ceil: C } = HALL, S = STAIR;
  const box = (...a) => b.box(...a);

  // ---- Stairs, side walls and carpet ----------------------------------------
  const rise = Y / S.steps, run = (S.foot - S.top) / S.steps;
  for (let i = 0; i < S.steps; i++) {
    const zf = S.foot - i * run, y = i * rise;
    box(I.marble, S.x0, S.x1, y, y + rise - 0.035, S.top - 0.2, zf);
    box(I.tread, S.x0, S.x1, y + rise - 0.035, y + rise, zf - run - 0.03, zf + 0.025);
    if (i % 2 === 1) for (const x of [18.6, 22.9]) { box(I.black, x - 0.11, x + 0.11, y + 0.035, y + 0.105, zf, zf + 0.012); box(I.tube, x - 0.08, x + 0.08, y + 0.055, y + 0.085, zf + 0.012, zf + 0.015); }
  }
  box(I.tread, S.x0, S.x1, 0.3, Y, z1 - 0.1, S.top);
  box(I.carpet, S.x0 + 0.1, S.x1 + 0.6, 0.1, 0.125, S.foot + 0.1, S.foot + 1.7);
  box(I.redPanel, 16.4, S.x0, 0, 7.5, z1, 16.4);
  box(I.bluePanel, S.x1, 27.2, 0, 7.5, z1 - 0.3, 16.4);
  box(M.glass, 14.8, 16.4, 1, 7.4, z1 - 0.1, z1);
  for (const x of [14.85, 15.6, 16.35]) box(M.frame, x - 0.04, x + 0.04, 0.4, 7.4, z1, z1 + 0.08);
  for (const y of [1, 3.2, 5.3, 7.35]) box(y === 5.3 ? M.trim : M.frame, 14.8, 16.4, y - (y === 5.3 ? 0.2 : 0.04), y + (y === 5.3 ? 0.2 : 0.04), z1, z1 + 0.1);
  box(I.redPanel, 16.2, 17.2, 0, 0.6, 16.4, S.foot); box(I.bluePanel, S.x1, 25.2, 0, 0.6, 16.4, S.foot);
  // Double stainless handrail up the middle
  const rx = 20.75, slope = Math.atan2(Y, S.foot - S.top), len = Math.hypot(Y, S.foot - S.top);
  for (const dx of [-0.13, 0.13]) {
    for (const h of [0.92, 0.6]) {
      const m = new THREE.Matrix4().makeRotationX(Math.PI / 2 + slope).setPosition(rx + dx, Y / 2 + h, (S.foot + S.top) / 2);
      b.geo(I.metal, new THREE.CylinderGeometry(h > 0.8 ? 0.032 : 0.016, h > 0.8 ? 0.032 : 0.016, len, 10), m);
    }
    for (let i = 0; i <= 4; i++) { const t = i / 4, z = S.foot - t * (S.foot - S.top) - (i === 0 ? 0.1 : 0); b.cyl(I.metal, rx + dx, groundHeight(rx, z) - 0.05, z, 0.02, 0.97, { seg: 8 }); }
  }

  // ---- Glass front with the blue name band ------------------------------------
  const top = 4.85, D = { x: 19.3, w: 0.95 };
  for (const [a, c] of [[S.x0, D.x - D.w], [D.x + D.w, 22.2], [22.2, S.x1]]) thin.box(I.clear, a + 0.008, c - 0.008, Y, top, z1 - 0.006, z1 + 0.006);
  thin.box(I.clear, D.x - D.w, D.x + D.w, Y + 2.35, top, z1 - 0.006, z1 + 0.006);
  for (const x of [S.x0 + 0.02, D.x - D.w, D.x + D.w, 22.2, S.x1 - 0.02]) box(I.metal, x - 0.012, x + 0.012, Y, top, z1 - 0.05, z1 - 0.006);
  box(M.trim, S.x0, S.x1, top, top + 0.62, z1 - 0.5, z1 + 0.75);
  for (let x = S.x0 + 1.4; x < S.x1; x += 1.4) box(M.recess, x - 0.008, x + 0.008, top, top + 0.62, z1 + 0.75, z1 + 0.754);
  box(M.glass, S.x0, S.x1, top + 0.62, 7.45, z1 - 0.12, z1 - 0.02);
  for (let i = 0; i <= 6; i++) { const x = S.x0 + ((S.x1 - S.x0) * i) / 6; box(M.frame, x - 0.04, x + 0.04, top + 0.62, 7.45, z1 - 0.02, z1 + 0.08); }
  box(M.frame, S.x0, S.x1, 6.4, 6.48, z1 - 0.02, z1 + 0.08);
  box(M.trim, x0, S.x0, 1.7, C + 0.2, z1 - 0.3, z1 - 0.12);
  const doors = new THREE.Group(); doors.position.y = Y; g.add(doors);
  const swing = [glassDoors(doors, I, { x: D.x, z: z1, w: D.w, h: 2.33 })];
  const band = sign(2048, 150, (x, w, h) => {
    x.fillStyle = '#1b63c4'; x.fillRect(0, 0, w, h); x.fillStyle = '#eaf2ff'; x.textAlign = 'center';
    x.font = `800 74px ${serif}`; x.fillText('WORLD UNIVERSITY', w / 2, 78); x.font = `600 40px ${serif}`; x.fillText('O F   B A N G L A D E S H', w / 2, 128);
  });
  const bm = new THREE.MeshStandardMaterial({ map: band, roughness: 0.5, side: THREE.FrontSide }); I.extra.push(bm);
  for (const [z, ry] of [[z1 + 0.012, 0], [z1 - 0.012, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 0.286), bm); m.position.set(22.22, Y + 1.72, z); m.rotation.y = ry; g.add(m); }

  // ---- Hall --------------------------------------------------------------------
  box(I.greyTile, x0, x1, Y - 0.1, Y, z0, z1);
  box(I.darkCeiling, x0, x1, C, C + 0.2, z0, z1);
  box(I.wall, x0 - 0.02, x0 + 0.1, Y, C, z0, z1 - 0.12); box(I.wall, x1 - 0.1, x1 + 0.2, Y, C, z0, z1 - 0.02);
  box(I.blueWall, x0 + 0.1, x0 + 0.13, Y, C, -3.4, 3);
  box(I.wall, 19.1, x1, Y, C, z0 - 0.1, z0 + 0.05);
  thin.box(I.clear, x0, 19.1, Y, C, z0 + 0.0, z0 + 0.012);
  for (const x of [x0 + 0.1, 16.4, 17.75, 19.08]) box(I.black, x - 0.035, x + 0.035, Y, C, z0 - 0.02, z0 + 0.06);
  for (const y of [Y + 0.03, Y + 2.4, C - 0.04]) box(I.black, x0, 19.1, y - 0.035, y + 0.035, z0 - 0.02, z0 + 0.06);
  for (const z of [-5, 3.4, 9]) for (const x of [16.1, 23.1]) if (!(x > 20 && z === 3.4)) { box(I.wall, x - 0.28, x + 0.28, Y, C, z - 0.28, z + 0.28); box(I.black, x - 0.3, x + 0.3, Y, Y + 0.12, z - 0.3, z + 0.3); }
  for (const x of [17.6, 21.4]) box(I.tube, x - 0.05, x + 0.05, C - 0.05, C - 0.005, z0 + 1, z1 - 1.4);
  for (let z = -8; z < 12; z += 2.6) for (const x of [16.1, 19.5, 23]) { b.cyl(I.tube, x, C - 0.015, z, 0.1, 0.012); }
  // Reception desk, seats and lifts (illustrative)
  box(I.oak, 16.6, 17.1, Y, Y + 1.12, -2.4, 2); box(I.blueWall, 17.1, 17.12, Y + 0.12, Y + 0.95, -2.3, 1.9); box(I.tread, 16.45, 17.25, Y + 1.12, Y + 1.16, -2.5, 2.1); box(I.oak, 15.9, 16.6, Y + 0.72, Y + 0.76, -2.3, 1.9);
  liftDoors(b, I, 23.9, Y, [-2.6, 0.2]);
  const welcome = sign(1024, 330, (x, w) => {
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 98px ${serif}`; x.fillText('WORLD UNIVERSITY', w / 2, 130, w - 40); x.font = `600 54px ${serif}`; x.fillText('O F   B A N G L A D E S H', w / 2, 220);
  });
  const wm = new THREE.MeshStandardMaterial({ map: welcome, transparent: true, roughness: 0.6 }); I.extra.push(wm);
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.48), wm); wl.position.set(x0 + 0.145, Y + 2.2, -0.2); wl.rotation.y = Math.PI / 2; g.add(wl);

  b.build(g); thin.build(g, { cast: false, receive: false });
  const inner = new THREE.Group(); inner.position.y = Y; g.add(inner);
  kit(inner, [[16.7, 0, 6.6, Math.PI / 2], [16.7, 0, 11.1, Math.PI / 2], [23.2, 0, 6.2, -Math.PI / 2], [23.2, 0, -7.3, -Math.PI / 2]], (q) => sofa(q, I));
  kit(inner, [[16.15, 0, -1.2, Math.PI / 2], [16.15, 0, 0.8, Math.PI / 2]], (q) => chair(q, I));
  const pots = [[17.7, 10.9, 1.7], [23.3, 11.4, 1.8], [15.7, -8.9, 1.9], [18.6, -9, 1.6], [23.3, 3.4, 1.5]];
  kit(inner, pots.map(([x, z]) => [x, 0, z, 0]), (q) => q.cyl(I.terracotta, 0, 0, 0, 0.17, 0.38, { top: 0.24 }).cyl(M.soil, 0, 0.35, 0, 0.21, 0.04));
  palms(inner, pots.map(([x, z, h]) => [x, z, h, 0.35]), true);
  shade(inner, I, { room: [x0 + 0.1, x1 - 0.1, z0, z1 - 0.1, C - Y], blobs: [[16.55, 17.2, -2.5, 2.1], [15.8, 16.5, 2.9, 3.9], [15.8, 16.5, -5.5, -4.5], [16, 17.3, 5.4, 7.8], [16, 17.3, 9.9, 12.3], [22.6, 23.8, 5, 7.4], [22.6, 23.8, -8.5, -6.1]], open: ['z0', 'z1'] });

  // Potted palms on the stairs and by the walls
  const out = [];
  for (const [x, z, h] of [[17.6, 14.7, 1.5], [17.65, 16.1, 1.4], [17.7, 17.4, 1.3], [23.7, 14.8, 1.8], [23.4, 13.6, 1.9], [23.75, 16.2, 1.5], [23.6, 17.6, 1.2], [21.4, 16.5, 0.9]]) out.push([x, z, h, groundHeight(x, z) + 0.05]);
  kit(g, out.map(([x, z, , y]) => [x, y, z, 0]), (q) => q.cyl(I.terracotta, 0, -0.1, 0, 0.14, 0.42, { top: 0.21 }).cyl(M.soil, 0, 0.28, 0, 0.19, 0.03));
  palms(g, out.map(([x, z, h, y]) => [x, z, h, y + 0.26]), true);
  plant(g, 'bush', [[25.6, 17.3, 1.3, 0.5], [16.5, 17.2, 1.1, 0.5], [26.3, 18.6, 1.6], [15.8, 18.8, 1.4]], { seed: 77 });

  return {
    group: g, I,
    solids: [[14.2, S.x0, 13.1, S.foot], [S.x1, 27.8, 13.1, S.foot], [HALL.x0, S.x0, z1 - 0.3, 13.4], [S.x0, D.x - D.w - 0.1, z1 - 0.05, z1 + 0.05], [D.x + D.w + 0.1, S.x1, z1 - 0.05, z1 + 0.05], [S.x1 - 0.2, HALL.x1 + 0.4, z1 - 0.3, 13.4],
      [rx - 0.05, rx + 0.05, S.top, S.foot], [15.8, 17.3, -2.5, 2.1], [15.8, 16.5, 3.1, 3.7], [15.8, 16.5, -5.3, -4.7], [15.8, 16.5, 8.7, 9.3], [22.8, 23.4, 8.7, 9.3], [22.8, 23.4, -5.3, -4.7], [16.2, 17.2, 5.6, 7.6], [16.2, 17.2, 10.1, 12.1], [22.7, 23.7, 5.2, 7.2], [22.7, 23.7, -8.3, -6.3]],
    update(p, dt) { for (const f of swing) f(p, dt, Y); },
  };
}
