// Thrill City lab kit: one real-time three.js scene, two modes from the same code.
//   LIVE (default)                      fills the window, loops in real time, drag to orbit a little, no sound.
//   FILM (?film=1&fmt=story|feed|wide)  fixed 1080x1920 / 1080x1350 / 1920x1080 stage and window.studio for the motion studio
//                                       (shoot.py, motion/render.sh). The live loop calls the same seek(t) with a looping clock.
// Every animated value is a function of t. The film ends on the real logo (shared/logo.js, every part at 1), drawn after the
// bloom in its own pass, so it is exactly the logo image with nothing glowing on it.
// An identical copy of this file and kit.css sits in each scene folder (lab/wheel, lab/snake), so a scene can be moved alone.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadLogo, logoMesh, setLogo, flicker, rng } from '../../motion/shared/logo.js';

export { THREE, rng, flicker };
export const BPM = 124, B = 60 / BPM, beat = (n) => n * B;      // the same numbers as motion/shared/house.js, which only loads for the film's sound
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const smoother = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const out4 = (x) => 1 - Math.pow(1 - clamp(x), 4);
export const lerp = (a, b, k) => a + (b - a) * k;
export const rad = (d) => d * Math.PI / 180;
const SIZE = { story: [1080, 1920], feed: [1080, 1350], wide: [1920, 1080] };

/** o: { duration, fov, near, far, exposure, toneMapping, bloom: { strength, radius, threshold }, card: { drop, place, cta, layout(view) } } */
export async function lab(o) {
  const root = document.documentElement, q = new URLSearchParams(location.search);
  const FILM = q.get('film') === '1', SHOOT = q.has('shoot');
  const fmt = FILM ? (SIZE[q.get('fmt')] ? q.get('fmt') : 'story') : null;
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

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: FILM });
  const ratio = () => SHOOT ? devicePixelRatio : FILM ? 0.75 : Math.min(devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(ratio()); renderer.setSize(view.w, view.h, false);
  renderer.toneMapping = o.toneMapping ?? THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure ?? 1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov ?? 40, view.aspect, o.near ?? 0.05, o.far ?? 3000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.setPixelRatio(ratio()); composer.setSize(view.w, view.h);
  composer.addPass(new RenderPass(scene, camera));
  const bl = o.bloom ?? {}, bloom = new UnrealBloomPass(new THREE.Vector2(view.w, view.h), bl.strength ?? 0.6, bl.radius ?? 0.5, bl.threshold ?? 0.85);
  composer.addPass(bloom); composer.addPass(new OutputPass());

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
    composer.render();
    renderer.setRenderTarget(null); const ac = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(overlay, ocam); renderer.autoClear = ac;
  }
  function size() {
    measure(); renderer.setPixelRatio(ratio()); renderer.setSize(view.w, view.h, false); composer.setPixelRatio(ratio()); composer.setSize(view.w, view.h);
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
    THREE, renderer, scene, camera, composer, bloom, view, maps, FILM, SHOOT,
    /** s: { update(t, view), probe(t), hits, score(kit, house), scoreOpts, still } */
    start(s) {
      let now = 0;
      const seek = (t) => { now = clamp(t, 0, o.duration); s.update(now, view); if (!FILM) orbit(); card(now); render(); };
      let raf = 0, last = null, clock = 0; const period = o.duration + 0.6;
      const frame = (ms) => {
        const dt = last == null ? 0 : Math.min(0.1, (ms - last) / 1000); last = ms; clock += dt;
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
        stage.addEventListener('pointerdown', (e) => { if (e.target.closest('a')) return; orb.on = true; orb.x = e.clientX; orb.y = e.clientY; stage.setPointerCapture(e.pointerId); stage.classList.add('drag'); });
        stage.addEventListener('pointermove', (e) => { if (!orb.on) return; orb.ty = clamp(orb.ty - (e.clientX - orb.x) * 0.005, -0.6, 0.6); orb.tp = clamp(orb.tp - (e.clientY - orb.y) * 0.004, -0.3, 0.3); orb.x = e.clientX; orb.y = e.clientY; if (fixed) still(); });
        stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      }
      if (FILM) window.studio = { width: view.w, height: view.h, fps: 30, duration: o.duration, ready: Promise.resolve(), seek, probe: s.probe, hits: s.hits ?? [],
        wav: async () => { const [{ score }, H] = await Promise.all([import('/thrill-city/motion/shared/sound.js'), import('/thrill-city/motion/shared/house.js')]); return score(o.duration, (k) => s.score(k, H), s.scoreOpts ?? { seed: 124, wet: 0.16 }); } };
      if (q.has('t')) seek(parseFloat(q.get('t'))); else if (SHOOT) seek(0); else if (REDUCED) seek(s.still ?? 0);
      else { document.addEventListener('visibilitychange', () => (document.hidden ? stop() : run())); seek(0); run(); }
      root.classList.add('ready');
      return seek;
    },
  };
}
