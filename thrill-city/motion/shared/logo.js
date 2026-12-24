// The Thrill City logo for films: ONE image (brand/logo/thrill-city.png), lit in parts.
// With track = script = city = 1, power = 1 and boost = 1 it is exactly that image, so every film can end on the real logo.
// Maps come from shared/logo/build-maps.py:
//   parts.png  R gold track (the hat, with the rose hook strand)   G rose script "Thrill"   B "CITY"
//   flow.png   R ride order along the track 0..1   G writing order of the script 0..1   B CITY letter order
//   glow.jpg   the logo's own light, blurred wide, for light spilling onto a scene
//   track.json the track's route in image px, [x, y, u], for carts, sparks and cameras that ride it
import * as THREE from 'three';

import { LOGO, LOGO_FRAG } from './logo-frag.js';
export { LOGO, LOGO_FRAG };
const HERE = new URL('.', import.meta.url).href;
const BRAND = new URL('../../brand/logo/', import.meta.url).href;

/** Load the logo and its maps. Returns textures plus the track route. */
export async function loadLogo() {
  const L = new THREE.TextureLoader();
  const tex = (url, srgb) => L.loadAsync(url).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t; });
  const [map, parts, flow, glow, track] = await Promise.all([
    tex(BRAND + 'thrill-city.png', true), tex(HERE + 'logo/parts.png', false), tex(HERE + 'logo/flow.png', false), tex(HERE + 'logo/glow.jpg', true),
    fetch(HERE + 'logo/track.json').then((r) => r.json()),
  ]);
  flow.minFilter = flow.magFilter = THREE.LinearFilter; flow.generateMipmaps = false;
  return { map, parts, flow, glow, track };
}

/** Material that draws the logo. Drive it through material.uniforms (see state()). toneMapped stays off so the colours are the file's. */
export function logoMaterial(maps, o = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: {
      uMap: { value: maps.map }, uParts: { value: maps.parts }, uFlow: { value: maps.flow },
      uTrack: { value: 1 }, uScript: { value: 1 }, uCity: { value: 1 }, uPower: { value: 1 },
      uOff: { value: o.off ?? 0.14 }, uBoost: { value: o.boost ?? 1 }, uEdge: { value: o.edge ?? 0.015 },
      uTrain: { value: -1 }, uTrainLen: { value: o.trainLen ?? 0.02 }, uTrainGain: { value: o.trainGain ?? 2.2 },
      uFlick: { value: new THREE.Vector3(1, 1, 1) },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: LOGO_FRAG + `
      void main() { gl_FragColor = logoColor(vUv); if (gl_FragColor.a < 0.003) discard;
        #include <colorspace_fragment>
      }`,
  });
}

/** A plane with the logo on it, `width` scene units wide, centred on its origin. */
export function logoMesh(maps, width = 1, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width / LOGO.aspect), logoMaterial(maps, o));
  m.userData.width = width; m.renderOrder = 10;
  return m;
}

/** Set the lit state in one call: { track, script, city, power, train, flick: [t, s, c], boost, off }. Missing keys keep their value. */
export function setLogo(mesh, s) {
  const u = mesh.material.uniforms;
  if (s.track !== undefined) u.uTrack.value = s.track; if (s.script !== undefined) u.uScript.value = s.script;
  if (s.city !== undefined) u.uCity.value = s.city; if (s.power !== undefined) u.uPower.value = s.power;
  if (s.train !== undefined) u.uTrain.value = s.train; if (s.boost !== undefined) u.uBoost.value = s.boost;
  if (s.off !== undefined) u.uOff.value = s.off; if (s.flick) u.uFlick.value.set(...s.flick);
}

/** Where the track is at ride position u (0..1), in the plane's local units (x right, y up, origin at the centre). */
export function trackPoint(maps, u, width = 1) {
  const P = maps.track.path, k = width / LOGO.w; u = Math.max(0, Math.min(1, u));
  let i = 0, j = P.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (P[m][2] <= u) i = m; else j = m; }
  const a = P[i], b = P[j], f = (u - a[2]) / Math.max(1e-6, b[2] - a[2]);
  return new THREE.Vector3((a[0] + (b[0] - a[0]) * f - LOGO.w / 2) * k, -(a[1] + (b[1] - a[1]) * f - LOGO.h / 2) * k, 0);
}

/** Seeded random, same numbers every run. */
export function rng(seed = 1) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Neon flicker that depends only on t: 1 when steady, dips and buzzes while `amount` > 0. */
export function flicker(t, amount = 1, seed = 0) {
  const n = (x) => { const s = Math.sin(x * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
  const slot = Math.floor(t * 30), a = n(slot), b = n(slot + 0.5);
  const dip = a < 0.22 * amount ? 0.15 + 0.5 * b : 1;
  return 1 - amount * (1 - dip) - amount * 0.06 * Math.sin(t * 377 + seed);
}
