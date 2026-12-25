// Thrill City 3D lab, "Speaker": a tower of speakers whose cones pump on the kick, a track spiralling up it with a small
// train, lasers, smoke, red and amber light (after brand/img/speaker-coaster.jpg). The camera rides up the spiral; the drop
// lands when the train reaches the top. One clock: every value is a pure function of t, so the live page (a looping clock)
// and the film (?film=1&fmt=story|feed|wide, window.studio.seek) show the same thing. All geometry is built here.
// Two looks, same scene: ?look=flat is the plain version; the finished one adds shadows, occlusion, surface detail, a wet floor,
// lit smoke and a film grade (finish.js, window.look).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadLogo, logoMesh, setLogo, rng, LOGO } from '../../motion/shared/logo.js';
import { FX, G, isPhone, makeLook, softShadows, detailTexture, tileNoise, finish, wardrobe, makeDepth, makeAO, noise3D, makeFog, fogBackdrop, makeMirror, GradePass } from './finish.js';
import { pace } from '../pace.js';

const q = new URLSearchParams(location.search);
const FILM = q.get('film') === '1', SHOOT = q.has('shoot');
const REDUCED = !FILM && matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement; if (FILM) root.classList.add('film');
const FMT = {
  story: { w: 1080, h: 1920, u: 10.8, logoW: 0.72, logoY: 0.4, place: 0.622, cta: 0.698 },
  feed: { w: 1080, h: 1350, u: 10.8, logoW: 0.6, logoY: 0.39, place: 0.695, cta: 0.785 },
  wide: { w: 1920, h: 1080, u: 10.4, logoW: 0.33, logoY: 0.4, place: 0.75, cta: 0.855 },
};
const fmt = FMT[q.get('fmt')] ? q.get('fmt') : 'story', F = FMT[fmt];
// the house kit's clock (motion/shared/house.js: 124 beats a minute). Cuts and hits sit on beat(n).
const BPM = 124, B = 60 / BPM, beat = (n) => n * B;
const DUR = 9.7;
const T = { cutB: beat(4), cutC: beat(8), roll: beat(10), drop: beat(12), logo: beat(14), place: beat(15), cta: beat(16) };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out3 = (x) => 1 - Math.pow(1 - clamp(x), 3), out5 = (x) => 1 - Math.pow(1 - clamp(x), 5);

const stage = document.getElementById('stage'), canvas = document.getElementById('c');
const el = { place: document.getElementById('w-place'), cta: document.getElementById('w-cta') };
let W = 1, H = 1, PR = 1, quality = 1;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: SHOOT }); }
catch (e) { root.classList.add('nogl', 'ready'); throw e; }
renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x020102, 1); softShadows(renderer, { open: 9 });
const PHONE = !FILM && isPhone();
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020102); scene.fog = new THREE.FogExp2(0x050203, 0.011);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400); camera.layers.enable(FX);
const Rnd = rng(124);

// ---------- what the metal reflects: a dark room with a red wall, an amber lamp and a thin white strip ----------
{ const pm = new THREE.PMREMGenerator(renderer), room = new THREE.Scene(); room.background = new THREE.Color(0x010101);
  const panel = (r, g, b, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) })); m.position.set(x, y, z); room.add(m); };
  panel(1.5, 0.06, 0.03, -20, 3, 4, 1, 16, 24); panel(1.1, 0.48, 0.15, 17, 13, 13, 1, 6, 6); panel(0.5, 0.018, 0.012, 0, -12, 0, 34, 1, 34); panel(1.0, 0.62, 0.34, 3, 24, 5, 9, 1, 2); panel(0.7, 0.025, 0.02, 6, 4, -22, 18, 10, 1);
  scene.environment = pm.fromScene(room, 0.035).texture; pm.dispose(); }

// a small noise picture, for worn metal and for the smoke
const noiseTex = (() => { const n = 256, L = 128, d = new Uint8Array(n * n * 4), R = rng(9), g = Array.from({ length: 3 }, () => Float32Array.from({ length: L * L }, () => R()));
  const samp = (a, x, y, P) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), at = (i, j) => a[(j % P) * L + (i % P)];
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), sx), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), sx), sy); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 3; c++) { let s = 0, a = 0.5, P = 4 * (c + 1);      // each octave repeats over the picture, so it tiles
      for (let o = 0; o < 4; o++) { s += a * samp(g[c], x * P / n, y * P / n, P); a *= 0.5; P *= 2; } d[(y * n + x) * 4 + c] = Math.round(clamp(s / 0.94) * 255); }
  for (let i = 3; i < d.length; i += 4) d[i] = 255;
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();

// ---------- materials ----------
const brassMap = noiseTex.clone(); brassMap.repeat.set(3, 3); brassMap.needsUpdate = true;
const brass = new THREE.MeshStandardMaterial({ color: 0xc08a36, metalness: 1, roughness: 0.62, roughnessMap: brassMap });
const chrome = new THREE.MeshStandardMaterial({ color: 0x8f8a88, metalness: 1, roughness: 0.24 });
const cabMat = new THREE.MeshStandardMaterial({ color: 0x100d0e, metalness: 0.4, roughness: 0.55 });
const dark = new THREE.MeshStandardMaterial({ color: 0x0a0809, metalness: 0.7, roughness: 0.36 });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });
const stripMat = glowMat(2, 0.09, 0.06);

// ---------- the finished materials: the same colours with a surface ----------
const wear = wardrobe();
const N1 = tileNoise(11), N2 = tileNoise(12), RS = rng(31);
const scratches = Array.from({ length: 46 }, () => [RS(), RS(), (RS() - 0.5) * 0.5, 0.05 + RS() * 0.22, 0.3 + RS() * 0.7]);
const scratch = (x, y) => { let v = 0; for (const [sx, sy, k, l, a] of scratches) { let dx = x - sx; dx -= Math.round(dx); if (Math.abs(dx) > l) continue; let dy = y - sy - dx * k; dy -= Math.round(dy); if (Math.abs(dy) < 0.0022) v = Math.max(v, a * (1 - Math.abs(dx) / l)); } return v; };
// brushed metal: fine lines along x, a few scratches across them, and old polish that comes and goes
const brushed = detailTexture(512, (x, y) => 0.55 * N1(x, y, 5, 230) + 0.3 * N2(x, y, 11, 120) - 0.5 * scratch(x, y), { slope: 1.5, rough: (h, x, y) => 0.12 + 0.42 * h + 0.42 * N2(x, y, 4, 5) + 0.4 * scratch(x, y), tone: (h, x, y) => 0.36 + 0.3 * N1(x, y, 6, 7) + 0.14 * h });
// tolex, the pebbled cloth on every stage cabinet
const tolex = detailTexture(512, (x, y) => { const a = N1(x, y, 46), b = N2(x + 0.013, y + 0.021, 58), c = N1(x + 0.5, y, 92); return Math.pow(Math.max(0, 1 - Math.abs(a - 0.5) * 2.6), 1.4) * 0.5 + b * 0.35 + c * 0.2; }, { slope: 1.6, rough: (h, x, y) => 0.28 + 0.4 * (1 - h) + 0.34 * N2(x, y, 5), tone: (h, x, y) => 0.2 + 0.45 * h + 0.25 * N1(x, y, 4) });
// paper pulp for the cones
const pulp = detailTexture(256, (x, y) => 0.5 * N1(x, y, 60, 22) + 0.35 * N2(x, y, 24, 64) + 0.2 * N1(x, y, 110), { slope: 1.4, rough: (h) => 0.35 + 0.5 * h, tone: (h, x, y) => 0.25 + 0.35 * h + 0.25 * N2(x, y, 7) });
// a stage floor that has been hosed down: r g = ripple, b = how dry it is here
const wet = detailTexture(512, (x, y) => 0.6 * N1(x, y, 24) + 0.3 * N2(x, y, 60) + 0.12 * N1(x, y, 140), { slope: 2.2, rough: (h, x, y) => { const p = 0.55 * N2(x, y, 5) + 0.3 * N1(x, y, 11) + 0.15 * N2(x, y, 26); return smooth((p - 0.34) * 2.9); }, tone: (h) => h });
const M2 = {
  brass: finish(new THREE.MeshStandardMaterial({ color: 0xb98a4a, metalness: 1, roughness: 0.38 }), { tex: brushed, scale: [2, 1], map: 'uv', nrm: 0.42, rgh: [0.5, 1.8], tone: 0.45 }),
  brassBox: finish(new THREE.MeshStandardMaterial({ color: 0xb98a4a, metalness: 1, roughness: 0.4 }), { tex: brushed, scale: 2.6, nrm: 0.08, rgh: [0.75, 1.5], tone: 0.06 }),
  chrome: finish(new THREE.MeshStandardMaterial({ color: 0x9a9492, metalness: 1, roughness: 0.26 }), { tex: brushed, scale: 1.1, nrm: 0.32, rgh: [0.5, 2.2], tone: 0.6 }),
  cab: finish(new THREE.MeshStandardMaterial({ color: 0x1a1416, metalness: 0, roughness: 0.62 }), { tex: tolex, scale: 1.15, nrm: 0.75, rgh: [0.5, 1.4], tone: 0.6 }),
  dark: finish(new THREE.MeshStandardMaterial({ color: 0x141012, metalness: 0.5, roughness: 0.46 }), { tex: brushed, scale: 0.9, nrm: 0.25, rgh: [0.5, 1.6], tone: 0.3 }),
};
const metalOf = new Map([[brass, M2.brassBox], [chrome, M2.chrome], [cabMat, M2.cab], [dark, M2.dark]]);      // applied to every mesh once the scene is built

// ---------- the speakers ----------
const cones = [];      // { move, mat, R, throw }
const CONE_FRAG = /* glsl */`
  uniform float uGlow, uDim, uRibs, uCap; varying vec3 vN, vW; varying float vRho, vDep;
  void main() { vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
    float ribs = .5 + .5 * sin(vRho * uRibs);
    float cap = uCap * smoothstep(.225, .2, vRho);
    float lip = smoothstep(-.4, -.5, vDep) * (1. - smoothstep(-.5, -.92, vDep));          // the throat: a lit lip, then dark further in
    float key = max(dot(N, normalize(vec3(.5, .55, .67))), 0.);
    vec3 col = vec3(.02, .014, .011) * mix(.6, 1., ribs) * (.5 + 3.4 * key) * vec3(1., .74, .5) * uDim;
    float g = exp(-vRho * vRho * 6.) * 1.35 + exp(-vRho * 2.6) * .42 + .02;
    col += vec3(1., .065, .03) * (g * mix(.62, 1., ribs) * mix(1., .1, cap) + lip * 2.2) * uGlow;
    col *= 1. - .92 * smoothstep(-.66, -.97, vDep);
    vec3 Rr = reflect(-V, N);
    col += vec3(1., .55, .32) * pow(max(dot(Rr, normalize(vec3(.45, .6, .66))), 0.), 22.) * (.1 * ribs + .9 * cap) * uDim;
    col += vec3(1., .1, .05) * pow(1. - max(dot(N, V), 0.), 2.) * cap * uGlow * .5;
    gl_FragColor = vec4(col, 1.);
    #include <fog_fragment>
  }`;
function speaker(R, o = {}) {
  const g = new THREE.Group();
  const bz = [[1.24, 0], [1.225, 0.05], [1.17, 0.085], [1.07, 0.085], [1.012, 0.05], [0.995, 0]].map(([r, y]) => new THREE.Vector2(r * R, y * R));
  const bezel = new THREE.Mesh(new THREE.LatheGeometry(bz, 72), brass); wear.add(bezel, M2.brass); bezel.rotation.x = Math.PI / 2; g.add(bezel);
  const n = o.rivets ?? 14, riv = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036 * R + 0.02, 8, 6), brass, n), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; M.makeTranslation(Math.cos(a) * R * 1.12, Math.sin(a) * R * 1.12, R * 0.085); riv.setMatrixAt(i, M); } g.add(riv);
  // the cone: a rolled surround, the ribbed cone, then a dust cap or (the big one) a throat you could ride into
  const pts = [[0.995, 0.01], [0.965, 0.05], [0.925, 0.058], [0.885, 0.03], [0.865, 0]];
  for (let i = 1; i <= 14; i++) { const s = i / 14; pts.push([lerp(0.865, 0.21, s), -0.44 * Math.pow(s, 0.72)]); }
  if (o.throat) pts.push([0.19, -0.52], [0.17, -0.75], [0.12, -0.95], [0, -0.97]);
  else for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; pts.push([0.21 * Math.cos(a), -0.44 + 0.17 * Math.sin(a)]); }
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true,
    uniforms: { ...THREE.UniformsLib.fog, uGlow: { value: 1 }, uDim: { value: 1 }, uRibs: { value: (o.ribs ?? 26) * Math.PI * 2 }, uCap: { value: o.throat ? 0 : 1 }, uR: { value: R } },
    vertexShader: /* glsl */`uniform float uR; varying vec3 vN, vW; varying float vRho, vDep;
      #include <fog_pars_vertex>
      void main() { vRho = length(position.xz) / uR; vDep = position.y / uR; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
        vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: '#include <fog_pars_fragment>\n' + CONE_FRAG });
  // finished: treated paper with real ribs, a rubber roll round it and a lacquered cap, all of it catching light and shadow
  const cu = { uGlow: mat.uniforms.uGlow, uRibs: mat.uniforms.uRibs, uCap: mat.uniforms.uCap, uR: mat.uniforms.uR };
  const fin = finish(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, color: 0x5a4238, roughness: 0.8, metalness: 0 }), { tex: pulp, scale: 0.9, nrm: 0.55, rgh: [0.75, 1.15], tone: 0.6, uniforms: cu,
    vpars: 'uniform float uR; varying float vRho, vDep; varying vec3 vRad;', vert: 'vRho = length(position.xz) / uR; vDep = position.y / uR; vRad = normalMatrix * vec3(position.x, 0., position.z) / max(length(position.xz), 1e-4);',
    pars: 'uniform float uGlow, uRibs, uCap; varying float vRho, vDep; varying vec3 vRad;',
    albedo: `float fRib = .5 + .5 * sin(vRho * uRibs), fCap = uCap * smoothstep(.222, .205, vRho), fRub = smoothstep(.862, .872, vRho), fFine = 1. - smoothstep(.5, 2.4, fwidth(vRho * uRibs));
      diffuseColor.rgb = mix(diffuseColor.rgb * mix(.55, 1., mix(.5, fRib, fFine)), vec3(.013, .012, .013), max(fRub, fCap));`,
    rough: 'roughnessFactor = mix(roughnessFactor, mix(.44, .2, fCap) * mix(1., .75 + .5 * fD.b, uRghOn), max(fRub, fCap));',
    normal: 'normal = normalize(normal - normalize(vRad) * cos(vRho * uRibs) * .62 * fFine * uNrmOn * faceDirection * (1. - max(fRub, fCap)) * step(vRho, .86));',
    emissive: `float fg = exp(-vRho * vRho * 6.) * 1.35 + exp(-vRho * 2.6) * .42 + .01, fLip = smoothstep(-.4, -.5, vDep) * (1. - smoothstep(-.5, -.92, vDep));
      totalEmissiveRadiance += vec3(1., .05, .022) * (fg * mix(.4, 1., mix(.6, fRib, fFine)) * mix(.75, 1.15, fD.a) * mix(1., .06, fCap) * (1. - .8 * fRub) * .5 + fLip * 2.) * uGlow;`,
    end: 'outgoingLight *= 1. - .92 * smoothstep(-.66, -.97, vDep);' });
  const move = new THREE.Group(), cone = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r * R, y * R)), 96), mat); cone.rotation.x = Math.PI / 2; wear.add(cone, fin); move.add(cone); g.add(move);
  cones.push({ move, mat, R, throw: o.throw ?? 0.06 });
  return g;
}
function horn(R, o = {}) { const g = new THREE.Group(), dp = R * 0.6;
  const can = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.24, R * 1.3, dp, 56, 1, true), dark); can.rotation.x = Math.PI / 2; can.position.z = -dp / 2; g.add(can);
  const sp = speaker(R, o); g.add(sp); return g; }
const tower = new THREE.Group(); scene.add(tower);
function cabinet(w, h, d, x, y, z, ry = 0, rx = 0, holes = []) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0, 'YXZ'); tower.add(g);
  const slab = (sx, sy, sz, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), cabMat); m.position.set(px, py, pz); g.add(m); }, k = 0.16;
  slab(w, h, k, 0, 0, -d / 2 + k / 2); slab(w, k, d, 0, h / 2 - k / 2, 0); slab(w, k, d, 0, -h / 2 + k / 2, 0); slab(k, h, d, -w / 2 + k / 2, 0, 0); slab(k, h, d, w / 2 - k / 2, 0, 0);
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2); sh.lineTo(w / 2, h / 2); sh.lineTo(-w / 2, h / 2); sh.closePath();
  for (const [hx, hy, hr] of holes) { const hp = new THREE.Path(); hp.absarc(hx, hy, hr, 0, Math.PI * 2, true); sh.holes.push(hp); }
  const front = new THREE.Mesh(new THREE.ShapeGeometry(sh, 48), cabMat); front.position.z = d / 2; g.add(front);
  const t = 0.09;      // brass edges on the front
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(t, h, t), brass); m.position.set(sx * (w / 2 - t / 3), 0, d / 2); g.add(m); }
  for (const sy of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, t, t), brass); m.position.set(0, sy * (h / 2 - t / 3), d / 2); g.add(m); }
  if (w > 2) for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.05), brass); m.position.set(sx * (w / 2 - 0.16), sy * (h / 2 - 0.16), d / 2 + 0.025); g.add(m); }
  for (const sx of [-1, 1]) for (const pz of [-d / 2, 0.02 * d]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, h - 0.3, 0.05), stripMat); m.position.set(sx * (w / 2 + 0.005), 0, pz + (pz < 0 ? 0.03 : 0)); g.add(m); }
  return g;
}
const put = (parent, obj, x, y, z) => { obj.position.set(x, y, z); parent.add(obj); return obj; };
let plinth;
{ // plinth with a red line of light round its edge
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.9, 0.5, 72), dark); pl.position.y = 0.25; tower.add(pl); plinth = pl;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7.62, 0.03, 6, 120), glowMat(3.2, 0.14, 0.1)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.5; tower.add(ring);
  const c1 = cabinet(7.4, 6.2, 4.4, 0, 3.6, 0, 0, 0, [[0.5, -0.25, 2.6]]);
  put(c1, speaker(2.55, { throat: true, ribs: 34, rivets: 16, throw: 0.07 }), 0.5, -0.25, 2.2);
  const dome = put(c1, new THREE.Group(), -3.05, 2.45, 2.2);                              // the small brass dome up in the corner
  const ds = new THREE.Mesh(new THREE.SphereGeometry(0.4, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), brass); ds.rotation.x = Math.PI / 2; ds.scale.y = 0.45; dome.add(ds);
  const dr = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.06, 8, 40), brass); dome.add(dr);
  const c2 = cabinet(4.8, 4.3, 3.6, 0.35, 8.85, -0.1, -0.14, 0, [[0.3, 0, 1.74]]);
  put(c2, speaker(1.7, { ribs: 26, throw: 0.06 }), 0.3, 0, 1.8);
  const c2b = cabinet(1.5, 1.5, 1.3, -2.95, 8.0, 0.9, 0.3, 0, [[0, 0, 0.52]]); c2b.rotation.z = 0.12;
  put(c2b, speaker(0.5, { ribs: 10, rivets: 8, throw: 0.05 }), 0, 0, 0.65);
  const c3 = cabinet(3.7, 3.9, 3.0, 0.75, 12.95, -0.2, -0.24, -0.16, [[0, 0, 1.46]]);
  put(c3, speaker(1.42, { ribs: 22, throw: 0.06 }), 0, 0, 1.5);
  const side = (cab, R, x, y, z, ry, o) => { const h = horn(R, o); h.position.set(x, y, z); h.rotation.y = ry; cab.add(h); };
  side(c1, 1.45, 3.7 + 0.87, 0.1, -0.2, Math.PI / 2, { ribs: 22 }); side(c1, 1.45, -3.7 - 0.87, 0.1, -0.2, -Math.PI / 2, { ribs: 22 }); side(c1, 1.9, 0, 0, -2.2 - 1.14, Math.PI, { ribs: 28, rivets: 16 });
  side(c2, 1.0, 2.4 + 0.6, 0, -0.1, Math.PI / 2, { ribs: 16, rivets: 10 }); side(c2, 1.0, -2.4 - 0.6, 0.5, -0.5, -Math.PI / 2, { ribs: 16, rivets: 10 }); side(c2, 1.2, 0, 0, -1.8 - 0.72, Math.PI, { ribs: 18, rivets: 12 });
  side(c3, 0.9, 1.85 + 0.54, 0, -0.1, Math.PI / 2, { ribs: 14, rivets: 10 }); side(c3, 0.9, 0, 0, -1.5 - 0.54, Math.PI, { ribs: 14, rivets: 10 });
  // brass bands where the cabinets meet
  for (const [y, w, d] of [[6.72, 7.5, 4.5], [11.02, 4.9, 3.7]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), brass); b.position.set(0.2, y, -0.05); tower.add(b); }
}

// ---------- floor ----------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: 0x080607, metalness: 0.75, roughness: 0.34 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const mirror = makeMirror(), wetU = { ...mirror.uniforms, uMirOn: { value: 1 }, uShake: { value: 0 }, uTime: { value: 0 } };
// what the water shows: the tower upside down, torn by ripples, blurred where the floor is drying. `lift` is for the plinth, which
// stands half a unit above the mirror's plane: look where the reflected ray has got to after a couple of units instead.
const wetSkin = (o) => finish(new THREE.MeshStandardMaterial({ color: 0x0e0b0c, metalness: 0, roughness: 0.62 }), { tex: wet, scale: o.scale, map: 'world', nrm: 0.12, rgh: [0.8, 1.3], tone: 0.3, uniforms: wetU,
  pars: `uniform sampler2D uMir; uniform mat4 uMirM; uniform float uMirOn, uShake, uTime;`,
  end: `vec3 mV = normalize(cameraPosition - vWP); if (uMirOn > 0.${o.lift ? ' && vOP.y > .24' : ''}) { vec4 mc = uMirM * vec4(vWP${o.lift ? ' + reflect(-mV, vec3(0., 1., 0.)) * 2.2' : ''}, 1.); vec2 mu = mc.xy / mc.w; float dry = fD.b * ${o.dry.toFixed(2)}, far = length(vWP.xz);
      vec2 rip = (texture2D(uDTex, vWP.xz * .21 + uTime * .012).rg - .5) + .6 * (texture2D(uDTex, vWP.zx * .53 - uTime * .017).rg - .5);
      rip += normalize(vWP.xz + 1e-4) * sin(far * 5.5 - uTime * 26.) * uShake * .1 * exp(-max(far - 8., 0.) * .13);      // the bass shivers the water
      mu += rip * mix(.035, .012, dry) * vec2(1., 1.6); float lod = mix(.6, 4.2, dry); vec3 m = vec3(0.); float ws = 0.;
      for (int i = -2; i <= 2; i++) { float k = exp(-float(i * i) * .3); m += textureLod(uMir, clamp(mu + vec2(0., float(i) * mix(.004, .022, dry)), .001, .999), lod).rgb * k; ws += k; }
      float fr = .2 + .8 * pow(1. - clamp(mV.y, 0., 1.), 3.); m = min(m / ws, vec3(6.)) + vec3(.05, .012, .01) * (1. - exp(-far * .06)); outgoingLight = outgoingLight * mix(.5, .62, dry) + m * fr * mix(1.15, .4, dry) * exp(-max(far - 10., 0.) * .03) * uMirOn; }` });
const floorFin = wetSkin({ scale: 0.055, lift: false, dry: 1 }), plinthFin = wetSkin({ scale: 0.12, lift: true, dry: 0.7 });
wear.add(floor, floorFin);
const poolU = { uGlow: { value: 1 }, uRing: { value: -1 } };
const pool = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.ShaderMaterial({ uniforms: poolU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */`uniform float uGlow, uRing; varying vec2 vP;
    void main() { float r = length(vP - vec2(.4, -3.));
      vec3 col = vec3(1., .06, .03) * (exp(-r * r / 90.) * .07 + exp(-r / 4.) * .2) * uGlow;
      if (uRing > 0.) { float rr = length(vP), w = 8. + uRing * 34.; col += vec3(1.6, .18, .08) * smoothstep(1.6, 0., abs(rr - w)) * exp(-uRing * 3.2); }   // the shock ring on the drop
      gl_FragColor = vec4(col, 1.); }` }));
pool.rotation.x = -Math.PI / 2; pool.position.y = 0.02; scene.add(pool);

// ---------- the track: past the big cone, up round the tower two and a bit turns, over the top, down the back ----------
const pts = [[-9.5, 1.0, 1.5], [-8.2, 1.2, 4.6], [-4.5, 1.6, 6.3], [0, 2.0, 6.5], [3.4, 2.4, 5.5]].map((p) => new THREE.Vector3(...p));
{ const P0 = Math.atan2(5.5, 3.4), TOT = P0 + Math.PI * 4, n = 54;
  for (let i = 1; i <= n; i++) { const f = i / n, ph = P0 - f * TOT;
    const r = f < 0.9 ? lerp(6.4, 3.95, smooth(f / 0.9)) + 0.28 * Math.sin(f * Math.PI * 2 * 2.6) * (1 - f) : lerp(3.95, 1.3, smooth((f - 0.9) / 0.1));
    const y = f < 0.9 ? 2.6 + 12.9 * Math.pow(f / 0.9, 0.95) + 0.35 * Math.sin(f * Math.PI * 2 * 4.3 + 1) * (1 - f) : 15.5 + 0.8 * Math.sin((f - 0.9) / 0.1 * Math.PI / 2);
    pts.push(new THREE.Vector3(Math.cos(ph) * r, y, Math.sin(ph) * r)); } }
const TOP = pts[pts.length - 1].clone(), FRONT = pts[3].clone(), HELIX0 = pts[4].clone(), DIVE = new THREE.Vector3(-2.5, 1.8, -9.4);
pts.push(...[[1.0, 16.0, -1.9], [0.5, 14.2, -4.6], [0, 10.0, -7.2], [-0.8, 5.0, -8.8], [-2.5, 1.8, -9.4], [-5.5, 1.0, -8.2], [-8.4, 0.95, -5.2], [-9.8, 0.95, -1.8]].map((p) => new THREE.Vector3(...p)));
const ride = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); ride.arcLengthDivisions = 3000;
const LEN = ride.getLength();
// frames along it: tangent, up (leaning into the turn round the tower) and side
const NFR = 1600, FR = { p: [], t: [], n: [], b: [] };
for (let i = 0; i < NFR; i++) { const u = i / NFR, p = ride.getPointAt(u), t = ride.getTangentAt(u);
  const up = new THREE.Vector3(-p.x, 0, -p.z).normalize().multiplyScalar(0.3 * smooth((p.y - 1.4) / 1.6) * (1 - smooth((p.y - 15.2) / 1))).add(new THREE.Vector3(0, 1, 0));
  const n = up.addScaledVector(t, -up.dot(t)).normalize(); FR.p.push(p); FR.t.push(t); FR.n.push(n); FR.b.push(new THREE.Vector3().crossVectors(n, t)); }
const uOf = (v) => { let best = 0, bd = 1e9; for (let i = 0; i < NFR; i++) { const d = FR.p[i].distanceToSquared(v); if (d < bd) { bd = d; best = i; } } return best / NFR; };
const frame = (u, o) => { u = ((u % 1) + 1) % 1; const x = u * NFR, i = Math.floor(x) % NFR, j = (i + 1) % NFR, f = x - Math.floor(x);
  o.p.lerpVectors(FR.p[i], FR.p[j], f); o.t.lerpVectors(FR.t[i], FR.t[j], f).normalize(); o.n.lerpVectors(FR.n[i], FR.n[j], f).normalize(); o.b.crossVectors(o.n, o.t); return o; };
const FA = { p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() }, FB = { p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() };
{ const rail = (side, down, r, mat, segs = 6) => { const a = []; for (let i = 0; i < 640; i++) { const k = Math.floor(i / 640 * NFR); a.push(FR.p[k].clone().addScaledVector(FR.b[k], side).addScaledVector(FR.n[k], -down)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, true), 1600, r, segs, true), mat); scene.add(m); return m; };
  rail(0.27, 0, 0.05, chrome); rail(-0.27, 0, 0.05, chrome); rail(0, 0.2, 0.085, chrome, 8);
  const NT = Math.round(LEN / 0.55), ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.04, 0.07), chrome, NT * 3), M = new THREE.Matrix4(), V0 = new THREE.Vector3(), Qd = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < NT; i++) { frame(i / NT, FA); M.makeBasis(FA.b, FA.n, FA.t).setPosition(V0.copy(FA.p).addScaledVector(FA.n, -0.03)); ties.setMatrixAt(i * 3, M);
    for (const s of [-1, 1]) { const a = V0.copy(FA.p).addScaledVector(FA.b, s * 0.27), b = FA.p.clone().addScaledVector(FA.n, -0.2), dir = b.clone().sub(a);       // the little struts down to the spine
      Qd.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize()); M.compose(a.clone().add(b).multiplyScalar(0.5), Qd, S1.set(dir.length() / 0.6, 0.7, 0.5)); ties.setMatrixAt(i * 3 + (s > 0 ? 1 : 2), M); } }
  scene.add(ties);
  // steel legs to the floor wherever the track is clear of the cabinets
  const legs = []; for (let i = 0; i < Math.round(LEN / 3.1); i++) { frame(i / Math.round(LEN / 3.1), FA); const r = Math.hypot(FA.p.x, FA.p.z); if (FA.p.y > 1.1 && r > 4.9) legs.push([FA.p.x, FA.p.y - 0.24, FA.p.z, r < 7.6 ? 0.5 : 0]); }
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 10), chrome, legs.length), foot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.15, 1, 10), chrome, legs.length * 2);
  legs.forEach(([x, y, z, y0], i) => { M.makeScale(1, y - y0, 1).setPosition(x, (y + y0) / 2, z); pole.setMatrixAt(i, M); M.makeScale(1, 0.55, 1).setPosition(x, y0 + 0.275, z); foot.setMatrixAt(i * 2, M); M.makeScale(0.8, 0.22, 0.8).setPosition(x, y - 0.11, z); foot.setMatrixAt(i * 2 + 1, M); });
  scene.add(pole, foot); }
// the red line of light that runs along the track, with pulses that travel the way the train goes
const neonU = { uTime: { value: 0 }, uGain: { value: 1 } };
{ const a = []; for (let i = 0; i < 640; i++) { const k = Math.floor(i / 640 * NFR); a.push(FR.p[k].clone().addScaledVector(FR.n[k], -0.075)); }
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, true), 1600, 0.032, 5, true), new THREE.ShaderMaterial({ uniforms: neonU,
    vertexShader: 'varying float vU; void main() { vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uTime, uGain; varying float vU; void main() { float ph = fract(vU * 9. - uTime * .62); float p = smoothstep(0., .06, ph) * smoothstep(.42, .06, ph); gl_FragColor = vec4(vec3(1., .085, .05) * (.55 + 2.6 * p) * uGain, 1.); }' }))); }

// ---------- the train ----------
const CARS = 4, GAP = 0.98, train = [];
{ const gold = new THREE.MeshStandardMaterial({ color: 0xd9a04a, metalness: 1, roughness: 0.3 }), seat = new THREE.MeshStandardMaterial({ color: 0x3a0a0c, metalness: 0.2, roughness: 0.6 }), rider = new THREE.MeshStandardMaterial({ color: 0x0c0708, roughness: 0.8 });
  for (let i = 0; i < CARS; i++) { const car = new THREE.Group(); car.matrixAutoUpdate = false;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.42, 5, 14), gold); body.rotation.x = Math.PI / 2; body.scale.set(1.25, 1, 0.72); body.position.y = 0.2; car.add(body);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.08), seat); back.position.set(0, 0.42, -0.2); car.add(back);
    for (const sx of [-0.14, 0.14]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), rider); h.position.set(sx, 0.5, -0.02); car.add(h); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.12, 3, 8), rider); b.position.set(sx, 0.36, -0.03); car.add(b); }
    if (i === 0) for (const sx of [-0.13, 0.13]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowMat(3.2, 2.3, 1.2)); l.position.set(sx, 0.2, 0.44); car.add(l); }
    if (i === CARS - 1) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.04), glowMat(4, 0.2, 0.12)); l.position.set(0, 0.22, -0.46); car.add(l); }
    scene.add(car); train.push(car); } }
const head = new THREE.PointLight(0xffc27a, 30, 9, 1.7); scene.add(head);
// where the train is: a smooth run through fixed points (beat, lap position), slow over the top, fast down the back
const U_FRONT = uOf(FRONT), U_H0 = uOf(HELIX0), U_TOP = uOf(TOP), U_DIVE = uOf(DIVE), UP = U_TOP - U_H0;
const KEYS = [[0, U_FRONT - 0.04], [4, U_H0 + UP * 0.1], [8, U_H0 + UP * 0.56], [11, U_H0 + UP * 0.93], [12, U_TOP], [13.2, U_DIVE], [15, 1 + U_FRONT - 0.035], [16.4, 1 + U_H0 + UP * 0.03], [20.1, 1 + U_H0 + UP * 0.42]];
const trainU = (() => { const xs = KEYS.map((k) => k[0] * B), ys = KEYS.map((k) => k[1]), n = xs.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return (t) => { t = clamp(t, xs[0], xs[n - 1]); let i = 0; while (i < n - 2 && t > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], s = (t - xs[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1]; }; })();

// ---------- lasers ----------
const beams = [];
{ const geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true); geo.translate(0, 0.5, 0);
  const add = (o, yaw, pitch, sw, sp, ph) => { const core = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    const halo = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); core.add(halo); halo.scale.set(3.6, 1, 3.6);
    core.position.set(...o); scene.add(core); beams.push({ core, halo, o: new THREE.Vector3(...o), yaw, pitch, sw, sp, ph }); };
  add([0.8, 15.4, 0.4], 0.5, 0.75, 0.5, 0.9, 0); add([0.8, 15.4, 0.4], 2.6, 0.6, 0.5, 1.1, 2);
  add([-13, 0.4, 5], 0.35, 0.62, 0.22, 0.8, 1); add([13, 0.4, 4], 2.8, 0.7, 0.22, 0.7, 3);
  add([-5, 9.5, -4.5], 1.25, 0.25, 0.45, 1.0, 4); add([5.5, 12.5, -4.5], 1.9, 0.12, 0.45, 1.2, 5);
  add([-14, 0.4, -3], -0.2, 0.5, 0.25, 0.6, 6); add([14, 0.4, -4], 3.4, 0.42, 0.25, 0.75, 7); }

// ---------- smoke: soft cards that face the lens, lit by whatever light is near ----------
const smokeU = { uTime: { value: 0 }, uNoise: { value: noiseTex }, uGlow: { value: 1 }, uAmt: { value: 1 }, uDim: { value: 1 } };
{ const N = 110, g = new THREE.InstancedBufferGeometry(); g.index = new THREE.PlaneGeometry(1, 1).index; g.setAttribute('position', new THREE.PlaneGeometry(1, 1).getAttribute('position')); g.setAttribute('uv', new THREE.PlaneGeometry(1, 1).getAttribute('uv'));
  const a = new Float32Array(N * 4), b = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const k = Rnd(), ang = Rnd() * Math.PI * 2; let x, y, z, s;
    if (k < 0.5) { const r = 7 + Rnd() * 9; x = Math.cos(ang) * r; z = Math.sin(ang) * r; y = 0.6 + Rnd() * 2.6; s = 5 + Rnd() * 6; }                       // low, round the base
    else if (k < 0.78) { x = -4.5 - Rnd() * 6; z = -3 + Rnd() * 7; y = 3 + Rnd() * 9; s = 5 + Rnd() * 5; }                                                 // a column drifting up the left side
    else { const r = 6 + Rnd() * 7; x = Math.cos(ang) * r; z = Math.sin(ang) * r - 2; y = 6 + Rnd() * 11; s = 6 + Rnd() * 7; }                               // thin, high
    a.set([x, y, z, s], i * 4); b.set([Rnd(), (Rnd() - 0.5) * 0.12, Rnd(), 0.5 + Rnd() * 0.5], i * 4); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = N;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: smokeU, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`attribute vec4 aA, aB; uniform float uTime; varying vec2 vUv; varying vec3 vC; varying float vS, vD, vK;
      void main() { vec3 c = aA.xyz; float s = aB.x;
        c.x += sin(uTime * .21 + s * 40.) * .9 + uTime * .22 * (aB.z - .5); c.z += cos(uTime * .17 + s * 23.) * .7; c.y += sin(uTime * .26 + s * 17.) * .5 + uTime * .12 * aB.w;
        vec4 mv = viewMatrix * vec4(c, 1.); float rot = s * 6.283 + uTime * aB.y, cr = cos(rot), sr = sin(rot);
        mv.xy += mat2(cr, -sr, sr, cr) * position.xy * aA.w; vUv = uv; vC = c; vS = s; vD = -mv.z; vK = aB.w; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`uniform sampler2D uNoise; uniform float uTime, uGlow, uAmt, uDim; varying vec2 vUv; varying vec3 vC; varying float vS, vD, vK;
      void main() { float d = length(vUv - .5) * 2.; if (d > 1.) discard;
        float n = texture2D(uNoise, vUv * .55 + vec2(vS * 3.1, vS * 7.7) + vec2(uTime * .012, -uTime * .02)).r, n2 = texture2D(uNoise, vUv * 1.4 + vec2(vS * 9.1, vS * 2.3) - uTime * .016).g;
        float a = smoothstep(1., .15, d) * smoothstep(.3, .78, n * .68 + n2 * .42) * smoothstep(2., 7., vD) * .12 * vK * uAmt;
        // light: the red throat and the red floor, the amber key up to the right, a little grey so it reads as smoke
        vec3 pr = vC - vec3(.5, 3.4, 3.); float dr = dot(pr, pr); vec3 pk = vC - vec3(7., 11., 8.); float dk = dot(pk, pk);
        vec3 col = vec3(.085, .066, .06) * uDim + vec3(1., .07, .04) * (.5 * uGlow / (1. + dr * .12) + .03 * uDim * exp(-vC.y * .22)) + vec3(1., .5, .22) * .1 * uDim / (1. + dk * .02);
        gl_FragColor = vec4(col * (.75 + .5 * n2), a); }` }));
  m.frustumCulled = false; m.renderOrder = 5; scene.add(m); }

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0x2a181c, 0x060203, 0.7); scene.add(hemi);
const key = new THREE.SpotLight(0xff9c58, 260, 80, 0.52, 0.7, 1.5); key.position.set(11, 14, 17); key.target.position.set(0, 7, 0); scene.add(key, key.target);
key.shadow.mapSize.setScalar(PHONE ? 1024 : 2048); key.shadow.camera.near = 8; key.shadow.camera.far = 48; key.shadow.bias = -0.0012; key.shadow.normalBias = 0.04; key.shadow.radius = PHONE ? 6 : 11;
const throat = new THREE.PointLight(0xff1e0c, 60, 18, 1.5); throat.position.set(0.5, 3.35, 3.6); scene.add(throat);
const sideL = new THREE.PointLight(0xff1408, 160, 26, 1.6); sideL.position.set(-8.5, 6.5, 4.5); scene.add(sideL);
const rimR = new THREE.PointLight(0xff3a14, 120, 30, 1.6); rimR.position.set(6.5, 10, 3.5); scene.add(rimR);

// ---------- the logo: the real image, drawn after the grade so its colours are the file's ----------
const maps = await loadLogo();
const over = new THREE.Scene(), ortho = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10);
const logo = logoMesh(maps, 1); over.add(logo); setLogo(logo, { track: 1, script: 1, city: 1, power: 1, boost: 1, train: -1 });
const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uA: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float uA; varying vec2 vUv; void main() { float d = length(vUv - .5) * 2.; gl_FragColor = vec4(.012, .006, .008, uA * smoothstep(1., .3, d)); }' }));
shade.renderOrder = 1; over.add(shade);

// ---------- the finish ----------
{ const solid = new Set([brass, chrome, cabMat, dark]), other = new Map(), of = (m) => { if (!other.has(m)) other.set(m, finish(m.clone(), { tex: brushed, scale: 1.6, nrm: 0.12, rgh: [0.7, 1.5], tone: 0.12 })); return other.get(m); };
  scene.traverse((o) => { if (!o.isMesh) return; const m = o.material, lit = m.isMeshStandardMaterial, cone = m.isShaderMaterial && m.uniforms.uRibs;
    if (lit || cone) { o.castShadow = o !== floor; o.receiveShadow = true; } else if (m.transparent || m.uniforms === neonU) o.layers.set(FX);
    if (solid.has(m) && o.geometry.type !== 'LatheGeometry') wear.add(o, o === plinth ? plinthFin : metalOf.get(m)); else if (lit && !solid.has(m) && o !== floor) wear.add(o, of(m)); }); }
G.uFade.value = scene.fog.density; const depth = makeDepth(), ao = makeAO({ radius: 1.5, power: 1.7 });
const K = THREE.MathUtils, coneU = Math.cos(key.angle), beamO = beams.map((b) => b.o), beamD = beams.map(() => new THREE.Vector3(0, 1, 0));
const fogU = { uNoise3: { value: noise3D(48, 5) }, uTime: { value: 0 }, uGlow: { value: 1 }, uKey: { value: new THREE.Vector3() }, uKeyC: { value: 1 }, uAmt: { value: 1 }, uAmb: { value: 1 }, uLas: { value: 1 }, uBO: { value: beamO }, uBD: { value: beamD }, uBI: { value: beams.map(() => 1) },
  uShM: { value: key.shadow.matrix }, uSh: { value: null }, uShOn: { value: 0 }, uKeyD: { value: key.target.position.clone().sub(key.position).normalize() } };
const fog = makeFog({ steps: PHONE ? 10 : 20, uniforms: fogU,
  pars: `uniform sampler3D uNoise3; uniform sampler2D uSh; uniform mat4 uShM; uniform vec3 uKey, uKeyD, uBO[8], uBD[8]; uniform float uTime, uGlow, uKeyC, uAmt, uAmb, uLas, uShOn, uBI[8];`,
  body: `float smoke(vec3 p) { vec3 q = p * vec3(.062, .075, .062) + vec3(uTime * .006, -uTime * .016, uTime * .004); float n = texture(uNoise3, q).r; n = n * .66 + texture(uNoise3, q * 2.7 + n * .22 + .3).r * .4;
      float far = smoothstep(5., 10., length(p.xz)), low = exp(-max(p.y, 0.) * .5) * far * 1.5, column = exp(-dot(p.xz - vec2(-8., -2.), p.xz - vec2(-8., -2.)) * .025) * .9, high = .42 * far * smoothstep(13., 2., p.z);      // the air in front of the tower stays clear
      return smoothstep(.4, .82, n + .06 * low) * (low + column + high) * smoothstep(26., 14., length(p - vec3(0., 7., 0.))); }
    vec3 glow(vec3 p, vec3 c, float k) { vec3 d = p - c; return vec3(1., .05, .022) * k / (1. + dot(d, d) * .34); }
    vec4 march(vec3 ro, vec3 rd, float zEnd, float dith) {
      vec3 oc = ro - vec3(0., 7., 0.); float b = dot(oc, rd), h = b * b - dot(oc, oc) + 729.; vec3 L = vec3(0.); float T = 1.; if (h <= 0.) return vec4(0., 0., 0., 1.);
      h = sqrt(h); float t0 = max(-b - h, .4), t1 = min(-b + h, zEnd); if (rd.y < 0.) t1 = min(t1, -ro.y / rd.y); if (t1 <= t0) return vec4(0., 0., 0., 1.);
      float dt = (t1 - t0) / float(STEPS), mu = dot(rd, -uKeyD), ph = .55 + 1.1 * pow(clamp(-mu * .5 + .5, 0., 1.), 3.);
      for (int i = 0; i < STEPS; i++) { vec3 p = ro + rd * (t0 + (float(i) + dith) * dt); float d = smoke(p) * uAmt; float a = d * .13 * dt;
        vec3 kd = p - uKey; float kl = length(kd), kc = smoothstep(uKeyC, uKeyC + .1, dot(kd / kl, uKeyD)), sh = 1.;
        if (uShOn > .5 && kc > 0.) { vec4 s = uShM * vec4(p, 1.); s.xyz /= s.w; sh = step(s.z - .002, unpackRGBAToDepth(texture2D(uSh, s.xy))); }
        vec3 l = vec3(.62, .4, .33) * uAmb * kc * sh * ph * (90. / (30. + kl * kl * .16)) * .5;
        l += (glow(p, vec3(.5, 3.4, 4.), 1.3) + glow(p, vec3(.7, 8.8, 3.), .5) + glow(p, vec3(1.2, 12.9, 2.4), .4)) * uGlow + vec3(.1, .007, .006) * uAmb * exp(-p.y * .2) + vec3(.016, .012, .014) * uAmb;
        L += T * l * (1. - exp(-a)); T *= exp(-a * .8); }
      // the lasers: each one lights the smoke it runs through, brightest where the smoke is thick
      for (int i = 0; i < 8; i++) { vec3 w = ro - uBO[i]; float c = dot(rd, uBD[i]), den = max(1. - c * c, 1e-3), d0 = dot(rd, w), e0 = dot(uBD[i], w), s = max((c * e0 - d0) / den, 0.), u = clamp((e0 - c * d0) / den, 0., 70.);
        s = max(dot(uBO[i] + uBD[i] * u - ro, rd), 0.); if (s > zEnd) continue; vec3 q = uBO[i] + uBD[i] * u; float D = length(ro + rd * s - q), n = smoke(q); L += vec3(1., .045, .025) * uBI[i] * uLas * (.02 + n) * (.05 / (D * D * 9. + .05) * .5 + .16 * exp(-D * 1.5)) * exp(-u * .02); }
      return vec4(L, T); }` });
// flat keeps its smoke cards; the fog takes their place
const backdrop = fogBackdrop(scene.background); scene.add(backdrop);
const cards = scene.children.find((o) => o.isMesh && o.material.uniforms === smokeU);

// ---------- post ----------
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.45, 0.4, 0.92); composer.addPass(bloom);
const flatOut = new OutputPass(), grade = new GradePass({ exposure: 0.92, hue: 0.4, sat: 1.06, contrast: 1.1, shadow: [0.004, 0.0015, 0.004], light: [1.02, 1, 0.98], vignette: 0.42, grain: 0.022 }); composer.addPass(flatOut); composer.addPass(grade);
let lite = PHONE;      // the lighter tier: phones, and laptops that cannot keep up
const look = makeLook([{ id: 'shadows', name: 'Soft directional shadows' }, { id: 'ao', name: 'Ambient occlusion' }, { id: 'normal', name: 'Normal mapping' }, { id: 'rough', name: 'Roughness map' }, { id: 'reflect', name: 'Planar reflection' }, { id: 'fog', name: 'Volumetric fog' }, { id: 'grade', name: 'ACES filmic tone mapping' }], () => { dress(); window.redraw?.(); });
function dress() { const on = look.on; wear.wear(look.any); hemi.intensity = 0.7; key.color.set(look.any ? 0xffbf94 : 0xff9c58); key.castShadow = on.shadows; G.uAOOn.value = on.ao && !lite ? 1 : 0; G.uNrmOn.value = on.normal ? 1 : 0; G.uRghOn.value = on.rough ? 1 : 0; wetU.uMirOn.value = on.reflect ? 1 : 0;
  cards.visible = !on.fog; G.uFogOn.value = on.fog ? 1 : 0; backdrop.visible = on.fog; for (const b of beams) b.halo.visible = !on.fog; grade.enabled = on.grade; flatOut.enabled = !on.grade; fog.steps(lite ? 10 : 20); }

// ---------- size ----------
let LIVE = null;
function resize() {
  if (FILM) { W = F.w; H = F.h; stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.setProperty('--u', F.u + 'px');
    const k = SHOOT ? 1 : Math.min(innerWidth / W, innerHeight / H); stage.style.transform = SHOOT ? 'none' : `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`;
    PR = SHOOT ? devicePixelRatio : Math.min(1, k * Math.min(devicePixelRatio, 2));
  } else { W = Math.max(1, innerWidth); H = Math.max(1, innerHeight); PR = Math.min(devicePixelRatio, 1.5) * quality; }
  if (PHONE && look.any) PR = Math.min(PR, 1.25 * quality);
  renderer.setPixelRatio(PR); renderer.setSize(W, H, false); composer.setPixelRatio(PR); composer.setSize(W, H);
  const bw = Math.round(W * PR), bh = Math.round(H * PR); depth.setSize(bw, bh); ao.setSize(bw, bh); fog.setSize(bw, bh, lite ? 0.34 : 0.5); mirror.setSize(bw, bh, lite ? 0.34 : 0.5);
  camera.aspect = W / H; ortho.right = W; ortho.top = H; ortho.updateProjectionMatrix();
  if (FILM) LIVE = null; else { const cap = document.querySelector('.cap').getBoundingClientRect(); LIVE = { free: clamp((cap.top - 10) / H, 0.45, 1) }; }
}

// ---------- the timeline ----------
const orbit = { yaw: 0, pitch: 0 };
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), LOOK = new THREE.Vector3(), UPV = new THREE.Vector3(), M4 = new THREE.Matrix4(), QY = new THREE.Quaternion(), QX = new THREE.Quaternion(), AX = new THREE.Vector3();
// the kick the cones follow: every beat while the groove runs, nothing in the break but a tremble that follows the snare roll, then the drop
function kick(t) { const n = Math.floor(t / B + 1e-6), ph = t - n * B;
  if (t >= T.cutC && t < T.drop) { const r = clamp((t - T.roll) / (T.drop - T.roll)); return r > 0 ? (0.1 + 0.34 * r) * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 * (r < 0.5 ? 2 : r < 0.8 ? 4 : 8) / B)) : 0; }
  return Math.exp(-ph * 7) * (n === 12 ? 1.8 : n > 12 ? 1.15 : 1); }
// a wide shot of the tower: az (angle round it, 0 = dead ahead), camY (lens height), fit (metres of height to hold), aim (height it looks at)
function wide(az, camY, fit, aim, fov) {
  camera.fov = fov; const hv = THREE.MathUtils.degToRad(fov / 2), free = LIVE ? LIVE.free : 1, d = fit / (2 * Math.tan(hv) * free) * (camera.aspect > 1.45 ? 0.82 : 1);
  az += orbit.yaw; camera.position.set(Math.sin(az) * d + 0.3, Math.max(0.5, camY + orbit.pitch * 14), Math.cos(az) * d);
  LOOK.set(0.3, aim - (1 - free) * Math.tan(hv) * d, 0); camera.up.set(0, 1, 0); camera.lookAt(LOOK);
}
const freeLook = () => { if (!orbit.yaw && !orbit.pitch) return; QY.setFromAxisAngle(AX.set(0, 1, 0), -orbit.yaw); QX.setFromAxisAngle(AX.set(1, 0, 0), -orbit.pitch); camera.quaternion.premultiply(QY).multiply(QX); };

// the extra buffers the finished look needs, in order: shadow, depth, occlusion, the floor's mirror, the smoke
function finishFrame(t, { k, hit, glow, dim, brk, rise }) { const on = look.on;
  const ride = t >= T.cutB && t < T.drop ? 1 : 0;      // on the track the lens is close and the key is behind the tower: open the room up a little
  key.intensity *= ride ? 3.4 : 2.3; sideL.intensity *= ride ? 0.8 : 0.42; rimR.intensity *= ride ? 1 : 0.5; throat.intensity *= 0.7; hemi.intensity = (ride ? 9 : 1.4) * dim; scene.environmentIntensity *= ride ? 1 : 0.62; poolU.uGlow.value = glow * (on.reflect ? 0.45 : 1);
  renderer.shadowMap.needsUpdate = true; grade.uniforms.uSeed.value = Math.round(t * 30) % 97; wetU.uTime.value = t; wetU.uShake.value = k * 0.5 + hit;
  if (on.fog || (on.ao && !lite)) depth.render(renderer, scene, camera);
  if (on.ao && !lite) ao.render(renderer);
  if (on.reflect) mirror.render(renderer, scene, camera, 0, () => { floor.visible = pool.visible = false; wetU.uMir.value = noiseTex; }, () => { floor.visible = pool.visible = true; wetU.uMir.value = mirror.rt.texture; });
  if (on.fog) { fogU.uTime.value = t; fogU.uGlow.value = glow; fogU.uAmt.value = 1 + 0.35 * rise + 0.45 * hit; fogU.uAmb.value = dim * (brk ? 2.2 : ride ? 1.7 : 1); fogU.uKey.value.copy(key.position); fogU.uKeyC.value = coneU; fogU.uShOn.value = on.shadows && key.shadow.map ? 1 : 0; if (key.shadow.map) fogU.uSh.value = key.shadow.map.texture;
    beams.forEach((b, i) => { beamD[i].set(0, 1, 0).applyQuaternion(b.core.quaternion); fogU.uBI.value[i] = b.core.material.color.r / 2.6; }); fog.render(renderer, camera); }
}

function seek(t) {
  t = clamp(t, 0, DUR); const k = kick(t), td = t - T.drop, tl = t - T.logo, dropped = td >= 0, portrait = camera.aspect < 0.8;
  const brk = t >= T.cutC && !dropped, rise = brk ? clamp((t - T.cutC) / (T.drop - T.cutC)) : 0;
  const dim = tl >= 0 ? lerp(1, 0.36, out3(tl / 0.35)) : 1;                                      // the room drops back when the logo comes on
  const hit = dropped ? Math.exp(-td * 3.2) : 0;
  const glow = (brk ? 0.22 + 0.75 * rise * rise + 0.5 * k : 0.5 + 1.25 * k + 1.2 * hit) * dim;

  // the speakers
  for (const c of cones) { c.move.position.z = c.R * c.throw * k * 1.6 - c.R * 0.02; c.mat.uniforms.uGlow.value = glow; c.mat.uniforms.uDim.value = dim; }
  throat.intensity = 26 * glow; sideL.intensity = (48 + 40 * k) * dim * (brk ? 0.5 + 0.5 * rise : 1); rimR.intensity = (16 + 18 * k) * dim * (brk ? 0.4 : 1); key.intensity = 260 * dim * (brk ? 0.55 : t >= T.cutB && t < T.cutC ? 0.6 : 1);
  scene.environmentIntensity = (0.85 + 0.25 * k + 0.3 * hit) * lerp(1, 0.5, 1 - dim) * (brk ? 0.7 : 1);
  poolU.uGlow.value = glow; poolU.uRing.value = dropped && td < 1.6 ? td : -1;
  stripMat.color.setRGB(2 * (0.45 + 0.55 * k + (brk ? rise : 0)) * dim, 0.09 * dim, 0.06 * dim); neonU.uTime.value = t; neonU.uGain.value = (0.7 + 0.5 * k + (brk ? rise : 0) + hit) * dim;
  smokeU.uTime.value = t; smokeU.uGlow.value = glow; smokeU.uDim.value = dim; smokeU.uAmt.value = 1 + 0.5 * rise + 0.5 * hit;
  bloom.strength = (0.45 + 0.3 * hit + 0.1 * k) * lerp(1, 0.75, 1 - dim);

  // the train
  const u = trainU(t);
  for (let i = 0; i < CARS; i++) { frame(u - i * GAP / LEN, FA); M4.makeBasis(FA.b, FA.n, FA.t).setPosition(V.copy(FA.p).addScaledVector(FA.n, 0.06)); train[i].matrix.copy(M4); train[i].matrixWorldNeedsUpdate = true; }
  frame(u, FA); head.position.copy(FA.p).addScaledVector(FA.t, 0.9).addScaledVector(FA.n, 0.4); head.intensity = 5 * dim;

  // lasers: slow sweeps on the groove, drawn up to the top of the tower in the break, thrown wide on the drop
  for (let i = 0; i < beams.length; i++) { const b = beams[i];
    const sweep = Math.sin(t / B * Math.PI / 2 * b.sp + b.ph), fan = dropped ? 1 + 0.9 * Math.exp(-td * 1.4) : 1;
    let yaw = b.yaw + b.sw * sweep * fan, pitch = b.pitch + 0.12 * Math.sin(t * 0.9 + b.ph * 2) * fan;
    V.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw));
    if (brk) { V2.set(0.8, 17.5 + 4 * rise, 0.2).sub(b.o).normalize(); V.lerp(V2, i < 2 ? 0 : smooth(rise * 1.4)).normalize(); if (i < 2) V.set(Math.cos(t * 3 + i * 3.1) * 0.25 * (1 - rise), 1, Math.sin(t * 3 + i * 3.1) * 0.25 * (1 - rise)).normalize(); }
    b.core.quaternion.setFromUnitVectors(AX.set(0, 1, 0), V);
    const on = (brk ? 0.25 + 0.75 * rise : 0.62 + 0.38 * k + 0.9 * hit) * dim * (tl >= 0 ? lerp(1, 0.35, out3(tl / 0.35)) : 1) * (dropped && td < 0.5 && i % 2 ? 0.4 + 0.6 * Math.round(0.5 + 0.5 * Math.sin(td * 60)) : 1);
    b.core.scale.set(0.017, 70, 0.017); b.core.material.color.setRGB(2.6 * on, 0.1 * on, 0.07 * on); b.halo.material.color.setRGB(0.12 * on, 0.005 * on, 0.004 * on); }

  // camera
  if (t < T.cutB) {              // A: the picture's view, low and looking up, as the train comes past the big cone
    const s = t / T.cutB; wide(lerp(0.44, 0.3, s), 1.4, lerp(19, 17.6, out3(s)), 7.9, portrait ? 50 : camera.aspect < 1.45 ? 46 : 36);
  } else if (t < T.cutC) {       // B: on the track behind the train, riding up the spiral
    camera.fov = portrait ? 70 : camera.aspect < 1.45 ? 60 : 50; const s = (t - T.cutB) / (T.cutC - T.cutB);
    frame(u - lerp(7.0, 6.2, s) / LEN, FA); frame(u - 1.2 / LEN, FB);
    camera.position.copy(FA.p).addScaledVector(FA.n, lerp(1.9, 1.6, s)).addScaledVector(V.set(FA.p.x, 0, FA.p.z).normalize(), 1.0);
    UPV.copy(FA.n).multiplyScalar(0.55).add(V.set(0, 0.45, 0)).normalize(); camera.up.copy(UPV);
    LOOK.copy(FB.p).addScaledVector(FB.n, 0.35).lerp(V.set(0, FB.p.y + 0.6, 0), 0.16); camera.lookAt(LOOK); freeLook();
  } else if (!dropped) {         // C: the break. A crane outside the spiral, under the train, climbing with it to the top
    camera.fov = portrait ? 58 : camera.aspect < 1.45 ? 52 : 40; const s = (t - T.cutC) / (T.drop - T.cutC);
    frame(u, FA); const ang = Math.atan2(FA.p.z, FA.p.x) + lerp(0.75, 0.3, s) + orbit.yaw, r = lerp(12.5, 10, s) * (camera.aspect > 1.45 ? 1.15 : 1);
    camera.position.set(Math.cos(ang) * r, Math.max(0.6, FA.p.y - lerp(3.4, 1.6, s) + orbit.pitch * 10), Math.sin(ang) * r);
    camera.up.set(0, 1, 0); LOOK.set(FA.p.x * 0.55, FA.p.y + lerp(0.2, 0.9, s), FA.p.z * 0.55); camera.lookAt(LOOK);
  } else {                       // D: the drop, wide, then the room falls back for the logo
    const s = td / (DUR - T.drop); wide(lerp(-0.34, -0.16, out3(s * 1.3)), lerp(1.2, 1.5, s), lerp(18, 20.5, out3(s * 1.5)), lerp(7.4, 8, out3(s * 1.5)), portrait ? 50 : camera.aspect < 1.45 ? 46 : 36);
    const sh = Math.exp(-td * 6) * 0.12; camera.position.x += Math.sin(td * 70) * sh; camera.position.y += Math.cos(td * 83) * sh;      // the hit shakes the lens
  }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  if (look.any) finishFrame(t, { k, hit, glow, dim, brk, rise });
  composer.render();
  if (tl >= 0) {
    const free = LIVE ? LIVE.free : 1, lw = (FILM ? F.logoW * W : Math.min(W * 0.7, free * H * 0.6 * LOGO.aspect)) * (0.86 + 0.14 * out5(tl / 0.45));
    const lx = W / 2, ly = H * (1 - (FILM ? F.logoY : free * 0.47));
    logo.position.set(lx, ly, 0); logo.scale.setScalar(lw);
    shade.position.set(lx, ly, -1); shade.scale.set(lw * 2.1, lw * 2.1 / LOGO.aspect * 1.3, 1); shade.material.uniforms.uA.value = 0.74 * out3(tl / 0.3);
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(over, ortho); renderer.autoClear = true;
  }
  if (FILM) {
    const kp = out5((t - T.place) / 0.6), kc = out5((t - T.cta) / 0.6);
    el.place.style.visibility = t >= T.place ? 'visible' : 'hidden'; el.place.style.transform = `translate(-50%, -50%) translate(0px, ${F.place * H}px)`; el.place.firstElementChild.style.transform = `translateY(${(1 - kp) * 115}%)`;
    el.cta.style.visibility = t >= T.cta ? 'visible' : 'hidden'; el.cta.style.transform = `translate(-50%, -50%) translate(0px, ${(F.cta + (1 - kc) * 0.035) * H}px)`; el.cta.style.clipPath = `inset(0 0 ${(1 - kc) * 100}% 0 round 99em)`;
  }
}

// ---------- run ----------
dress();
const fonts = FILM ? Promise.race([Promise.all([document.fonts.load('900 40px Archivo'), document.fonts.load('700 30px Archivo'), document.fonts.ready]), new Promise((r) => setTimeout(r, 6000))]) : Promise.resolve();
resize();
const SHARED = new URL('../../motion/shared/', import.meta.url).href;
if (FILM) window.studio = {
  width: F.w, height: F.h, fps: 30, duration: DUR, ready: fonts.then(() => { resize(); seek(0); }), seek,
  hits: [T.cutB, T.cutC, T.drop, T.logo, T.place, T.cta, ...Array.from({ length: 20 }, (_, i) => beat(i))],
  probe: (t) => { seek(t); frame(trainU(t), FA); return { t, cam: camera.position.toArray(), train: FA.p.toArray(), kick: kick(t) }; },
  // the score: the 124 bpm house groove, a break while the train climbs (chain clacks, a riser, a snare roll), the drop at the top
  wav: async () => { const [{ score }, h] = await Promise.all([import(SHARED + 'sound.js'), import(SHARED + 'house.js')]);
    return score(DUR, (k) => {
      k.air(0, DUR, 0.4);
      h.groove(k, { from: 0, to: h.beat(20), breaks: [[h.beat(8), h.beat(12)]], kick: 1, bass: 0.9, stab: 0.55 });
      k.whoosh(h.beat(1.2), 0.7, 0.4, 1, -0.5); k.whoosh(h.beat(4) - 0.2, 0.5, 0.35, 1, 0.3);                    // the train past the lens, then the cut onto the track
      for (let i = 0; i < 16; i++) k.clack(h.beat(8) + i * h.B / 4 * (1 + i * 0.012), 0.34 + i * 0.012, i % 2 ? 0.3 : -0.3);   // the climb
      k.riser(h.beat(8.5), h.beat(12), 0.45); h.roll(k, h.beat(10), h.beat(12), 0.55);
      h.drop(k, h.beat(12), 1); k.whoosh(h.beat(12) + 0.05, 1.1, 0.5, -1, 0.2);                                    // the top, and the dive down the back
      k.thunk(h.beat(14), 0.8); k.hum(h.beat(14), DUR, 0.35, 0.04);                                              // the logo comes on
      k.tap(h.beat(15), 0.5); k.tap(h.beat(16), 0.65);
    }, { seed: 124, wet: 0.15 }); },
};

if (FILM) {
  let last = 0; const pin = q.has('t') ? parseFloat(q.get('t')) : null; window.redraw = () => { resize(); seek(last); };
  addEventListener('resize', () => { if (!SHOOT) { resize(); seek(last); } });
  await window.studio.ready; root.classList.add('ready');
  if (pin !== null) seek(last = pin);
  else if (!SHOOT) { const t0 = performance.now(); const loop = (n) => { seek(last = ((n - t0) / 1000) % (DUR + 0.6)); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
} else {
  // LIVE: the same seek on a looping clock. Drag to look around a little; it eases back. Pauses when hidden; reduced motion gets one still.
  const STILL = beat(1.6), pin = q.has('t') ? parseFloat(q.get('t')) : REDUCED ? STILL : null;
  let clock = pin ?? 0, prev = 0, raf = 0, dragging = false, px = 0, py = 0;
  const draw = () => seek(clock % DUR);
  const speed = pace({ canLite: !PHONE, apply: (k, l) => { quality = k; if (!PHONE && lite !== l) { lite = l; dress(); } resize(); } });      // fewer pixels when the machine is late
  if (pin === null && (speed.k < 1 || speed.lite)) { quality = speed.k; lite = PHONE || speed.lite; dress(); resize(); }
  window.redraw = () => { speed.reset(); resize(); draw(); };
  const tick = (n) => { raf = 0; const ms = n - prev, dt = Math.min(0.1, ms / 1000 || 0); prev = n;
    if (pin === null) clock += dt;
    if (!dragging) { const e = Math.exp(-dt / 2.2); orbit.yaw *= e; orbit.pitch *= e; if (Math.abs(orbit.yaw) + Math.abs(orbit.pitch) < 0.002) orbit.yaw = orbit.pitch = 0; }
    draw();
    if (pin === null) speed.tick(ms);
    if (pin === null || dragging || orbit.yaw || orbit.pitch) play(); };
  const play = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else { prev = performance.now(); play(); } });
  addEventListener('resize', () => { resize(); draw(); });
  stage.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; py = e.clientY; stage.classList.add('drag'); stage.setPointerCapture(e.pointerId); prev = performance.now(); play(); });
  stage.addEventListener('pointermove', (e) => { if (!dragging) return; orbit.yaw = clamp(orbit.yaw - (e.clientX - px) * 0.005, -0.7, 0.7); orbit.pitch = clamp(orbit.pitch + (e.clientY - py) * 0.003, -0.25, 0.3); px = e.clientX; py = e.clientY; if (pin !== null) draw(); });
  const end = () => { dragging = false; stage.classList.remove('drag'); }; stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  draw(); root.classList.add('ready'); prev = performance.now(); if (pin === null) play();
  document.fonts.ready.then(() => { resize(); draw(); });
}
