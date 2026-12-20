// THRILL CITY v2 — Six Flags Magic Mountain at night, ridden from the lift of Viper.
// One engine, two looks: window.TC.mode = 'island' (v2, the park as a floating diorama) or 'valley' (v3, full scale in the hills).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildLogo } from '../../js/logo.js';
import { buildTrack } from '../../js/track.js';
import { LAYOUTS, rmfFrames } from './rides.js';
import { makeSky, makeRidges, FilmShader } from './look.js';
import { PARK, RIDES, RIDDEN, TOWERS, STAGE_SPOTS, PATHS, CHAINS, EDGE } from './parkmap.js';

const CFG = Object.assign({ mode: 'island', night: 'gold', logo: 'neon' }, window.TC || {});
const VALLEY = CFG.mode === 'valley';
const Q = new URLSearchParams(location.search);
const SHOT = Q.get('shot');
const CAM = Q.get('cam') ? Q.get('cam').split(',').map(Number) : null;
const ROOT = new URL('../../', import.meta.url).href;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(31);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); }
function fbm(x, y) { let s = 0, a = 0.5; for (let i = 0; i < 5; i++) { s += a * noise(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return s; }

// ---------- nights ----------
export const PALETTES = {
  gold: { name: 'Gold Rush', top: '#040209', mid: '#1a0818', hor: '#b8461a', glow: '#ff9a3c', cloud: '#4a1a26', fog: '#1a0a12', accent: '#ffc861', neon: '#ff5f9e', lamp: '#ffcf86', ground: '#140b0c', ground2: '#3b2414', lit: '#ff9b4a', eclipse: 1 },
  jungle: { name: 'Neon Jungle', top: '#01040f', mid: '#05183a', hor: '#0e7f96', glow: '#3fe6f2', cloud: '#0c2a4a', fog: '#04121e', accent: '#ff3d9e', neon: '#ff3fd0', lamp: '#a8f6ff', ground: '#05141a', ground2: '#0f3a36', lit: '#2fd6e6', eclipse: 1 },
  uv: { name: 'Ultraviolet', top: '#06010e', mid: '#2e0860', hor: '#cf47ff', glow: '#ff7af0', cloud: '#3a1060', fog: '#180630', accent: '#ff2bd6', neon: '#5d8bff', lamp: '#ffb6f6', ground: '#0d0619', ground2: '#2a1048', lit: '#cf47ff', eclipse: 1 },
  moon: { name: 'Moonrise', top: '#01030b', mid: '#122148', hor: '#8fb4ff', glow: '#dfe9ff', cloud: '#1e2e55', fog: '#0c1530', accent: '#cfe0ff', neon: '#9fc0ff', lamp: '#ffffff', ground: '#0a0f1c', ground2: '#1b2a46', lit: '#8fb4ff', eclipse: 0 },
};
const cur = {}; const target = {};
for (const k of Object.keys(PALETTES.gold)) if (k !== 'name') {
  if (typeof PALETTES.gold[k] === 'number') { cur[k] = PALETTES[CFG.night][k]; target[k] = cur[k]; }
  else { cur[k] = new THREE.Color(PALETTES[CFG.night][k]); target[k] = new THREE.Color(PALETTES[CFG.night][k]); }
}
export function setPalette(key) { const p = PALETTES[key]; if (!p) return; for (const k in target) { if (typeof p[k] === 'number') target[k] = p[k]; else target[k].set(p[k]); } document.documentElement.dataset.night = key; }

// ---------- renderer ----------
const canvas = document.getElementById('gl');
const isPhone = matchMedia('(max-width: 760px)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!SHOT, alpha: SHOT === 'logo' });
renderer.setPixelRatio(Math.min(devicePixelRatio, SHOT ? 2 : isPhone ? 1.5 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(cur.fog.clone(), VALLEY ? 0.0022 : 0.0009);
const camera = new THREE.PerspectiveCamera(36, 1, 0.3, 2600);

// reflections: a warm room with gold, magenta and cyan panels, so chrome picks up the night
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new RoomEnvironment();
const panel = (c, p, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s[0], s[1]), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); envScene.add(m); };
panel(new THREE.Color(0xffa64a).multiplyScalar(7), [0, 1, -8], [16, 4]);
panel(new THREE.Color(0xff3f9a).multiplyScalar(5), [8, 3, 2], [6, 8]);
panel(new THREE.Color(0x3fd8ff).multiplyScalar(3), [-8, 6, 3], [8, 5]);
panel(new THREE.Color(0xfff0d8).multiplyScalar(5), [0, 9, 2], [10, 2]);
const envMap = pmrem.fromScene(envScene, 0.03).texture;

// ---------- sky, far hills ----------
const sky = makeSky(cur); scene.add(sky.mesh);
sky.uniforms.sunDir.value.set(0.2, 0.085, 1).normalize(); // low in the south, behind the hills, seen from the gate
const ridges = makeRidges(cur, fbm); scene.add(ridges.group); ridges.group.visible = VALLEY;
if (!VALLEY) { sky.uniforms.stars.value = 1.4; }

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(cur.hor, 0x07040a, 0.32); scene.add(hemi);
const sunLight = new THREE.DirectionalLight(cur.lit, 2.2); sunLight.position.set(60, 40, 320); scene.add(sunLight);
const fill = new THREE.DirectionalLight(0x8aa0ff, 0.35); fill.position.set(-120, 160, -200); scene.add(fill);
const rim = new THREE.DirectionalLight(cur.neon, 0.6); rim.position.set(200, 30, 80); scene.add(rim);

const world = new THREE.Group(); scene.add(world);

// ---------- terrain: the hills of the park (see parkmap.js) ----------
const S = PARK.scale; // grid unit -> world unit
const toW = (gx, gz) => new THREE.Vector2((gx - PARK.center[0]) * S, (gz - PARK.center[1]) * S);
// smooth hills only (rides follow this), plus a little noise for the ground itself
function Hs(x, z) { let h = 0; for (const k of PARK.hills) { const c = toW(k[0], k[1]); const d2 = ((x - c.x) ** 2 + (z - c.y) ** 2) / (k[2] * S) ** 2; h += k[3] * Math.exp(-d2); } return h; }
PARK.radius = Math.max(...EDGE) * S + 14;
function H(x, z) {
  let h = Hs(x, z);
  h += (fbm(x * 0.03 + 5, z * 0.03 + 2) - 0.5) * 2.2;
  if (VALLEY) { const r = Math.hypot(x, z); h += sstep(PARK.radius * 0.95, PARK.radius * 3.2, r) * (fbm(x * 0.006 + 1, z * 0.006 + 4) * 140 + 10); }
  return h;
}
const ISLAND_R = PARK.radius;
// the island is the real park outline (OSM), padded with a ring of land for the lots and the hills
const edgeR = (a) => { const k = (((a / (Math.PI * 2)) % 1 + 1) % 1) * EDGE.length; const i = Math.floor(k), f = k - i; const e = lerp(EDGE[i % EDGE.length], EDGE[(i + 1) % EDGE.length], f); return e * S + 12 + (fbm(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9) - 0.5) * 10; };
{
  const ext = VALLEY ? 1600 : ISLAND_R * 2.7; const segs = VALLEY ? 340 : 300;
  const g = new THREE.PlaneGeometry(ext, ext, segs, segs); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position; const col = new Float32Array(pos.count * 3);
  const RMAX = ext / 2;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), z = pos.getZ(i); let y;
    if (VALLEY) { y = H(x, z); }
    else {
      const r = Math.hypot(x, z), a = Math.atan2(z, x); const re = edgeR(a);
      if (r <= re) y = H(x, z);
      else {
        const t = clamp((r - re) / (RMAX - re)); const shrink = 1 - Math.pow(t, 0.8) * 0.93; const jag = (fbm(a * 3 + 1, t * 6) - 0.5) * 10 * t;
        const rr = re * shrink + jag; x = Math.cos(a) * rr; z = Math.sin(a) * rr;
        y = -Math.pow(t, 0.75) * 44 - (fbm(a * 5, t * 3) - 0.5) * 10 * t + H(x, z) * (1 - t);
      }
    }
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  const nrm = g.attributes.normal; const c = new THREE.Color(); const sunD = new THREE.Vector3(0.2, 0.3, 1).normalize();
  const ground = new THREE.Color(), ground2 = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = new THREE.Vector3(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
    const slope = 1 - n.y; const facing = Math.max(0, n.dot(sunD));
    // chaparral: dark scrub, dry gold on slopes that face the light, strata on the island's cliffs
    const scrub = fbm(x * 0.08, z * 0.08);
    c.setRGB(0.04, 0.036, 0.03).lerp(new THREE.Color(0.15, 0.11, 0.065), scrub * 0.7 + facing * 0.5);
    const r0 = Math.hypot(x, z); if (VALLEY && r0 > PARK.radius) c.lerp(new THREE.Color(0.05, 0.05, 0.045), sstep(PARK.radius, PARK.radius * 1.6, r0) * 0.6);
    if (!VALLEY && y < -2) { const strata = 0.5 + 0.5 * Math.sin(y * 0.9 + fbm(x * 0.05, y * 0.1) * 5); c.setRGB(0.09, 0.055, 0.05).lerp(new THREE.Color(0.26, 0.14, 0.09), strata * 0.6 + facing * 0.3); }
    if (slope > 0.45) c.multiplyScalar(0.8);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const terrain = new THREE.Mesh(g, mat); world.add(terrain);
}

// ---------- paths (lit walkways) ----------
const lampPts = []; const lampSeed = []; let shopGlow = null;
{
  const pathMat = new THREE.MeshStandardMaterial({ color: '#4a3a34', roughness: 0.6, emissive: '#3a2416', emissiveIntensity: 0.6 });
  const pathMatRef = pathMat;
  for (const path of PATHS) {
    if (path.length < 2) continue;
    const pts = path.map(([gx, gz]) => { const w = toW(gx, gz); return new THREE.Vector3(w.x, 0, w.y); });
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const n = Math.ceil(curve.getLength() / 1.2); const verts = []; const idx = [];
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n); const t = curve.getTangentAt(i / n); const side = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(1.1);
      for (const s of [-1, 1]) { const q = p.clone().addScaledVector(side, s); verts.push(q.x, H(q.x, q.z) + 0.12, q.z); }
      if (i < n) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      if (i % 3 === 0) for (const s of [-1, 1]) { const q = p.clone().addScaledVector(side, s * 1.5); lampPts.push(q.x, H(q.x, q.z) + 0.9, q.z); lampSeed.push(R()); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setIndex(idx); g.computeVertexNormals();
    world.add(new THREE.Mesh(g, pathMatRef));
  }
}

// ---------- rides ----------
const steelCache = {}; const neonMats = [];
// painted steel reads darker at night: the paint colour is kept, the neon strip carries the glow
const matFor = (hex, rough = 0.35, dim = 0.55) => steelCache[hex + rough + dim] || (steelCache[hex + rough + dim] = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).multiplyScalar(dim), metalness: 0.75, roughness: rough, envMap, envMapIntensity: 0.7 }));
const bulbPts = []; const bulbSeed = [];
const rides = {};
const UPV = new THREE.Vector3(0, 1, 0);
const trackCurves = [];
function addTrack(pts, closed, def, opt = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, closed, 'centripetal', 0.5); trackCurves.push(curve);
  const frames = rmfFrames(curve, opt.ridden ? 3200 : 1200);
  const len = curve.getLength(); const s = def.s ?? 1;
  const trackHex = opt.track || def.track;
  const neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(trackHex).multiplyScalar(2.2) }); neon.userData.base = new THREE.Color(trackHex); neonMats.push(neon);
  const rail = matFor(trackHex, 0.3, opt.ridden ? 0.32 : 0.55);
  const g = buildTrack(curve, frames, {
    samples: Math.min(opt.ridden ? 1500 : 640, Math.ceil(len * 2.4)), gauge: 0.5 * s, railR: 0.085 * s, neonR: 0.026 * s,
    railMat: rail, neonMat: neon, tieEvery: 0.62 * s, tieSize: [0.1 * s, 0.08 * s, 1.15 * s], tieMat: def.wood ? matFor('#d9d0c2', 0.8) : rail,
    spineR: def.wood ? 0 : 0.14 * s, spineDrop: 0.36 * s, spineMat: rail, radial: opt.ridden ? 8 : 6,
  });
  world.add(g);
  // supports: steel columns, or a lattice of bents for the wooden structures
  const ms = []; const braces = []; const step = def.wood ? 1.3 : 3.0;
  for (let d = 0; d < len; d += step) {
    const u = d / len; const f = frames(u); if (f.N.y < 0.55) continue;
    const top = f.P.clone().addScaledVector(f.N, -0.45 * s); const gnd = H(top.x, top.z) - 0.3; const hgt = top.y - gnd; if (hgt < 0.7) continue;
    if (def.wood) {
      for (const side of [-1, 1]) { const p = top.clone().addScaledVector(f.B, side * 0.95 * s); ms.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, gnd, p.z), new THREE.Quaternion(), new THREE.Vector3(0.11, hgt, 0.11))); }
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), f.B.clone().setY(0).normalize());
      for (let y = 1.8; y < hgt; y += 2.0) braces.push(new THREE.Matrix4().compose(new THREE.Vector3(top.x, gnd + y, top.z), q, new THREE.Vector3(2.0 * s, 0.08, 0.08)));
    } else ms.push(new THREE.Matrix4().compose(new THREE.Vector3(top.x, gnd, top.z), new THREE.Quaternion(), new THREE.Vector3(s, hgt, s)));
    for (const side of [-1, 1]) { const p = f.P.clone().addScaledVector(f.B, side * 0.8 * s).addScaledVector(f.N, 0.12); bulbPts.push(p.x, p.y, p.z); bulbSeed.push(u); }
  }
  const supMat = def.wood ? new THREE.MeshStandardMaterial({ color: def.support, roughness: 0.85 }) : matFor(def.support || '#2a2a30', 0.5);
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  const col = new THREE.CylinderGeometry(0.13, 0.2, 1, 6); col.translate(0, 0.5, 0);
  if (ms.length) { const inst = new THREE.InstancedMesh(def.wood ? box : col, supMat, ms.length); ms.forEach((m, i) => inst.setMatrixAt(i, m)); world.add(inst); }
  if (braces.length) { const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), supMat, braces.length); braces.forEach((m, i) => inst.setMatrixAt(i, m)); world.add(inst); }
  return { curve, frames, len };
}
// a real footprint: heights from the ride's profile (lift, drop, falling hills), loops spliced in where the ride has them
function placeChainRide(def) {
  const chains = CHAINS[def.chain] || [];
  chains.forEach((ch, ci) => {
    let flat = ch.pts.map(([gx, gz]) => toW(gx, gz));
    if (ch.closed && flat[0].distanceTo(flat[flat.length - 1]) < 1.5) flat = flat.slice(0, -1);
    const n = flat.length; const acc = [0]; for (let i = 1; i < n; i++) acc.push(acc[i - 1] + flat[i].distanceTo(flat[i - 1])); const L = acc[n - 1] || 1;
    const prof = (u) => {
      const M = def.max * (ci > 0 && def.chain !== 'colossus' ? 0.7 : 1);
      if (!def.lift) return 1.4 + (M - 1.4) * 0.5 * (1 - Math.cos(u * Math.PI * 4)) * 0.5;
      const [a0, a1] = def.lift; const a2 = a1 + 0.07;
      if (u < a0) return 1.4;
      if (u < a1) { const t = (u - a0) / (a1 - a0); return 1.4 + (M - 1.4) * Math.pow(t, 0.9); }
      if (u < a2) { const t = (u - a1) / (a2 - a1); return 1.4 + (M - 1.4) * (0.5 + 0.5 * Math.cos(Math.PI * t)); }
      const t = (u - a2) / (1 - a2); return 1.4 + M * 0.6 * Math.exp(-2.4 * t) * (0.5 - 0.5 * Math.cos(Math.PI * 2 * 3.5 * t)) + (ch.closed ? 0 : 0);
    };
    let pts = flat.map((v, i) => { let y = prof(acc[i] / L); if (!ch.closed) y = 1.4 + (y - 1.4) * Math.min(1, Math.min(acc[i], L - acc[i]) / 6); return new THREE.Vector3(v.x, Hs(v.x, v.y) + 0.6 + y, v.y); });
    // loops
    for (const [f, r] of (def.loops || [])) {
      if (ci > 0) break;
      const i = Math.max(2, Math.min(pts.length - 3, Math.round(f * (pts.length - 1))));
      const p = pts[i]; const dir = pts[i + 1].clone().sub(pts[i - 1]).setY(0).normalize(); const side = new THREE.Vector3(-dir.z, 0, dir.x);
      const loop = []; const m = 36; const shift = r * 0.32;
      for (let k = 1; k < m; k++) { const t = (k / m) * Math.PI * 2; const e = k / m; loop.push(p.clone().addScaledVector(dir, r * Math.sin(t) * 0.9).add(new THREE.Vector3(0, r * (1 - Math.cos(t)), 0)).addScaledVector(side, shift * e)); }
      // blend the next points from the shifted exit back onto the footprint
      for (let k = 1; k <= 8 && i + k < pts.length; k++) pts[i + k].addScaledVector(side, shift * (1 - k / 8));
      pts = [...pts.slice(0, i + 1), ...loop, ...pts.slice(i + 1)];
    }
    pts.forEach((p) => { const g = H(p.x, p.z) + 0.6; if (p.y < g) p.y = g; });
    addTrack(pts, ch.closed, def, { track: ci > 0 && def.track2 ? def.track2 : def.track });
  });
}
RIDES.forEach(placeChainRide);
// the ridden coaster: Viper's full looping layout on its real site
let VIPER;
{
  const def = RIDDEN; const t = LAYOUTS[def.layout]();
  const c = toW(def.x, def.z); const base = H(c.x, c.y) + 0.4; const cos = Math.cos(def.yaw), sin = Math.sin(def.yaw);
  const pts = t.pts.map((p) => new THREE.Vector3(c.x + p.x * cos + p.z * sin, base + p.y, c.y - p.x * sin + p.z * cos));
  pts.forEach((p) => { const g = H(p.x, p.z) + 0.5; if (p.y < g) p.y = g; });
  const r = addTrack(pts, true, def, { ridden: true });
  VIPER = { ...r, marks: t.marks, count: t.pts.length };
}
const uMark = (k) => VIPER.marks[k] / VIPER.count;
export const RIDE_U = { crest: uMark('crest'), bottom: uMark('bottom'), loopEnd: uMark('loops') + 0.01 };

// ---------- towers and landmarks ----------
const towerLights = [];
for (const tw of TOWERS) {
  const c = toW(tw.x, tw.z); const g0 = H(c.x, c.y);
  const grp = new THREE.Group(); grp.position.set(c.x, g0, c.y); world.add(grp);
  if (tw.kind === 'sky') {
    // Sky Tower: a slim column with a flying-saucer observation deck
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.5, tw.h, 6), matFor(tw.color || '#e8e2d8', 0.5)); col.position.y = tw.h / 2; grp.add(col);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 3.2, 2.2, 32), matFor(tw.color || '#e8e2d8', 0.35)); deck.position.y = tw.h * 0.86; grp.add(deck);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.6, 1.6, 32), matFor('#f4efe6', 0.4)); cap.position.y = tw.h * 0.86 + 1.9; grp.add(cap);
    const deck2 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 1.6, 6), matFor(tw.color || '#e8e2d8', 0.35)); deck2.position.y = tw.h * 0.7; grp.add(deck2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.16, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(cur.accent).multiplyScalar(2.6) })); ring.rotation.x = Math.PI / 2; ring.position.y = tw.h * 0.86; grp.add(ring); towerLights.push(ring);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, tw.h * 0.12, 8), matFor('#d8d0c4')); spire.position.y = tw.h * 0.86 + 2.7 + tw.h * 0.06; grp.add(spire);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b3b').multiplyScalar(3) })); tip.position.y = spire.position.y + tw.h * 0.06; grp.add(tip); tip.userData.blink = true; towerLights.push(tip);
  } else if (tw.kind === 'drop') {
    // Superman / Lex Luthor tower: a tall truss with the L-shaped track and a drop tower on its side
    const truss = new THREE.Group(); const legs = 4; const w = 2.4;
    for (let i = 0; i < legs; i++) { const a = (i / legs) * Math.PI * 2 + Math.PI / 4; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, tw.h, 6), matFor('#cfd4dc', 0.4)); leg.position.set(Math.cos(a) * w, tw.h / 2, Math.sin(a) * w); truss.add(leg); }
    const xg = new THREE.BoxGeometry(w * 2.8, 0.1, 0.1); const xm = matFor('#aab2bf', 0.5);
    const xi = new THREE.InstancedMesh(xg, xm, Math.floor(tw.h / 2.4) * 4); let k = 0; const m4 = new THREE.Matrix4();
    for (let y = 1.5; y < tw.h - 1 && k < xi.count - 3; y += 2.4) for (let s = 0; s < 4; s++) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (s * Math.PI) / 2, (s % 2 ? 1 : -1) * 0.7)); const off = new THREE.Vector3(Math.sin((s * Math.PI) / 2) * w, y, Math.cos((s * Math.PI) / 2) * w); m4.compose(off, q, new THREE.Vector3(1, 1, 1)); xi.setMatrixAt(k++, m4); }
    xi.count = k; truss.add(xi); grp.add(truss);
    // the launch track running out along the ground and up the tower face (the "L")
    const neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(tw.neon || '#ff3b4f').multiplyScalar(2.4) }); neon.userData.base = new THREE.Color(tw.neon || '#ff3b4f'); neonMats.push(neon);
    const L = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.8, 40), new THREE.Vector3(0, 0.8, 14), new THREE.Vector3(0, 2.5, 5), new THREE.Vector3(0, 9, w + 0.6), new THREE.Vector3(0, tw.h * 0.92, w + 0.6)]);
    for (const sx of [-0.5, 0.5]) { const pts = L.getPoints(60).map((p) => p.clone().setX(sx)); const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.09, 6), neon); grp.add(tube); }
    grp.rotation.y = tw.yaw || 0;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b3b').multiplyScalar(3) })); tip.position.y = tw.h + 0.5; grp.add(tip); tip.userData.blink = true; towerLights.push(tip);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(w * 1.5, 0.12, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(cur.accent).multiplyScalar(2.4) })); crown.rotation.x = Math.PI / 2; crown.rotation.z = Math.PI / 4; crown.position.y = tw.h; grp.add(crown); towerLights.push(crown);
  } else if (tw.kind === 'gate') {
    // main gate arch over the entrance plaza
    const m = matFor('#f3e6cc', 0.4);
    for (const sx of [-5, 5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 7, 1.2), m); p.position.set(sx, 3.5, 0); grp.add(p); }
    const arc = new THREE.Mesh(new THREE.TorusGeometry(5, 0.35, 8, 40, Math.PI), m); arc.position.y = 7; grp.add(arc);
    const neonArc = new THREE.Mesh(new THREE.TorusGeometry(5.45, 0.1, 6, 60, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(cur.accent).multiplyScalar(2.6) })); neonArc.position.y = 7; grp.add(neonArc); towerLights.push(neonArc);
    grp.rotation.y = tw.yaw || 0; grp.scale.setScalar(0.55);
  } else if (tw.kind === 'carousel') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.6, 32), matFor('#e7d7b8', 0.5)); base.position.y = 0.3; grp.add(base);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.2, 24), matFor('#c9a86a', 0.4)); roof.position.y = 3.6; grp.add(roof);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; bulbPts.push(c.x + Math.cos(a) * 3.8, g0 + 2.5, c.y + Math.sin(a) * 3.8); bulbSeed.push(i / 24); }
  }
}

// ---------- shops and buildings along the real walkways, with lit fronts ----------
{
  const body = []; const fronts = [];
  for (const path of PATHS) for (let i = 0; i < path.length - 1; i++) {
    const a = toW(...path[i]), b = toW(...path[i + 1]); const L = a.distanceTo(b); const d = b.clone().sub(a).normalize(); const nrm = new THREE.Vector2(-d.y, d.x);
    for (let k = 0; k < L; k += 7 + R() * 6) {
      if (R() < 0.45) continue; const side = R() < 0.5 ? -1 : 1; const w = 2.4 + R() * 3.2, dp = 2 + R() * 2.4, h = 1.6 + R() * 2.6;
      const cx = a.x + d.x * k + nrm.x * side * (2.2 + dp / 2), cz = a.y + d.y * k + nrm.y * side * (2.2 + dp / 2);
      if (trackCurves.some((cv) => { for (let j = 0; j < 40; j++) { const q = cv.getPointAt(j / 40); if ((q.x - cx) ** 2 + (q.z - cz) ** 2 < 16) return true; } return false; })) continue;
      const y = H(cx, cz) - 0.2; const yaw = Math.atan2(d.x, d.y);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
      body.push(new THREE.Matrix4().compose(new THREE.Vector3(cx, y, cz), q, new THREE.Vector3(dp, h, w)));
      const fx = cx - nrm.x * side * (dp / 2 + 0.05), fz = cz - nrm.y * side * (dp / 2 + 0.05);
      fronts.push(new THREE.Matrix4().compose(new THREE.Vector3(fx, y + 0.5, fz), q, new THREE.Vector3(0.1, 0.9, w * 0.86)));
    }
  }
  const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0);
  const bm = new THREE.MeshStandardMaterial({ color: '#2a201c', roughness: 0.8, envMap, envMapIntensity: 0.3 });
  const bi = new THREE.InstancedMesh(bg, bm, body.length); body.forEach((m, i) => bi.setMatrixAt(i, m)); world.add(bi);
  const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb866').multiplyScalar(1.6) }); shopGlow = fm;
  const fi = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), fm, fronts.length); fronts.forEach((m, i) => fi.setMatrixAt(i, m)); world.add(fi);
}
// ---------- vegetation: palms along the walks and the gate, oak and scrub on the hills ----------
{
  const trunkG = new THREE.CylinderGeometry(0.12, 0.2, 1, 5); trunkG.translate(0, 0.5, 0);
  const frondG = new THREE.ConeGeometry(0.28, 3.2, 3); frondG.translate(0, 1.6, 0); frondG.rotateX(Math.PI / 2 + 0.45);
  const trunkM = new THREE.MeshStandardMaterial({ color: '#2a1c14', roughness: 0.9 });
  const frondM = new THREE.MeshStandardMaterial({ color: '#12261a', roughness: 0.8 });
  const palms = []; const fronds = [];
  for (const path of PATHS) for (let i = 0; i < path.length - 1; i++) {
    const a = toW(...path[i]), b = toW(...path[i + 1]); const n = Math.floor(a.distanceTo(b) / 9);
    for (let k = 0; k < n; k++) {
      if (R() < 0.4) continue; const t = k / n; const side = R() < 0.5 ? -1 : 1; const d = b.clone().sub(a).normalize(); const nrm = new THREE.Vector2(-d.y, d.x).multiplyScalar(side * (2.6 + R()));
      const x = lerp(a.x, b.x, t) + nrm.x, z = lerp(a.y, b.y, t) + nrm.y; const h = 6 + R() * 5; const y = H(x, z);
      palms.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.12)), new THREE.Vector3(1, h, 1)));
      for (let f = 0; f < 8; f++) fronds.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y + h, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (f / 8) * Math.PI * 2 + R(), 0)), new THREE.Vector3(1, 1, 0.9 + R() * 0.3)));
    }
  }
  const pi = new THREE.InstancedMesh(trunkG, trunkM, palms.length); palms.forEach((m, i) => pi.setMatrixAt(i, m)); world.add(pi);
  const fi = new THREE.InstancedMesh(frondG, frondM, fronds.length); fronds.forEach((m, i) => fi.setMatrixAt(i, m)); world.add(fi);
  // oaks and scrub: soft blobs, denser on the slopes
  const blobG = new THREE.IcosahedronGeometry(1, 1); const blobM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true });
  const list = []; const lim = VALLEY ? PARK.radius * 2.2 : ISLAND_R - 4; const want = VALLEY ? 9000 : 4200;
  const trackNear = []; trackCurves.forEach((cv) => { for (let i = 0; i < 160; i++) trackNear.push(cv.getPointAt(i / 160)); });
  for (let i = 0; i < want * 4 && list.length < want; i++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()) * lim; const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!VALLEY && r > edgeR(a) - 3) continue;
    if (VALLEY && z < -PARK.radius * 0.75 && Math.abs(x) < 40 + (-z - PARK.radius * 0.75) * 0.6) continue; // keep the view from the gate clear
    if (fbm(x * 0.025 + 7, z * 0.025 + 3) < 0.36 + (r < PARK.radius * 0.7 ? 0.08 : -0.06)) continue; // clumps, like oak groves and chaparral
    if (trackNear.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 9)) continue;
    const y = H(x, z); const h = 0.5 + R() * 1.1;
    list.push([new THREE.Matrix4().compose(new THREE.Vector3(x, y + h * 0.25, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 0.4, R() * 6, R() * 0.4)), new THREE.Vector3(h * (0.9 + R() * 0.6), h * (0.7 + R() * 0.5), h * (0.9 + R() * 0.6))), R()]);
  }
  const bi = new THREE.InstancedMesh(blobG, blobM, list.length); const bc = new THREE.Color();
  list.forEach(([m, k], i) => { bi.setMatrixAt(i, m); bc.setRGB(0.025, 0.045, 0.03).lerp(new THREE.Color(0.07, 0.08, 0.04), k); bi.setColorAt(i, bc); }); world.add(bi);
}

// ---------- stages: three of them, with sweeping searchlights ----------
export const STAGES = STAGE_SPOTS.map((s, i) => { const w = toW(s.x, s.z); return { id: 's' + (i + 1), label: s.label, pos: new THREE.Vector3(w.x, H(w.x, w.y) + 0.2, w.y) }; });
const beamMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: cur.accent }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 c; uniform float uTime; varying vec2 vUv; void main(){ float a=pow(1.-vUv.y,1.6)*0.34*(0.8+0.2*sin(uTime*3.+vUv.y*12.)); float edge = 1. - abs(vUv.x*2.-1.)*0.; gl_FragColor=vec4(c*a,a); }',
});
const beams = [];
const stageGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(cur.accent).multiplyScalar(2.5) });
for (const s of STAGES) {
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, 0.7, 40), matFor('#18141a', 0.4)); deck.position.copy(s.pos); world.add(deck);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.1, 8, 64), stageGlow); ring.rotation.x = Math.PI / 2; ring.position.copy(s.pos).add(new THREE.Vector3(0, 0.36, 0)); world.add(ring); s.ring = ring;
  for (let k = 0; k < 4; k++) {
    const g = new THREE.CylinderGeometry(0.25, 3.2, 90, 20, 1, true); g.translate(0, 45, 0);
    const b = new THREE.Mesh(g, beamMat); b.position.copy(s.pos); b.userData.k = k + s.pos.x * 0.1; world.add(b); beams.push(b);
  }
}

// ---------- bulbs, lamps, fireflies of the park (one additive points cloud) ----------
const glowMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, c: { value: cur.lamp }, c2: { value: cur.neon }, uScale: { value: 1 } },
  vertexShader: `attribute float seed; uniform float uTime, uScale; varying float vA; varying float vS;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
      vA = 0.55 + 0.45 * sin(uTime * 3. - seed * 60.); vS = seed;
      gl_PointSize = clamp((2.0 + fract(seed*37.)*2.0) * uScale * (110.0 / -mv.z), 1.2, 26.0); }`,
  fragmentShader: `uniform vec3 c, c2; varying float vA; varying float vS; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d); a = a*a; vec3 col = mix(c, c2, step(0.82, fract(vS*13.))); gl_FragColor = vec4(col*a*vA*1.8, a*vA); }`,
});
{
  const all = [...bulbPts, ...lampPts]; const seeds = [...bulbSeed, ...lampSeed];
  // embers drifting over the park
  for (let i = 0; i < 1600; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * PARK.radius * 1.1; all.push(Math.cos(a) * r, 2 + R() * 60, Math.sin(a) * r); seeds.push(R()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 1));
  world.add(new THREE.Points(g, glowMat));
}

// ---------- the train on Viper (seen from outside) ----------
const train = new THREE.Group();
{
  const body = new THREE.MeshPhysicalMaterial({ color: '#f6f2ea', metalness: 0.5, roughness: 0.2, envMap, envMapIntensity: 1.2, clearcoat: 1 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5fa0').multiplyScalar(2.6) });
  for (let i = 0; i < 6; i++) { const car = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1.1), body); b.position.y = 0.38; car.add(b); const l = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 1.12), glow); l.position.y = 0.16; car.add(l); train.add(car); }
  world.add(train);
}
function placeTrain(u) { train.children.forEach((car, i) => { const f = VIPER.frames(u - (i * 1.55) / VIPER.len); car.position.copy(f.P).addScaledVector(f.N, 0.18); car.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.T, f.N, f.B)); }); }

// ---------- logo ----------
let logo = null;
const logoHolder = new THREE.Group(); scene.add(logoHolder);
function treatLogo(root) {
  const { pink, cream, gold } = root.userData.materials;
  if (CFG.logo === 'chrome') {
    // liquid chrome: lilac-silver script, silver hat, faint glow
    pink.color.set('#b9b2d6'); pink.metalness = 1; pink.roughness = 0.14; pink.envMapIntensity = 0.85; pink.clearcoat = 1;
    gold.color.set('#d8d6e2'); gold.roughness = 0.12; gold.envMapIntensity = 0.9; gold.emissiveIntensity = 0; cream.color.set('#f4f2fa'); cream.emissiveIntensity = 0.05;
    root.userData.glowBase = 0.0; root.traverse((o) => { if (o.material && o.material.emissive && o.material !== pink) o.material.emissiveIntensity = Math.min(o.material.emissiveIntensity, 0.25); });
  } else {
    // warm neon: hot pink-red tube with a white core, gold rope hat that glows
    pink.color.set('#ff2f6e'); pink.metalness = 0.2; pink.roughness = 0.22;
    gold.emissive = new THREE.Color('#ff9a2a'); gold.emissiveIntensity = 0.28;
    root.userData.glowBase = 0.5;
  }
}

// ---------- post: multisampled scene, bloom, tone map, film ----------
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: isPhone ? 2 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.72, 0.55, 0.84);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const film = new ShaderPass(FilmShader); composer.addPass(film);
if (SHOT) film.uniforms.uGrain.value = 0.035;

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  bloom.setSize(w / 2, h / 2); film.uniforms.uRes.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
}
addEventListener('resize', resize); resize();

// ---------- camera choreography ----------
const RIDE_A = 0.15, RIDE_B = 0.8;
export const CHAPTERS = [
  { id: 'intro', n: '00', label: 'Entry', a: 0, b: RIDE_A },
  { id: 'climb', n: '01', label: 'The climb', a: RIDE_A, b: lerp(RIDE_A, RIDE_B, RIDE_U.crest) },
  { id: 'drop', n: '02', label: 'The drop', a: lerp(RIDE_A, RIDE_B, RIDE_U.crest), b: lerp(RIDE_A, RIDE_B, RIDE_U.bottom) },
  { id: 'loop', n: '03', label: 'The loops', a: lerp(RIDE_A, RIDE_B, RIDE_U.bottom), b: lerp(RIDE_A, RIDE_B, RIDE_U.loopEnd) },
  { id: 'night', n: '04', label: 'The night', a: lerp(RIDE_A, RIDE_B, RIDE_U.loopEnd), b: RIDE_B },
  { id: 'park', n: '05', label: 'The park', a: RIDE_B, b: 1.0001 },
];
const state = { p: 0, ps: 0, mx: 0, my: 0, sx: 0, sy: 0 };
export function setProgress(p) { state.p = p; }
addEventListener('pointermove', (e) => { state.mx = (e.clientX / innerWidth) * 2 - 1; state.my = (e.clientY / innerHeight) * 2 - 1; });
addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') state.mx = clamp(state.mx - 0.25, -1, 1); if (e.key === 'ArrowRight') state.mx = clamp(state.mx + 0.25, -1, 1); if (e.key === 'Home') state.mx = 0; });

const UP = new THREE.Vector3(0, 1, 0);
function heroCam(out, look) {
  const a = camera.aspect; const far = a < 0.8 ? 1.5 : a < 1.2 ? 1.18 : 1;
  if (VALLEY) { out.set(PARK.hero.valley[0] * far, PARK.hero.valley[1], PARK.hero.valley[2] * far); look.set(...PARK.hero.valleyLook); }
  else { out.set(0, 128 * far, -300 * far); look.set(0, 38, 0); }
}
function rideCam(u, out, look, up) {
  const f = VIPER.frames(u); const g = VIPER.frames(u + 0.016);
  out.copy(f.P).addScaledVector(f.N, 1.35); look.copy(g.P).addScaledVector(g.N, 0.2); up.copy(f.N);
}
function parkCam(t, out, look) { const a = 0.6 + t * 0.9 + state.sx * 0.3; const r = VALLEY ? 175 : 190; out.set(Math.sin(a) * r, VALLEY ? 95 : 130, Math.cos(a) * r); look.set(0, 6, 0); }

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camUp = new THREE.Vector3(0, 1, 0);
function updateCamera(p) {
  const hp = new THREE.Vector3(), hl = new THREE.Vector3(); heroCam(hp, hl);
  const rp = new THREE.Vector3(), rl = new THREE.Vector3(), ru = new THREE.Vector3();
  if (p < 0.075) { camPos.copy(hp); camLook.copy(hl); camUp.copy(UP); }
  else if (p < RIDE_A) {
    const t = ease(clamp((p - 0.075) / (RIDE_A - 0.075)));
    rideCam(0, rp, rl, ru);
    const mid = rp.clone().add(new THREE.Vector3(-30, 50, -110));
    const a = hp.clone().lerp(mid, t), b = mid.clone().lerp(rp, t); camPos.copy(a.lerp(b, t));
    camLook.copy(hl.clone().lerp(rl, ease(t))); camUp.copy(UP).lerp(ru, t).normalize();
  } else if (p < RIDE_B) {
    const u = clamp((p - RIDE_A) / (RIDE_B - RIDE_A)); rideCam(u * 0.999, rp, rl, ru); camPos.copy(rp); camLook.copy(rl); camUp.copy(ru);
  } else {
    const t = clamp((p - RIDE_B) / (1 - RIDE_B)); rideCam(0.999, rp, rl, ru); const op = new THREE.Vector3(), ol = new THREE.Vector3(); parkCam(t, op, ol);
    const k = ease(clamp(t / 0.55)); camPos.copy(rp).lerp(op, k); camLook.copy(rl).lerp(ol, k); camUp.copy(ru).lerp(UP, k).normalize();
  }
  camera.position.copy(camPos); camera.up.copy(camUp); camera.lookAt(camLook);
  if (p > RIDE_A && p < RIDE_B) { camera.rotateY(-state.sx * 0.35); camera.rotateX(-state.sy * 0.18); }
}

export function stageScreen() {
  return STAGES.map((s) => { const v = s.pos.clone().add(new THREE.Vector3(0, 5, 0)).applyMatrix4(world.matrixWorld).project(camera); return { id: s.id, x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, vis: v.z < 1 }; });
}

// ---------- loop ----------
const clock = new THREE.Clock();
const listeners = [];
export function onFrame(fn) { listeners.push(fn); }
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05); const t = clock.elapsedTime;
  state.ps += (state.p - state.ps) * (1 - Math.pow(0.0008, dt));
  state.sx += (state.mx - state.sx) * (1 - Math.pow(0.02, dt));
  state.sy += (state.my - state.sy) * (1 - Math.pow(0.02, dt));
  const p = SHOT ? state.p : state.ps;
  const k = SHOT ? 1 : 1 - Math.pow(0.08, dt);
  for (const key in cur) { if (typeof cur[key] === 'number') cur[key] = lerp(cur[key], target[key], k); else cur[key].lerp(target[key], k); }
  const riding = sstep(0.06, 0.16, p) * (1 - sstep(RIDE_B, 0.9, p));
  scene.fog.color.copy(cur.fog).lerp(cur.hor, 0.12 + 0.1 * riding);
  scene.fog.density = lerp(VALLEY ? 0.0022 : 0.0009, 0.005, riding);
  hemi.color.copy(cur.hor); sunLight.color.copy(cur.lit); rim.color.copy(cur.neon);
  sky.uniforms.eclipse.value = cur.eclipse; sky.uniforms.uTime.value = t;
  neonMats.forEach((m) => m.color.copy(m.userData.base).lerp(cur.neon, 0.25).multiplyScalar(2.2));
  towerLights.forEach((m) => { if (m.userData.blink) m.visible = Math.sin(t * 3) > -0.2; else m.material.color.copy(cur.accent).multiplyScalar(2.6); });
  stageGlow.color.copy(cur.accent).multiplyScalar(2.5); if (shopGlow) shopGlow.color.copy(cur.lamp).multiplyScalar(1.5);
  glowMat.uniforms.uTime.value = t; glowMat.uniforms.uScale.value = renderer.getPixelRatio(); beamMat.uniforms.uTime.value = t;
  film.uniforms.uTime.value = t; film.uniforms.uTint.value.copy(cur.glow);
  beams.forEach((b) => { const k2 = b.userData.k; b.rotation.z = Math.sin(t * 0.5 + k2 * 1.7) * 0.42; b.rotation.x = Math.cos(t * 0.37 + k2) * 0.3; });

  const heroK = 1 - sstep(0.03, 0.1, p);
  if (!VALLEY) { world.rotation.y = state.sx * 0.28 * heroK + (SHOT ? 0 : Math.sin(t * 0.1) * 0.035 * heroK); world.rotation.x = state.sy * 0.04 * heroK; }
  placeTrain((t * 0.035) % 1);
  train.visible = p < RIDE_A * 0.9 || p > RIDE_B + 0.04;
  STAGES.forEach((s, i) => s.ring.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.05));

  updateCamera(p);
  if (CAM) { camera.position.set(CAM[0], CAM[1], CAM[2]); camera.up.set(0, 1, 0); camera.lookAt(CAM[3], CAM[4], CAM[5]); }

  if (logo) {
    logo.userData.update(t); logo.userData.uniforms.uGlow.value = logo.userData.glowBase + Math.sin(t * 2.1) * 0.05;
    const a = camera.aspect; const D = 60;
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); const upv = camera.up.clone();
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * D; const visW = visH * a;
    logo.position.copy(camera.position).addScaledVector(fwd, D).addScaledVector(upv, visH * (a < 1 ? 0.17 : 0.13) + Math.sin(t * 0.8) * 0.2);
    logo.quaternion.copy(camera.quaternion);
    logo.rotateY(state.sx * 0.38 * heroK + Math.sin(t * 0.5) * 0.05); logo.rotateX(state.sy * 0.14 * heroK);
    logo.scale.setScalar((visW * (a < 1 ? 0.74 : 0.29)) / logo.userData.size.x);
    logo.visible = p < 0.075 && !Q.has('nologo');
  }
  if (SHOT === 'logo') {
    world.visible = false; sky.mesh.visible = false; ridges.group.visible = false; scene.fog.density = 0;
    logo.position.set(0, 0, 0); logo.quaternion.identity(); logo.scale.setScalar(1); logo.visible = true;
    camera.fov = 30; camera.updateProjectionMatrix(); camera.position.set(0, 0, 13.5); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0);
    renderer.setClearColor(0x000000, 0); renderer.render(scene, camera); listeners.forEach((fn) => fn(p, t)); requestAnimationFrame(frame); return;
  }
  const fovT = lerp(36, camera.aspect < 1 ? 72 : 60, sstep(0.09, RIDE_A, p) * (1 - sstep(RIDE_B, RIDE_B + 0.05, p)));
  if (Math.abs(camera.fov - fovT) > 0.01) { camera.fov = fovT; camera.updateProjectionMatrix(); }
  listeners.forEach((fn) => fn(p, t));
  composer.render();
  requestAnimationFrame(frame);
}

export async function start(onProgress) {
  onProgress(0.25);
  logo = await buildLogo(ROOT, envMap);
  treatLogo(logo);
  logoHolder.add(logo);
  onProgress(0.7);
  renderer.compile(scene, camera);
  onProgress(1);
  requestAnimationFrame(frame);
}
export { state, renderer, camera, scene };
