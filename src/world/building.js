import * as THREE from 'three';
import { Batch } from '../util.js';
import { sign } from '../textures.js';
import { createEntrance, HALL } from './entrance.js';

/*
 * The WUB permanent campus building, measured by eye from photographs of the
 * front and the back. Units are metres. +z is the front (road and field),
 * +x is the entrance-portal end. The two short ends and the roof top are
 * estimates, because no photograph shows them squarely.
 */
const L = [0.4, 4, 7.6, 11.2, 14.8, 18.4, 22]; // floor levels

/** Boxes placed on a wall: a runs along it, o0..o1 is the distance out from it. */
class Wall {
  constructor(batch, axis, plane, dir) { Object.assign(this, { batch, axis, plane, dir }); }

  box(mat, a0, a1, y0, y1, o0, o1) {
    const p = this.plane + this.dir * o0, q = this.plane + this.dir * o1;
    const [d0, d1] = p < q ? [p, q] : [q, p];
    if (this.axis === 'z') this.batch.box(mat, a0, a1, y0, y1, d0, d1);
    else this.batch.box(mat, d0, d1, y0, y1, a0, a1);
  }

  glass(M, a0, a1, y0, y1, { cols = Math.max(1, Math.round((a1 - a0) / 1.25)), rows = Math.max(1, Math.round((y1 - y0) / 1.2)), out = 0 } = {}) {
    this.box(M.glass, a0, a1, y0, y1, out - 0.12, out);
    for (let i = 0; i <= cols; i++) { const a = a0 + ((a1 - a0) * i) / cols; this.box(M.frame, a - 0.035, a + 0.035, y0, y1, out, out + 0.08); }
    for (let i = 0; i <= rows; i++) { const y = y0 + ((y1 - y0) * i) / rows; this.box(M.frame, a0, a1, y - 0.035, y + 0.035, out, out + 0.065); }
  }

  /** Sun-shade screen: blades between posts, with a pale band at each floor. */
  louvre(M, a0, a1, levels, step = 1.45) {
    this.box(M.dark, a0, a1, levels[0], levels[levels.length - 1], -0.25, -0.1);
    for (let f = 0; f < levels.length - 1; f++) {
      const y0 = levels[f] + 0.3, y1 = levels[f + 1] - 0.1;
      const n = Math.round((a1 - a0) / step), w = (a1 - a0) / n;
      for (let i = 0; i < n; i++) {
        const tilt = i % 3 === 1 ? 0.07 : 0;
        this.box(M.louvre, a0 + i * w + 0.09, a0 + (i + 1) * w - 0.09, y0, y1, 0.05 + tilt, 0.17 + tilt);
        this.box(M.frame, a0 + i * w - 0.05, a0 + i * w + 0.05, y0 - 0.2, y1 + 0.1, 0, 0.26);
      }
      this.box(M.band, a0, a1, levels[f] - 0.02, levels[f] + 0.2, -0.05, 0.3);
    }
    this.box(M.frame, a1 - 0.05, a1 + 0.05, levels[0], levels[levels.length - 1], 0, 0.26);
  }

  rail(M, a0, a1, y, out = -0.1, h = 1.05) {
    for (const k of [0.35, 0.68, 1]) this.box(M.steel, a0, a1, y + h * k - 0.025, y + h * k + 0.025, out - 0.025, out + 0.025);
    const n = Math.max(1, Math.round((a1 - a0) / 1.5));
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; this.box(M.steel, a - 0.03, a + 0.03, y, y + h, out - 0.03, out + 0.03); }
  }

  /** Open service bay with air-conditioner units, as on the back of the building. */
  acBay(M, a0, a1, floors) {
    this.box(M.dark, a0, a1, 0, L[floors] ?? 22, -1.9, -1.8);
    for (let f = 0; f <= floors; f++) this.box(M.trim, a0, a1, L[f] - 0.35, L[f], -1.8, 0.05);
    for (let f = 0; f < floors; f++) {
      const n = Math.max(1, Math.floor((a1 - a0) / 1.45));
      for (let i = 0; i < n; i++) {
        const c = a0 + ((i + 0.5) * (a1 - a0)) / n;
        for (const k of [0, 1]) {
          this.box(M.ac, c - 0.45, c + 0.45, L[f] + 0.12 + k * 1.2, L[f] + 0.95 + k * 1.2, -0.75, -0.35);
          this.box(M.recess, c - 0.3, c + 0.18, L[f] + 0.25 + k * 1.2, L[f] + 0.82 + k * 1.2, -0.36, -0.33);
        }
      }
      this.rail(M, a0, a1, L[f], -0.05, 0.9);
    }
  }
}

/** Simple shield emblem in the university's teal. Swap for the official logo file if you have one. */
function emblem(x, cx, cy, s, colour) {
  x.save(); x.translate(cx, cy); x.scale(s / 100, s / 100); x.fillStyle = colour; x.strokeStyle = colour;
  x.beginPath(); x.moveTo(-34, -44); x.quadraticCurveTo(0, -30, 34, -44); x.quadraticCurveTo(46, 14, 0, 40); x.quadraticCurveTo(-46, 14, -34, -44); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0, -6, 19, 0, 7); x.fill();
  x.lineWidth = 3; x.beginPath(); x.arc(0, -6, 13, 0, 7); x.moveTo(-13, -6); x.lineTo(13, -6); x.moveTo(0, -19); x.lineTo(0, 7); x.stroke();
  x.beginPath(); x.ellipse(0, -6, 6, 13, 0, 0, 7); x.stroke();
  x.lineWidth = 8; x.beginPath(); x.moveTo(-46, 28); x.quadraticCurveTo(0, 74, 46, 28); x.stroke();
  x.restore();
}

function addSign(group, tex, w, h, pos, rotY, lights, { lit = 0.9, transparent = true } = {}) {
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent, alphaTest: transparent ? 0.3 : 0, roughness: 0.7, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, side: THREE.FrontSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...pos); m.rotation.y = rotY; m.receiveShadow = true;
  group.add(m); lights.push({ mat, lit });
}

export function createBuilding(M, lights) {
  const g = new THREE.Group();
  const b = new Batch();
  const front = (z) => new Wall(b, 'z', z, 1), back = (z) => new Wall(b, 'z', z, -1);
  const left = (x) => new Wall(b, 'x', x, -1), right = (x) => new Wall(b, 'x', x, 1);
  const box = (...a) => b.box(...a);

  // ---- Solid masses -------------------------------------------------------
  box(M.white, -39, -35, 0, 18.6, -5, 12.8);            // left end, tall front half
  box(M.white, -39, -35.4, 0, 14.6, -12.6, -5);         // left end, lower back half
  box(M.dark, -35.4, -20, 0, 11.2, -12.2, 9.4);         // low wing
  box(M.dark, -20, -11, 0, 14.8, -4, 12.6);             // louvred link
  box(M.dark, -11, 0.2, 0, 18.4, -12.2, 12.6);          // main block, garden half
  box(M.dark, 0.2, 15, 0, 23.2, -9.8, 9);               // main block, tall half, around the entrance hall
  box(M.dark, 15, 24, HALL.ceil + 0.2, 23.2, -9.8, 9); box(M.dark, 15, 24, 0, HALL.floor - 0.1, -9.8, 12.6);
  box(M.dark, 0.2, 11, 0, 23.2, 8, 12.6);
  box(M.dark, 24.2, 29.2, 0, 22.4, 8, 12.6); box(M.dark, 19, 24.2, 7.5, 22.4, 8, 12.6);
  box(M.slab, 15, 24.2, 7.3, 7.5, 8.9, 12.8);
  box(M.white, 24, 29.2, 0, 23.2, -12.6, 9);
  box(M.cladding, 29.2, 38.6, 0, 22.4, -4, 12.8);       // dark tower, front
  box(M.cladding, 29, 38.4, 0, 28.6, -13, -4);          // dark tower, back
  box(M.white, -19.2, -9.6, 0, 22, -13, -4);            // WUB tower
  box(M.slab, -39.4, 39, -0.1, 0.4, -13.4, 13.4);       // plinth
  // Roof decks
  box(M.slab, -35.4, -20, 11.2, 11.35, -12.4, 10);
  box(M.slab, -11.2, 0.2, 18.4, 18.6, -12.4, 12.9);
  box(M.trim, 0, 29.4, 23.2, 23.45, -12.9, 12.9);
  box(M.roof, 0.6, 28.9, 23.45, 23.5, -12.4, 12.4); box(M.roof, 29.4, 38, 23.05, 23.1, -3.8, 12.6); box(M.roof, 29.3, 38.1, 28.6, 28.65, -12.7, -4.3);
  box(M.roof, -38.7, -35.3, 18.6, 18.65, -4.7, 12.5); box(M.roof, -20, -11.6, 18.8, 18.85, -3.7, 12.7);

  // ---- Front, left to right ----------------------------------------------
  const F = front(12.8);
  F.box(M.white, -36, -35, 0, 19, -1, 0.3);
  F.glass(M, -38.7, -36.1, 0.8, 16.6, { cols: 2, out: 0.05 });
  F.rail(M, -39, -35, 18.6);

  // Low wing: gently concave curtain wall over a white band and a recessed ground floor
  const N = 12, X0 = -35, X1 = -20, sag = 2.2;
  const zAt = (t) => 12.2 - Math.sin(Math.PI * t) * sag;
  for (let i = 0; i < N; i++) {
    const ax = X0 + ((X1 - X0) * i) / N, bx = X0 + ((X1 - X0) * (i + 1)) / N;
    const az = zAt(i / N), bz = zAt((i + 1) / N), w = Math.hypot(bx - ax, bz - az);
    const m = new THREE.Matrix4().makeRotationY(-Math.atan2(bz - az, bx - ax)).setPosition(ax, 0, az);
    const u = i * w - 3;
    b.boxM(M.glass, m, 0, w, 4.5, 11.9, -0.15, 0, u);
    for (let r = 0; r <= 6; r++) b.boxM(M.frame, m, 0, w, 4.5 + r * 1.233 - 0.035, 4.5 + r * 1.233 + 0.035, 0, 0.07);
    b.boxM(M.frame, m, -0.04, 0.04, 4.5, 11.9, 0, 0.09);
    b.boxM(M.trim, m, -0.02, w + 0.02, 3.95, 4.5, -2.2, 0.14);
    b.boxM(M.trim, m, -0.02, w + 0.02, 11.9, 12.15, -0.5, 0.12);
    b.boxM(M.slab, m, -0.02, w + 0.02, 11.1, 11.35, -3, 0);
    b.boxM(M.steel, m, 0, w, 13.1, 13.15, -0.2, -0.15);
    b.boxM(M.steel, m, 0, w, 12.6, 12.64, -0.2, -0.15);
    b.boxM(M.steel, m, -0.03, 0.03, 12.1, 13.15, -0.21, -0.14);
  }
  front(9.4).glass(M, -35, -20, 0.5, 3.9, { rows: 2, out: 0.05 });
  for (const x of [-31.2, -27.5, -23.8]) box(M.trim, x - 0.25, x + 0.25, 0, 4, 9.6, 10.1);

  // White roof frames over the low wing: two storeys, stepping back
  const col = (x, z, y0, y1, s = 0.28) => box(M.trim, x - s, x + s, y0, y1, z - s, z + s);
  const beamX = (x0, x1, y, z) => box(M.trim, x0, x1, y - 0.3, y + 0.3, z - 0.24, z + 0.24);
  const beamZ = (x, z0, z1, y) => box(M.trim, x - 0.24, x + 0.24, y - 0.3, y + 0.3, z0, z1);
  for (const x of [-35, -30.2, -25.2, -20.3]) {
    for (const z of [11.9, 5, -4, -12]) col(x, z, 11.3, z > 0 ? 18.4 : 14.7);
    beamZ(x, -12, 11.9, 14.6);
    beamZ(x, -4, 11.9, 18.4);
  }
  for (const z of [11.9, 5, -4, -12]) beamX(-35.2, -20, 14.6, z);
  for (const z of [11.9, 5, -4]) beamX(-35.2, -20, 18.4, z);
  box(M.slab, -25.2, -20, 14.6, 14.85, -4, 5);          // upper garden deck
  front(5).rail(M, -25.2, -20.3, 14.85);
  back(-12.2).rail(M, -35.2, -20, 11.35, 0.1);

  // Louvred link with an open terrace above it and a roof garden on top
  F.louvre(M, -20, -11.9, [0.4, 4, 7.6, 11.2, 14.8]);
  F.rail(M, -20, -11.9, 14.8);
  box(M.recess, -20, -11.4, 14.8, 18.2, 5, 5.4);
  box(M.trim, -20.4, -11.2, 18.2, 18.8, -4, 13.1);
  box(M.white, -20.4, -19.9, 14.8, 18.2, 4, 12.9);
  F.rail(M, -20.3, -11.9, 18.8, 0.1);
  F.box(M.white, -11.9, -10.9, 0, 19.8, -8, 0.5);       // full-height white pier

  // Main sun-shade screen
  F.louvre(M, -10.9, 0.3, L.slice(0, 6));
  F.louvre(M, 0.3, 11, [...L.slice(0, 6), 23]);
  F.rail(M, -10.9, 0, 18.6);
  F.box(M.white, 0, 0.45, 18.4, 24, -5, 0.2);
  F.box(M.trim, 0.3, 11.2, 23, 23.45, -2, 0.35);
  F.rail(M, 0.4, 11, 23.45);
  for (const x of [-10.4, -5.3]) { col(x, 12.3, 18.6, 22.6, 0.35); col(x, 3, 18.6, 22.6, 0.3); beamZ(x, 3, 12.3, 22.6); }
  beamX(-10.7, 0.2, 22.6, 12.3); beamX(-10.7, 0.2, 22.6, 3);

  // Recessed glass bay with a planted terrace in front of its lower floors
  front(9).glass(M, 11, 19, 11.4, 22.6, { rows: 9, out: 0.05 });
  for (const y of [14.8, 18.4]) front(9).box(M.trim, 11, 19, y - 0.18, y + 0.22, 0, 0.32);
  front(9).rail(M, 11, 19, 23.45);
  F.box(M.trim, 11, 15.2, 10.4, 11.5, -4, 1.4);
  F.box(M.trim, 11, 15.2, 6.7, 7.7, -4, 0.8);
  F.box(M.trim, 11, 15.2, 3.4, 4, -4, 0.5);
  front(9).glass(M, 11, 15, 0.5, 7.3, { out: 0.05 }); front(9).glass(M, 11, 19, 7.5, 11.2, { out: 0.05 });
  F.rail(M, 11, 15.2, 11.5, 1.3);

  // Right-hand bays and dark tower
  F.box(M.white, 19, 21.9, 7.5, 23.6, -4, 0.35);
  F.louvre(M, 21.9, 27, [14.8, 18.4, 22.3]);
  F.glass(M, 27, 29.2, 0.6, 22.3, { cols: 2 });
  for (const y of L.slice(1, 6)) F.box(M.trim, 26.9, 29.3, y - 0.2, y + 0.35, 0, 0.7);
  box(M.trim, 21.6, 42.4, 22.5, 23.05, -6, 15.4);       // projecting roof slab
  F.rail(M, 21.9, 39, 23.05, -0.4);
  F.box(M.cladding, 38.6, 39.4, 0, 15.6, -10, 0.1);
  right(38.6).glass(M, 1.5, 5.5, 1, 21.5, { out: 0.06 }); // estimated: no photo of this end
  for (const y of [5.5, 9.1, 12.7, 16.3, 19.9, 23.5]) back(-13).box(M.dark, 29.05, 30.2, y - 2.4, y, 0, 0.04);

  // ---- Entrance portal ----------------------------------------------------
  const P0 = 14.8, P1 = 27.2, pz = 22.4, py0 = 7.7, py1 = 15.4;
  b.prismX(M.cladding, [[12.8, 0], [17.6, 0], [21.9, py1 - 0.1], [12.8, py1 - 0.1]], P0 - 0.45, P0); // leaning side wall
  b.prismX(M.cladding, [[12.8, 0], [17.6, 0], [21.9, py1 - 0.1], [12.8, py1 - 0.1]], P1, P1 + 0.45);
  box(M.white, P0 - 0.5, P0 + 0.35, py0 - 0.3, py1, pz - 1.6, pz);
  box(M.white, P1 - 0.35, P1 + 0.5, py0 - 0.3, py1, pz - 1.6, pz);
  box(M.white, P0 - 0.5, P1 + 0.5, py1 - 0.65, py1, 12.8, pz);
  box(M.white, P0 - 0.5, P1 + 0.5, py0 - 0.35, py0 + 0.2, pz - 1.6, pz);
  box(M.soffit, P0, P1, py0 - 0.2, py0 + 0.1, 12.8, pz - 1.6);
  for (const x of [17.6, 21, 24.4]) box(M.steel, x - 0.09, x + 0.09, py0 - 0.23, py0 - 0.2, 12.9, pz - 1.7);
  box(M.glass, P0 + 0.35, P1 - 0.35, py0 + 0.2, py1 - 0.65, pz - 1.1, pz - 0.95);
  for (let x = P0 + 0.62; x < P1 - 0.4; x += 0.46) box(M.fin, x - 0.09, x + 0.09, py0 + 0.2, py1 - 0.65, pz - 0.65, pz - 0.18);
  for (const y of [py0 + 0.9, py1 - 1.35]) box(M.fin, P0 + 0.35, P1 - 0.35, y, y + 0.14, pz - 0.72, pz - 0.6);
  box(M.soil, P0, P1, py1, py1 + 0.12, 13.2, pz - 0.4);
  for (const x of [P0 + 1.6, P1 - 1.6]) for (const z of [15, 18.5]) box(M.lamp, x - 0.3, x + 0.3, py0 - 0.24, py0 - 0.2, z - 0.3, z + 0.3);

  // ---- Back, right to left when seen from the front -----------------------
  const K = back(-12.6);
  back(-12.8).louvre(M, 24, 29, [...L.slice(0, 6), 23]);
  K.box(M.white, 23.4, 24.1, 0, 24, -4, 0.3);
  K.glass(M, 19.5, 23.4, 4, 22.6, { cols: 5 });
  for (let x = 19.7; x < 23.4; x += 0.42) K.box(M.steel, x - 0.03, x + 0.03, 4, 22.6, 0.1, 0.3);
  for (const y of L.slice(1, 6)) K.box(M.trim, 19.5, 23.4, y - 0.12, y + 0.12, 0, 0.36);
  K.box(M.dark, 19.5, 23.4, 0.4, 3.6, -2, -0.6);
  K.box(M.red, 19.05, 19.5, 0, 22.8, -3, 0.3);
  K.box(M.red, 19.05, 19.8, 0, 7.8, -0.4, 0.55);
  // Open study terraces with two glazed floors above them
  back(-9.8).glass(M, 12.5, 15, 0.5, 14.6, { rows: 12 }); back(-9.8).glass(M, 15, 19.1, 5.4, 14.6, { rows: 8 }); back(-9.8).box(M.trim, 15, 19.1, 0.4, HALL.floor, -0.1, 0.05);
  for (const y of L.slice(1, 5)) K.box(M.trim, 12.4, 19.1, y - 0.3, y + 0.25, -2.8, 0.1);
  for (const y of L.slice(1, 4)) K.rail(M, 12.5, 19.1, y + 0.25, -0.05);
  K.glass(M, 12.5, 19.1, 15.05, 22.4, { rows: 6 });
  box(M.dark, 12.5, 19.1, 15.05, 22.4, -12.4, -9.8);
  K.box(M.white, 11, 24, 22.4, 23.5, -3, 0.35);
  K.rail(M, 12.5, 29, 23.5);
  // Blue wall with its slit windows, and the Bengali name board on top
  box(M.blue, 5.3, 12.5, 0, 22.9, -13.2, -9.6);
  for (let f = 0; f < 5; f++) back(-13.2).box(M.dark, 8.2, 12.1, 4 + f * 3.6, 4.36 + f * 3.6, 0, 0.03);
  box(M.trim, -3, 12.7, 23, 25.6, -13.25, -12.95);
  for (let x = -2.6; x < 12.6; x += 2.2) box(M.steel, x - 0.05, x + 0.05, 23, 25.6, -12.95, -12.7);
  box(M.red, -3.1, 12.8, 25.55, 25.7, -13.3, -12.9); box(M.red, -3.1, 12.8, 22.9, 23.05, -13.3, -12.9);
  K.acBay(M, 2.7, 5.3, 6);
  K.box(M.white, 2.3, 2.75, 0, 23, -3, 0.15);
  // Curtain wall with hanging gardens
  K.glass(M, -7.8, 2.4, 0.6, 18.5, { rows: 15, cols: 8 });
  K.box(M.trim, -7.9, 2.5, 18.4, 18.95, -1, 0.25);
  K.rail(M, -7.8, 2.4, 18.9);
  for (const x of [-2.9, 2.3]) col(x, -12.4, 18.6, 23, 0.25);
  // Recess and WUB tower
  K.box(M.recess, -9.6, -7.8, 0, 18.4, -2, -1.4);
  for (const y of L.slice(1, 6)) K.box(M.trim, -9.6, -7.8, y - 0.35, y + 0.1, -1.4, 0);
  const W = back(-13);
  W.glass(M, -19.1, -14.9, 0.6, 21.7, { cols: 5, rows: 18, out: 0.04 });
  W.glass(M, -14.6, -10.4, 19.2, 21.5, { cols: 4, rows: 2, out: 0.03 });
  W.rail(M, -14.6, -10.4, 19.1, 0.12, 0.9);
  box(M.trim, -19.3, -9.5, 22, 27, -13.15, -12.85);
  for (let x = -19; x < -9.4; x += 1.9) { box(M.steel, x - 0.05, x + 0.05, 22, 27, -12.85, -12.6); box(M.steel, x - 0.04, x + 0.04, 22, 22.1, -12.6, -9.5); }
  K.acBay(M, -23.9, -19.3, 4);
  box(M.trim, -24.5, -23.9, 0, 14.8, -12.8, -9);
  // Low wing, back
  K.glass(M, -39, -24.6, 4.6, 12, { rows: 6, out: 0.08 });
  K.glass(M, -39, -24.6, 0.6, 4, { rows: 3, out: -0.3 });
  K.box(M.trim, -39.1, -24.5, 4, 4.6, -1, 0.2);
  box(M.dark, -38.9, -24.6, 4.6, 12, -12.5, -11);

  // ---- Left end wall: a column of tall windows ----------------------------
  const E = left(-39);
  for (const y of [1.2, 5, 8.8, 12.6]) {
    E.glass(M, -4.2, -2.1, y, y + 2.7, { cols: 2, rows: 2, out: 0.03 });
    E.rail(M, -4.2, -2.1, y, 0.1, 0.9);
    E.box(M.trim, -4.4, -1.9, y - 0.15, y, 0, 0.25);
  }
  E.box(M.dark, -11.8, -6.5, 11.6, 13.9, 0, 0.03);
  box(M.trim, -39.05, -38.75, 18.6, 25.2, -3.4, 7.6);   // rooftop WUB board on the end wall
  for (const z of [-3, 0.4, 3.8, 7.2]) box(M.steel, -38.75, -38.6, 18.6, 25.2, z - 0.05, z + 0.05);

  // ---- Roof plant ---------------------------------------------------------
  box(M.white, 13, 20, 23.4, 26, -6, 2);
  box(M.white, 30.5, 34, 23, 25, 2, 7);
  for (const [x, z] of [[4, -4], [7, 2], [16, 6.5], [24, -2]]) {
    box(M.ac, x - 1, x + 1, 23.5, 24.9, z - 0.7, z + 0.7); box(M.dark, x - 0.7, x + 0.7, 24.9, 24.95, z - 0.5, z + 0.5);
  }
  for (const x of [32.8, 33.3]) box(M.steel, x - 0.05, x + 0.05, 28.6, x < 33 ? 41 : 36, -8.6, -8.5);
  back(-13).rail(M, 29.2, 38.2, 28.6);

  // Hanging planters on the back curtain walls
  for (const [x, y, w] of [[0, 15.3, 4], [-4.4, 11.8, 4.2], [-2.2, 8.3, 4], [0.4, 4.6, 4.4], [-28.4, 9, 4.6], [-32.3, 5.2, 4.4]])
    box(M.planter, x - w / 2, x + w / 2, y - 0.35, y + 0.2, -13.6, -12.6);
  b.build(g);

  // ---- Signs --------------------------------------------------------------
  const serif = '"Roboto Serif", Georgia, serif';
  const wub = sign(1024, 560, (x, w, h) => {
    x.fillStyle = '#e9e7e0'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(80,84,90,.35)'; for (let i = 0; i < w; i += 16) x.fillRect(i, 0, 3, h);
    emblem(x, w / 2, 122, 175, '#128a86');
    x.font = `800 300px ${serif}`; x.textAlign = 'center'; x.fillStyle = '#0a2c55'; x.fillText('W U B', w / 2 + 6, 506); x.fillStyle = '#1f5f9e'; x.fillText('W U B', w / 2, 500);
  });
  addSign(g, wub, 9.8, 5, [-14.4, 24.5, -13.17], Math.PI, lights, { transparent: false });
  addSign(g, wub, 11, 6.2, [-39.07, 21.95, 2.1], -Math.PI / 2, lights, { transparent: false });
  addSign(g, sign(1536, 256, (x, w, h) => {
    x.fillStyle = '#e4e1da'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(80,80,90,.3)'; for (let i = 0; i < w; i += 14) x.fillRect(i, 0, 3, h);
    x.textAlign = 'center'; x.fillStyle = '#27246f'; x.font = '700 158px "Anek Bangla"'; x.fillText('ওয়ার্ল্ড ইউনিভার্সিটি', w / 2, 158);
    x.font = '700 52px "Anek Bangla"'; x.fillText('অব বাংলাদেশ', w / 2, 232);
  }), 15.6, 2.45, [4.85, 24.3, -13.27], Math.PI, lights, { transparent: false });
  addSign(g, sign(1536, 230, (x, w, h) => {
    x.fillStyle = '#1767ae'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center';
    x.font = `600 148px ${serif}`; x.fillText('WORLD UNIVERSITY', w / 2, 146, w - 70); x.font = `500 52px ${serif}`; x.fillText('OF BANGLADESH', w / 2, 208);
  }), 14.6, 2.2, [32, 24.8, 13.1], 0, lights, { transparent: false });
  addSign(g, sign(1536, 128, (x, w) => {
    x.fillStyle = '#f3efe4'; x.textAlign = 'center'; x.font = `700 84px ${serif}`; x.fillText('WORLD UNIVERSITY OF BANGLADESH', w / 2, 92, w - 20);
  }), 11.4, 0.95, [(P0 + P1) / 2, py1 + 0.6, pz - 0.05], 0, lights);
  const backing = new Batch();
  backing.box(M.trim, 24.7, 39.3, 23.65, 25.95, 12.8, 13.05);
  backing.build(g);

  const entrance = createEntrance(M); g.add(entrance.group);
  return { group: g, entrance, blocks: [[-39.6, HALL.x0, -13.7, 13.4], [HALL.x1, 39.6, -13.7, 13.4], [HALL.x0, HALL.x1, -13.7, HALL.z0], [14.2, 15, 12.8, 21], [27, 27.8, 12.8, 21], ...entrance.solids] };
}
export { emblem };
