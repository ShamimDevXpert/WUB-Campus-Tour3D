import * as THREE from 'three';

const C = (h) => new THREE.Color(h);
/** Everything that changes with the time of day. Directions point towards the sun or moon. */
export const TIMES = {
  morning: { sun: [0.66, 0.46, -0.56], light: C('#ffe2b8'), power: 4.2, top: C('#4f8fcf'), mid: C('#a8cbe4'), low: C('#f0e2cb'), ground: C('#7d8a5e'), cloud: C('#fff6e8'), shade: C('#b9c2cf'), cover: 0.5, glow: 0.5, env: 1.15, fill: 0.7, exposure: 1.1, lamps: 0, stars: 0, disc: 1 },
  afternoon: { sun: [-0.42, 0.78, 0.55], light: C('#fff3df'), power: 3.7, top: C('#2f78c8'), mid: C('#86b8e2'), low: C('#d3e2ea'), ground: C('#7b8c58'), cloud: C('#ffffff'), shade: C('#b4c2d2'), cover: 0.52, glow: 0.35, env: 1.15, fill: 0.7, exposure: 0.98, lamps: 0, stars: 0, disc: 1 },
  sunset: { sun: [-0.8, 0.16, 0.56], light: C('#ffa766'), power: 3.1, top: C('#5a6fa8'), mid: C('#c99bb0'), low: C('#ffbf8c'), ground: C('#6b6148'), cloud: C('#ffc3a6'), shade: C('#8d7f9f'), cover: 0.62, glow: 1, env: 1.2, fill: 0.9, exposure: 1.12, lamps: 0.45, stars: 0, disc: 1 },
  night: { sun: [0.35, 0.62, 0.7], light: C('#9db9ff'), power: 0.5, top: C('#050b1c'), mid: C('#0d1a35'), low: C('#26324c'), ground: C('#0c120e'), cloud: C('#27334e'), shade: C('#0b1226'), cover: 0.42, glow: 0.15, env: 1.2, fill: 1.1, exposure: 1.35, lamps: 1, stars: 1, disc: 0.35 },
};
const COLOURS = ['light', 'top', 'mid', 'low', 'ground', 'cloud', 'shade'];
const NUMBERS = ['power', 'cover', 'glow', 'env', 'fill', 'exposure', 'lamps', 'stars', 'disc'];

export const cloneTime = (t) => ({ ...t, sun: new THREE.Vector3(...t.sun).normalize(), ...Object.fromEntries(COLOURS.map((k) => [k, t[k].clone()])) });
export function mixTime(out, a, b, t) {
  for (const k of COLOURS) out[k].lerpColors(a[k], b[k], t);
  for (const k of NUMBERS) out[k] = a[k] + (b[k] - a[k]) * t;
  out.sun.lerpVectors(a.sun, b.sun, t).normalize();
}

export function createSky() {
  const uniforms = {
    uSun: { value: new THREE.Vector3(0, 1, 0) }, uTop: { value: C('#000') }, uMid: { value: C('#000') }, uLow: { value: C('#000') },
    uGround: { value: C('#000') }, uCloud: { value: C('#000') }, uShade: { value: C('#000') }, uLight: { value: C('#fff') },
    uCover: { value: 0.5 }, uGlow: { value: 0.4 }, uStars: { value: 0 }, uDisc: { value: 1 }, uTime: { value: 0 }, uEnv: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir;
      void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p; }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uSun,uTop,uMid,uLow,uGround,uCloud,uShade,uLight;
      uniform float uCover,uGlow,uStars,uDisc,uTime,uEnv;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float v=0.,a=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<6;i++){ v+=a*n(p); p=m*p+3.1; a*=.5; } return v; }
      void main(){
        vec3 d = normalize(vDir);
        float y = max(d.y, 0.);
        vec3 c = mix(uLow, uMid, smoothstep(0., .16, y));
        c = mix(c, uTop, smoothstep(.1, .75, y));
        float s = max(dot(d, uSun), 0.);
        c += uLight * uGlow * (.55*pow(s, 7.) * .35 + .5*pow(s, 60.));
        if (uStars > .01 && uEnv < .5) {
          vec2 g = vec2(atan(d.z,d.x)*90., d.y*150.); vec2 id = floor(g);
          float k = h(id); vec2 o = fract(g) - vec2(h(id+7.), h(id+13.))*.6 - .2;
          c += uStars * step(.965,k) * smoothstep(.16,.0,length(o)) * smoothstep(.02,.25,d.y) * (.4+.6*h(id+3.));
        }
        if (d.y > .004) {
          vec2 p = d.xz / (d.y + .16) * 1.15 + vec2(uTime*.0035, 0.);
          float a = fbm(p*1.1 + fbm(p*2.2)*.55);
          float b = fbm((p + uSun.xz*.09)*1.1 + fbm(p*2.2)*.55);
          float m = smoothstep(1.-uCover, 1.-uCover+.26, a) * smoothstep(.01,.2,d.y);
          vec3 k = mix(uShade, uCloud, clamp(.62 + (a-b)*3.2, 0., 1.));
          k += uLight * uGlow * pow(s, 10.) * .35;
          c = mix(c, k, m*.88);
        }
        if (uEnv < .5) c += uLight * uDisc * smoothstep(.99965, .99985, dot(d,uSun)) * 6.;
        vec3 gr = uGround;
        if (uEnv > .5) { gr *= .55; c = mix(c, uGround*.5, smoothstep(.05,.015,d.y + .02*sin(atan(d.z,d.x)*23.))); }
        c = mix(c, uEnv > .5 ? gr : uLow, smoothstep(.0,-.03,d.y));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material);
  mesh.scale.setScalar(2600); mesh.frustumCulled = false; mesh.renderOrder = -1;
  const envMesh = new THREE.Mesh(mesh.geometry, material); envMesh.scale.setScalar(50);
  const envScene = new THREE.Scene(); envScene.add(envMesh);

  return {
    mesh, uniforms,
    apply(t) {
      const u = uniforms;
      u.uSun.value.copy(t.sun); u.uTop.value.copy(t.top); u.uMid.value.copy(t.mid); u.uLow.value.copy(t.low); u.uGround.value.copy(t.ground);
      u.uCloud.value.copy(t.cloud); u.uShade.value.copy(t.shade); u.uLight.value.copy(t.light);
      u.uCover.value = t.cover; u.uGlow.value = t.glow; u.uStars.value = t.stars; u.uDisc.value = t.disc;
    },
    environment(pmrem, previous) {
      uniforms.uEnv.value = 1;
      const rt = pmrem.fromScene(envScene, 0, 0.1, 100);
      uniforms.uEnv.value = 0;
      previous?.dispose();
      return rt;
    },
  };
}
