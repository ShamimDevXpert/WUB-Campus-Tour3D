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
  await Promise.allSettled(['700 40px "Anek Bangla"', '800 40px "Roboto Serif"', '600 40px "Roboto Serif"'].map((f) => document.fonts.load(f, f.includes('Bangla') ? 'ওয়ার্ল্ড ইউনিভার্সিটি' : 'WUB')));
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

  function applyTime(environment) {
    sky.apply(now);
    sun.position.copy(sun.target.position).addScaledVector(now.sun, 210); sun.color.copy(now.light); sun.intensity = now.power;
    fill.color.copy(now.mid); fill.groundColor.copy(now.ground); fill.intensity = now.fill * 2.3;
    scene.fog.color.copy(now.low); renderer.toneMappingExposure = now.exposure; scene.environmentIntensity = now.env;
    M.glass.emissiveIntensity = now.lamps * 0.75; M.lamp.emissiveIntensity = now.lamps * 5; M.apartments.emissiveIntensity = now.lamps * 0.7;
    for (const s of signs) s.mat.emissiveIntensity = now.lamps * s.lit * 0.6;
    site.lamps(now.lamps);
    if (environment) { envTarget = sky.environment(pmrem, envTarget); scene.environment = envTarget.texture; renderer.shadowMap.needsUpdate = true; }
  }
  applyTime(true);

  function setTime(name) {
    if (!presets[name] || name === timeName) return;
    timeName = name; change = { from: cloneTime(now), to: presets[name], t: 0, frame: 0 };
    press('times', name);
  }

  // ---- Camera and places -----------------------------------------------------
  const solids = [...building.blocks, ...site.solids];
  const rig = new CameraRig(camera, $('view'), solids, reduced);
  let place = PLACES[0], tour = null, hintTimer = 0;
  const portrait = () => innerWidth < innerHeight;
  /** Stand further back on tall screens so the subject still fits. */
  const viewOf = (p) => {
    const k = portrait() ? 1.3 : 1;
    return [p.cam.map((v, i) => p.at[i] + (v - p.at[i]) * k), p.at];
  };
  camera.position.set(...viewOf(place)[0]); rig.orbit.target.set(...place.at); rig.orbit.update();

  function press(group, id) { for (const b of $(group).children) { const on = b.dataset.id === id; b.setAttribute('aria-pressed', on); if (on && group === 'places') b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' }); } }
  function caption(p) { $('place').textContent = p ? p.name : 'On foot'; $('note').textContent = p?.text ?? ''; $('note').hidden = !p || !tour; }
  function go(p, seconds, done) {
    if (rig.mode === 'walk' || walking) leaveWalk(false);
    place = p; press('places', p.id); caption(p); rig.drift = 0;
    rig.flyTo(...viewOf(p), seconds, done);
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
    const run = tour; run.i = (run.i + 1) % PLACES.length;
    go(PLACES[run.i], 4.2, () => {
      if (tour !== run) return;
      rig.drift = reduced ? 0 : 0.42;
      run.timer = setTimeout(() => tour === run && step(), 6500);
    });
  }
  rig.onUserMove = () => { if (tour) setTour(false); $('hint').hidden = true; };

  // Walk
  let walking = false;
  function enterWalk() {
    setTour(false); walking = true; press('places', ''); caption(null); toggle('walk', true, 'Exit', 'Walk'); toggleAbout(false);
    rig.startWalk(WALK_START, () => { if (walking) { hint(touch ? 'Use the left pad to walk. Drag anywhere else to look around.' : 'Walk with W A S D or the arrow keys. Hold Shift to run. Drag to look around.'); $('stick').hidden = !touch; } });
  }
  function leaveWalk(back = true) { walking = false; rig.keys.clear(); rig.stick.x = rig.stick.y = 0; toggle('walk', false, 'Exit', 'Walk'); $('stick').hidden = true; $('hint').hidden = true; if (back) go(place); }

  function toggle(id, on, onText, offText) { const b = $(id); b.setAttribute('aria-pressed', on); if (onText) b.querySelector('span').textContent = on ? onText : offText; }
  function toggleAbout(on = $('about').hidden) { $('about').hidden = !on; toggle('info', on); if (on) $('close').focus(); }

  // ---- Interface --------------------------------------------------------------
  const button = (parent, id, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.textContent = text; b.onclick = fn; $(parent).append(b); };
  for (const [id, text] of [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['sunset', 'Sunset'], ['night', 'Night']]) button('times', id, text, () => setTime(id));
  for (const p of PLACES) button('places', p.id, p.name, () => { setTour(false); go(p); });
  press('times', 'afternoon'); press('places', 'main'); caption(place);
  $('tour').onclick = () => setTour(!tour);
  $('walk').onclick = () => (walking ? leaveWalk() : enterWalk());
  let names = false;
  const setNames = (on) => { names = on; toggle('names', on); $('tags').hidden = !on; };
  $('names').onclick = () => setNames(!names);
  $('info').onclick = () => toggleAbout(); $('close').onclick = () => { toggleAbout(false); $('info').focus(); };

  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') { if (!$('about').hidden) { toggleAbout(false); $('info').focus(); } else if (tour) setTour(false); else if (walking) leaveWalk(); }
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
  const tags = PLACES.filter((p) => p.label).map((p) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name; b.onclick = () => { setTour(false); go(p); };
    $('tags').append(b); return { b, at: new THREE.Vector3(...p.label) };
  });
  const v = new THREE.Vector3(), ray = new THREE.Ray(), hit = new THREE.Vector3();
  const hull = [new THREE.Box3(new THREE.Vector3(-39, 0, -12.8), new THREE.Vector3(-20, 11.5, 11)), new THREE.Box3(new THREE.Vector3(-19, 0, -12), new THREE.Vector3(38, 21.5, 12.4))];
  function updateTags() {
    const placed = [];
    const items = tags.map((t) => ({ t, d: t.at.distanceTo(camera.position) })).sort((a, b) => a.d - b.d);
    for (const { t, d } of items) {
      v.copy(t.at).project(camera);
      let show = v.z < 1 && Math.abs(v.x) < 1.02 && v.y < 1.02 && v.y > -1 + 280 / innerHeight && d < 330;
      if (show) { ray.origin.copy(camera.position); ray.direction.copy(t.at).sub(camera.position).normalize(); show = !hull.some((h) => ray.intersectBox(h, hit) && hit.distanceTo(camera.position) < d - 1); }
      const x = (v.x * 0.5 + 0.5) * innerWidth; let y = (-v.y * 0.5 + 0.5) * innerHeight;
      if (show) { for (let k = 0; k < 4 && placed.some((q) => Math.abs(q[0] - x) < 130 && Math.abs(q[1] - y) < 40); k++) y -= 42; placed.push([x, y]); }
      t.b.style.visibility = show ? 'visible' : 'hidden';
      if (show) t.b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  // ---- Size and frame loop ------------------------------------------------------
  function resize() {
    const w = innerWidth, h = innerHeight, a = w / h;
    camera.aspect = a; camera.fov = a >= 1.2 ? 42 : clamp((2 * Math.atan(Math.tan(0.42) / a) * 180) / Math.PI, 42, 68);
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
    site.update(clock); rig.update(dt); sky.mesh.position.copy(camera.position);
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

  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) window.__campus = { frame, camera, rig, go, setTime, setTour, setNames, enterWalk, leaveWalk, renderer, scene, PLACES, resize, stop: () => renderer.setAnimationLoop(null) };
  progress(0.95, 'Opening the view'); await nextFrame();
  frame(0.016);
  if (!new URLSearchParams(location.search).has('still')) renderer.setAnimationLoop(loop);
  progress(1);
  $('loader').classList.add('done'); setTimeout(() => { $('loader').hidden = true; }, 700);
  document.body.classList.add('ready');
  hint(touch ? 'Drag to turn, pinch to zoom' : 'Drag to turn, scroll to zoom');
}

start().catch((e) => { console.error(e); fail('The campus could not be loaded. Reload the page to try again.'); });
