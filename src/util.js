import * as THREE from 'three';

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);

/** Seeded random numbers, so the campus looks the same on every visit. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Collects boxes and polygons per material and merges them into one mesh each.
 * UVs are in metres, so a texture's repeat is simply 1 / tile size.
 */
export class Batch {
  constructor() { this.parts = new Map(); }

  _part(mat) {
    let p = this.parts.get(mat);
    if (!p) this.parts.set(mat, (p = { pos: [], nor: [], uv: [], idx: [] }));
    return p;
  }

  _face(mat, corners, normal, uvs) {
    const p = this._part(mat);
    const i = p.pos.length / 3;
    corners.forEach((c, k) => { p.pos.push(...c); p.nor.push(...normal); p.uv.push(...uvs[k]); });
    for (let k = 1; k < corners.length - 1; k++) p.idx.push(i, i + k, i + k + 1);
  }

  box(mat, x0, x1, y0, y1, z0, z1) {
    const f = (c, n, u) => this._face(mat, c, n, u);
    f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[-x1, y0], [-x0, y0], [-x0, y1], [-x1, y1]]);
    f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[-z1, y0], [-z0, y0], [-z0, y1], [-z1, y1]]);
    f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]]);
    f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]]);
    f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
    return this;
  }

  /** A box in local space moved by a matrix. uOff keeps textures continuous along a curve. */
  boxM(mat, m, x0, x1, y0, y1, z0, z1, uOff = 0) {
    const tmp = new Batch().box(mat, x0, x1, y0, y1, z0, z1)._part(mat);
    const p = this._part(mat);
    const base = p.pos.length / 3;
    const v = new THREE.Vector3();
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < tmp.pos.length; i += 3) {
      v.fromArray(tmp.pos, i).applyMatrix4(m); p.pos.push(v.x, v.y, v.z);
      v.fromArray(tmp.nor, i).applyMatrix3(nm).normalize(); p.nor.push(v.x, v.y, v.z);
    }
    for (let i = 0; i < tmp.uv.length; i += 2) p.uv.push(tmp.uv[i] + uOff, tmp.uv[i + 1]);
    tmp.idx.forEach((k) => p.idx.push(k + base));
    return this;
  }

  /** Convex outline in the (z, y) plane, extruded along x. Points run counter-clockwise seen from +x. */
  prismX(mat, pts, x0, x1) {
    const area = pts.reduce((s, [z, y], i) => { const [z2, y2] = pts[(i + 1) % pts.length]; return s + z * y2 - z2 * y; }, 0);
    const p = area > 0 ? pts : [...pts].reverse(); // counter-clockwise in (z, y) = facing -x
    this._face(mat, p.map(([z, y]) => [x0, y, z]), [-1, 0, 0], p.map(([z, y]) => [z, y]));
    const r = [...p].reverse();
    this._face(mat, r.map(([z, y]) => [x1, y, z]), [1, 0, 0], r.map(([z, y]) => [-z, y]));
    p.forEach(([z, y], i) => {
      const [z2, y2] = p[(i + 1) % p.length];
      const l = Math.hypot(z2 - z, y2 - y);
      this._face(mat, [[x0, y, z], [x1, y, z], [x1, y2, z2], [x0, y2, z2]].reverse(), [0, -(z2 - z) / l, (y2 - y) / l],
        [[x0, 0], [x1, 0], [x1, l], [x0, l]].reverse());
    });
    return this;
  }

  /** Any indexed geometry, for the round parts that boxes cannot make. */
  geo(mat, geometry, matrix) {
    const p = this._part(mat), base = p.pos.length / 3, g = matrix ? geometry.clone().applyMatrix4(matrix) : geometry;
    const { position, normal, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) { p.pos.push(position.getX(i), position.getY(i), position.getZ(i)); p.nor.push(normal.getX(i), normal.getY(i), normal.getZ(i)); p.uv.push(uv.getX(i), uv.getY(i)); }
    if (g.index) for (let i = 0; i < g.index.count; i++) p.idx.push(g.index.getX(i) + base);
    else for (let i = 0; i < position.count; i++) p.idx.push(i + base);
    return this;
  }

  /** Upright cylinder standing on y. */
  cyl(mat, x, y, z, r, h, { top = r, seg = 14 } = {}) {
    return this.geo(mat, new THREE.CylinderGeometry(top, r, h, seg), new THREE.Matrix4().makeTranslation(x, y + h / 2, z));
  }

  build(parent, { cast = true, receive = true, noCast = [] } = {}) {
    for (const [mat, p] of this.parts) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
      g.setIndex(p.idx);
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = cast && !noCast.includes(mat);
      mesh.receiveShadow = receive;
      parent.add(mesh);
    }
  }
}
