// Thrill City lab kit: one real-time three.js scene, two modes from the same code.
//   LIVE (default)                      fills the window, loops in real time, drag to orbit a little, no sound.
//   FILM (?film=1&fmt=story|feed|wide)  fixed 1080x1920 / 1080x1350 / 1920x1080 stage and window.studio for the motion studio
//                                       (shoot.py, motion/render.sh). The live loop calls the same seek(t) with a looping clock.
// Every animated value is a function of t. The film ends on the real logo (shared/logo.js, every part at 1), drawn after the
// bloom in its own pass, so it is exactly the logo image with nothing glowing on it.
// THE LOOK: soft shadows, ambient occlusion, a planar mirror, volumetric haze and a colour grade are made here; the scenes add their own
// surface detail. Each is a switch: window.look = { list, get(id), set(id, on), all(on) }, ?look=flat starts with them off, and the live
// page has a "Flat | Finished" pill. Switches never touch the logo, which is drawn last, straight to the screen.
// An identical copy of this file and kit.css sits in each scene folder (lab/wheel, lab/snake), so a scene can be moved alone.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { pace } from '../pace.js';
import { loadLogo, logoMesh, setLogo, flicker, rng } from '../../motion/shared/logo.js';

export { THREE, rng, flicker };
export const BPM = 124, B = 60 / BPM, beat = (n) => n * B;      // the same numbers as motion/shared/house.js, which only loads for the film's sound
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const smoother = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const out4 = (x) => 1 - Math.pow(1 - clamp(x), 4);
export const lerp = (a, b, k) => a + (b - a) * k;
export const rad = (d) => d * Math.PI / 180;

// Soft shadows: three's PCF filter is replaced by a 14-tap disc whose width grows with the distance to what casts the shadow, so a wheel
// touching a rail has a tight dark line under it and a mast far above the ground a wide soft one. The disc turns per pixel (fixed pattern).
{
  const C = THREE.ShaderChunk, a = C.shadowmap_pars_fragment.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = C.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (a > 0 && b > a && C.shadowmap_pars_fragment.includes('texture2DCompare')) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, a) + /* glsl */`#if defined( SHADOWMAP_TYPE_PCF )
      float sTurn = 6.28318 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
      vec2 sWide = shadowRadius / shadowMapSize; float sNear = 0., sHits = 0.;
      for ( int i = 0; i < 6; i ++ ) { float r = sqrt( ( float( i ) + .5 ) / 6. ), t = float( i ) * 2.39996 + sTurn;
        float d = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + sWide * r * vec2( cos( t ), sin( t ) ) ) ); if ( d < shadowCoord.z ) { sNear += d; sHits += 1.; } }
      if ( sHits > 0. ) {
        vec2 sPen = max( sWide * clamp( ( shadowCoord.z - sNear / sHits ) * SHADOW_SPREAD, 0., 1. ), 1.3 / shadowMapSize ); shadow = 0.;
        for ( int i = 0; i < SHADOW_TAPS; i ++ ) { float r = sqrt( ( float( i ) + .5 ) / float( SHADOW_TAPS ) ), t = float( i ) * 2.39996 + sTurn;
          shadow += texture2DCompare( shadowMap, shadowCoord.xy + sPen * r * vec2( cos( t ), sin( t ) ), shadowCoord.z ); }
        shadow /= float( SHADOW_TAPS );
      }
    ` + C.shadowmap_pars_fragment.slice(b);
}
const setTaps = (taps, spread) => { const C = THREE.ShaderChunk; C.shadowmap_pars_fragment = `#define SHADOW_TAPS ${taps}\n#define SHADOW_SPREAD ${spread.toFixed(2)}\n` + C.shadowmap_pars_fragment; };

const QUAD = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = /* glsl */`varying vec2 vUv; uniform sampler2D tD; uniform vec2 uNF, uTan;
  float viewZ(vec2 uv) { float d = texture2D(tD, uv).x; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }                     // distance along the view axis, positive
  vec3 viewP(vec2 uv) { float z = viewZ(uv); return vec3((uv * 2. - 1.) * uTan * z, -z); }
  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

/** Draws the scene with its depth, then the light that depends on depth: occlusion and haze at half size, joined back edge by edge. */
class ScenePass extends Pass {
  constructor(scene, camera, o, look, light) {
    super(); this.scene = scene; this.camera = camera; this.look = look; this.needsSwap = true; this.o = o;
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    const half = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.a = half(); this.b = half(); this.air = half();
    const D = { tD: { value: this.main.depthTexture }, uNF: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() } }; this.D = D;
    const mat = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({ uniforms: { ...D, ...uniforms }, vertexShader: QUAD, fragmentShader: DEPTH + fragmentShader, defines, depthTest: false, depthWrite: false, toneMapped: false });
    this.ao = mat({ uPx: { value: new THREE.Vector2() }, uH: { value: 1 }, uR: { value: o.ao?.radius ?? 1 }, uI: { value: o.ao?.intensity ?? 1 }, uK: { value: 1 } }, /* glsl */`
      uniform vec2 uPx; uniform float uH, uR, uI, uK;
      void main() {
        vec3 p = viewP(vUv); float z = -p.z; if (uK < .5 || z > uNF.y * .4) { gl_FragColor = vec4(1., z, 0., 1.); return; }
        vec2 e = uPx * .5; vec3 r = viewP(vUv + vec2(e.x, 0.)) - p, l = p - viewP(vUv - vec2(e.x, 0.)), u = viewP(vUv + vec2(0., e.y)) - p, d = p - viewP(vUv - vec2(0., e.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
        float px = min(uR * uH / z, float(AO_MAX)), R = px * z / uH, R2 = R * R, turn = ign(gl_FragCoord.xy) * 6.28318, s = 0.;
        for (int i = 0; i < AO_TAPS; i++) { float a = (float(i) + .5) / float(AO_TAPS), t = a * 44. + turn; vec3 v = viewP(vUv + vec2(cos(t), sin(t)) * a * px * uPx) - p;
          float vv = dot(v, v), f = max(0., 1. - vv / R2); s += f * f * f * max(0., dot(v, n) - .0025 * z - .012 * R) / (vv + .01 * R2) * R; }
        gl_FragColor = vec4(clamp(1. - uI * 2.2 * s / float(AO_TAPS), 0., 1.), z, 0., 1.); }`, { AO_TAPS: light ? 8 : 12, AO_MAX: light ? 36 : 64 });
    this.blur = mat({ tA: { value: null }, uDir: { value: new THREE.Vector2() } }, /* glsl */`
      uniform sampler2D tA; uniform vec2 uDir;
      void main() { vec2 c = texture2D(tA, vUv).xy; float s = c.x * .2, w = .2;
        for (int i = 1; i <= 4; i++) for (int j = -1; j <= 1; j += 2) { vec2 q = texture2D(tA, vUv + uDir * float(i * j)).xy; float k = (.2 - .035 * float(i)) * max(0., 1. - 30. * abs(q.y - c.y) / c.y); s += q.x * k; w += k; }
        gl_FragColor = vec4(s / w, c.y, 0., 1.); }`);
    const F = o.haze;
    this.fog = F && mat({ tA: { value: null }, uCam: { value: new THREE.Matrix4() }, ...F.uniforms }, /* glsl */`
      uniform sampler2D tA; uniform mat4 uCam;
      ${F.glsl}
      void main() { vec3 v = vec3((vUv * 2. - 1.) * uTan, -1.); float z = texture2D(tA, vUv).y, k = length(v); gl_FragColor = haze(uCam[3].xyz, mat3(uCam) * (v / k), z * k, z > uNF.y * .4, ign(gl_FragCoord.xy)); }`, F.defines);
    this.join = mat({ tC: { value: this.main.texture }, tA: { value: null }, tF: { value: null }, uPx: { value: new THREE.Vector2() }, uOn: { value: new THREE.Vector2() }, uTint: { value: new THREE.Color(...(o.ao?.tint ?? [0, 0, 0])) } }, /* glsl */`
      uniform sampler2D tC, tA, tF; uniform vec2 uPx, uOn; uniform vec3 uTint;
      void main() { vec4 c = texture2D(tC, vUv);
        if (uOn.x + uOn.y > 0.) {
          float z = viewZ(vUv), w = 0., ao = 0.; vec4 f = vec4(0.); vec2 g = vUv / uPx - .5, b = floor(g), r = g - b;          // the four half-size pixels round this one, the ones at the same depth first
          for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1), q = (b + o + .5) * uPx, m = mix(1. - r, r, o); vec2 a = texture2D(tA, q).xy;
            float k = (m.x * m.y + .002) / (.002 + abs(a.y - z) / z); w += k; ao += a.x * k; f += texture2D(tF, q + (o - .5) * uPx) * k; }
          ao /= w; f /= w; float l = dot(c.rgb, vec3(.2126, .7152, .0722)); ao = mix(ao, 1., smoothstep(.7, 2.2, l));             // lamps are not darkened
          if (uOn.x > .5) c.rgb *= mix(uTint, vec3(1.), ao);
          if (uOn.y > .5) c.rgb = c.rgb * f.a + f.rgb;
        }
        gl_FragColor = vec4(c.rgb, 1.); }`);
    this.q = new FullScreenQuad(this.join);
    // the shadow map is drawn once a frame, by a camera that sees nothing, so the mirror and the main picture share it
    this.nil = new THREE.WebGLRenderTarget(1, 1); this.eye = new THREE.PerspectiveCamera(1, 1, 0.001, 0.002); this.eye.position.set(0, 1e5, 0); this.eye.layers.enable(1);
  }
  setSize(w, h) { this.main.setSize(w, h); const x = Math.max(1, w >> 1), y = Math.max(1, h >> 1); for (const t of [this.a, this.b, this.air]) t.setSize(x, y); this.half = [x, y]; }
  pass(r, m, target) { this.q.material = m; r.setRenderTarget(target); this.q.render(r); }
  render(r, write) {
    const { scene, camera, look, half: [x, y] } = this, on = (id) => look[id] === true, ac = r.autoClear; r.autoClear = true;
    scene.updateMatrixWorld(); camera.updateMatrixWorld();
    if (on('shadow') || !this.warm) { this.warm = true; r.shadowMap.needsUpdate = true; r.setRenderTarget(this.nil); r.render(scene, this.eye); }
    if (on('reflect') && this.o.mirror) this.o.mirror.draw(r, scene, camera);
    r.setRenderTarget(this.main); r.render(scene, camera);
    const D = this.D; D.uNF.value.set(camera.near, camera.far); D.uTan.value.set(camera.aspect, 1).multiplyScalar(Math.tan(camera.fov * Math.PI / 360));
    const A = on('ao'), F = on('fog') && this.fog, J = this.join.uniforms, U = this.ao.uniforms;
    if (A || F) {
      U.uPx.value.set(1 / x, 1 / y); U.uH.value = y / (2 * D.uTan.value.y); U.uK.value = A ? 1 : 0; this.pass(r, this.ao, this.a);
      if (A) { const B = this.blur.uniforms; B.tA.value = this.a.texture; B.uDir.value.set(1 / x, 0); this.pass(r, this.blur, this.b); B.tA.value = this.b.texture; B.uDir.value.set(0, 1 / y); this.pass(r, this.blur, this.a); }
      if (F) { this.fog.uniforms.tA.value = this.a.texture; this.fog.uniforms.uCam.value.copy(camera.matrixWorld); this.pass(r, this.fog, this.air); }
    }
    J.tA.value = this.a.texture; J.tF.value = this.air.texture; J.uPx.value.set(1 / x, 1 / y); J.uOn.value.set(A ? 1 : 0, F ? 1 : 0);
    this.pass(r, this.join, this.renderToScreen ? null : write); r.autoClear = ac;
  }
}

/** A level mirror at height y: the scene drawn again from under it, into a texture a floor shader reads with `matrix` (world to texture). */
export function mirror({ y = 0, scale = 0.5, hide = [], layers = [0, 1] }) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.PerspectiveCamera(), matrix = new THREE.Matrix4();
  cam.layers.disableAll(); layers.forEach((l) => cam.layers.enable(l));
  const flip = new THREE.Matrix4(), plane = new THREE.Plane(), c4 = new THREE.Vector4(), qv = new THREE.Vector4(), look = new THREE.Vector3(), size = new THREE.Vector2(), N = new THREE.Vector3(0, 1, 0), nw = new THREE.Vector3(0, 0, 0);
  const M = { y, target, matrix, scale, hide,
    draw(r, scene, camera) {
      r.getDrawingBufferSize(size); const w = Math.max(2, Math.round(size.x * M.scale)), h = Math.max(2, Math.round(size.y * M.scale)); if (target.width !== w || target.height !== h) target.setSize(w, h);
      cam.position.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(look).add(cam.position); cam.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      cam.position.y = 2 * M.y - cam.position.y; look.y = 2 * M.y - look.y; cam.up.y *= -1; cam.lookAt(look);
      cam.projectionMatrix.copy(camera.projectionMatrix); cam.far = camera.far; cam.near = camera.near; cam.updateMatrixWorld();
      matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(flip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      // the near plane is laid on the mirror, so nothing under it shows
      plane.setFromNormalAndCoplanarPoint(N, nw.set(0, M.y, 0)).applyMatrix4(cam.matrixWorldInverse); c4.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const P = cam.projectionMatrix.elements; qv.set((Math.sign(c4.x) + P[8]) / P[0], (Math.sign(c4.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c4.multiplyScalar(2 / c4.dot(qv)); P[2] = c4.x; P[6] = c4.y; P[10] = c4.z + 1; P[14] = c4.w;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const was = M.hide.map((m) => m.visible); M.hide.forEach((m) => { m.visible = false; }); r.setRenderTarget(target); r.render(scene, cam); M.hide.forEach((m, i) => { m.visible = was[i]; });
    } };
  return M;
}

/** Switchable surface detail for a standard material: `rough` (0..1) blends the roughness map in, without a new shader. */
export function roughSwitch(mat, extra) {
  const u = { uRough: { value: 1 }, ...(extra?.uniforms ?? {}) }; mat.userData.u = u;
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.fragmentShader = 'uniform float uRough;\n' + (extra?.pars ?? '') + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughness, roughnessFactor, uRough);\n' + (extra?.rough ?? ''));
    extra?.patch?.(s); };
  mat.customProgramCacheKey = () => 'rs' + (extra?.key ?? ''); return u;
}

const GRADE = { uniforms: { tDiffuse: { value: null }, uCon: { value: 1.1 }, uSat: { value: 1 }, uLow: { value: new THREE.Color(1, 1, 1) }, uHigh: { value: new THREE.Color(1, 1, 1) }, uVig: { value: 0.3 }, uGrain: { value: 0.02 }, uF: { value: 0 }, uAsp: { value: 1 } }, vertexShader: QUAD,
  fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uCon, uSat, uVig, uGrain, uF, uAsp; uniform vec3 uLow, uHigh;
    void main() { vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.); float l = dot(c, vec3(.2126, .7152, .0722));
      c = mix(vec3(l), c, uSat); c = .18 * pow(max(c, 0.) / .18 + 1e-5, vec3(uCon)); c *= mix(uLow, uHigh, smoothstep(.02, .7, l));
      vec2 q = (vUv - .5) * vec2(min(uAsp, 1.), min(1. / uAsp, 1.)); c *= 1. - uVig * smoothstep(.1, .62, dot(q, q) * 2.6);
      float n = fract(sin(dot(floor(gl_FragCoord.xy) + uF * 17.31, vec2(12.9898, 78.233))) * 43758.5453) - .5; c *= 1. + n * uGrain * 3.; c += n * uGrain * .012;
      gl_FragColor = vec4(max(c, 0.), 1.); }` };

const SIZE = { story: [1080, 1920], feed: [1080, 1350], wide: [1920, 1080] };

/** o: { duration, fov, near, far, exposure, toneMapping, bloom: { strength, radius, threshold }, bloomFin (the finished look's), card: { drop, place, cta, layout(view) },
 *       look: [{ id, name, base? }] (base: was always there, so `all(false)` leaves it on), taps, spread (shadows), grade: { con, sat, low, high, vig, grain },
 *       fx() -> { ao: { radius, intensity, tint }, haze: { uniforms, glsl }, mirror } } */
export async function lab(o) {
  const root = document.documentElement, q = new URLSearchParams(location.search);
  const FILM = q.get('film') === '1', SHOOT = q.has('shoot');
  const fmt = FILM ? (SIZE[q.get('fmt')] ? q.get('fmt') : 'story') : null;
  // phones and small touch screens get the lighter tier: fewer samples, a smaller shadow map and mirror (?tier=light|full to force one)
  const LIGHT = q.has('tier') ? q.get('tier') === 'light' : !FILM && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
  const LIST = [...o.look, { id: 'grade', name: 'Colour grade' }, { id: 'bloom', name: 'Emissive bloom', base: true }, { id: 'tone', name: o.toneName ?? 'ACES filmic tone mapping', base: true }];
  const look = {}, flat0 = q.get('look') === 'flat'; for (const l of LIST) look[l.id] = l.base ? true : !flat0;
  setTaps(LIGHT ? 8 : 14, o.spread ?? 6);
  const REDUCED = !FILM && matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add(FILM ? 'film' : 'live');
  const stage = document.getElementById('stage'), canvas = document.getElementById('c');
  const el = { place: document.getElementById('w-place'), cta: document.getElementById('w-cta') };
  const view = { film: FILM, fmt, kind: fmt, w: 1, h: 1, aspect: 1, target: new THREE.Vector3() };
  const measure = () => {
    if (FILM) [view.w, view.h] = SIZE[fmt]; else { view.w = Math.max(1, stage.clientWidth); view.h = Math.max(1, stage.clientHeight); }
    view.aspect = view.w / view.h; view.kind = fmt ?? (view.aspect < 0.68 ? 'story' : view.aspect < 1.1 ? 'feed' : 'wide');
  };
  const fit = () => { if (!FILM || SHOOT) return; const k = Math.min(innerWidth / view.w, innerHeight / view.h); stage.style.transform = `translate(${(innerWidth - view.w * k) / 2}px, ${(innerHeight - view.h * k) / 2}px) scale(${k})`; };
  measure();
  if (FILM) { stage.style.width = view.w + 'px'; stage.style.height = view.h + 'px'; stage.style.setProperty('--u', (fmt === 'wide' ? 10.4 : 10.8) + 'px'); fit(); }

  const gov = pace({ canLite: true, apply: () => size() });      // how many pixels are drawn, so the scene stays fluid
  if (SHOOT || REDUCED || q.has('t')) { gov.k = 1; gov.lite = false; }                    // a still is always drawn whole
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: FILM });
  const ratio = () => SHOOT ? devicePixelRatio : FILM ? 0.75 : Math.min(devicePixelRatio || 1, LIGHT ? 1.4 : 1.5) * gov.k;
  renderer.setPixelRatio(ratio()); renderer.setSize(view.w, view.h, false);
  renderer.toneMapping = o.toneMapping ?? THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure ?? 1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov ?? 40, view.aspect, o.near ?? 0.05, o.far ?? 3000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
  composer.setPixelRatio(ratio()); composer.setSize(view.w, view.h);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  let pass = null; const bl = o.bloom ?? {}, blF = { ...bl, ...o.bloomFin }, bloom = new UnrealBloomPass(new THREE.Vector2(view.w, view.h), bl.strength ?? 0.6, bl.radius ?? 0.5, bl.threshold ?? 0.85);
  const G = o.grade ?? {}, grade = new ShaderPass(GRADE), gu = grade.uniforms; gu.uCon.value = G.con ?? 1.1; gu.uSat.value = G.sat ?? 1; gu.uLow.value = new THREE.Color(...(G.low ?? [1, 1, 1])); gu.uHigh.value = new THREE.Color(...(G.high ?? [1, 1, 1])); gu.uVig.value = G.vig ?? 0.3; gu.uGrain.value = G.grain ?? 0.02;

  // the end card, in screen pixels: a soft dark scrim, then the logo. Drawn straight to the screen after the bloom.
  const overlay = new THREE.Scene(), ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const scrim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { uK: { value: 0 }, uEdge: { value: 0.3 }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uR: { value: new THREE.Vector2(0.6, 0.4) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uK, uEdge; uniform vec2 uC, uR; varying vec2 vUv; void main() { float d = length((vUv - uC) / uR); gl_FragColor = vec4(0.027, 0.024, 0.051, uK * mix(1.0, uEdge, smoothstep(0.5, 1.3, d))); }' }));
  scrim.renderOrder = 1; overlay.add(scrim);
  const maps = await loadLogo();
  const logo = logoMesh(maps, 1, { off: 0.016 }); logo.visible = false; overlay.add(logo);
  await Promise.race([Promise.all([document.fonts.load('400 40px Anton'), document.fonts.load('700 20px Archivo'), document.fonts.load('600 20px Archivo')]), new Promise((r) => setTimeout(r, 4000))]);

  let now = 0, mir = null, mirScale = 1;      // the scene's mirror, drawn smaller in the lighter tier
  const C = o.card;
  const rise = (elm, x, y, t, at) => { if (!elm) return; const k = out4((t - at) / 0.55); elm.style.transform = `translate(-50%, -50%) translate(${x * view.w}px, ${(y + (1 - k) * (1.1 - y)) * view.h}px)`; elm.style.visibility = t >= at ? 'visible' : 'hidden'; };
  function card(t) {
    const L = C.layout(view), on = t >= C.drop, s = L.scrim ?? {};
    const k = clamp((t - C.drop) / 0.1);                                   // the scrim lands with the hit, in three frames
    scrim.material.uniforms.uK.value = (s.k ?? 0) * k; scrim.material.uniforms.uEdge.value = s.edge ?? 0.3;
    scrim.material.uniforms.uC.value.set(s.x ?? 0.5, 1 - (s.y ?? 0.5)); scrim.material.uniforms.uR.value.set(s.rx ?? 0.6, s.ry ?? 0.4);
    logo.visible = on;
    if (on) {
      const a = clamp(1 - (t - C.drop) / 0.5);                             // the sign strikes on, buzzes for half a second, then holds as the plain logo
      setLogo(logo, { track: 1, script: 1, city: clamp((t - C.drop - 0.2) / 0.3), power: 1, boost: 1, train: -1, flick: [flicker(t, a * 0.35, 2), flicker(t, a * 0.55, 1), 1] });
      const w = L.logoW * view.w * (1 + 0.05 * (1 - out4((t - C.drop) / 0.6)));
      logo.scale.set(w, w, 1); logo.position.set(((L.logoX ?? 0.5) - 0.5) * view.w, (0.5 - L.logoY) * view.h, 0);
    }
    if (FILM) { rise(el.place, L.wordsX ?? 0.5, L.placeY, t, C.place); rise(el.cta, L.wordsX ?? 0.5, L.ctaY, t, C.cta); }
  }
  function render() {
    gu.uF.value = Math.round(now * 30) % 97; gu.uAsp.value = view.aspect;
    composer.render();
    renderer.setRenderTarget(null); const ac = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(overlay, ocam); renderer.autoClear = ac;
  }
  function size() {
    measure(); if (mir) mir.scale = mirScale * (gov.lite && !FILM ? 0.6 : 1); renderer.setPixelRatio(ratio()); renderer.setSize(view.w, view.h, false); composer.setPixelRatio(ratio()); composer.setSize(view.w, view.h);
    camera.aspect = view.aspect; camera.updateProjectionMatrix();
    ocam.left = -view.w / 2; ocam.right = view.w / 2; ocam.top = view.h / 2; ocam.bottom = -view.h / 2; ocam.updateProjectionMatrix();
    scrim.scale.set(view.w, view.h, 1); view.px = view.h * ratio();          // drawing-buffer height, for point sizes
  }
  size();

  // drag to orbit a little (live only): the camera turns round the point the scene is looking at
  const orb = { yaw: 0, pitch: 0, ty: 0, tp: 0, on: false, x: 0, y: 0 }, Y = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), off = new THREE.Vector3(), right = new THREE.Vector3();
  function orbit() {
    if (Math.abs(orb.yaw) + Math.abs(orb.pitch) < 1e-5) return;
    right.set(1, 0, 0).applyQuaternion(camera.quaternion); qa.setFromAxisAngle(Y, orb.yaw).multiply(qb.setFromAxisAngle(right, orb.pitch));
    off.subVectors(camera.position, view.target).applyQuaternion(qa); camera.position.copy(view.target).add(off); camera.quaternion.premultiply(qa);
  }

  return {
    THREE, renderer, scene, camera, composer, bloom, view, maps, FILM, SHOOT, LIGHT, look, gov,
    /** s: { update(t, view), look(state, anyOn), fx, probe(t), hits, score(kit, house), scoreOpts, still } */
    start(s) {
      // the scene is built: the scene pass goes in front of the bloom, the grade behind it
      mir = s.fx?.mirror ?? null; mirScale = mir?.scale ?? 1; pass = new ScenePass(scene, camera, s.fx ?? {}, look, LIGHT); for (const p of [pass, bloom, grade, new OutputPass()]) composer.addPass(p); size();
      const tone = renderer.toneMapping;
      const apply = () => {
        const fin = LIST.some((l) => !l.base && look[l.id]), b = fin ? blF : bl; bloom.strength = b.strength ?? 0.6; bloom.radius = b.radius ?? 0.5; bloom.threshold = b.threshold ?? 0.85;
        bloom.enabled = look.bloom; grade.enabled = look.grade; renderer.toneMapping = look.tone ? tone : THREE.LinearToneMapping; s.look?.(look, fin);
        document.querySelectorAll('.look button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.look === 'finished') === LIST.every((l) => l.base || look[l.id]) && (b.dataset.look === 'finished' || !fin))));
      };
      const change = (f) => { f(); apply(); gov.reset(); if (FILM) seek(now); else if (!raf) still(); };
      window.look = { list: LIST.map(({ id, name, base }) => ({ id, name, ...(base ? { base } : {}) })), get: (id) => look[id], set: (id, on) => { if (id in look) change(() => { look[id] = !!on; }); }, all: (on) => change(() => { for (const l of LIST) look[l.id] = l.base ? true : !!on; }) };
      apply();
      const seek = (t) => { now = clamp(t, 0, o.duration); s.update(now, view); if (!FILM) orbit(); card(now); render(); };
      let raf = 0, last = null, clock = 0; const period = o.duration + 0.6;
      const frame = (ms) => {
        const real = last == null ? 0 : ms - last, dt = Math.min(0.1, real / 1000); last = ms; clock += dt;
        if (real) gov.tick(real);
        const e = 1 - Math.exp(-dt * 9); orb.yaw += (orb.ty - orb.yaw) * e; orb.pitch += (orb.tp - orb.pitch) * e;
        seek(Math.min(clock % period, o.duration)); raf = requestAnimationFrame(frame);
      };
      const still = () => { orb.yaw = orb.ty; orb.pitch = orb.tp; seek(REDUCED ? (s.still ?? 0) : now); };
      const run = () => { if (!raf && !document.hidden) { last = null; raf = requestAnimationFrame(frame); } };
      const stop = () => { cancelAnimationFrame(raf); raf = 0; };
      const fixed = q.has('t') || SHOOT || REDUCED;                         // one frame, drawn on demand
      addEventListener('resize', () => { fit(); if (!FILM) { size(); if (fixed) still(); } });
      if (!FILM) {
        const up = () => { orb.on = false; stage.classList.remove('drag'); };
        stage.addEventListener('pointerdown', (e) => { if (e.target.closest('a, button')) return; orb.on = true; orb.x = e.clientX; orb.y = e.clientY; stage.setPointerCapture(e.pointerId); stage.classList.add('drag'); });
        stage.addEventListener('pointermove', (e) => { if (!orb.on) return; orb.ty = clamp(orb.ty - (e.clientX - orb.x) * 0.005, -0.6, 0.6); orb.tp = clamp(orb.tp - (e.clientY - orb.y) * 0.004, -0.3, 0.3); orb.x = e.clientX; orb.y = e.clientY; if (fixed) still(); });
        stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      }
      document.querySelectorAll('.look button').forEach((b) => b.addEventListener('click', () => window.look.all(b.dataset.look === 'finished')));
      if (FILM) window.studio = { width: view.w, height: view.h, fps: 30, duration: o.duration, ready: Promise.resolve(), seek, probe: s.probe, hits: s.hits ?? [],
        wav: async () => { const [{ score }, H] = await Promise.all([import('/thrill-city/motion/shared/sound.js'), import('/thrill-city/motion/shared/house.js')]); return score(o.duration, (k) => s.score(k, H), s.scoreOpts ?? { seed: 124, wet: 0.16 }); } };
      if (q.has('t')) seek(parseFloat(q.get('t'))); else if (SHOOT) seek(0); else if (REDUCED) seek(s.still ?? 0);
      else { document.addEventListener('visibilitychange', () => (document.hidden ? stop() : run())); seek(0); run(); }
      root.classList.add('ready');
      return seek;
    },
  };
}
