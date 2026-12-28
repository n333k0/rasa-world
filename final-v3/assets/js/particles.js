// RASA World, the final site (2026-12-09): one field of particles that travels the whole page (owner: "eliminate the WebGL
// 3D world, make it all particles... super neat, like gather.be-of-dao.com... the box turns into the world... particles at
// the bottom too"). It replaces the glass world (world2.js) and the starburst (burst.js).
//  - About 110k points (36k on a phone). Every point has a place in each shape, so a shape never vanishes: it re-forms.
//  - Shapes: 0 the world (land bright, sea faint, lit from the upper left), 1 the RASA mark, 2 a cube, 3 a galaxy,
//    4 the flat map (the same points as the world, unwrapped onto the footprint map), 5 a ring (the portals),
//    6 a horizon (a sea of points at the close), 7 dust (the field that keeps you company between chapters).
//  - Each section says which shape it wants and where (DIRECTOR below); points glide there, a few at a time.
//  - In the hero, the HUD: the three names on the world, with lines to their points; they light the world when hovered.
// Drawn on its own fixed canvas (.pt) in screen pixels. Reads window.RW (hero progress, the hero circle, the portal).
// owner (12-15, speed): only the parts of three.js this file uses, minified (1.27 MB -> 476 KB); source: vendor-src/three.module.js (r169), rebuilt with esbuild
import * as THREE from '../vendor/three/three.min.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RW = window.RW || (window.RW = {});
const root = document.documentElement;
const BASE = new URL('../../', import.meta.url).href;
// v2 (/final-v2/): floating worlds instead of the Earth in the hero, RASA things under "Demand more from life"
const V2 = root.classList.contains('fv2') || /\/final(-v2)?\//.test(location.pathname);
// /final/ keeps the pixel Earth (land in dots) as the world; /final-v2/ the patterned planet. Both: one world, three universes
const EARTH = V2 && !root.classList.contains('fplanet') && !/\/final-v2\//.test(location.pathname);   // the site's root, wherever it is hosted

let cv = $('canvas.pt');
if (!cv) { cv = document.createElement('canvas'); cv.className = 'pt'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv); }
const okGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
if (!okGL) { root.classList.add('no-pt'); throw new Error('RASA World: no WebGL, the particles stay off'); }
root.classList.add('pt-on');

const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, powerPreference: 'high-performance' });
R.setClearColor(0, 0);
const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -4000, 4000);

/* ---------------------------------------------------------------- the shapes */
const phone = innerWidth < 720;
const N = phone ? 30000 : (V2 ? 76000 : 90000);   // owner, 2026-12-09: "make the site run as fast as you can"
const NS = 12;
const SH = Array.from({ length: NS }, () => new Float32Array(N * 4));
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const rnd = Math.random;
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
const ll2v = (lon, lat) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
// the footprint map's frame (world-dots.svg): equirectangular, 75°N to 52°S, 1000 x 353
const MAP_TOP = 75, MAP_BOT = -52, MAP_AR = 353 / 1000;
const mapXY = (lon, lat) => [lon / 180, ((lat - (MAP_TOP + MAP_BOT) / 2) / ((MAP_TOP - MAP_BOT) / 2)) * MAP_AR];
const LAND_SHARE = .64;

function setWorld(i, lon, lat, land) {
  const [x, y, z] = ll2v(lon, lat), r = 1 + (land ? .004 : 0);
  SH[0].set([x * r, y * r, z * r, land ? 1 : .16], i * 4);
  const [mx, my] = mapXY(lon / D2R, lat / D2R), inMap = lat / D2R < MAP_TOP && lat / D2R > MAP_BOT;
  SH[4].set([mx, my, (rnd() - .5) * .01, inMap ? (land ? 1 : .035) : 0], i * 4);
}
function randLL() { const u = rnd() * 2 - 1; return [rnd() * TAU - Math.PI, Math.asin(u)]; }

for (let i = 0; i < N; i++) {
  const o = i * 4;
  // world (refined once the land mask has loaded)
  const [lo, la] = randLL(); setWorld(i, lo, la, i < N * LAND_SHARE);
  // RASA mark: the sphere until the logo is sampled
  SH[1].set(SH[0].subarray(o, o + 4), o);
  // cube: bright edges, faces filled on a fine grid
  {
    const h = .64, e = rnd();
    let x, y, z, w;
    if (e < .22) { const ax = Math.floor(rnd() * 3), s1 = rnd() < .5 ? -h : h, s2 = rnd() < .5 ? -h : h, t = (rnd() * 2 - 1) * h;
      [x, y, z] = ax === 0 ? [t, s1, s2] : ax === 1 ? [s1, t, s2] : [s1, s2, t]; w = 1; }
    else { const f = Math.floor(rnd() * 6), q = v => Math.round(v * 22) / 22, a = q((rnd() * 2 - 1)) * h, b = q((rnd() * 2 - 1)) * h, s = f % 2 ? h : -h;
      [x, y, z] = f < 2 ? [s, a, b] : f < 4 ? [a, s, b] : [a, b, s]; w = .55; }
    SH[2].set([x, y, z, w], o);
  }
  // galaxy: two arms and a bright core
  {
    const arm = i % 2, t = Math.pow(rnd(), .72), r = .08 + t * 1.25, a = arm * Math.PI + t * 4.6 + gauss() * .32 * (1.1 - t);
    const core = rnd() < .12;
    const rr = core ? Math.abs(gauss()) * .22 : r;
    SH[3].set([Math.cos(a) * rr, gauss() * .05 * (1.3 - t), Math.sin(a) * rr, core ? 1 : .35 + (1 - t) * .5], o);
  }
  // ring: a crisp rim with a soft halo
  {
    const a = rnd() * TAU, halo = rnd() < .25;
    if (V2) {   // owner, 2026-12-09: "more particle-y", not a white line competing with the text: a loose band of points
      const r = 1 + gauss() * (halo ? .22 : .06);
      SH[5].set([Math.cos(a) * r, Math.sin(a) * r, gauss() * .05, halo ? .12 : .3 + rnd() * .45], o);
    } else {
      const r = 1 + (halo ? gauss() * .08 : gauss() * .008);
      SH[5].set([Math.cos(a) * r, Math.sin(a) * r, gauss() * .02, halo ? .25 : 1], o);
    }
  }
  // horizon: a grid of points on a plane (the waves are added in the shader)
  {
    const row = Math.round((rnd() * 2 - 1) * 40), gz = row / 40, gx = (Math.round((rnd() * 2 - 1) * 90) + (row & 1) * .5) / 90 * 1.55;
    SH[6].set([gx, 0, gz, rnd() < .55 ? .9 : 0], o);
  }
  // dust: a sparse field (most points rest invisible)
  SH[7].set([rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, rnd() < (phone ? .05 : .03) ? .55 + rnd() * .45 : 0], o);
  // v2's system (owner, 2026-12-09: "a circle with other circles floating around, not pointing at a part of the world"):
  // a patterned planet with three moons (the three names) and two small satellites. xyz is the point's place on its own
  // body; w carries the body (0 the planet, 1-5 the moons) and the brightness: w = body * 10 + brightness.
  {
    const e = rnd(), body = e < .7 ? 0 : e < .8 ? 1 : e < .9 ? 2 : 3;   // the world and its three universes, nothing else
    const rad = [.6, .15, .12, .135, .055, .045][body];
    const u = rnd() * 2 - 1, th = rnd() * TAU, la = Math.asin(u), r = Math.sqrt(1 - u * u);
    let b;
    if (body === 0) { const band = .5 + .5 * Math.cos(la * 16); b = band > .62 ? 1 : (Math.abs(Math.sin(th * 6)) > .97 ? .7 : .16); }
    else if (body <= 3) b = rnd() < .8 ? 1 : .4; else b = .9;
    SH[8].set([Math.cos(th) * r * rad, u * rad, Math.sin(th) * r * rad, body * 10 + b], o);
  }
  SH[9].set(SH[1].subarray(o, o + 4), o); SH[10].set(SH[1].subarray(o, o + 4), o);
  // 11, Tabulah (owner, 2026-12-09: the particles become the Tabulah graphic): a halftone sphere of guests on the left splits
  // into four streams (w 20+), small spheres ride them (w 40+), and they run into a gridded platform with a wall on the right.
  // Streams and riders move in the shader (FLOW below); xyz of a stream point is (its place along the stream, jitter, jitter).
  {
    // owner, 2026-12-09: "one platform behind every RASA experience". A wide dotted platform seen in perspective under the title,
    // the experiences as small spheres floating in an arc above it, each joined to the platform by a line that pulses upward.
    // Soft like the other shapes (no bright edge). Pillars: w 20 + id*2 + b; pulses: w 40 + id*2 + b (moved in the shader).
    const e = rnd(), EX = i => { const q = i / 6; return [-1.14 + i * .38, .56 + .07 * Math.sin(Math.PI * q), .07 + .022 * Math.sin(Math.PI * q)]; };   // owner (12-10): a funnel, the spheres wide and high, long threads down to a small platform
    if (e < .4) { const ring = rnd() < .55, ry = .22 * .5, cy = -.32, PR = .5;
      if (ring) { const k = 1 + Math.floor(rnd() * 5), r = k / 5, th = rnd() * TAU; SH[11].set([Math.cos(th) * r * PR, cy + Math.sin(th) * r * ry, 0, (.12 + .2 * (Math.sin(th) < 0 ? 1 : .55)) * (1.1 - r * .45)], o); }
      else { const sp = Math.floor(rnd() * 16) / 16 * TAU, r = .08 + rnd() * .92; SH[11].set([Math.cos(sp) * r * PR, cy + Math.sin(sp) * r * ry, 0, .1 + .14 * (1 - r)], o); } }
    else if (e < .72) { const i = Math.floor(rnd() * 7), [x, y, r] = EX(i), u = rnd() * 2 - 1, th = rnd() * TAU, rr = Math.sqrt(1 - u * u), n = [Math.cos(th) * rr, u, Math.sin(th) * rr];
      const sh = Math.max(0, n[0] * -.5 + n[1] * .55 + n[2] * .67); SH[11].set([x + n[0] * r, y + n[1] * r, 0, n[2] < 0 ? 0 : .16 + sh * .9], o); }
    else if (e < .93) { const id = Math.floor(rnd() * 7); SH[11].set([rnd(), gauss() * .003, 0, 20 + id * 2 + (rnd() < .5 ? .55 : .25)], o); }
    else { const id = Math.floor(rnd() * 7); SH[11].set([gauss() * .008, gauss() * .008, 0, 40 + id * 2 + .2 + rnd() * .6], o); }
  }
}

const geo = new THREE.BufferGeometry();
SH.forEach((s, k) => geo.setAttribute(k ? 'aS' + k : 'position', new THREE.BufferAttribute(s, 4)));
const R4 = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) R4[i] = rnd();
geo.setAttribute('aRnd', new THREE.BufferAttribute(R4, 4));

const U = {
  uFrom: { value: 7 }, uTo: { value: 7 }, uK: { value: 1 },
  uCA: { value: new THREE.Vector3() }, uCB: { value: new THREE.Vector3() }, uSA: { value: 1 }, uSB: { value: 1 }, uFA: { value: 0 }, uFB: { value: 0 },
  uRA: { value: new THREE.Matrix3() }, uRB: { value: new THREE.Matrix3() },
  uTime: { value: 0 }, uDpr: { value: 1 }, uPtr: { value: new THREE.Vector2(-1e4, -1e4) }, uView: { value: new THREE.Vector2(1, 1) },
  uScroll: { value: 0 }, uHi: { value: new THREE.Vector4(0, 0, 1, 0) }, uPt: { value: 1 },
  uGain: { value: V2 ? 1.25 : 1 }, uStag: { value: V2 ? .16 : .42 }, uFly: { value: V2 ? 8 : 22 },
  uMoon: { value: Array.from({ length: 5 }, () => new THREE.Vector3()) }, uHiId: { value: 0 },
};
const mat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: U,
  vertexShader: /* glsl */`
    attribute vec4 aS1, aS2, aS3, aS4, aS5, aS6, aS7, aS8, aS9, aS10, aS11; attribute vec4 aRnd;
    uniform float uStag, uFly, uGain; uniform float uFrom, uTo, uK, uSA, uSB, uFA, uFB, uTime, uDpr, uScroll, uPt;
    uniform vec3 uCA, uCB; uniform mat3 uRA, uRB; uniform vec2 uPtr, uView; uniform vec4 uHi; uniform vec3 uMoon[5]; uniform float uHiId;
    varying float vA; varying vec3 vCol; varying float vCore;
    vec4 shape(float s) {
      vec4 v = s < .5 ? vec4(position, 0.) : s < 1.5 ? aS1 : s < 2.5 ? aS2 : s < 3.5 ? aS3 : s < 4.5 ? aS4 : s < 5.5 ? aS5 : s < 6.5 ? aS6 : s < 7.5 ? aS7 : s < 8.5 ? aS8 : s < 9.5 ? aS9 : s < 10.5 ? aS10 : aS11;
      if (s < .5) v.w = aS1.w * 0. + v.w;                                   // (position.w is not passed: rebuilt below)
      return v;
    }
    // world's brightness travels in position.w? three passes 'position' as vec3, so the world's w sits in aRnd-free slot:
    // we keep it in aS1 until the logo is sampled, then the world uses its own copy below
    vec3 holo(float t) { t = fract(t) * 5.;
      vec3 c0 = vec3(.71, .61, 1.), c1 = vec3(.56, .83, 1.), c2 = vec3(.79, .97, .89), c3 = vec3(1., .84, .66), c4 = vec3(1., .62, .85);
      return t < 1. ? mix(c0, c1, t) : t < 2. ? mix(c1, c2, t - 1.) : t < 3. ? mix(c2, c3, t - 2.) : t < 4. ? mix(c3, c4, t - 3.) : mix(c4, c0, t - 4.); }
    float body(vec4 v, float s) { return s > 7.5 && s < 8.5 ? floor(v.w / 10. + .001) : 0.; }
    float bri(vec4 v, float s) {
      if (s > 10.5 && v.w >= 20.) { float b = mod(v.w - 20., 2.); float id = floor((v.w - (v.w >= 40. ? 40. : 20.)) / 2.); float t = fract(floor(aRnd.y * 2.) / 2. + id * .37 + uTime * .16); return v.w >= 40. ? b * sin(3.14159 * t) : b * (.55 + .45 * sin(3.14159 * v.x)); }
      return v.w - body(v, s) * 10.; }
    vec3 bz(vec3 a, vec3 b, vec3 c, vec3 d, float t) { float u = 1. - t; return u*u*u*a + 3.*u*u*t*b + 3.*u*t*t*c + t*t*t*d; }
    vec3 flowAt(float id, float t) {
      float q = id / 6., x = -1.14 + id * .38, y = .56 + .07 * sin(3.14159 * q), r = .07 + .022 * sin(3.14159 * q);
      return mix(vec3(x * .3, -.3, 0.), vec3(x, y - r, 0.), t);
    }
    float isSolid(float s) { return (s < .5 || (s > 1.5 && s < 2.5) || (s > 7.5 && s < 8.5)) ? 1. : 0.; }
    vec3 place(vec4 v, float s, mat3 Rm, vec3 C, float S, out float depth, out float lit) {
      vec3 p = v.xyz;
      if (s > 7.5 && s < 8.5) {                                            // v2's system: each body lit and shaded on its own
        float id = body(v, s); vec3 l = p, c = vec3(0.);
        if (id < .5) { float a = uTime * .12; l = vec3(l.x * cos(a) + l.z * sin(a), l.y, -l.x * sin(a) + l.z * cos(a)); }
        else { int j = int(id + .5) - 1; c = j == 0 ? uMoon[0] : j == 1 ? uMoon[1] : j == 2 ? uMoon[2] : j == 3 ? uMoon[3] : uMoon[4]; }
        vec3 cr = Rm * c, n = normalize(Rm * l + 1e-5); p = cr + Rm * l;
        depth = n.z * .5 + .5;
        lit = .28 + .95 * clamp(dot(n, normalize(vec3(-.55, .6, .75))), 0., 1.);
        if (id > .5 && cr.z < 0. && length(cr.xy) < .6) lit *= .12;          // a moon passing behind the planet
        return vec3(C.x + p.x * S, C.y - p.y * S, p.z * S);
      }
      if (s > 10.5 && v.w >= 20.) {                                       // Tabulah: streams and their riders move
        float rider = step(40., v.w), id = floor((v.w - (rider > .5 ? 40. : 20.)) / 2.);
        float t = rider > .5 ? fract(floor(aRnd.y * 2.) / 2. + id * .37 + uTime * .16) : v.x;
        p = flowAt(id, t) + (rider > .5 ? v.xyz : vec3(v.y, 0., v.z));
      }
      if (s > 6.5 && s < 7.5) {                                          // dust: fills the screen and drifts with the scroll
        p.y = mod(p.y + 1. - uScroll * .00022 * (.4 + aRnd.x), 2.) - 1.;
        p.xy += .02 * vec2(sin(uTime * .21 + aRnd.y * 40.), cos(uTime * .17 + aRnd.z * 40.));
        depth = p.z * .5 + .5; lit = 1.;
        return vec3(C.x + p.x * uView.x * .5 * 1.04, C.y - p.y * uView.y * .5 * 1.04, 0.);
      }
      if (s > 5.5 && s < 6.5) {                                            // horizon: slow swell
        p.x *= 1. + p.z * .4;                                              // nearer rows spread wider (a touch of perspective)
        p.y = .07 * sin(p.x * 3.1 + uTime * .55) + .05 * sin(p.z * 6.3 - uTime * .8 + p.x * 1.7) + .025 * sin(p.x * 9. + p.z * 4. + uTime);
      }
      p = Rm * p;
      depth = clamp(p.z * .5 + .5, 0., 1.);
      // lit from the upper left, as a solid body (world, cube, ring)
      vec3 n = normalize(p + 1e-4);
      lit = (s < .5 || (s > 1.5 && s < 2.5)) ? .28 + .95 * clamp(dot(n, normalize(vec3(-.55, .6, .75))), 0., 1.) : 1.;
      return vec3(C.x + p.x * S, C.y - p.y * S, p.z * S);
    }
    void main() {
      vec4 a = shape(uFrom), b = shape(uTo);
      float k = smoothstep(aRnd.x * uStag, 1. - uStag + aRnd.x * uStag, uK);   // points leave at different times
      float dA, dB, lA, lB;
      vec3 pa = place(a, uFrom, uRA, uCA, uSA, dA, lA), pb = place(b, uTo, uRB, uCB, uSB, dB, lB);
      vec3 s = mix(pa, pb, k);
      // in flight: a gentle sideways curl rather than an explosion
      float fly = sin(3.14159 * k);
      s.xy += fly * uFly * vec2(sin(aRnd.y * 6.28 + uTime * .4), cos(aRnd.z * 6.28 + uTime * .3)) * (.4 + aRnd.w);
      // the pointer parts the field
      vec2 dp = s.xy - uPtr; float pd = length(dp); s.xy += dp / max(pd, 1.) * 26. * exp(-pd * pd / 7000.);
      gl_Position = projectionMatrix * viewMatrix * vec4(s.x, -s.y, 0., 1.);
      float depth = mix(dA, dB, k), lit = mix(lA, lB, k);
      float w = mix(bri(a, uFrom) * uFA, bri(b, uTo) * uFB, k);
      // the back of a solid body is barely there, so it reads as solid (Gather's look)
      float solid = mix(isSolid(uFrom), isSolid(uTo), k);
      float back = mix(1., smoothstep(.22, .62, depth), solid);
      // a highlighted place on the world (HUD hover)
      float hi = 0.;
      if (uHi.w > 0. && uTo < .5) { vec3 q = normalize(uRB * b.xyz); hi = uHi.w * smoothstep(.965, .998, dot(q, normalize(uHi.xyz))); }
      if (uHiId > .5 && uTo > 7.5 && uTo < 8.5 && abs(body(b, uTo) - uHiId) < .5) hi = 1.;
      float sp = aRnd.y > .992 ? 1.9 : 1.;
      gl_PointSize = uDpr * uPt * (1.15 + aRnd.y * .9) * sp * (.75 + depth * .45) * (1. + hi * .6);
      vec3 cream = vec3(.96, .94, .9);
      vCol = mix(cream, holo(aRnd.z * .6 + s.x / uView.x * .5 + s.y / uView.y * .3 + uTime * .03), .34 + .25 * aRnd.w + hi * .5);
      vA = uGain * w * lit * back * (.62 + .38 * sin(uTime * 1.6 + aRnd.w * 60.) * .5 + .19) * (1. + fly * .5) * (1. + hi * 1.6);
      vCore = sp;
    }`,
  fragmentShader: /* glsl */`
    varying float vA; varying vec3 vCol; varying float vCore;
    void main() { float d = length(gl_PointCoord - .5); if (d > .5) discard;
      float a = vA * (smoothstep(.5, .12, d));
      gl_FragColor = vec4(vCol * a, a); }`,
});
// the world keeps its own brightness (three.js hands 'position' over as a vec3): store it in a 9th attribute
const WW = new Float32Array(N); for (let i = 0; i < N; i++) WW[i] = SH[0][i * 4 + 3];
geo.setAttribute('aW0', new THREE.BufferAttribute(WW, 1));
mat.vertexShader = mat.vertexShader
  .replace('attribute vec4 aRnd;', 'attribute vec4 aRnd; attribute float aW0;')
  .replace('if (s < .5) v.w = aS1.w * 0. + v.w;', 'if (s < .5) v.w = aW0;');
const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);

/* ---------------------------------------------------------------- refine the world from the land mask, sample the logo */
function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }); }
loadImg(BASE + '../final/assets/img/land-mask.png').then(im => {
  const W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data;
  const land = (lon, lat) => { const px = Math.floor(((lon / Math.PI + 1) / 2) * W) % W, py = clamp(Math.floor((.5 - lat / Math.PI) * H), 0, H - 1); return d[(py * W + px) * 4] > 127; };
  for (let i = 0; i < N; i++) {
    const wantLand = i < N * LAND_SHARE; let lo, la, t = 0;
    do { [lo, la] = randLL(); t++; } while (land(lo, la) !== wantLand && t < 60);
    // land points sit on a fine grid of latitude rows (the neat, printed look); the sea stays loose
    if (wantLand) { const step = (phone ? 1 : .55) * D2R; la = Math.round(la / step) * step; lo = Math.round(lo * Math.cos(la) / step) * step / Math.max(.05, Math.cos(la)); }
    setWorld(i, lo, la, wantLand);
    WW[i] = SH[0][i * 4 + 3];
  }
  geo.attributes.position.needsUpdate = true; geo.attributes.aS4.needsUpdate = true; geo.attributes.aW0.needsUpdate = true;
  // /final/: the floating world is the pixel Earth (its land in dots), with the three universes around it
  if (EARTH) {
    for (let i = 0; i < N; i++) { const o = i * 4; if (SH[8][o + 3] >= 10) continue;
      SH[8].set([SH[0][o] * .6, SH[0][o + 1] * .6, SH[0][o + 2] * .6, SH[0][o + 3] > .5 ? 1 : .14], o); }
    geo.attributes.aS8.needsUpdate = true;
  }
}).catch(() => {});
loadImg(BASE + 'assets/rasa-logo.svg').then(img => {
  const W = 868, H = 528, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, on = [];
  for (let y = 0; y < H; y += 1) for (let X = 0; X < W; X += 1) if (d[(y * W + X) * 4 + 3] > 128) on.push(X, y);
  if (!on.length) return;
  const s = SH[1], n = on.length / 2;
  for (let i = 0; i < N; i++) { const j = Math.floor(rnd() * n) * 2; s.set([(on[j] / W - .5) * 2.4 + (rnd() - .5) * .003, -(on[j + 1] / H - .5) * 2.4 * H / W, (rnd() - .5) * .06, rnd() < .8 ? 1 : .3], i * 4); }
  geo.attributes.aS1.needsUpdate = true;
}).catch(() => {});

/* ---------------------------------------------------------------- the director: which shape, where, per section */
const W_ = () => innerWidth, H_ = () => innerHeight;
const rectOf = s => { const e = typeof s === 'string' ? $(s) : s; return e ? e.getBoundingClientRect() : null; };
// owner (12-10): the sea wave that used to close the footer now runs behind one inner page's title (<section class="pg-hero" data-pt="sea">)
const PGSEA = el => { if (el.dataset.pt !== 'sea') return null; const h = rectOf($('.pg-h1', el)) || el.getBoundingClientRect();
  if (phone) { const l = rectOf($('.pg-lede', el)) || h; return { s: 6, x: W_() / 2, y: l.bottom + 56, size: W_() / 2 / 1.3, f: .5, spin: 0, sea: 1 }; }   // phones: under the words
  return { s: 6, x: W_() / 2, y: h.top + h.height * .8, size: W_() / 2 / 1.3, f: .62, spin: 0, sea: 1 }; };
const secP = el => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (r.height + innerHeight)); };
const CH = [
  ['.hero', () => {
    const p = RW.hero ?? 0, B = RW.heroBox || { x: W_() / 2, y: H_() / 2, D: Math.min(W_(), H_()) * .6 };
    if (p < .3) return { s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .55 };
    if (p < .6) return { s: 2, x: B.x, y: B.y, size: B.D * .5, f: .85, spin: .5 };
    return { s: 0, x: B.x, y: B.y, size: B.D * .5 * .94, f: 1, spin: .12, hud: 1 };
  }],
  ['.slides', () => ({ s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .8 })],
  ['.slate', el => {
    const r = rectOf($('.slate-t', el) || el), m = Math.min(W_(), H_());
    return { s: 2, x: W_() / 2, y: r ? r.top + r.height / 2 : H_() / 2, size: m * (phone ? .34 : .3), f: .5, spin: .35 };
  }],
  ['.footprint', el => {
    const f = rectOf($('.fp-in', el)); if (!f) return { s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .6 };
    const p = clamp((H_() * .62 - f.top) / (f.height + H_() * .2));
    const cx = f.left + f.width / 2, cy = f.top + f.height / 2;
    // the cube from the slate turns into the world over the map, then the world unrolls onto it
    if (f.top > H_() * .62) return { s: 0, x: cx, y: cy, size: f.height * .55, f: .9, spin: .25 };
    return { s: 4, x: cx, y: cy, size: f.width / 2, f: 1, spin: 0, flat: 1 };
  }],
  ['.pillars', () => ({ s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .7 })],
  ['.numbers', el => {
    const g = rectOf($('.num-grid', el)), head = rectOf($('.rule-row', el)), W = W_(), H = H_(), wide = W >= 900;
    const r = el.getBoundingClientRect(), half = (H * .5 - r.top) / r.height;
    const top = head ? head.top : g.top;
    const sizeM = wide ? Math.min(W * .44 / 2.4, H * .58 / 1.46) : g.width * .96 / 2.4;
    const y = (top + g.bottom) / 2;
    return half < .5 ? { s: 0, x: W / 2, y, size: Math.min(sizeM * 1.15, H * .36), f: .55, spin: .2 } : { s: 1, x: W / 2, y, size: sizeM, f: .55, spin: 0, mark: 1 };
  }],
  ['.uni-intro', el => { const r = el.getBoundingClientRect(); return { s: 0, x: W_() * (W_() >= 900 ? .76 : .5), y: r.top + r.height * .5, size: Math.min(W_(), H_()) * .16, f: .75, spin: .3 }; }],
  ['.portals', () => {
    const P = RW.portal || {}, m = Math.min(W_(), H_());
    if (P.fade <= .01) return { s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .5 };
    if (P.hollow) return { s: 5, x: P.x, y: P.y, size: P.r, f: P.fade, spin: 0, ring: 1, exact: 1 };
    return { s: 0, x: P.x, y: P.y, size: m * .075, f: P.fade, spin: .4, exact: 1 };
  }],
  ['.tabulah', el => {
    const h = rectOf($('.hub-core', el)) || rectOf(el);
    return { s: 2, x: h.left + h.width / 2, y: h.top + h.height / 2, size: Math.max(60, h.width * .9), f: .75, spin: .45, exact: 1 };
  }],
  ['.gal', () => ({ s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .7 })],
  ['.close', el => { const r = rectOf($('.close-in', el)) || rectOf(el); return { s: 3, x: W_() / 2, y: r.top + r.height / 2, size: Math.min(W_(), H_()) * .46, f: .45, spin: .12, galaxy: 1 }; }],
  ['.work', () => ({ s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .7 })],
  ['.v2-end', el => { const r = el.getBoundingClientRect(); return { s: 6, x: W_() / 2, y: r.top + r.height * .8, size: W_() / 2 / 1.3, f: 1, spin: 0, sea: 1 }; }],
  // owner (12-10): no wave in the footer, only the quiet dust
  ['.foot', () => ({ s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .5 }) ],
  // inner pages: a small world in the page's opening, dust below it
  // (owner, 2026-12-09) the mark used to sit behind the page title; the opening now gets the landing's quiet dust
  ['.pg-hero', el => PGSEA(el) || ({ s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .7 })],
].map(([s, fn]) => ({ s, fn, el: $(s) })).filter(c => c.el);
if (V2) {
  // the Earth becomes the floating system wherever it stood alone; the footprint keeps its globe and map
  const sys = fn => el => { const r = fn(el); if (r.s === 0) { r.s = 8; r.spin = 0; } return r; };
  const O = {
    '.hero': () => () => {
      const p = RW.hero ?? 0, B = RW.heroBox || { x: W_() / 2, y: H_() / 2, D: Math.min(W_(), H_()) * .6 };
      if (p < .5) return { s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .55 };
      // the film closes into a circle; the world takes exactly its place (planet radius .6 = the circle's radius)
      return { s: 8, x: B.x, y: B.y, size: B.D * .5 / .6, f: 1, spin: 0, hud: 1, exact: 1 };
    },
    // no other worlds (owner, 2026-12-09): the figures hold the RASA mark from the start
    // /final/ (owner, 2026-12-09): the figures sit over the Earth with its continents; /final-v2/ keeps the RASA mark
    '.numbers': fn => el => { const r = fn(el); if (EARTH) { const g = rectOf($('.num-grid', el)), head = rectOf($('.rule-row', el)), W = W_(), H = H_();
      return { s: 0, x: W / 2, y: ((head ? head.top : g.top) + g.bottom) / 2, size: W >= 900 ? H * .36 : Math.min(g.width * .46, H * .3), f: .55, spin: .2 }; }
      if (r.s === 0) { const g = rectOf($('.num-grid', el)), W = W_(), H = H_();
      r.s = 1; r.mark = 1; r.size = W >= 900 ? Math.min(W * .44 / 2.4, H * .58 / 1.46) : g.width * .96 / 2.4; } r.spin = 0; return r; },
    // the footprint: the points lie straight down as the map
    '.footprint': fn => el => { const r = fn(el); if (r.s === 0) { const f = rectOf($('.fp-in', el)); Object.assign(r, { s: 4, size: f.width / 2, spin: 0, flat: 1 }); } return r; },
    '.uni-intro': () => () => ({ s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .7 }),
    '.portals': fn => el => { const r = fn(el); if (r.s === 0) Object.assign(r, { s: 5, size: r.size * 1.2, spin: 0 }); return r; },
    '.pg-hero': () => el => PGSEA(el) || ({ s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .7 }),   // dust: the mark used to sit behind the title
    // the slate and Tabulah's hub: a clean ring instead of the cube
    '.slate': () => el => { const r = rectOf($('.slate-t', el) || el), m = Math.min(W_(), H_());
      return { s: 3, x: W_() / 2, y: r ? r.top + r.height / 2 : H_() / 2, size: m * (phone ? .46 : .4), f: .34, spin: .1, galaxy: 1 }; },
    // owner, 2026-12-09: at Tabulah's heading (with the link to the Tabulah page) the field becomes the Tabulah graphic
    '.tabulah': () => el => { const head = rectOf($('.tab-copy, .oph-head', el)), hub = rectOf($('.hub-core', el)), W = W_(), H = H_();
      if (head && (!hub || head.bottom > H * .28)) { const wide = W >= 900, centred = true;   // the Tabulah title is centred in every version now
        const cx = centred ? W / 2 : head.left + head.width * .5, size = centred ? (wide ? Math.min(W * .34, 540) : W * .4) : Math.min(head.width * .55, 470);
        // owner (12-10): a funnel framing the heading, the spheres just above the eyebrow, the small platform under the button
        if (wide) { const sz = Math.min((head.height + 50) / .86, W * .4, 560); return { s: 11, x: cx, y: head.top - 30 + .56 * sz, size: sz, f: .6, spin: 0, exact: 1 }; }
        // owner (12-10): on phones too the spheres sit just above the heading (as on desktop), the funnel running down behind it
        { const sz = Math.min(W * .4, (head.height + 50) / .86); return { s: 11, x: cx, y: head.top - 26 + .56 * sz, size: sz, f: .6, spin: 0, exact: 1 }; } }
      if (!hub) return { s: 7, x: W / 2, y: H / 2, size: 1, f: .6 };
      // owner (12-15): no thick white ring around the hub; a small, quieter world sits behind "Tabulah" instead
      return { s: 0, x: hub.left + hub.width / 2, y: hub.top + hub.height / 2, size: Math.max(44, hub.width * .5), f: .38, spin: .35, exact: 1 }; },
    // "Demand more from life." sits on top; below it the points spell out RASA, one thing after another
    '.v2-end': () => el => {
      if (EARTH) { const h = rectOf($('.end-t', el)) || el.getBoundingClientRect();   // /final/: the wave runs behind the line
        return { s: 6, x: W_() / 2, y: h.top + h.height * .62, size: W_() / 2 / 1.3, f: .9, spin: 0, sea: 1 }; }
      // /final-v2/: the line itself in points, then the RASA mark and the RASA names, one after another
      const r = el.getBoundingClientRect(), W = W_(), H = H_();
      if (endLast < time - .5) { endStart = time; endI = -1; }
      endLast = time;
      const i = Math.floor((time - endStart) / 4.2) % ENDSEQ.length, w = ENDSEQ[i];
      if (i !== endI) { endI = i; if (w) { endBuf = to === 9 ? 10 : 9; fillText(endBuf, w); } }
      const sz = Math.min(W * .9 / 3.2, H * .4 / 1.46);
      return { s: w ? endBuf : 1, x: W / 2, y: r.top + r.height * .5, size: w ? sz : sz * .6, f: .66, spin: 0 };
    },
    '.foot': () => () => ({ s: 7, x: W_() / 2, y: H_() / 2, size: 1, f: .5 }),
  };
  CH.forEach(c => { if (O[c.s]) c.fn = O[c.s](c.fn); });
}
const DUST = { s: 7, x: innerWidth / 2, y: innerHeight / 2, size: 1, f: .7 };
function chapter() {
  const mid = innerHeight / 2; let best = null;
  for (const c of CH) { const r = c.el.getBoundingClientRect(), low = c.el.dataset.pt === 'sea' ? innerHeight * .3 : mid;   // a short opening with the sea keeps it while its title is up
    if (r.top <= mid && r.bottom > low) best = c; }
  return best;
}

/* ---------------------------------------------------------------- v2: words drawn in points */
const ENDSEQ = ['Demand more from life.', null, 'RASA Experiences', 'RASA Creates', 'Tabulah', 'Atelier by RASA'];   // null: the RASA mark
let endStart = 0, endLast = -9, endI = -1, endBuf = 9;
const FONT = getComputedStyle(document.body).fontFamily || 'sans-serif';
function fillText(idx, word) {
  const W = 1600, H = 280, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.font = `400 190px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  const tw = Math.min(W - 40, x.measureText(word).width); x.fillText(word, W / 2, H / 2, W - 40);
  const d = x.getImageData(0, 0, W, H).data, on = [];
  for (let y = 0; y < H; y += 1) for (let X = 0; X < W; X += 1) if (d[(y * W + X) * 4 + 3] > 128) on.push(X, y);
  if (!on.length) return;
  const sc = Math.min(.9 / 190, 3.2 / tw), s = SH[idx], n = on.length / 2;
  for (let i = 0; i < N; i++) { const j = Math.floor(rnd() * n) * 2; s.set([(on[j] - W / 2) * sc + (rnd() - .5) * .003, -(on[j + 1] - H / 2) * sc, (rnd() - .5) * .06, rnd() < .7 ? 1 : .25], i * 4); }
  geo.attributes['aS' + idx].needsUpdate = true;
}
// v2's moons: the three named ones float near their labels, the two small ones orbit all the way round
const ORB = [[2.55, .94, .32], [.5, .98, .22], [-.78, .9, .38]];   // up-left, up-right, down-right: clear of the line of text
function moons(t) {
  const M = U.uMoon.value;
  ORB.forEach(([a0, r0, z0], j) => {
    const a = a0 + .14 * Math.sin(t * .23 + j * 2.1), r = (EARTH ? 1.12 : phone ? .96 : 1.16) * r0 + .05 * Math.sin(t * .37 + j);
    M[j].set(Math.cos(a) * r, Math.sin(a) * r * .92 + .03 * Math.sin(t * .5 + j), z0 + .18 * Math.sin(t * .19 + j * 1.3));
  });

}

/* ---------------------------------------------------------------- rotation per shape */
const q = new THREE.Quaternion(), qx = new THREE.Quaternion(), m4 = new THREE.Matrix4();
const AY = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
const spinAcc = new Float32Array(NS);
const TILT = [-.32, 0, -.42, -1.08, 0, 0, -.3, 0, -.22, 0, 0, 0];
// the world faces the Atlantic at rest, so the three marks below stay on its face
const LON0 = [40 * D2R, 0, .6, 0, 0, 0, 0, 0, 0, 0, 0, 0];
function rotOf(s, ptr) {
  const yaw = LON0[s] + spinAcc[s] + (s === 1 || s >= 9 ? ptr.x * .12 : s === 4 || s === 6 || s === 7 ? 0 : ptr.x * .5);
  const pitch = TILT[s] + (s === 4 || s === 7 ? 0 : s === 1 || s >= 9 ? ptr.y * .08 : ptr.y * .25);
  q.setFromAxisAngle(AY, yaw).premultiply(qx.setFromAxisAngle(AX, pitch));
  if (s === 2) q.premultiply(qx.setFromAxisAngle(AZ, .2));
  return m4.makeRotationFromQuaternion(q);
}

/* ---------------------------------------------------------------- HUD: the three names on the world */
const hud = $('.hud'), hudItems = hud ? $$('.hud-i', hud) : [];
let hudSvg = null, hudLines = [], hudDots = [], hudHot = -1, hudAims = [], hudLinks = [];
if (hud) {
  hudSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); hudSvg.setAttribute('class', 'hud-lines'); hudSvg.setAttribute('aria-hidden', 'true');
  hudItems.forEach((it, i) => {
    const l = document.createElementNS(hudSvg.namespaceURI, 'polyline'); hudSvg.append(l); hudLines.push(l);
    const d = document.createElementNS(hudSvg.namespaceURI, 'circle'); d.setAttribute('r', '4'); hudSvg.append(d); hudDots.push(d);
    const set = v => () => { hudHot = v; hud.toggleAttribute('data-hot', v >= 0); hudItems.forEach((x, j) => x.classList.toggle('hot', j === v)); };
    it.addEventListener('pointerenter', set(i)); it.addEventListener('focus', set(i));
    it.addEventListener('pointerleave', set(-1)); it.addEventListener('blur', set(-1));
  });
  if (V2) hudItems.forEach(() => {
    const a = document.createElementNS(hudSvg.namespaceURI, 'path'); a.setAttribute('class', 'aim'); hudSvg.append(a); hudAims.push(a);
    const l = document.createElementNS(hudSvg.namespaceURI, 'line'); l.setAttribute('class', 'link'); hudSvg.prepend(l); hudLinks.push(l);
  });
  hud.prepend(hudSvg);
}
const hudLL = hudItems.map(it => { const [lo, la] = (it.dataset.ll || '0,0').split(',').map(Number); return ll2v(lo * D2R, la * D2R); });
const v3 = new THREE.Vector3(), hudPts = [];
function hudFrame(on, place, rotM) {
  if (!hud) return;
  hud.style.setProperty('--on', on.toFixed(3)); hud.toggleAttribute('data-live', on > .5);
  if (on < .01) return;
  const W = innerWidth, H = innerHeight;
  hudSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  hudItems.forEach((it, i) => {
    const moon = V2 && to === 8;
    if (moon) v3.copy(U.uMoon.value[i]).applyMatrix4(rotM); else v3.set(...hudLL[i]).applyMatrix4(rotM);
    let ax = place.x + v3.x * place.size, ay = place.y - v3.y * place.size;
    const front = moon ? (v3.z > -.1 || Math.hypot(v3.x, v3.y) > .66) : v3.z > 0;
    const r = it.getBoundingClientRect();
    const left = r.left + r.width / 2 < ax;
    const ex = left ? r.right + 8 : r.left - 8, ey = r.top + r.height / 2;
    const knee = left ? Math.min(ax - 30, ex + 40) : Math.max(ax + 30, ex - 40);
    hudLines[i].setAttribute('points', `${ex.toFixed(1)},${ey.toFixed(1)} ${knee.toFixed(1)},${ey.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)}`);
    hudLines[i].classList.toggle('back', !front); hudLines[i].classList.toggle('hot', i === hudHot);
    hudDots[i].setAttribute('cx', ax.toFixed(1)); hudDots[i].setAttribute('cy', ay.toFixed(1));
    hudDots[i].classList.toggle('back', !front); hudDots[i].classList.toggle('hot', i === hudHot);
    if (moon && hudAims[i]) {
      // an aim (four corners) turning slowly round the universe, as in the reference
      const h = [.15, .12, .135][i] * place.size * 1.3, c = h * .38, ang = time * 18 + i * 30;
      const d = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => `M${(ax + sx * h).toFixed(1)},${(ay + sy * h - sy * c).toFixed(1)}V${(ay + sy * h).toFixed(1)}H${(ax + sx * h - sx * c).toFixed(1)}`).join('');
      hudAims[i].setAttribute('d', d); hudAims[i].setAttribute('transform', `rotate(${(ang % 360).toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)})`);
      hudAims[i].classList.toggle('hot', i === hudHot); hudAims[i].style.opacity = front ? 1 : .3;
      hudPts[i] = [ax, ay];
      if (W <= 720) {
        // phones: the name sits just above its universe's aim, kept on screen
        const hb = hud.getBoundingClientRect(), lw = it.offsetWidth, lh = it.offsetHeight;
        const lx = Math.min(Math.max(ax - lw / 2, 8), W - lw - 8), ly = Math.max(ay - h * 1.15 - lh, 76);
        it.classList.add('ride'); it.style.left = (lx - hb.left).toFixed(1) + 'px'; it.style.top = (ly - hb.top).toFixed(1) + 'px';
      }
    }
  });
  hud.classList.toggle('riding', V2 && to === 8 && W <= 720);
  // the universes connected to one another
  if (hudLinks.length && V2 && to === 8) hudLinks.forEach((l, i) => { const a = hudPts[i], b = hudPts[(i + 1) % hudPts.length];
    if (!a || !b) return; l.setAttribute('x1', a[0].toFixed(1)); l.setAttribute('y1', a[1].toFixed(1)); l.setAttribute('x2', b[0].toFixed(1)); l.setAttribute('y2', b[1].toFixed(1)); });
}

/* ---------------------------------------------------------------- the glare: always in the middle, colour drifting, leaning to the pointer */
const flare = $('.flare');

/* ---------------------------------------------------------------- frame */
const ptr = { x: -1e4, y: -1e4, nx: 0, ny: 0 }, lp = { x: 0, y: 0 };
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.nx = e.clientX / innerWidth - .5; ptr.ny = e.clientY / innerHeight - .5; }, { passive: true });
document.addEventListener('pointerleave', () => { ptr.x = ptr.y = -1e4; });
let dpr = 1, cvW = 0, cvH = 0;
// 12-16 (owner: "the particles land in different spots or get deformed"): the canvas is drawn at exactly its own CSS box.
// It used to draw at innerHeight inside a 100vh box: on phones 100vh is the tall viewport while innerHeight follows the
// address bar, so every shape was stretched and shifted down. The box is the tall viewport (100lvh), so it never changes
// while the bars slide, and nothing has to be rebuilt mid-scroll.
function size() {
  const W = Math.round(cv.clientWidth) || innerWidth, H = Math.round(cv.clientHeight) || innerHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (W === cvW && H === cvH && d === dpr) return;
  cvW = W; cvH = H; dpr = d;
  R.setPixelRatio(dpr); R.setSize(W, H, false);
  cam.left = 0; cam.right = W; cam.top = 0; cam.bottom = -H; cam.updateProjectionMatrix();
  U.uView.value.set(W, H); U.uPt.value = phone ? 1.25 : 1;
}
size();
if ('ResizeObserver' in window) new ResizeObserver(size).observe(cv);
addEventListener('resize', size);

let from = 7, to = 7, k = 1, hudOn = 0, last = performance.now(), time = 0;
const prev = Object.assign({}, DUST, { f: 0 });
const fpEl = document.querySelector('.footprint'); let fpOn = false;
const sh = Object.assign({}, DUST, { f: 0 });
// 12-16: each shape stays glued to the section that asked for it, also while it is leaving (prevC) or still landing (curC)
let curC = null, prevC = null, hudLast = -1;
const SIDE = c => c && c.s === '.v2-end' && !EARTH;   // that director keeps a clock of its own: ask it once a frame only
function aim(c) { const r = c ? c.fn(c.el) : Object.assign({}, DUST); if (r.s === 7) { r.x = innerWidth / 2; r.y = innerHeight / 2; } return r; }
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (document.hidden) return;
  time += reduced ? 0 : dt;
  lp.x = lerp(lp.x, ptr.nx, 1 - Math.exp(-dt * 3)); lp.y = lerp(lp.y, ptr.ny, 1 - Math.exp(-dt * 3));
  const c = chapter(), t = aim(c);
  // a new shape. 12-16: the points never jump. A morph that has barely started turns towards the new shape; one in
  // flight lands first (quickly), then the next one starts from where the points really are.
  let busy = false;
  if (t.s !== to) {
    if (k >= 1 || reduced) { from = to; Object.assign(prev, sh); prevC = curC; k = 0; to = t.s; curC = c; Object.assign(sh, { x: t.x, y: t.y, size: t.size }); }
    else if (k < .1) { to = t.s; curC = c; Object.assign(sh, { x: t.x, y: t.y, size: t.size }); }
    else busy = true;
  } else curC = c;
  // the shape being formed follows its own section, even while the next one waits
  let tt = t;
  if (busy) { const r = curC && !SIDE(curC) ? aim(curC) : null; tt = r && r.s === to ? r : Object.assign({}, sh, { exact: 1 }); }
  // the shape being left follows its section too, instead of hanging where it was when the scroll moved on
  if (k < 1 && prevC && !SIDE(prevC)) { const r = aim(prevC); if (r.s === from) { prev.x = r.x; prev.y = r.y; prev.size = r.size; } }
  k = Math.min(1, k + dt / (reduced ? .01 : busy ? .4 : 1.7));
  // the target keeps up with the scroll; the size eases
  // v2 (owner: "it lags a bit when you scroll"): once formed, the shape sits exactly on its section; it only eases mid-morph
  const e = V2 && (k >= 1 || tt.exact) ? 1 : 1 - Math.exp(-dt * (tt.exact ? 30 : V2 ? 16 : 9));
  sh.x = lerp(sh.x, tt.x, e); sh.y = lerp(sh.y, tt.y, e); sh.size = lerp(sh.size, tt.size, tt.exact ? 1 : e); sh.f = lerp(sh.f, tt.f, 1 - Math.exp(-dt * 4));
  // only the bodies turn (world, cube, galaxy); the mark, the map, the ring, the sea and the dust stay square to the screen
  for (const s of [0, 2, 3]) spinAcc[s] += dt * (reduced ? 0 : (s === to ? (tt.spin ?? .2) : .2)) * (s === 0 ? .6 : 1);
  if (V2) { moons(time); spinAcc[8] = Math.sin(time * .13) * .25; U.uHiId.value = to === 8 && hudHot >= 0 ? hudHot + 1 : 0; }
  // the world in the hero rocks gently instead of turning, so the three names stay on its face
  if (to === 0 && tt.hud) spinAcc[0] = Math.sin(time * .22) * .32;
  U.uFrom.value = from; U.uTo.value = to; U.uK.value = k;
  U.uRA.value.setFromMatrix4(rotOf(from, lp)); const rB = rotOf(to, lp).clone(); U.uRB.value.setFromMatrix4(rB);
  U.uCA.value.set(prev.x, prev.y, 0); U.uSA.value = prev.size; U.uFA.value = prev.f;
  U.uCB.value.set(sh.x, sh.y, 0); U.uSB.value = sh.size; U.uFB.value = sh.f;
  U.uTime.value = time; U.uDpr.value = dpr; U.uPtr.value.set(ptr.x, ptr.y); U.uScroll.value = scrollY;
  // HUD: on while the world rests in the hero (no style writes once it has gone)
  hudOn = lerp(hudOn, tt.hud && k > .6 ? 1 : 0, 1 - Math.exp(-dt * 5)); if (hudOn < .002) hudOn = 0;
  if (hudOn || hudLast) { hudFrame(hudOn, sh, rB); hudLast = hudOn; }
  // owner (2026-12-10): the map's pins, lines and names only show once the points have landed as the map, and go as they leave
  if (fpEl) { const on = to === 4 && k > .7 && !!c && c.s === '.footprint'; if (on !== fpOn) { fpOn = on; fpEl.classList.toggle('fp-on', on); } }
  if (hudHot >= 0 && to === 0) { U.uHi.value.set(...hudLL[hudHot], 1); } else U.uHi.value.w = lerp(U.uHi.value.w, 0, .2);
  if (flare) { const mx = (lp.x * 14).toFixed(2), my = (lp.y * 12).toFixed(2); if (mx !== flare._mx || my !== flare._my) { flare._mx = mx; flare._my = my; flare.style.setProperty('--mx', mx + 'vw'); flare.style.setProperty('--my', my + 'vh'); } }
  RW.pt = { from, to, k, x: sh.x, y: sh.y, size: sh.size };
  R.clear(); R.render(scene, cam);
}
requestAnimationFrame(frame);
