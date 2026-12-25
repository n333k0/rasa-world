// THRILL CITY — scroll ride through a floating neon-jungle park.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildLogoImage } from './logo.js?r=2';
import { buildTrack, frameFn } from './track.js';

const Q = new URLSearchParams(location.search);
const SHOT = Q.get('shot');
const CAM = Q.get('cam') ? Q.get('cam').split(',').map(Number) : null;
if (Q.get('night')) queueMicrotask(() => setPalette(Q.get('night')));
const BASE = new URL('.', import.meta.url).href.replace(/js\/$/, '');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(22);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); }
function fbm(x, y) { let s = 0, a = 0.5; for (let i = 0; i < 5; i++) { s += a * noise(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return s; }

// ---------- palettes: "pick your night" ----------
export const PALETTES = {
  jungle: { name: 'Neon Jungle', top: '#030a26', mid: '#0a4f9c', hor: '#33dcea', fog: '#0a2f52', accent: '#ff3d9e', petalA: '#ff3fd0', petalB: '#7b5cff', fly: '#9ff7ff', moon: '#e9fbff', rock: '#0c1f2e', moss: '#0f4a46' },
  moon: { name: 'Moonrise', top: '#01030b', mid: '#14244f', hor: '#9cc0ff', fog: '#0d1631', accent: '#cfe0ff', petalA: '#e8eeff', petalB: '#6f8cff', fly: '#ffffff', moon: '#ffffff', rock: '#0d1424', moss: '#1b2c4a' },
  uv: { name: 'Ultraviolet', top: '#07010f', mid: '#36096a', hor: '#d44cff', fog: '#1b0733', accent: '#ff2bd6', petalA: '#ff3bd2', petalB: '#3b7bff', fly: '#ffb3f5', moon: '#ffe0ff', rock: '#160b24', moss: '#2c1050' },
  gold: { name: 'Gold Rush', top: '#080402', mid: '#4a2108', hor: '#ffb257', fog: '#26130a', accent: '#ffc861', petalA: '#ff6a3d', petalB: '#ffcf6b', fly: '#ffe6a8', moon: '#fff1d6', rock: '#1d120b', moss: '#3a2a10' },
};
const cur = {}; const target = {};
for (const k of Object.keys(PALETTES.jungle)) if (k !== 'name') { cur[k] = new THREE.Color(PALETTES.jungle[k]); target[k] = new THREE.Color(PALETTES.jungle[k]); }
export function setPalette(key) { const p = PALETTES[key]; if (!p) return; for (const k in target) target[k].set(p[k]); document.documentElement.dataset.night = key; }

// ---------- renderer ----------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!SHOT, alpha: SHOT === 'logo' });
const isPhone = matchMedia('(max-width: 760px)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, SHOT ? 2 : isPhone ? 1.5 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(cur.fog.clone(), 0.0048);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1200);

// chrome reflections: studio room + cyan and magenta panels like the flyer's sky and flowers
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new RoomEnvironment();
const panel = (c, p, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s[0], s[1]), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); envScene.add(m); };
panel(new THREE.Color(0x2fd8ff).multiplyScalar(6), [-6, 8, 4], [10, 6]);
panel(new THREE.Color(0xff2f9a).multiplyScalar(5), [8, 2, -2], [6, 8]);
panel(new THREE.Color(0xffe2b0).multiplyScalar(4), [0, -6, 6], [12, 3]);
const envMap = pmrem.fromScene(envScene, 0.03).texture;

// ---------- sky ----------
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: cur.top }, mid: { value: cur.mid }, hor: { value: cur.hor }, uTime: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform vec3 top, mid, hor; uniform float uTime; varying vec3 vP;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      float y = vP.y;
      vec3 c = mix(hor, mid, smoothstep(-0.04, 0.16, y));
      c = mix(c, top, smoothstep(0.12, 0.6, y));
      c = mix(c, hor*0.35, smoothstep(0.0, -0.35, y));
      vec2 g = floor(vec2(atan(vP.z, vP.x), asin(vP.y)) * 260.);
      float s = step(0.9975, h(g)) * smoothstep(0.12, 0.6, y);
      s *= 0.6 + 0.4*sin(uTime*2. + h(g+3.)*40.);
      gl_FragColor = vec4(c + s*0.9, 1.);
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), skyMat); scene.add(sky);

// crescent moon (canvas sprite)
function moonTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  const g = x.createRadialGradient(256, 256, 60, 256, 256, 256); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(256, 256, 150, 0, Math.PI * 2); x.fill();
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(300, 220, 140, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), color: cur.moon, fog: false, depthWrite: false, transparent: true }));
moon.position.set(-150, 300, -620); moon.scale.setScalar(330);
scene.add(moon); if (Q.has('nomoon')) moon.visible = false;

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(cur.hor, 0x050a12, 0.9); scene.add(hemi);
const moonLight = new THREE.DirectionalLight(0xbfe6ff, 1.6); moonLight.position.set(-60, 120, -80); scene.add(moonLight);
const rim = new THREE.DirectionalLight(cur.accent, 1.1); rim.position.set(80, 20, 60); scene.add(rim);

const world = new THREE.Group(); scene.add(world);

// ---------- island ----------
const ISLAND_R = 30;
const edgeR = (a) => ISLAND_R + (fbm(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9) - 0.5) * 7;
const terrainH = (x, z) => (fbm(x * 0.05 + 3, z * 0.05 + 7) - 0.5) * 2.4;
{
  const g = new THREE.PlaneGeometry(100, 100, 220, 220); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position; const col = new Float32Array(pos.count * 3);
  const rock = new THREE.Color('#14222c'), rock2 = new THREE.Color('#2a3440'), moss = new THREE.Color('#123f3b'), moss2 = new THREE.Color('#1f6a55');
  const RMAX = 50;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), z = pos.getZ(i); const r = Math.hypot(x, z), a = Math.atan2(z, x); const re = edgeR(a);
    let y; let c = new THREE.Color();
    if (r <= re) { y = terrainH(x, z); c.copy(moss).lerp(moss2, fbm(x * 0.15, z * 0.15)); if (r > re - 2.5) c.lerp(rock2, (r - re + 2.5) / 2.5 * 0.6); }
    else {
      const t = clamp((r - re) / (RMAX - re));
      const shrink = 1 - Math.pow(t, 0.8) * 0.92;
      const jag = (fbm(a * 3 + 1, t * 6) - 0.5) * 5 * t;
      const rr = re * shrink + jag; x = Math.cos(a) * rr; z = Math.sin(a) * rr;
      y = -Math.pow(t, 0.75) * 15 - (fbm(a * 5, t * 3) - 0.5) * 4 * t + terrainH(x, z) * (1 - t);
      const strata = 0.5 + 0.5 * Math.sin(y * 1.7 + fbm(a * 4, y * 0.2) * 4);
      c.copy(rock).lerp(rock2, strata * 0.7);
      if (t < 0.08) c.lerp(moss, 1 - t / 0.08);
    }
    pos.setXYZ(i, x, y, z); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const island = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.0, flatShading: false }));
  island.name = 'island';
  world.add(island);
  // floating rocks
  const rg = new THREE.IcosahedronGeometry(1, 1); const rm = new THREE.MeshStandardMaterial({ color: '#1a2633', roughness: 0.9, flatShading: true });
  for (let i = 0; i < 0; i++) { const m = new THREE.Mesh(rg, rm); const a = Math.PI * (1.0 + R()), r = 38 + R() * 12; m.position.set(Math.cos(a) * r, -10 + R() * 16, Math.sin(a) * r); m.scale.set(0.8 + R() * 1.6, 0.8 + R() * 2, 0.8 + R() * 1.6); m.rotation.set(R() * 3, R() * 3, R() * 3); m.userData.bob = R() * 6; world.add(m); }
}

// ---------- the ride ----------
const TRACK = [
  [-18, 3, 14], [-8, 3.2, 17], [2, 5, 17], [11, 11, 14], [18, 17, 8], [21, 21, 1], [20, 20.4, -4], [16, 10, -10], [10, 2.8, -14], [3, 2.8, -15],
  [-3, 4, -15.5], [-7.5, 9, -16], [-6, 14.5, -16.5], [-1, 15.6, -17], [3.4, 12, -17.5], [2.2, 6.4, -18], [-3, 3, -18.5], [-10, 2.9, -18.5],
  [-17, 4, -15], [-23, 7.5, -7], [-24.5, 6, 2], [-22.5, 4, 9.5],
].map((p) => new THREE.Vector3(...p));
const ride = new THREE.CatmullRomCurve3(TRACK, true, 'centripetal');
const LOOP_C = new THREE.Vector3(-1.6, 9.2, -16.9);
const UP = new THREE.Vector3(0, 1, 0);
const rideFrames = frameFn(ride, (P) => {
  const d = Math.hypot(P.x - LOOP_C.x, P.y - LOOP_C.y);
  const inLoop = 1 - sstep(7.2, 10.5, d + Math.max(0, Math.abs(P.z - LOOP_C.z) - 2.2) * 3);
  const toC = new THREE.Vector3(LOOP_C.x - P.x, LOOP_C.y - P.y, 0).normalize();
  return UP.clone().lerp(toC, inLoop).normalize();
}, 3000);
const uOf = (i) => { let best = 0, bd = 1e9; for (let k = 0; k <= 2000; k++) { const d = ride.getPointAt(k / 2000).distanceToSquared(TRACK[i]); if (d < bd) { bd = d; best = k / 2000; } } return best; };
export const RIDE_U = { crest: uOf(5), bottom: uOf(9), loopEnd: uOf(17) };

const steel = new THREE.MeshStandardMaterial({ color: '#0b1220', metalness: 0.8, roughness: 0.4 });
const neonMat = new THREE.MeshBasicMaterial({ color: cur.accent.clone().multiplyScalar(1.8) });
const rideTrack = buildTrack(ride, rideFrames, { samples: 900, gauge: 0.62, railR: 0.11, neonR: 0.026, railMat: steel, neonMat, tieEvery: 0.55, tieSize: [0.12, 0.09, 1.45], tieMat: steel, spineR: 0.17, spineDrop: 0.45, spineMat: steel, radial: 8 });
world.add(rideTrack);
// supports (skip the loop)
{
  const sg = new THREE.CylinderGeometry(0.16, 0.22, 1, 6); sg.translate(0, 0.5, 0);
  const ms = []; const len = ride.getLength();
  for (let s = 0; s < len; s += 3.2) {
    const u = s / len; const f = rideFrames(u); if (f.N.y < 0.85 || f.P.y < 3) continue;
    const top = f.P.clone().add(f.N.clone().multiplyScalar(-0.6)); const ground = terrainH(top.x, top.z);
    for (const side of [-1, 1]) { const p = top.clone().add(f.B.clone().multiplyScalar(side * 0.7)); const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, ground, p.z), new THREE.Quaternion(), new THREE.Vector3(1, p.y - ground, 1)); ms.push(m); }
  }
  const inst = new THREE.InstancedMesh(sg, steel, ms.length); ms.forEach((m, i) => inst.setMatrixAt(i, m)); world.add(inst);
}
// trackside samples so trees keep clear of the ride
const trackXZ = []; for (let i = 0; i < 400; i++) { const p = ride.getPointAt(i / 400); if (p.y < 12) trackXZ.push(p); }
const nearTrack = (x, z, r) => trackXZ.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r);

// coaster train (seen from the hero, hidden while you ride)
const train = new THREE.Group();
{
  const body = new THREE.MeshPhysicalMaterial({ color: '#f4f4f8', metalness: 0.4, roughness: 0.25, envMap, envMapIntensity: 1, clearcoat: 1 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4fae').multiplyScalar(2.5) });
  for (let i = 0; i < 4; i++) {
    const car = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 1.25), body); b.position.y = 0.45; car.add(b);
    const l = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 1.27), glow); l.position.y = 0.2; car.add(l);
    car.userData.i = i; train.add(car);
  }
  world.add(train);
}
function placeTrain(u) {
  const len = ride.getLength();
  train.children.forEach((car, i) => {
    const f = rideFrames(u - (i * 1.7) / len);
    car.position.copy(f.P).add(f.N.clone().multiplyScalar(0.2));
    const m = new THREE.Matrix4().makeBasis(f.T, f.N, f.B); car.quaternion.setFromRotationMatrix(m);
  });
}

// ---------- stages (three of them) ----------
export const STAGES = [
  { id: 's1', label: 'Stage 01', pos: new THREE.Vector3(-9, 0, 5) },
  { id: 's2', label: 'Stage 02', pos: new THREE.Vector3(10, 0, -2) },
  { id: 's3', label: 'Stage 03', pos: new THREE.Vector3(-14, 0, -6) },
];
const beamMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: cur.accent }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 c; uniform float uTime; varying vec2 vUv; void main(){ float a=(1.-vUv.y)*0.55*(0.75+0.25*sin(uTime*3.+vUv.y*12.)); gl_FragColor=vec4(c*a,a); }',
});
const ringMat = new THREE.MeshBasicMaterial({ color: cur.accent.clone().multiplyScalar(2.5) });
for (const s of STAGES) {
  s.pos.y = terrainH(s.pos.x, s.pos.z) + 0.1;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.09, 8, 64), ringMat); ring.rotation.x = Math.PI / 2; ring.position.copy(s.pos); world.add(ring);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.5, 40), steel); deck.position.copy(s.pos); world.add(deck);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 3, 60, 24, 1, true), beamMat); beam.position.copy(s.pos).add(new THREE.Vector3(0, 30, 0)); world.add(beam);
  s.ring = ring;
}
const nearStage = (x, z, r) => STAGES.some((s) => (s.pos.x - x) ** 2 + (s.pos.z - z) ** 2 < r * r);

// ---------- jungle: cypress trees + cliff spires ----------
{
  const tg = new THREE.ConeGeometry(1, 1, 7, 3); tg.translate(0, 0.5, 0);
  const tm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, flatShading: true });
  const list = [];
  for (let i = 0; i < 900 && list.length < 210; i++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()) * (ISLAND_R - 3); const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (r > edgeR(a) - 2.5 || nearTrack(x, z, 3.2) || nearStage(x, z, 5)) continue;
    const h = 4 + R() * 11; list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, terrainH(x, z) - 0.3, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R() * 6, 0)), new THREE.Vector3(0.7 + R() * 1.1, h, 0.7 + R() * 1.1)));
  }
  const trees = new THREE.InstancedMesh(tg, tm, list.length); const tc = new THREE.Color(); list.forEach((m, i) => { trees.setMatrixAt(i, m); tc.set('#0a2e33').lerp(new THREE.Color('#1d6a5c'), R() * 0.8); trees.setColorAt(i, tc); }); world.add(trees);
  // spires around the back half, like the flyer's canyon walls
  const sm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const trackAll = []; for (let i = 0; i < 500; i++) trackAll.push(ride.getPointAt(i / 500));
  const clear = (x, z) => trackAll.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > 81);
  let placed = 0;
  for (let i = 0; i < 60 && placed < 9; i++) {
    const a = Math.PI * (1.0 + R() * 1.0) + (R() < 0.3 ? Math.PI * 0.7 * (R() - 0.5) : 0);
    const r = edgeR(a) - 2.5 - R() * 3; if (!clear(Math.cos(a) * r, Math.sin(a) * r)) continue; placed++;
    const h = 12 + R() * 14;
    const g = new THREE.CylinderGeometry(1.4 + R(), 3.6 + R() * 2, h, 12, 24); g.translate(0, h / 2, 0);
    const p = g.attributes.position; const col = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k); const ang = Math.atan2(z, x);
      const n = 1 + (fbm(ang * 2 + i, y * 0.12) - 0.5) * 0.7; p.setXYZ(k, x * n, y, z * n);
      const c = new THREE.Color('#13222c').lerp(new THREE.Color('#1b5a4a'), clamp(fbm(ang * 3, y * 0.3 + i) * 1.6 - 0.35));
      col.set([c.r, c.g, c.b], k * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, sm); m.position.set(Math.cos(a) * r, terrainH(Math.cos(a) * r, Math.sin(a) * r) - 1, Math.sin(a) * r); world.add(m);
    m.userData.top = new THREE.Vector3(m.position.x, m.position.y + h, m.position.z);
    m.userData.spire = true;
  }
}

// ---------- giant glowing flowers ----------
const petalUniform = { uGlow: { value: 0.5 } };
const flowerMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.0 });
flowerMat.onBeforeCompile = (s) => {
  s.uniforms.uGlow = petalUniform.uGlow;
  s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * uGlow * (0.55 + 0.45 * pow(1.0 - abs(normal.z), 2.0));');
};
const PETALS = 7;
const flowers = [];
{
  const spots = [];
  for (let i = 0; i < 400 && spots.length < 26; i++) { const a = R() * Math.PI * 2, r = 6 + Math.sqrt(R()) * 20; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (r > edgeR(a) - 3 || nearTrack(x, z, 4.5) || nearStage(x, z, 4.5)) continue; spots.push({ p: new THREE.Vector3(x, terrainH(x, z) + 0.2, z), s: 1.0 + R() * 1.8 }); }
  world.children.filter((m) => m.userData.spire).forEach((m) => spots.push({ p: m.userData.top.clone().add(new THREE.Vector3(0, -0.5, 0)), s: 1.6 + R() * 1.2 }));
  // the big hero flowers, like the flyer
  spots.push({ p: new THREE.Vector3(25, 0.6, 19), s: 4.2 }, { p: new THREE.Vector3(-26, 0.6, 15), s: 3.4 });
  for (let i = 0; i < 70; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 26; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (r > edgeR(a) - 2 || nearTrack(x, z, 1.6)) continue; spots.push({ p: new THREE.Vector3(x, terrainH(x, z) + 0.1, z), s: 0.35 + R() * 0.45 }); }
  const pg = new THREE.SphereGeometry(1, 28, 18); pg.scale(0.5, 0.11, 1.15); pg.translate(0, 0, 1.0);
  const inst = new THREE.InstancedMesh(pg, flowerMat, spots.length * PETALS);
  const coreG = new THREE.SphereGeometry(0.42, 16, 12);
  const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd6f0').multiplyScalar(1.6) });
  coreG.scale(0.6, 0.6, 0.6);
  const cores = new THREE.InstancedMesh(coreG, coreM, spots.length);
  let k = 0; const m = new THREE.Matrix4();
  spots.forEach((sp, i) => {
    const tilt = 0.45 + R() * 0.35, spin = R() * 6, mix = R();
    for (let j = 0; j < PETALS; j++) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, spin + (j / PETALS) * Math.PI * 2, 0, 'YXZ'));
      m.compose(sp.p, q, new THREE.Vector3(sp.s, sp.s, sp.s)); inst.setMatrixAt(k, m); k++;
    }
    m.compose(sp.p.clone().add(new THREE.Vector3(0, sp.s * 0.15, 0)), new THREE.Quaternion(), new THREE.Vector3(sp.s, sp.s, sp.s)); cores.setMatrixAt(i, m);
    flowers.push({ i, mix });
  });
  inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(spots.length * PETALS * 3), 3);
  inst.userData.spots = spots;
  world.add(inst, cores);
  world.userData.petals = inst;
}
function paintFlowers() {
  const inst = world.userData.petals; const c = new THREE.Color();
  flowers.forEach((f) => { c.copy(cur.petalA).lerp(cur.petalB, f.mix); for (let j = 0; j < PETALS; j++) inst.setColorAt(f.i * PETALS + j, c); });
  inst.instanceColor.needsUpdate = true;
}
paintFlowers();

// ---------- fireflies ----------
const flyMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, c: { value: cur.fly }, c2: { value: cur.accent }, uScale: { value: 1 } },
  vertexShader: `attribute float seed; uniform float uTime, uScale; varying float vA; varying float vS;
    void main(){ vec3 p = position; p.y += sin(uTime*0.4 + seed*20.)*1.2; p.x += sin(uTime*0.3+seed*11.)*0.9; p.z += cos(uTime*0.25+seed*7.)*0.9;
      vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; vA = 0.55+0.45*sin(uTime*2.+seed*30.); vS = seed;
      gl_PointSize = (2.0 + seed*5.0) * uScale * (60.0 / -mv.z); }`,
  fragmentShader: `uniform vec3 c, c2; varying float vA; varying float vS; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d); vec3 col = mix(c, c2, step(0.78, vS)); gl_FragColor = vec4(col*a*vA*1.6, a*vA); }`,
});
{
  const n = 2600; const p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 60; p.set([Math.cos(a) * r, -18 + R() * 55, Math.sin(a) * r], i * 3); s[i] = R(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
  world.add(new THREE.Points(g, flyMat));
}

// ---------- logo ----------
let logo = null;
const logoScene = new THREE.Scene(); const logoHolder = new THREE.Group(); logoScene.add(logoHolder);   // drawn after the post chain: the logo keeps its own colours

// ---------- post ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.42, 0.86);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  bloom.setSize(w / 2, h / 2);
}
addEventListener('resize', resize); resize();

// ---------- camera choreography ----------
// p: 0..1 over the ride section. Chapters map to track positions.
const RIDE_A = 0.15, RIDE_B = 0.8;
export const CHAPTERS = [
  { id: 'intro', n: '00', label: 'Entry', a: 0, b: RIDE_A },
  { id: 'climb', n: '01', label: 'The climb', a: RIDE_A, b: lerp(RIDE_A, RIDE_B, RIDE_U.crest) },
  { id: 'drop', n: '02', label: 'The drop', a: lerp(RIDE_A, RIDE_B, RIDE_U.crest), b: lerp(RIDE_A, RIDE_B, RIDE_U.bottom) },
  { id: 'loop', n: '03', label: 'The loop', a: lerp(RIDE_A, RIDE_B, RIDE_U.bottom), b: lerp(RIDE_A, RIDE_B, RIDE_U.loopEnd) },
  { id: 'night', n: '04', label: 'The night', a: lerp(RIDE_A, RIDE_B, RIDE_U.loopEnd), b: RIDE_B },
  { id: 'park', n: '05', label: 'The park', a: RIDE_B, b: 1.0001 },
];
const state = { p: 0, ps: 0, mx: 0, my: 0, sx: 0, sy: 0, hold: 0 };
export function setProgress(p) { state.p = p; }
addEventListener('pointermove', (e) => { state.mx = (e.clientX / innerWidth) * 2 - 1; state.my = (e.clientY / innerHeight) * 2 - 1; });
addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') state.mx = clamp(state.mx - 0.25, -1, 1); if (e.key === 'ArrowRight') state.mx = clamp(state.mx + 0.25, -1, 1); if (e.key === 'Home') state.mx = 0; });

const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
function heroCam(out, look) {
  const aspect = camera.aspect; const far = aspect < 0.8 ? 1.55 : aspect < 1.2 ? 1.2 : 1;
  out.set(0, 30 * far, 150 * far); look.set(0, 9, 0);
}
function rideCam(u, out, look, up) {
  const f = rideFrames(u); const g = rideFrames(u + 0.02);
  out.copy(f.P).add(f.N.clone().multiplyScalar(1.5));
  look.copy(g.P).add(g.N.clone().multiplyScalar(0.1));
  up.copy(f.N);
}
function parkCam(t, out, look) { const a = 0.5 + t * 0.9 + state.sx * 0.3; out.set(Math.sin(a) * 74, 58, Math.cos(a) * 74); look.set(0, 2, -2); }

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camUp = new THREE.Vector3(0, 1, 0);
function updateCamera(p) {
  const hp = new THREE.Vector3(), hl = new THREE.Vector3(); heroCam(hp, hl);
  const rp = new THREE.Vector3(), rl = new THREE.Vector3(), ru = new THREE.Vector3();
  if (p < 0.075) {
    camPos.copy(hp); camLook.copy(hl); camUp.copy(UP);
  } else if (p < RIDE_A) {
    // swoop from the hero down under the sign and onto the station
    const t = ease(clamp((p - 0.075) / (RIDE_A - 0.075)));
    rideCam(0, rp, rl, ru);
    const mid = new THREE.Vector3(-10, 14, 60);
    const a = hp.clone().lerp(mid, t), b = mid.clone().lerp(rp, t); camPos.copy(a.lerp(b, t));
    camLook.copy(hl.clone().lerp(rl, ease(t))); camUp.copy(UP).lerp(ru, t).normalize();
  } else if (p < RIDE_B) {
    const u = clamp((p - RIDE_A) / (RIDE_B - RIDE_A));
    rideCam(u * 0.999, rp, rl, ru); camPos.copy(rp); camLook.copy(rl); camUp.copy(ru);
  } else {
    const t = clamp((p - RIDE_B) / (1 - RIDE_B));
    rideCam(0.999, rp, rl, ru); const op = new THREE.Vector3(), ol = new THREE.Vector3(); parkCam(t, op, ol);
    const k = ease(clamp(t / 0.55));
    camPos.copy(rp).lerp(op, k); camLook.copy(rl).lerp(ol, k); camUp.copy(ru).lerp(UP, k).normalize();
  }
  // pointer look-around while riding
  const ride = p > RIDE_A && p < RIDE_B;
  camera.position.copy(camPos);
  camera.up.copy(camUp);
  camera.lookAt(camLook);
  if (ride) { camera.rotateY(-state.sx * 0.35); camera.rotateX(-state.sy * 0.18); }
}

// ---------- projected labels for stages ----------
export function stageScreen() {
  return STAGES.map((s) => { const v = s.pos.clone().add(new THREE.Vector3(0, 4, 0)).applyMatrix4(world.matrixWorld).project(camera); return { id: s.id, x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, vis: v.z < 1 }; });
}

// ---------- loop ----------
const clock = new THREE.Clock();
let ready = false;
const listeners = [];
export function onFrame(fn) { listeners.push(fn); }
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05); const t = clock.elapsedTime;
  state.ps += (state.p - state.ps) * (1 - Math.pow(0.0008, dt));
  state.sx += (state.mx - state.sx) * (1 - Math.pow(0.02, dt));
  state.sy += (state.my - state.sy) * (1 - Math.pow(0.02, dt));
  const p = SHOT ? state.p : state.ps;
  // palette easing
  const k = 1 - Math.pow(0.08, dt);
  for (const key in cur) cur[key].lerp(target[key], k);
  scene.fog.color.copy(cur.fog).lerp(cur.hor, 0.18 * sstep(0.06, 0.16, p) * (1 - sstep(RIDE_B, 0.9, p)));
  scene.fog.density = lerp(0.0048, 0.011, sstep(0.06, 0.16, p) * (1 - sstep(RIDE_B, 0.9, p))); hemi.color.copy(cur.hor); rim.color.copy(cur.accent); moon.material.color.copy(cur.moon);
  neonMat.color.copy(cur.accent).multiplyScalar(1.8); ringMat.color.copy(cur.accent).multiplyScalar(2.5);
  if (Math.random() < 0.25) paintFlowers();
  skyMat.uniforms.uTime.value = t; flyMat.uniforms.uTime.value = t; beamMat.uniforms.uTime.value = t;
  flyMat.uniforms.uScale.value = renderer.getPixelRatio();

  // hero: pointer turns the island
  const heroK = 1 - sstep(0.03, 0.1, p);
  world.rotation.y = state.sx * 0.32 * heroK + (SHOT ? 0 : Math.sin(t * 0.12) * 0.04 * heroK);
  world.rotation.x = state.sy * 0.05 * heroK;
  world.children.forEach((m) => { if (m.userData.bob !== undefined) m.position.y += Math.sin(t * 0.6 + m.userData.bob) * 0.004; });
  placeTrain((t * 0.045) % 1);
  train.visible = p < RIDE_A * 0.9 || p > RIDE_B + 0.04;
  STAGES.forEach((s, i) => { s.ring.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.06); });

  if (logo) {
    logo.userData.update(t);
    const aspect = camera.aspect; const far = aspect < 0.8 ? 1.55 : aspect < 1.2 ? 1.2 : 1;
    const hp = new THREE.Vector3(), hl = new THREE.Vector3(); heroCam(hp, hl);
    logo.position.set(0, (aspect < 1 ? 27 : 26.5) * far + Math.sin(t * 0.8) * 0.35, 46 * far);
    const dist = hp.distanceTo(logo.position);
    const visW = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist * aspect;
    logo.scale.setScalar((visW * (aspect < 1 ? 0.8 : 0.34)) / logo.userData.size.x);
    logo.rotation.y = state.sx * 0.38 * heroK + Math.sin(t * 0.5) * 0.05;
    logo.rotation.x = state.sy * 0.14 * heroK;
    logo.visible = p < 0.2 && !Q.has('nologo');
    logo.userData.sync();
  }
  updateCamera(p);
  if (CAM) { camera.position.set(CAM[0], CAM[1], CAM[2]); camera.up.set(0, 1, 0); camera.lookAt(CAM[3], CAM[4], CAM[5]); }
  if (SHOT === 'logo') {
    world.visible = false; sky.visible = false; moon.visible = false; scene.fog.density = 0;
    logo.position.set(0, 0, 0); logo.scale.setScalar(1); logo.rotation.set(state.sy * 0.2, state.sx * 0.4, 0);
    camera.fov = 30; camera.updateProjectionMatrix(); camera.position.set(0, 0, 13.5); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0);
    renderer.setClearColor(0x000000, 0); renderer.render(logoScene, camera);
    listeners.forEach((fn) => fn(p, t)); requestAnimationFrame(frame); return;
  }
  const fovT = SHOT === 'flyer' ? 38 : lerp(38, camera.aspect < 1 ? 70 : 58, sstep(0.09, RIDE_A, p) * (1 - sstep(RIDE_B, RIDE_B + 0.05, p)));
  if (Math.abs(camera.fov - fovT) > 0.01) { camera.fov = fovT; camera.updateProjectionMatrix(); }
  listeners.forEach((fn) => fn(p, t));
  composer.render();
  if (logo && logo.visible) { renderer.autoClear = false; renderer.render(logoScene, camera); renderer.autoClear = true; }
  requestAnimationFrame(frame);
}

export async function start(onProgress) {
  onProgress(0.25);
  logo = await buildLogoImage(new URL('../../', import.meta.url).href, { shade: 0.62 });
  logoHolder.add(logo); scene.add(logo.userData.glow);
  onProgress(0.7);
  renderer.compile(scene, camera);
  onProgress(1);
  ready = true;
  requestAnimationFrame(frame);
}
export { state, renderer, camera, scene };
