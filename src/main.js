import * as THREE from 'three';
import '@fontsource/figtree/latin-400.css';
import '@fontsource/figtree/latin-500.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/anek-bangla/bengali-700.css';
import '@fontsource/roboto-serif/latin-600.css';
import '@fontsource/roboto-serif/latin-800.css';
import './style.css';
import { createMaterials } from './materials.js';
import { createBuilding } from './world/building.js';
import { createSite } from './world/site.js';
import { createSky, TIMES, cloneTime, mixTime } from './world/sky.js';
import { wind } from './world/vegetation.js';
import { CameraRig } from './controls.js';
import { PLACES, WALK_START } from './places.js';
import { groundHeight } from './world/entrance.js';
import { logoReady } from './logo.js';
import { ROOMS, BASIS, FLOOR, roomAt } from './rooms.js';
import { clamp, smooth } from './util.js';

const $ = (id) => document.getElementById(id);
const nextFrame = () => new Promise((r) => setTimeout(r, 30));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const progress = (v, text) => { $('bar').style.transform = `scaleX(${v})`; if (text) $('status').textContent = text; };

function fail(message) {
  $('status').textContent = message;
  $('loader').classList.add('failed');
}

async function start() {
  // ---- Renderer -------------------------------------------------------------
  let renderer;
  try {
    // An opaque context: soft leaf edges write partial alpha, which must not show the page behind.
    const context = $('view').getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!context) throw new Error('WebGL 2 is not available');
    renderer = new THREE.WebGLRenderer({ canvas: $('view'), context, antialias: true });
  }
  catch { fail('This device or browser cannot show 3D graphics. Try a current version of Chrome, Edge, Safari or Firefox.'); return; }
  const maxRatio = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2);
  let ratio = maxRatio;
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  $('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('loader').hidden = false; $('loader').classList.remove('done'); fail('The 3D view stopped. Reload the page to start it again.'); });

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xffffff, 0.00125);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.4, 5000);

  progress(0.1, 'Loading signs');
  await Promise.allSettled([logoReady, ...['700 40px "Anek Bangla"', '800 40px "Roboto Serif"', '600 40px "Roboto Serif"'].map((f) => document.fonts.load(f, f.includes('Bangla') ? 'ওয়ার্ল্ড ইউনিভার্সিটি' : 'WUB'))]);
  progress(0.22, 'Mixing materials'); await nextFrame();
  const M = createMaterials(), signs = [];
  progress(0.45, 'Raising the building'); await nextFrame();
  const building = createBuilding(M, signs); scene.add(building.group);
  progress(0.62, 'Planting trees'); await nextFrame();
  const site = createSite(M, signs, touch); scene.add(site.group);
  progress(0.86, 'Lighting the campus'); await nextFrame();

  // ---- Light and time of day -------------------------------------------------
  const sky = createSky(); scene.add(sky.mesh);
  const sun = new THREE.DirectionalLight(0xffffff, 3), fill = new THREE.HemisphereLight(0xffffff, 0x808080, 0.4);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.09; sun.shadow.radius = 2.2;
  Object.assign(sun.shadow.camera, { left: -92, right: 92, top: 74, bottom: -74, near: 10, far: 420 });
  sun.target.position.set(4, 0, 14); scene.add(sun, sun.target, fill);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const presets = Object.fromEntries(Object.entries(TIMES).map(([k, v]) => [k, cloneTime(v)]));
  const now = cloneTime(TIMES.afternoon);
  let envTarget = null, change = null, timeName = 'afternoon';

  // ---- Inside: which floor is shown, and the light in each room -----------------
  const OUTER = { box: [-92, 92, 74, -74], at: [4, 0, 14] }, UPPER = { box: [-31, 31, 26, -26], at: [9, 11, 0] };
  const slice = [new THREE.Plane(new THREE.Vector3(0, -1, 0), FLOOR.y - 0.02)], I = building.entrance.I;
  let level = 0, interior = null, inside = false, room = null;
  renderer.localClippingEnabled = true;

  /** 0 is outdoors and the entrance hall, 1 the teaching floor, 2 the same floor from above with its roof off. */
  function setLevel(n) {
    if (n === level) return;
    level = n; const up = n > 0;
    if (interior) { interior.group.visible = up; interior.roof.visible = n !== 2; }
    site.top.visible = !up;
    for (const [k, m] of Object.entries(M)) if (k !== 'apartments') { m.clippingPlanes = up ? slice : null; m.needsUpdate = true; }
    for (const s of signs) { s.mat.clippingPlanes = up ? slice : null; s.mat.needsUpdate = true; }
    building.group.traverse((o) => { if (o.isMesh) { o.userData.cast ??= o.castShadow; o.castShadow = up ? false : o.userData.cast; } });
    const { box, at } = up ? UPPER : OUTER; [sun.shadow.camera.left, sun.shadow.camera.right, sun.shadow.camera.top, sun.shadow.camera.bottom] = box; sun.shadow.camera.updateProjectionMatrix(); sun.target.position.set(...at);
    applyTime(false); renderer.shadowMap.needsUpdate = true;
  }

  // Each room is lit by a picture taken from its middle, so walls, floor and lamps colour one another.
  const probes = new Map(); let studio = null;
  function lightRoom(r) {
    if (!r || r.id === 'steps') { I.light(null, 1); return; }
    if (!studio) {
      const s = new THREE.Scene(), g = new THREE.SphereGeometry(5, 24, 16), p = g.attributes.position, c = [];
      for (let i = 0; i < p.count; i++) { const k = 0.62 + 0.3 * (p.getY(i) / 5); c.push(k, k, k * 0.98); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); studio = pmrem.fromScene(s);
    }
    if (r.level === 2) { I.light(studio.texture, 1.15); return; }
    let p = probes.get(r.id);
    if (!p) {
      const at = new THREE.Vector3((r.box[0] + r.box[1]) / 2, (level ? FLOOR.y : 1.8) + 2.45, (r.box[2] + r.box[3]) / 2), take = () => pmrem.fromScene(scene, 0, 0.1, 4000, { size: 128, position: at });
      sky.mesh.position.copy(at); const seat = I.redSeat.color.clone(); I.redSeat.color.set(0x8f7470); // keeps rows of red chairs from tinting the walls
      I.light(studio.texture, 1.3); const first = take(); I.light(first.texture, 1.25); p = take(); first.dispose(); I.redSeat.color.copy(seat); probes.set(r.id, p);
    }
    I.light(p.texture, r.id === 'lobby' || r.id === 'balcony' ? 2.1 + now.lamps * 1.4 : 1.7);
  }

  function applyTime(environment) {
    sky.apply(now);
    sun.position.copy(sun.target.position).addScaledVector(now.sun, 210); sun.color.copy(now.light); sun.intensity = now.power;
    fill.color.copy(now.mid); fill.groundColor.copy(now.ground); fill.intensity = now.fill * (inside && level ? 0.35 : 2.3);
    scene.fog.color.copy(now.low); renderer.toneMappingExposure = inside ? Math.min(1.06, now.exposure) : now.exposure; scene.environmentIntensity = now.env;
    M.glass.emissiveIntensity = now.lamps * 0.75; M.lamp.emissiveIntensity = now.lamps * 5; M.apartments.emissiveIntensity = now.lamps * 0.7;
    for (const s of signs) s.mat.emissiveIntensity = now.lamps * s.lit * 0.6;
    site.lamps(now.lamps);
    if (environment) { envTarget = sky.environment(pmrem, envTarget); scene.environment = envTarget.texture; renderer.shadowMap.needsUpdate = true; if (!change || change.t === 1) { for (const p of probes.values()) p.dispose(); probes.clear(); lightRoom(room); } }
  }
  applyTime(true);

  function setTime(name) {
    if (!presets[name] || name === timeName) return;
    timeName = name; change = { from: cloneTime(now), to: presets[name], t: 0, frame: 0 };
    press('times', name);
  }

  // ---- Camera and places -----------------------------------------------------
  const solids = [...building.blocks, ...site.solids];
  const rig = new CameraRig(camera, $('view'), solids, reduced); rig.ground = groundHeight;
  let place = PLACES[0], tour = null, hintTimer = 0;
  const portrait = () => innerWidth < innerHeight;
  /** Stand further back on tall screens so the subject still fits. */
  const viewOf = (p) => {
    const k = portrait() ? 1.3 : 1;
    return [p.cam.map((v, i) => p.at[i] + (v - p.at[i]) * k), p.at];
  };
  camera.position.set(...viewOf(place)[0]); rig.orbit.target.set(...place.at); rig.orbit.update();

  function press(group, id) { for (const b of $(group).children) { const on = b.dataset.id === id; b.setAttribute('aria-pressed', on); if (on && group === 'places') b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' }); } }
  function caption(p) { $('place').textContent = p ? p.name : 'On foot'; $('note').textContent = p?.text ?? ''; $('note').hidden = !p || !tour; $('basis').hidden = !p?.basis; document.body.classList.toggle('indoors', !!p?.basis); $('basis').textContent = BASIS[p?.basis] ?? ''; }
  function go(p, seconds, done) {
    if (rig.mode === 'walk' || walking) leaveWalk(false);
    const indoors = room?.id === 'hall';
    if (room) { room = null; lightRoom(null); fillTags(); }
    place = p; press('places', p.id); caption(p); rig.drift = 0;
    if (indoors) through(() => rig.cut(...viewOf(p))).then((ok) => ok && done?.()); // no flying out through a wall
    else rig.flyTo(...viewOf(p), seconds, done);
  }
  function hint(text, ms = 5200) { clearTimeout(hintTimer); $('hint').textContent = text; $('hint').hidden = false; hintTimer = setTimeout(() => { $('hint').hidden = true; }, ms); }

  // Tour: visits each place in turn and drifts slowly while it is there
  function setTour(on) {
    clearTimeout(tour?.timer);
    tour = on ? { i: -1, timer: 0 } : null;
    toggle('tour', on, 'Stop', 'Tour'); rig.drift = 0; $('note').hidden = !on;
    document.body.classList.toggle('touring', on);
    if (on) step();
  }
  function step() {
    if (!tour) return;
    const run = tour, list = inside ? ROOMS : PLACES; run.i = (run.i + 1) % list.length;
    const visit = inside ? enterRoom : (p, done) => go(p, 4.2, done);
    visit(list[run.i], () => {
      if (tour !== run) return;
      rig.drift = reduced ? 0 : 0.42;
      run.timer = setTimeout(() => tour === run && step(), 6500);
    });
  }
  rig.onUserMove = () => { if (tour) setTour(false); if (!walking) $('hint').hidden = true; };

  // Walk
  let walking = false;
  const WALK_HINT = touch ? 'Use the left pad to walk. Drag anywhere else to look around.' : 'Walk with W A S D or the arrow keys. Hold Shift to run. Drag to look around.';

  // Inside
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let trip = 0;
  /** Fades out, moves the visitor, and fades back in. */
  async function through(change) {
    const id = ++trip; $('fade').classList.add('on'); await wait(reduced ? 0 : 210);
    if (id !== trip) return false;
    await change(); if (id !== trip) return false;
    $('fade').classList.remove('on'); return true;
  }
  async function openFloor() {
    if (interior) return;
    const { createInterior } = await import('./world/interior.js');
    if (interior) return;
    interior = createInterior(M); interior.group.visible = false; scene.add(interior.group);
  }
  function setRoom(r) {
    if (r === room) return;
    room = r; lightRoom(r); fillTags();
    if (inside) { press('places', r?.id ?? ''); caption(r ?? { name: 'On campus' }); } else caption(r && r.id !== 'steps' ? r : null);
  }
  async function enterRoom(r, done) {
    const first = !inside;
    const ok = await through(async () => {
      if (r.level) await openFloor();
      if (first) { inside = true; $('inside').querySelector('span').textContent = 'Outside'; toggle('inside', true); $('walk').hidden = true; buttons(); }
      walking = r.level < 2; toggle('walk', false, 'Exit', 'Walk'); rig.keys.clear(); rig.drift = 0; rig.free = r.level === 2;
      setLevel(r.level); applyTime(false); rig.solids = r.level ? interior.solids : solids; rig.ground = r.level ? () => FLOOR.y : groundHeight; rig.pace = 2.7;
      rig.orbit.maxPolarAngle = Math.PI * (r.level === 2 ? 0.44 : 0.6); resize();
      if (r.level === 2) { const k = portrait() ? 1.75 : 1; rig.cut(r.cam.map((v, i) => r.at[i] + (v - r.at[i]) * k), r.at); } else rig.stand(r.eye, r.look);
      room = null; setRoom(r);
    });
    if (!ok) return;
    $('stick').hidden = !(walking && touch);
    if (first && !tour) hint(WALK_HINT);
    done?.();
  }
  async function leaveInside(then) {
    setTour(false);
    await through(async () => {
      inside = false; walking = false; rig.free = false; rig.keys.clear(); $('inside').querySelector('span').textContent = 'Inside'; toggle('inside', false); $('walk').hidden = false; $('stick').hidden = true; $('lift').hidden = true; $('hint').hidden = true;
      setLevel(0); room = null; lightRoom(null); applyTime(false); rig.solids = solids; rig.ground = groundHeight; rig.orbit.maxPolarAngle = Math.PI * 0.6; buttons(); resize();
      const p = then ?? PLACES.find((q) => q.id === 'entrance'); rig.cut(...viewOf(p)); place = p; press('places', p.id); caption(p); fillTags();
    });
  }
  /** Follows a visitor on foot: which room they are in, and whether they stand at a lift. */
  function follow() {
    if (!walking || rig.mode !== 'walk') { if (!$('lift').hidden) $('lift').hidden = true; return; }
    const { x, z } = camera.position, here = roomAt(x, z, level) ?? null;
    if (here !== room && (inside || here || room)) setRoom(here);
    const at = level === 0 ? x > 22.2 && z > -3.8 && z < 1.4 && x < 24 : x > 17.3 && x < 19.1 && z > -8.3 && z < -3.3;
    if ($('lift').hidden === at) { $('lift').hidden = !at; $('lift').textContent = level ? 'Take the lift down' : 'Take the lift up'; }
  }
  function enterWalk() {
    setTour(false); walking = true; press('places', ''); caption(null); toggle('walk', true, 'Exit', 'Walk'); toggleAbout(false);
    rig.pace = 5; rig.startWalk(WALK_START, () => { if (walking) { hint(WALK_HINT); $('stick').hidden = !touch; } });
  }
  function leaveWalk(back = true) { walking = false; rig.keys.clear(); rig.stick.x = rig.stick.y = 0; toggle('walk', false, 'Exit', 'Walk'); $('stick').hidden = true; $('hint').hidden = true; if (back) go(place); }

  function toggle(id, on, onText, offText) { const b = $(id); b.setAttribute('aria-pressed', on); if (onText) b.querySelector('span').textContent = on ? onText : offText; }
  function toggleAbout(on = $('about').hidden) { $('about').hidden = !on; toggle('info', on); if (on) $('close').focus(); }

  // ---- Interface --------------------------------------------------------------
  const button = (parent, id, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.textContent = text; b.onclick = fn; $(parent).append(b); };
  for (const [id, text] of [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['sunset', 'Sunset'], ['night', 'Night']]) button('times', id, text, () => setTime(id));
  function buttons() {
    $('places').replaceChildren(); $('places').setAttribute('aria-label', inside ? 'Rooms' : 'Places');
    for (const p of inside ? ROOMS : PLACES) button('places', p.id, p.name, () => { setTour(false); if (inside) enterRoom(p); else go(p); });
  }
  buttons(); press('times', 'afternoon'); press('places', 'main'); caption(place);
  $('tour').onclick = () => setTour(!tour);
  $('inside').onclick = () => { if (inside) leaveInside(); else { setTour(false); enterRoom(ROOMS[0]); } };
  $('lift').onclick = () => enterRoom(ROOMS.find((r) => r.id === (level ? 'hall' : 'lobby')));
  $('walk').onclick = () => (walking ? leaveWalk() : enterWalk());
  let names = false;
  const setNames = (on) => { names = on; toggle('names', on); $('tags').hidden = !on; };
  $('names').onclick = () => setNames(!names);
  $('info').onclick = () => toggleAbout(); $('close').onclick = () => { toggleAbout(false); $('info').focus(); };

  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') { if (!$('about').hidden) { toggleAbout(false); $('info').focus(); } else if (tour) setTour(false); else if (inside) leaveInside(); else if (walking) leaveWalk(); }
    if (walking && MOVE.includes(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey) { rig.keys.add(e.code); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => rig.keys.delete(e.code));

  // Touch walking pad
  const pad = $('stick'), knob = pad.firstElementChild; let pid = null;
  const move = (e) => { const b = pad.getBoundingClientRect(), R = b.width / 2; let x = (e.clientX - b.left - R) / R, y = (e.clientY - b.top - R) / R; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; rig.stick.x = x; rig.stick.y = -y; knob.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`; };
  pad.addEventListener('pointerdown', (e) => { pid = e.pointerId; pad.setPointerCapture(pid); move(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === pid) move(e); });
  const up = () => { pid = null; rig.stick.x = rig.stick.y = 0; knob.style.transform = ''; };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);

  // Name tags
  let tags = [];
  function fillTags() {
    const link = (p, at, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name; b.onclick = () => { setTour(false); fn(p); }; return { b, at: new THREE.Vector3(...at) }; };
    if (!inside && !room) tags = PLACES.filter((p) => p.label).map((p) => link(p, p.label, go));
    else if (level === 2 || room?.id === 'corridor') tags = ROOMS.filter((r) => r.level === 1 && (level === 2 ? r.id !== 'corridor' : r.door)).map((r) => link(r, level === 2 ? [(r.box[0] + r.box[1]) / 2, FLOOR.y + 2.6, (r.box[2] + r.box[3]) / 2] : [r.door[0], FLOOR.y + 2.5, r.door[1] * 0.9], enterRoom));
    else tags = (room?.points ?? []).map(([text, x, y, z]) => { const b = document.createElement('span'); b.textContent = text; return { b, at: new THREE.Vector3(x, y + (level ? FLOOR.y : 0), z) }; });
    $('tags').replaceChildren(...tags.map((t) => t.b));
  }
  fillTags();
  const v = new THREE.Vector3(), ray = new THREE.Ray(), hit = new THREE.Vector3();
  const hull = [new THREE.Box3(new THREE.Vector3(-39, 0, -12.8), new THREE.Vector3(-20, 11.5, 11)), new THREE.Box3(new THREE.Vector3(-19, 0, -12), new THREE.Vector3(38, 21.5, 12.4))];
  function updateTags() {
    const placed = [];
    const items = tags.map((t) => ({ t, d: t.at.distanceTo(camera.position) })).sort((a, b) => a.d - b.d);
    for (const { t, d } of items) {
      v.copy(t.at).project(camera);
      let show = v.z < 1 && Math.abs(v.x) < 1.02 && v.y < 1.02 && v.y > -1 + 280 / innerHeight && d < 330;
      if (show && !inside && !room) { ray.origin.copy(camera.position); ray.direction.copy(t.at).sub(camera.position).normalize(); show = !hull.some((h) => ray.intersectBox(h, hit) && hit.distanceTo(camera.position) < d - 1); }
      const x = (v.x * 0.5 + 0.5) * innerWidth; let y = (-v.y * 0.5 + 0.5) * innerHeight;
      if (show) { for (let k = 0; k < 4 && placed.some((q) => Math.abs(q[0] - x) < 130 && Math.abs(q[1] - y) < 40); k++) y -= 42; placed.push([x, y]); }
      t.b.style.visibility = show ? 'visible' : 'hidden';
      if (show) t.b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  // ---- Size and frame loop ------------------------------------------------------
  function resize() {
    const w = innerWidth, h = innerHeight, a = w / h;
    camera.aspect = a; const wide = inside && level < 2;
    camera.fov = a >= 1.2 ? (wide ? 60 : 42) : clamp((2 * Math.atan(Math.tan(wide ? 0.6 : 0.42) / a) * 180) / Math.PI, 42, wide ? 80 : 68); camera.near = inside ? 0.12 : 0.4;
    camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  }
  addEventListener('resize', resize); resize();

  let last = performance.now(), clock = 20, slow = 0, frames = 0, acc = 0;
  function frame(dt) {
    clock += dt; wind.value = reduced ? 0 : clock; sky.uniforms.uTime.value = clock;
    if (change) {
      change.t = Math.min(1, change.t + dt / (reduced ? 0.01 : 1.6)); change.frame++;
      mixTime(now, change.from, change.to, smooth(change.t));
      const end = change.t === 1; applyTime(end || change.frame % 8 === 0); if (end) change = null;
    }
    site.update(clock); rig.update(dt); follow(); building.entrance.update(camera.position, dt); if (level && interior) interior.update(clock, dt, camera.position, reduced);
    sky.mesh.position.copy(camera.position);
    renderer.render(scene, camera);
    if (names) updateTags();
  }
  /** Lowers the resolution when the device cannot keep up. */
  function adapt(dt) {
    acc += dt; frames++;
    if (acc < 1.5) return;
    const fps = frames / acc; acc = frames = 0;
    if (fps < 30 && ratio > 0.8) { if (++slow > 1) { ratio = Math.max(0.8, ratio * 0.82); slow = 0; resize(); } } else slow = 0;
  }
  function loop(t) {
    const real = (t - last) / 1000; last = t;
    if (real > 0 && real < 0.5) adapt(real);
    frame(clamp(real, 0, 0.1));
  }

  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) window.__campus = { frame, camera, rig, go, setTime, setTour, setNames, enterWalk, leaveWalk, enterRoom, leaveInside, ROOMS, I, get interior() { return interior; }, get state() { return { inside, level, room: room?.id, walking }; }, renderer, scene, PLACES, resize, stop: () => renderer.setAnimationLoop(null) };
  progress(0.95, 'Opening the view'); await nextFrame();
  frame(0.016);
  if (!new URLSearchParams(location.search).has('still')) renderer.setAnimationLoop(loop);
  progress(1);
  $('loader').classList.add('done'); setTimeout(() => { $('loader').hidden = true; }, 700);
  document.body.classList.add('ready');
  hint(touch ? 'Drag to turn, pinch to zoom' : 'Drag to turn, scroll to zoom');
}

start().catch((e) => { console.error(e); fail('The campus could not be loaded. Reload the page to try again.'); });
