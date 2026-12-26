import * as THREE from 'three';
import { Batch, rng } from '../util.js';
import { grass, patches, glow, noise } from '../textures.js';
import { plant, hanging, palms, tallGrass } from './vegetation.js';
import { createBus, createPeople } from './life.js';

/** Grass that hides its own tiling by mixing two scales and dry patches. */
function grassMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: grass() });
  const dry = { value: grass(true) }, mask = { value: patches() };
  m.onBeforeCompile = (s) => {
    s.uniforms.uDry = dry; s.uniforms.uMask = mask;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform sampler2D uDry, uMask;')
      .replace('#include <map_fragment>', `
        vec3 g1 = texture2D(map, vW/7.).rgb, g2 = texture2D(map, vW.yx/31.).rgb, d1 = texture2D(uDry, vW/8.).rgb;
        float k = texture2D(uMask, vW/140.).r, k2 = texture2D(uMask, vW/37.+.3).r;
        vec3 gr = mix(g1, g2, .45); gr = mix(gr, d1, smoothstep(.45,.95,k*.65+k2*.45)*.7);
        diffuseColor.rgb *= gr * (.82 + .36*k2);`);
  };
  return m;
}

export function createSite(M, lights, lite = false) {
  const g = new THREE.Group(), b = new Batch(), flat = new Batch(), r = rng(2024);
  const box = (...a) => b.box(...a);
  const pave = (mat, x0, x1, z0, z1, y) => flat.box(mat, x0, x1, y - 0.3, y, z0, z1);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), grassMaterial());
  ground.receiveShadow = true; g.add(ground);

  // ---- Roads and paving ----------------------------------------------------
  pave(M.dirt, -420, 88, 33.4, 44.6, 0.04);
  pave(M.road, -420, 88, 34.6, 43.4, 0.08);
  pave(M.road, -96, -88, -420, 420, 0.07); pave(M.road, 84, 92, -420, 420, 0.07);
  pave(M.road, -420, 88, 136, 144, 0.06); pave(M.road, -420, 88, -142, -134, 0.06);
  pave(M.mosaic, 16.4, 25.2, 12.8, 34.6, 0.1); pave(M.paverGrey, 25.2, 26.8, 12.8, 34.6, 0.1); pave(M.paverGrey, 15.2, 16.4, 12.8, 34.6, 0.1);
  pave(M.pavers, -40, 40, 13, 16.2, 0.09); pave(M.pavers, -42, 42, -16, -13, 0.09);
  pave(M.pavers, 39.5, 44, -16, 16.2, 0.09);
  pave(M.dirt, -8, -6.6, 44, 96, 0.05);
  for (const z of [27.2, 33.2]) box(M.trim, 14.8, 15.2, 0, 0.3, z - 6, z), box(M.trim, 26.8, 27.2, 0, 0.3, z - 6, z);
  flat.build(g, { cast: false });

  // ---- Fence, gate and gatehouse -------------------------------------------
  for (let x = -62, i = 0; x <= 72; x += 2, i++) {
    if (x > 14 && x < 28) continue;
    box(i % 2 ? M.postRed : M.trim, x - 0.06, x + 0.06, 0, 1.7, 29.94, 30.06);
  }
  for (const y of [0.4, 0.8, 1.2, 1.55]) { box(M.steel, -62, 14, y - 0.012, y + 0.012, 29.99, 30.01); box(M.steel, 28, 72, y - 0.012, y + 0.012, 29.99, 30.01); }
  for (const x of [14.3, 27.1]) { box(M.white, x - 0.45, x + 0.45, 0, 3, 29.5, 30.5); box(M.blue, x - 0.52, x + 0.52, 3, 3.25, 29.4, 30.6); box(M.lamp, x - 0.18, x + 0.18, 3.25, 3.6, 29.82, 30.18); }
  box(M.white, 48, 56, 0, 3.3, 21, 26); box(M.white, 56, 62, 0, 3.7, 20.5, 26.2); box(M.trim, 47.7, 56.2, 3.3, 3.5, 20.7, 26.4);
  box(M.glass, 49, 50, 1.4, 2.3, 26, 26.03); box(M.red, 50.8, 51.7, 0.1, 2.3, 26, 26.04); box(M.glass, 53, 54, 1.4, 2.3, 26, 26.03);
  box(M.brick, 45, 66, 0, 1.3, 28, 28.25);
  // Slatted fence beside the entrance drive: dark blades between white piers with globe lamps
  const globes = [];
  for (const [a, c] of [[-10, 13.4], [28.8, 46]]) {
    const n = Math.round((c - a) / 3.9), w = (c - a) / n;
    for (let i = 0; i <= n; i++) { const x = a + i * w; box(M.white, x - 0.2, x + 0.2, 0, 2.5, 22.8, 23.2); box(M.trim, x - 0.25, x + 0.25, 2.5, 2.58, 22.75, 23.25); globes.push([x, 2.76, 23]); }
    for (let x = a + 0.32; x < c - 0.2; x += 0.17) if (Math.abs(((x - a) / w) % 1 - 0.5) < 0.44) box(M.frame, x - 0.035, x + 0.035, 0.15, 2.3, 22.93, 23.07);
    for (const y of [0.4, 2.0]) box(M.frame, a, c, y, y + 0.06, 22.98, 23.1);
  }
  for (const [x, y, z] of globes) b.geo(M.lamp, new THREE.SphereGeometry(0.19, 14, 10), new THREE.Matrix4().makeTranslation(x, y, z));
  // Low rails and potted plants along the drive
  for (const x of [15.25, 26.75]) {
    for (const y of [0.3, 0.52, 0.74, 0.96]) box(M.frame, x - 0.03, x + 0.03, y, y + 0.07, 21.4, 28.8);
    for (let z = 21.4; z <= 28.9; z += 1.48) box(M.frame, x - 0.04, x + 0.04, 0.1, 1.05, z - 0.04, z + 0.04);
  }
  // Side and back boundary in blue tin sheet
  box(M.tinBlue, -62.1, -62, 0, 2.1, -34, 30); box(M.tinBlue, 72, 72.1, 0, 2.1, -34, 30); box(M.tinBlue, -62, 72, 0, 2.1, -34.1, -34);
  // Tin sheds behind the building
  const shed = (x0, x1, z0, z1, h, wall, roof) => { box(wall, x0, x1, 0, h, z0, z1); b.prismX(roof, [[z0 - 0.5, h], [z1 + 0.4, h + 0.75], [z1 + 0.4, h + 0.83], [z0 - 0.5, h + 0.08]], x0 - 0.4, x1 + 0.4); };
  shed(25, 44, -31, -26, 2.7, M.brick, M.tinGrey); shed(9, 24, -32, -27.5, 2.3, M.tinGrey, M.tinSky); shed(-20, 7, -32.4, -28, 2.4, M.tinBlue, M.tinSky); shed(-38, -24, -32, -28.5, 2.5, M.tinBlue, M.tinGrey);

  // ---- Poles, wires and lamps ----------------------------------------------
  const pole = (x, z, h) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, h, 10), M.concrete); m.position.set(x, h / 2, z); m.castShadow = true; g.add(m); };
  const wire = [];
  const line = (x0, x1, z, y) => { for (let i = 0; i < 14; i++) { const f = (t) => [x0 + (x1 - x0) * t, y - Math.sin(Math.PI * t) * 0.9, z]; wire.push(...f(i / 14), ...f((i + 1) / 14)); } };
  for (const z of [46.4, -36.5]) {
    for (let x = -88; x <= 80; x += 28) { pole(x, z, 9.4); box(M.steel, x - 0.05, x + 0.05, 8.75, 8.9, z - 0.8, z + 0.8); if (x < 80) for (const d of [-0.7, 0, 0.7]) line(x, x + 28, z + d, 8.95); }
  }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)), new THREE.LineBasicMaterial({ color: 0x2a2d30 })));
  const halos = [];
  const lamp = (x, z, h = 5) => { box(M.frame, x - 0.05, x + 0.05, 0, h, z - 0.05, z + 0.05); box(M.lamp, x - 0.22, x + 0.22, h, h + 0.14, z - 0.22, z + 0.22); halos.push(x, h, z); };
  for (let x = -54; x <= 70; x += 13.5) if (x < 13 || x > 29) lamp(x, 32);
  for (const z of [17.5, 24]) { lamp(14.4, z, 3.4); lamp(27.6, z, 3.4); }
  for (let x = -36; x <= 38; x += 18) lamp(x, -17.5, 4);
  for (let z = -120; z <= 130; z += 25) lamp(95, z, 6);

  // ---- Lake ----------------------------------------------------------------
  const nm = noise(256, 8, 4, 71), nd = document.createElement('canvas'); nd.width = nd.height = 256;
  const nx = nd.getContext('2d'), im = nx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const i = y * 256 + x, dx = nm[i] - nm[y * 256 + ((x + 1) & 255)], dy = nm[i] - nm[((y + 1) & 255) * 256 + x];
    im.data.set([128 + dx * 1500, 128 + dy * 1500, 255, 255], i * 4);
  }
  nx.putImageData(im, 0, 0);
  const ripple = new THREE.CanvasTexture(nd); ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping; ripple.repeat.set(7, 66);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(56, 560).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3f5f5c, roughness: 0.07, metalness: 0.55, normalMap: ripple, normalScale: new THREE.Vector2(0.22, 0.22) }));
  water.position.set(132, 0.12, 0); water.receiveShadow = true; g.add(water);
  for (const x of [103.4, 160]) box(M.concrete, x, x + 0.6, 0, 0.42, -280, 280);
  const walkway = new Batch(); walkway.box(M.pavers, 98.4, 101.6, -0.2, 0.1, -280, 280); walkway.build(g, { cast: false });
  for (let z = -100; z <= 120; z += 22) { box(M.trim, 101.9, 102.4, 0.4, 0.48, z, z + 1.8); box(M.recess, 101.95, 102.35, 0, 0.4, z + 0.2, z + 0.4); box(M.recess, 101.95, 102.35, 0, 0.4, z + 1.4, z + 1.6); }

  b.build(g);

  // ---- Planting near the building --------------------------------------------
  const near = { broad: [], casuarina: [], bush: [] };
  const clear = (x, pad = 0) => x > 12 - pad && x < 30 + pad; // keep the portal open
  for (let x = -60; x <= 71; x += 3.4) {
    const px = x + (r() - 0.5) * 1.6; if (clear(px, 1)) continue;
    (r() < 0.55 ? near.casuarina : near.broad).push([px, 24.5 + r() * 3.6, 5.2 + r() * 2.6]);
    if (r() < 0.75) near.bush.push([px + 1.4, 28.4 + r() * 0.8, 1.1 + r() * 0.7]);
  }
  for (let x = -38; x < 12; x += 3) near.bush.push([x + r(), 17.6 + r() * 1.4, 0.9 + r() * 0.5]);
  for (let x = -58; x <= 70; x += 4.6) near[r() < 0.6 ? 'casuarina' : 'broad'].push([x + r() * 2, -20 - r() * 4, 4.6 + r() * 3.4]);
  for (let x = -40; x <= 40; x += 2.8) if (r() < 0.6) near.bush.push([x, -17.8 - r(), 0.9 + r() * 0.6]);
  for (const x of [-46, -53, 50, 60, 66]) for (let z = -28; z < 18; z += 6.5) near.broad.push([x + r() * 4, z + r() * 3, 5.5 + r() * 3]);
  for (let i = 0; i < 16; i++) near.broad.push([-66 - r() * 16, -25 + i * 9 + r() * 4, 6 + r() * 3.4]);
  for (const [x, z, h] of [[-46, 52, 4.4], [-12, 47.8, 3.4], [38, 48.6, 4], [58, 50, 4.8], [-70, 56, 5]]) near.broad.push([x, z, h]);
  for (let x = -84; x < 82; x += 7) near.broad.push([x + r() * 4, 128 + r() * 6, 6 + r() * 4]);
  for (let z = -120; z < 130; z += 9) { near.broad.push([79 + r() * 2, z + r() * 3, 6 + r() * 3]); }
  for (let x = -60; x < 72; x += 5) near.bush.push([x + r() * 3, 45.6 + r(), 0.5 + r() * 0.5]);
  plant(g, 'broad', near.broad, { seed: 3 }); plant(g, 'casuarina', near.casuarina, { seed: 5 }); plant(g, 'bush', near.bush, { seed: 7 });
  const pal = []; for (let z = -130; z < 135; z += 11) pal.push([97.2, z, 8 + r() * 2.5]);
  for (const [x, z] of [[13.4, 21], [28.6, 21], [44.8, 14], [44.8, 4]]) pal.push([x, z, 6.4]);
  palms(g, pal);

  // Drive planting and pots, as in the entrance photographs
  const drive = { bush: [], flower: [] };
  for (let z = 20.4; z < 29; z += 0.95) for (const x of [14, 28.2]) (r() < 0.35 ? drive.flower : drive.bush).push([x + (r() - 0.5) * 1.1, z, 0.8 + r() * 0.7]);
  plant(g, 'bush', drive.bush, { seed: 21 }); plant(g, 'bush', drive.flower, { seed: 23, texture: 'flower' });

  // Roof gardens; kept apart so the cut-away view can hide them
  const top = new THREE.Group(); g.add(top);
  const roof = { broad: [], bush: [] };
  const deck = (x0, x1, z0, z1, y, n, h) => { for (let i = 0; i < n; i++) (i % 3 ? roof.bush : roof.broad).push([x0 + r() * (x1 - x0), z0 + r() * (z1 - z0), (i % 3 ? 0.55 : 1) * h * (0.75 + r() * 0.5), y]); };
  deck(-34, -21, 7.5, 9, 11.35, 16, 2.6); deck(-34, -21, -11.4, -9.5, 11.35, 14, 2.7); deck(-24.6, -20.8, -3, 4.2, 14.85, 8, 2.6);
  deck(-19.5, -12, 8, 12, 18.8, 20, 3.4); deck(-9.5, -1, 6, 12, 18.6, 13, 2.6); deck(-7, 1.6, -11.8, -8.5, 18.6, 18, 3.3);
  plant(top, 'broad', roof.broad, { seed: 11, texture: 'broad' }); plant(top, 'bush', roof.bush, { seed: 13 });
  hanging(g, [[0, 15.4, -13.2, 4, 1.7], [-4.4, 11.9, -13.2, 4.2, 1.8], [-2.2, 8.4, -13.2, 4, 1.5], [0.4, 4.7, -13.2, 4.4, 1], [-28.4, 9.1, -13.2, 4.6, 1.2], [-32.3, 5.3, -13.2, 4.4, 1.6]]);
  hanging(top, [[21, 15.2, 20.7, 11.2, 0], [21, 15.45, 14.5, 11, 0], [13, 11.55, 13.9, 4, 0.5]], 'flower');

  // ---- Surroundings (illustrative, not surveyed) -----------------------------
  const far = Array.from({ length: 10 }, () => []), farC = [];
  const road = (x, z) => (Math.abs(x + 92) < 9 && Math.abs(z) < 425) || (Math.abs(x - 88) < 14 && Math.abs(z) < 425) || (x < 95 && [39, 140, -138].some((q) => Math.abs(z - q) < 11)) || (x > 96 && x < 166 && Math.abs(z) < 285);
  const blocks = [];
  for (let i = 0; i < 74; i++) {
    const a = r() * 6.283, d = 250 + Math.pow(r(), 0.8) * 760, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (road(x, z) || Math.abs(x) < 130 && z > 0 && z < 320) continue;
    blocks.push([x, z, 18 + r() * 26, r() < 0.45 ? 40 + r() * 14 : 16 + r() * 18, 15 + r() * 12]);
  }
  for (let i = 0; i < (lite ? 2800 : 5200); i++) {
    const a = r() * 6.283, d = 105 + Math.pow(r(), 1.25) * 1150, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const open = Math.sin(x * 0.013 + 1) * Math.cos(z * 0.011) + Math.sin((x + z) * 0.021) * 0.5;
    if (road(x, z) || (Math.abs(x) < 84 && z > 40 && z < 134) || (Math.abs(x) < 84 && z < 0 && z > -132) || open > 0.42 && d < 700) continue;
    if (blocks.some((k) => Math.abs(k[0] - x) < k[2] * 0.7 && Math.abs(k[1] - z) < k[4] * 0.7)) continue;
    (r() < 0.12 ? farC : far[((a / 6.2832) * 10) | 0]).push([x, z, 7 + r() * 6.5]);
  }
  far.forEach((l, i) => plant(g, 'broad', l, { seed: 40 + i, far: true, texture: 'broad' })); plant(g, 'casuarina', farC, { seed: 60, far: true });
  const bb = new Batch();
  for (const [x, z, w, h, d] of blocks) { bb.box(M.apartments, x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2); bb.box(M.slab, x - w / 2 - 0.4, x + w / 2 + 0.4, h, h + 1, z - d / 2 - 0.4, z + d / 2 + 0.4); bb.box(M.slab, x - 3, x + 3, h, h + 4, z - 3, z + 3); }
  bb.build(g, { cast: false, receive: false });
  tallGrass(g, lite ? 3500 : 7000, (q) => [-86 + q() * 164, -37.5 - Math.pow(q(), 1.4) * 92]);

  // ---- Buses -----------------------------------------------------------------
  const proto = createBus(M, lights), parked = [[-30, 41.7], [-17.6, 41.7], [-5, 41.7], [44, 41.7]];
  for (const [x, z] of parked) { const c = proto.clone(); c.position.set(x, 0.08, z); c.rotation.y = Math.PI; g.add(c); }
  const moving = proto.clone(); moving.traverse((o) => { o.castShadow = false; });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(13, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow(), color: 0, transparent: true, opacity: 0.75, depthWrite: false })); blob.position.y = 0.04; moving.add(blob);
  moving.position.set(-400, 0.08, 36.8); g.add(moving);

  // ---- People ----------------------------------------------------------------
  const people = createPeople(
    [[22.6, 25.5, 22.6, 33, 6], [-55, 32, 12, 32, 7], [30, 32, 68, 32, 4], [-38, 14.6, 14, 14.6, 6], [-7.3, 46, -7.3, 95, 4], [100, -90, 100, 110, 9], [-40, 60, 40, 96, 5], [38, 58, -46, 78, 5]],
    [[-22, 51, 3, true], [-26, 58, 4, true], [8, 55, 4], [17, 49.5, 3], [30, 60, 5, true], [-40, 74, 5], [2, 78, 4, true], [18.4, 25, 3], [24.9, 28.5, 3], [-14, 32, 3], [40, 47.5, 4], [100, 20, 3], [48, 84, 4, true], [36, 15.2, 3]]);
  g.add(people.group);

  // Lamp halos and a few real lights for the evening
  const haloMat = new THREE.PointsMaterial({ map: glow(), color: 0xffd9a0, size: 4.2, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(halos, 3)), haloMat); g.add(halo);
  const spots = [[21, 6.6, 18, 90, 26], [21, 4.5, 31, 70, 26], [-14, 6, 32, 130, 34], [-40, 6, 33, 120, 34], [-6, 5, -19, 130, 34]].map(([x, y, z, power, dist]) => { const l = new THREE.PointLight(0xffcf94, 0, dist, 1.7); l.position.set(x, y, z); g.add(l); return { l, power }; });

  return {
    group: g, top,
    solids: [[-10, 13.6, 22.8, 23.2], [28.6, 46, 22.8, 23.2], [15.1, 15.4, 21.3, 28.9], [26.6, 26.9, 21.3, 28.9], [-62.3, -61.8, -34.3, 30], [71.8, 72.4, -34.3, 30], [-62, 72, -34.3, -33.8], [-62, 13.9, 29.8, 30.2], [27.6, 72, 29.8, 30.2], [48, 62, 20.5, 26.3], [45, 66, 27.9, 28.4],
      [25, 44, -31, -26], [9, 24, -32, -27.5], [-20, 7, -32.4, -28], [-38, -24, -32, -28.5], [103, 161, -281, 281], ...parked.map(([x, z]) => [x - 5.5, x + 5.5, z - 1.3, z + 1.3])],
    update(t) {
      people.update(t);
      ripple.offset.set(t * 0.006, t * 0.012);
      moving.position.x = -400 + ((t * 7 + 330) % 480);
      moving.visible = moving.position.x < 78;
    },
    lamps(k) { haloMat.opacity = k * 0.85; halo.visible = k > 0.02; for (const { l, power } of spots) { l.intensity = power * k; l.visible = k > 0.02; } },
  };
}
