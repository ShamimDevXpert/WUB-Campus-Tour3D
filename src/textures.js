import * as THREE from 'three';
import { rng, lerp } from './util.js';

const canvas = (w, h = w) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
};

/** Canvas to texture; tile is the size in metres that one copy covers. */
function tex(c, tileX = 1, tileY = tileX, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / tileX, 1 / tileY);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Tileable fractal noise in 0..1 as a Float32Array. */
export function noise(size, cells, octaves, seed) {
  const out = new Float32Array(size * size);
  const r = rng(seed);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++, cells *= 2, amp *= 0.5) {
    const g = Float32Array.from({ length: cells * cells }, r);
    total += amp;
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * cells, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty);
      const r0 = (iy % cells) * cells, r1 = ((iy + 1) % cells) * cells;
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * cells, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx);
        const a = ix % cells, b = (ix + 1) % cells;
        out[y * size + x] += amp * lerp(lerp(g[r0 + a], g[r0 + b], sx), lerp(g[r1 + a], g[r1 + b], sx), sy);
      }
    }
  }
  return out.map((v) => v / total);
}

/** Paints a noise field between colour stops. */
function noisePaint(size, field, stops, grain = 0, seed = 1) {
  const [c, x] = canvas(size);
  const img = x.createImageData(size, size);
  const r = rng(seed);
  for (let i = 0; i < size * size; i++) {
    const v = Math.min(0.9999, Math.max(0, (field[i] - 0.25) * 2)) * (stops.length - 1);
    const k = v | 0, t = v - k, g = (r() - 0.5) * grain;
    for (let j = 0; j < 3; j++) img.data[i * 4 + j] = lerp(stops[k][j], stops[k + 1][j], t) + g;
    img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return [c, x];
}

export function grass(dry = false) {
  const n = noise(512, 8, 5, dry ? 5 : 3);
  const [c, x] = noisePaint(512, n, dry
    ? [[92, 104, 48], [120, 128, 58], [148, 146, 78]]
    : [[66, 90, 40], [88, 112, 50], [112, 134, 64]], 26, 9);
  const r = rng(12);
  for (let i = 0; i < 9000; i++) {
    const px = r() * 512, py = r() * 512, l = 3 + r() * 6;
    x.strokeStyle = r() > 0.5 ? `rgba(150,180,80,${0.12 + r() * 0.2})` : `rgba(30,56,18,${0.12 + r() * 0.22})`;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 4, py - l); x.stroke();
  }
  return tex(c, 7);
}

export const patches = () => tex(noisePaint(256, noise(256, 4, 5, 21), [[0, 0, 0], [255, 255, 255]])[0], 1, 1, false);

export function road() {
  const [c] = noisePaint(512, noise(512, 6, 6, 31), [[104, 99, 92], [128, 121, 111], [148, 138, 122]], 34, 4);
  return tex(c, 9);
}

export function dirt() {
  return tex(noisePaint(512, noise(512, 6, 6, 35), [[142, 122, 88], [164, 146, 108], [178, 160, 122]], 26, 4)[0], 8);
}

export function pavers() {
  const [c, x] = noisePaint(256, noise(256, 8, 4, 44), [[164, 152, 138], [182, 170, 156]], 16, 6);
  const r = rng(2);
  for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
    const ox = i * 64 + (j % 2) * 32;
    x.fillStyle = `rgba(${r() > 0.5 ? '150,96,78' : '90,80,72'},${r() * 0.22})`;
    x.fillRect(ox, j * 32, 64, 32);
    x.strokeStyle = 'rgba(70,62,54,.5)'; x.lineWidth = 2; x.strokeRect(ox, j * 32, 64, 32);
  }
  return tex(c, 1.6);
}

export function plaster() {
  const n = noise(512, 4, 6, 51);
  const [c, x] = noisePaint(512, n, [[219, 217, 208], [233, 231, 224], [241, 240, 235]], 5, 8);
  const r = rng(77);
  for (let i = 0; i < 46; i++) { // faint rain streaks
    const px = r() * 512, l = 60 + r() * 220, w = 3 + r() * 9;
    const g = x.createLinearGradient(0, 0, 0, l);
    g.addColorStop(0, `rgba(120,116,104,${0.05 + r() * 0.06})`); g.addColorStop(1, 'rgba(120,116,104,0)');
    x.save(); x.translate(px, (i % 2) * 256); x.fillStyle = g; x.fillRect(0, 0, w, l); x.restore();
  }
  x.strokeStyle = 'rgba(110,106,96,.28)'; x.lineWidth = 1.5;
  for (const y of [1, 257]) { x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke(); }
  return tex(c, 7.2);
}

export function painted(rgb) {
  const [r, g, b] = rgb, n = noise(256, 4, 5, 61);
  return tex(noisePaint(256, n, [[r * 0.9, g * 0.9, b * 0.9], [r, g, b], [r * 1.07, g * 1.07, b * 1.07]], 5)[0], 7);
}

/** Horizontal sun-shade blades: colour and normal maps for a 1.2 m square. */
export function louvre() {
  const S = 256, N = 8, h = S / N;
  const [c, x] = canvas(S), [d, y] = canvas(S);
  const r = rng(5);
  for (let i = 0; i < N; i++) {
    const g = x.createLinearGradient(0, i * h, 0, (i + 1) * h);
    const k = 0.95 + r() * 0.1, col = (a, b2, c2) => `rgb(${a * k},${b2 * k},${c2 * k})`;
    g.addColorStop(0, col(140, 146, 154)); g.addColorStop(0.12, col(108, 114, 123)); g.addColorStop(0.62, col(80, 86, 95));
    g.addColorStop(0.7, 'rgb(26,30,38)'); g.addColorStop(1, 'rgb(17,20,27)');
    x.fillStyle = g; x.fillRect(0, i * h, S, h);
    const q = y.createLinearGradient(0, i * h, 0, (i + 1) * h);
    q.addColorStop(0, 'rgb(128,225,190)'); q.addColorStop(0.62, 'rgb(128,170,240)'); q.addColorStop(0.72, 'rgb(128,60,200)'); q.addColorStop(1, 'rgb(128,128,255)');
    y.fillStyle = q; y.fillRect(0, i * h, S, h);
  }
  return { map: tex(c, 1.2), normalMap: tex(d, 1.2, 1.2, false) };
}

export function cladding() {
  const [c, x] = canvas(512);
  const r = rng(14);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const k = 0.93 + r() * 0.14;
    x.fillStyle = `rgb(${62 * k},${70 * k},${82 * k})`; x.fillRect(i * 128, j * 128, 128, 128);
    x.fillStyle = 'rgba(12,15,20,.85)'; x.fillRect(i * 128, j * 128, 128, 3); x.fillRect(i * 128, j * 128, 3, 128);
    x.fillStyle = 'rgba(170,182,200,.16)'; x.fillRect(i * 128 + 3, j * 128 + 3, 125, 2);
  }
  return tex(c, 4.8, 3.6);
}

/** Window panes with blinds and lit rooms, 12 x 12 panes of 1.2 m. */
export function panes() {
  const P = 64, N = 12;
  const [c, x] = canvas(P * N), [e, y] = canvas(P * N);
  const r = rng(91);
  y.fillStyle = '#000'; y.fillRect(0, 0, P * N, P * N);
  for (let j = 0; j < N; j++) {
    let lit = false, warm = false;
    for (let i = 0; i < N; i++) {
      if (i % 3 === 0) { lit = r() < 0.46; warm = r() < 0.4; }
      const k = 0.9 + r() * 0.2;
      x.fillStyle = `rgb(${142 * k},${160 * k},${178 * k})`; x.fillRect(i * P, j * P, P, P);
      if (r() < 0.22) { x.fillStyle = `rgba(226,230,230,${0.12 + r() * 0.2})`; x.fillRect(i * P, j * P, P, P * (0.3 + r() * 0.7)); }
      if (lit) {
        const b = 0.55 + r() * 0.45, col = warm ? [255, 205, 138] : [228, 238, 255];
        const g = y.createLinearGradient(0, j * P, 0, (j + 1) * P);
        g.addColorStop(0, `rgb(${col.map((v) => v * b)})`); g.addColorStop(1, `rgb(${col.map((v) => v * b * 0.45)})`);
        y.fillStyle = g; y.fillRect(i * P, j * P, P, P);
      }
    }
  }
  return { map: tex(c, 14.4), emissiveMap: tex(e, 14.4) };
}

export function corrugated(rgb, rust = 0) {
  const [c, x] = canvas(256);
  const r = rng(rust * 100 + 7);
  for (let i = 0; i < 16; i++) {
    const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
    const m = (k) => `rgb(${rgb.map((v) => Math.min(255, v * k))})`;
    g.addColorStop(0, m(0.7)); g.addColorStop(0.5, m(1.12)); g.addColorStop(1, m(0.7));
    x.fillStyle = g; x.fillRect(i * 16, 0, 16, 256);
  }
  for (let i = 0; i < 60 * rust; i++) {
    x.fillStyle = `rgba(${120 + r() * 50},${70 + r() * 30},40,${r() * 0.35})`;
    x.fillRect(((r() * 16) | 0) * 16, r() * 256, 16 * (1 + r() * 2), 10 + r() * 70);
  }
  return tex(c, 2.4);
}

export function brick() {
  const [c, x] = canvas(256);
  const r = rng(4);
  x.fillStyle = '#8d8478'; x.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) {
    const k = 0.75 + r() * 0.4;
    x.fillStyle = `rgb(${150 * k},${82 * k},${60 * k})`; x.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14);
  }
  return tex(c, 1.6);
}

/** Generic distant apartment facade, one floor by one bay per 32 px. */
export function apartments() {
  const [c, x] = canvas(256), [e, y] = canvas(256);
  const r = rng(63);
  x.fillStyle = '#d6d3ca'; x.fillRect(0, 0, 256, 256);
  y.fillStyle = '#000'; y.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    x.fillStyle = `rgb(${70 + r() * 40},${84 + r() * 40},${98 + r() * 40})`; x.fillRect(i * 32 + 6, j * 32 + 8, 20, 15);
    x.fillStyle = 'rgba(150,146,136,.7)'; x.fillRect(i * 32, j * 32 + 27, 32, 3);
    if (r() < 0.42) { y.fillStyle = r() < 0.6 ? '#ffd39a' : '#dfe9ff'; y.fillRect(i * 32 + 6, j * 32 + 8, 20, 15); }
  }
  return { map: tex(c, 28, 26), emissiveMap: tex(e, 28, 26) };
}

/** Leaf cluster cards. kind: broad | feather | needle | flower | blade | frond */
export function leaves(kind) {
  const S = 256;
  const [c, x] = canvas(S);
  const r = rng({ broad: 1, feather: 2, needle: 3, flower: 4, blade: 5, frond: 6 }[kind]);
  const green = (l) => ({
    broad: `rgb(${48 + l * 58},${76 + l * 62},${28 + l * 26})`, feather: `rgb(${58 + l * 62},${88 + l * 64},${30 + l * 28})`,
    needle: `rgb(${60 + l * 46},${80 + l * 50},${48 + l * 30})`, flower: `rgb(${56 + l * 60},${92 + l * 66},${28 + l * 26})`,
    blade: `rgb(${132 + l * 52},${146 + l * 48},${88 + l * 40})`, frond: `rgb(${64 + l * 60},${104 + l * 66},${30 + l * 26})`,
  })[kind];
  if (kind === 'blade') {
    for (let i = 0; i < 90; i++) {
      const b = 20 + r() * 216, h = 110 + r() * 140, s = (r() - 0.35) * 90, w = 2.5 + r() * 3;
      const g = x.createLinearGradient(0, S, 0, S - h);
      g.addColorStop(0, green(-0.5)); g.addColorStop(1, green(0.4 + r() * 0.6));
      x.fillStyle = g; x.beginPath(); x.moveTo(b - w, S); x.quadraticCurveTo(b, S - h * 0.6, b + s, S - h); x.quadraticCurveTo(b + w * 1.5, S - h * 0.55, b + w, S); x.fill();
    }
  } else if (kind === 'frond') { // u along the frond
    x.strokeStyle = '#6d7a3a'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 128); x.lineTo(250, 128); x.stroke();
    for (let i = 8; i < 250; i += 5) for (const s of [-1, 1]) {
      const l = Math.sin((i / 256) * Math.PI * 0.86 + 0.32) * 112;
      x.strokeStyle = green(r()); x.lineWidth = 4.4; x.beginPath(); x.moveTo(i, 128); x.lineTo(Math.min(255, i + l * 0.42), 128 + s * l); x.stroke();
    }
  } else if (kind === 'needle') {
    for (let i = 0; i < 420; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 92, px = 128 + Math.cos(a) * d, py = 118 + Math.sin(a) * d * 0.9;
      x.strokeStyle = green(r() * 1.1 - d / 300); x.lineWidth = 2 + r() * 1.6;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + (r() - 0.5) * 26, py + 6, px + (r() - 0.5) * 34, py + 16 + r() * 26); x.stroke();
    }
  } else if (kind === 'feather') { // compound leaves, as on the campus road trees
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 78, l = 34 + r() * 30, dir = a + (r() - 0.5) * 1.4;
      x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(dir);
      const t = r();
      for (let k = 0; k < l; k += 5) for (const s of [-1, 1]) {
        x.fillStyle = green(t * 0.7 + r() * 0.4); x.beginPath(); x.ellipse(k, s * 6, 3.1, 8 * (1 - k / l * 0.5), s * -0.5, 0, 6.28); x.fill();
      }
      x.restore();
    }
  } else {
    for (let i = 0; i < 130; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 108, s = 8 + r() * 9;
      const bloom = kind === 'flower' && r() < 0.62;
      x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(r() * 6.28);
      x.fillStyle = bloom ? `rgb(${205 + r() * 45},${48 + r() * 50},${120 + r() * 60})` : green(r());
      x.beginPath(); x.ellipse(0, 0, s, s * 0.46, 0, 0, 6.28); x.fill(); x.restore();
    }
  }
  // Fill transparent pixels with leaf green so mipmaps do not get dark fringes.
  const img = x.getImageData(0, 0, S, S), p = img.data;
  const base = { blade: [146, 158, 96], needle: [80, 102, 62], flower: [190, 70, 120] }[kind] ?? [74, 104, 42];
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { p[i] = base[0]; p[i + 1] = base[1]; p[i + 2] = base[2]; p[i + 3] = 1; }
  x.putImageData(img, 0, 0);
  const t = tex(c, 1);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.premultiplyAlpha = false;
  return t;
}

/** One-off painted sign. draw(ctx, w, h) */
export function sign(w, h, draw) {
  const [c, x] = canvas(w, h);
  draw(x, w, h);
  const t = tex(c, 1);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function glow() {
  const [c, x] = canvas(64);
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return tex(c, 1);
}

// ---- Inside the building ------------------------------------------------------

/** Square floor tiles with thin joints; size in metres. */
export function tiles(rgb, { w = 0.6, h = w, joint = 0.75, vary = 0.05, seed = 3 } = {}) {
  const S = 512, N = 4, P = S / N, r = rng(seed), n = noise(S, 8, 5, seed + 60);
  const [c, x] = noisePaint(S, n, [0.95, 1, 1.05].map((k) => rgb.map((v) => v * k)), 5, seed);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    x.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * vary})` : `rgba(255,255,255,${r() * vary})`; x.fillRect(i * P, j * P, P, P);
    x.strokeStyle = `rgba(${rgb.map((v) => (v * joint) | 0)},.9)`; x.lineWidth = 1.6; x.strokeRect(i * P, j * P, P, P);
  }
  return tex(c, w * N, h * N);
}

/** Wood grain running along u. */
export function wood(rgb, { contrast = 0.16, tile = 1.6, seed = 5 } = {}) {
  const S = 512, [c, x] = canvas(S), r = rng(seed);
  x.fillStyle = `rgb(${rgb})`; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 620; i++) {
    const y = r() * S, k = r() < 0.6 ? 0 : 255, a = r() * contrast;
    x.strokeStyle = `rgba(${k},${k * 0.85},${k * 0.65},${a})`; x.lineWidth = 0.6 + r() * 2.2;
    const amp = r() * 5, ph = r() * 6.28; x.beginPath();
    for (let u = 0; u <= S; u += 32) x.lineTo(u, y + Math.sin((u / S) * 6.283 + ph) * amp);
    x.stroke();
  }
  return tex(c, tile);
}

/** Brown marble for the stair risers. */
export function marble() {
  const S = 512, n = noise(S, 5, 6, 88), [c, x] = noisePaint(S, n, [[70, 48, 38], [112, 82, 66], [140, 108, 90]], 12, 3), r = rng(6);
  for (let i = 0; i < 26; i++) {
    let px = r() * S, py = r() * S; x.strokeStyle = `rgba(222,204,188,${0.12 + r() * 0.3})`; x.lineWidth = 0.6 + r() * 1.6; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 9; k++) { px += (r() - 0.3) * 60; py += (r() - 0.5) * 46; x.lineTo(px, py); } x.stroke();
  }
  return tex(c, 2.4);
}

/** Small square paving in cream and grey, as on the entrance drive. */
export function mosaic() {
  const S = 512, N = 16, P = S / N, [c, x] = canvas(S), r = rng(19);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = r(), t = k < 0.12 ? [150, 146, 138] : k < 0.4 ? [206, 196, 176] : [224, 216, 198], m = 0.95 + r() * 0.09;
    x.fillStyle = `rgb(${t.map((v) => v * m)})`; x.fillRect(i * P, j * P, P, P);
    x.strokeStyle = 'rgba(120,112,98,.55)'; x.lineWidth = 1.5; x.strokeRect(i * P, j * P, P, P);
  }
  return tex(c, 2.4);
}

/** Curtain folds: soft vertical shading. */
export function folds(rgb) {
  const [c, x] = canvas(256), r = rng(41);
  const g = x.createLinearGradient(0, 0, 256, 0);
  for (let i = 0; i <= 22; i++) { const k = i % 2 ? 0.55 + r() * 0.2 : 1.0 + r() * 0.25; g.addColorStop(i / 22, `rgb(${rgb.map((v) => Math.min(255, v * (i === 22 ? 1.1 : i === 0 ? 1.1 : k)))})`); }
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return tex(c, 1.3);
}

/** A shelf of book spines, 2 m wide and 0.3 m tall. */
export function books() {
  const [c, x] = canvas(1024, 160), r = rng(23);
  x.fillStyle = '#1a1512'; x.fillRect(0, 0, 1024, 160);
  const set = ['#7b2424', '#24406e', '#2f5d46', '#b48a3a', '#d8cfbd', '#3a3a42', '#6d4a7a', '#a85832', '#8fa3b5', '#44586b'];
  for (let px = 0; px < 1024;) {
    if (r() < 0.05) { px += 18 + r() * 40; continue; }
    const w = 9 + r() * 17, h = 104 + r() * 46; x.fillStyle = set[(r() * set.length) | 0]; x.fillRect(px, 160 - h, w - 1, h);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(px, 160 - h, 1.5, h);
    x.fillStyle = 'rgba(255,240,200,.65)'; x.fillRect(px + 3, 160 - h + 18, Math.max(2, w - 7), 3 + r() * 14);
    px += w;
  }
  return tex(c, 2, 0.3);
}

/** Straight fade from dark to clear, and a soft-edged square: used for contact shadows. */
export function fade() {
  const [c, x] = canvas(8, 128), im = x.createImageData(8, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 8; i++) im.data[(j * 8 + i) * 4 + 3] = 255 * Math.pow(j / 127, 2.2);
  x.putImageData(im, 0, 0); const t = tex(c, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
export function softSquare() {
  const S = 64, [c, x] = canvas(S), im = x.createImageData(S, S), e = (v) => { const d = Math.min(v, S - 1 - v) / (S * 0.3); return d > 1 ? 1 : d * d * (3 - 2 * d); };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) im.data[(j * S + i) * 4 + 3] = 255 * e(i) * e(j);
  x.putImageData(im, 0, 0); const t = tex(c, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
