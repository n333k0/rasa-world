// The finish: what takes a lab scene from flat to cinematic, shared by lab/speaker and lab/bubble (bubble imports it from here).
// Each technique is a switch in window.look, so a page can turn them on one by one:
//   window.look = { list: [{ id, name }], set(id, on), all(on), state() }   and a "lookchange" event on window
//   ?look=flat starts with all of them off, ?off=ao,shadows starts without those.
// Everything is a pure function of the frame it is given: no clock, no unseeded random.
//
// How a frame is built:  shadow map -> depth + normals (full size) -> occlusion (half size) -> fog (half size) -> mirrors ->
// the picture -> bloom -> grade. The logo is drawn after all of it, straight to the canvas.
// Uses three's Pass.js only, which is in both the CDN version of the import map (0.170) and motion/node_modules.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { rng } from '../../motion/shared/logo.js';

export const SOLID = 0, FX = 1;      // layers: solid things write depth, catch and cast; FX (light, fog, sky, glass) do not
export const isPhone = () => matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;

// ---------- the switches ----------
export function makeLook(list, onChange) {
  const q = new URLSearchParams(location.search), flat = q.get('look') === 'flat', off = new Set((q.get('off') || '').split(','));
  const on = Object.fromEntries(list.map(({ id }) => [id, !flat && !off.has(id)]));
  const look = { on, get any() { return list.some(({ id }) => on[id]); } };
  const changed = () => { onChange(); paint(); dispatchEvent(new CustomEvent('lookchange', { detail: { ...on } })); };
  // the live page's two-state control: <div class="look"><button data-look="flat">, <button data-look="finished">
  const btns = [...document.querySelectorAll('[data-look]')];
  const paint = () => btns.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.look === 'finished') === look.any)));
  btns.forEach((b) => b.addEventListener('click', () => window.look.all(b.dataset.look === 'finished')));
  window.look = { list: list.map((x) => ({ ...x })), set(id, v) { if (id in on && on[id] !== !!v) { on[id] = !!v; changed(); } }, all(v) { for (const k in on) on[k] = !!v; changed(); }, state: () => ({ ...on }) };
  paint(); return look;
}

// ---------- shared uniforms and shader pieces ----------
export const G = {
  uAOTex: { value: null }, uAOOn: { value: 0 }, uAOPx: { value: new THREE.Vector2(1, 1) }, uFull: { value: new THREE.Vector2(1, 1) },
  uDepth: { value: null }, uNormal: { value: null }, uNF: { value: new THREE.Vector2(0.1, 100) }, uTan: { value: new THREE.Vector2(1, 1) },
  uNrmOn: { value: 1 }, uRghOn: { value: 1 }, uFogTex: { value: null }, uFogOn: { value: 0 }, uFade: { value: 0 },      // uFade: how fast things sink into the dark with distance (three's own fog would sit on top of ours)
};
export const IGN = 'float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }\n';
export const LIN = 'uniform vec2 uNF; float lin(float d) { return 2. * uNF.x * uNF.y / (uNF.y + uNF.x - (2. * d - 1.) * (uNF.y - uNF.x)); }\n';
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

// Every surface lays the fog over itself, at its own depth. Doing it here and not over the finished picture keeps the edges smooth,
// because the fog then goes through the same antialiasing as everything else.
export const FOG_AT = `uniform sampler2D uFogTex, uDepth; uniform vec2 uFull; uniform float uFogOn;
  vec3 foggy(vec3 c, float z) { if (uFogOn < .5) return c; vec2 n = vec2(textureSize(uFogTex, 0)), p = gl_FragCoord.xy / uFull * n - .5, f = fract(p), b = (floor(p) + .5) / n; float w = 1e-5; vec4 s = vec4(0.);
    for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)), q = b + o / n; float k = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) + .004, d = lin(texture2D(uDepth, q).r); k /= 1. + 120. * abs(d - z) / min(d, z); s += texture2D(uFogTex, q) * k; w += k; }
    if (w < .05) { vec2 c = (floor(p + .5) + .5) / n; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; vec2 q = c + vec2(cos(a), sin(a)) * 2. / n; float d = lin(texture2D(uDepth, q).r), k = .2 / (1. + 120. * abs(d - z) / min(d, z)); s += texture2D(uFogTex, q) * k; w += k; } }      // nothing at this depth right here: look a little further
    s /= w; return c * s.a + s.rgb; }\n`;

// ---------- soft shadows: the penumbra widens with the distance to whatever casts it ----------
// Replaces three's fixed 17 taps for PCFShadowMap. If the chunk ever changes shape the page keeps three's own soft shadow.
export function softShadows(renderer, { open = 14, taps = 14 } = {}) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const C = THREE.ShaderChunk, A = '#if defined( SHADOWMAP_TYPE_PCF )', Z = '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', src = C.shadowmap_pars_fragment, i = src.indexOf(A), j = src.indexOf(Z, i);
  if (i < 0 || j < 0 || !src.includes('unpackRGBAToDepth') || C.finishShadows) return;
  C.finishShadows = '1';
  C.shadowmap_pars_fragment = src.slice(0, i) + A + `
      float fsA = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, fsN = 0., fsZ = 0.; vec2 fsT = shadowRadius / shadowMapSize;
      for (int i = 0; i < 6; i++) { float r = sqrt((float(i) + .5) / 6.), a = float(i) * 2.39996 + fsA; float z = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r * fsT));
        if (z < shadowCoord.z) { fsZ += z; fsN += 1.; } }
      if (fsN > .5) { float w = clamp((shadowCoord.z - fsZ / fsN) * ${open.toFixed(1)}, .16, 1.); shadow = 0.;
        for (int i = 0; i < ${taps}; i++) { float r = sqrt((float(i) + .5) / ${taps.toFixed(1)}), a = float(i) * 2.39996 + fsA; shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r * w * fsT, shadowCoord.z); }
        shadow /= ${taps.toFixed(1)}; }
    ` + src.slice(j);
}

// ---------- surface detail: one tiling picture per material. rg = slope, b = roughness, a = a little light and dark ----------
export function detailTexture(n, height, { slope = 2, rough = (h) => h, tone = (h) => h } = {}) {
  const h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n], b = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = height(x / n, y / n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, v = at(x, y);
    d[i] = b(0.5 + (at(x - 1, y) - at(x + 1, y)) * slope * 0.5); d[i + 1] = b(0.5 + (at(x, y - 1) - at(x, y + 1)) * slope * 0.5); d[i + 2] = b(rough(v, x / n, y / n)); d[i + 3] = b(tone(v, x / n, y / n)); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** Tiling value noise on 0..1, `px` by `py` cells across. */
export function tileNoise(seed) { const R = rng(seed), L = 512, g = Float32Array.from({ length: L * L }, () => R());
  return (x, y, px, py = px) => { x *= px; y *= py; const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = (i, j) => g[(((j % py) + py) % py) % L * L + (((i % px) + px) % px) % L], u = a(xi, yi), v = a(xi, yi + 1); return (u + (a(xi + 1, yi) - u) * fx) * (1 - fy) + (v + (a(xi + 1, yi + 1) - v) * fx) * fy; }; }

/** Give a standard material the finish: surface detail, occlusion from the depth of the frame, and any extra code.
 *  o: { tex, scale, map: 'box' | 'uv' | 'world', nrm, rgh: [lo, hi], tone, uniforms, vpars, vert, pars, albedo, rough, normal, emissive, end } */
export function finish(mat, o = {}) {
  const U = { ...G, uDTex: { value: o.tex || null }, uDScale: { value: new THREE.Vector2(...[].concat(o.scale ?? 1, o.scale ?? 1).slice(0, 2)) }, uDNrm: { value: o.nrm ?? 1 }, uDRgh: { value: new THREE.Vector2(...(o.rgh || [0.7, 1.3])) }, uDTone: { value: o.tone ?? 0.4 }, ...(o.uniforms || {}) };
  if (Array.isArray(o.scale)) U.uDScale.value.set(o.scale[0], o.scale[1]);
  const T = !!o.tex, map = o.map || 'box'; mat.fog = false;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec2 vDuv; varying vec3 vOP, vWP; uniform vec2 uDScale; ${o.vpars || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 fWP = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        fWP = instanceMatrix * fWP;
      #endif
      fWP = modelMatrix * fWP; vWP = fWP.xyz; vOP = position;
      ${map === 'uv' ? 'vDuv = uv * uDScale;' : map === 'world' ? 'vDuv = fWP.xz * uDScale;' : 'vec3 fA = abs(normal); vDuv = (fA.x > fA.y && fA.x > fA.z ? position.zy : fA.y > fA.z ? position.xz : position.xy) * uDScale;'}
      ${o.vert || ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vDuv; varying vec3 vOP, vWP; uniform sampler2D uDTex, uAOTex; uniform vec2 uDRgh, uAOPx; uniform float uDNrm, uDTone, uNrmOn, uRghOn, uAOOn, uFade; ${LIN}${FOG_AT}
      // occlusion was worked out at half size: take the four nearest and trust the ones at this depth
      float finishAO() { if (uAOOn < .01) return 1.; vec2 p = gl_FragCoord.xy * uAOPx.x - .5, f = fract(p); ivec2 b = ivec2(floor(p)), m = textureSize(uAOTex, 0) - 1; float z = lin(gl_FragCoord.z), s = 0., w = 1e-4;
        for (int i = 0; i < 4; i++) { ivec2 o = ivec2(i & 1, i >> 1); vec2 t = texelFetch(uAOTex, clamp(b + o, ivec2(0), m), 0).rg; float k = (o.x == 1 ? f.x : 1. - f.x) * (o.y == 1 ? f.y : 1. - f.y) + .02; k /= 1. + 900. * abs(t.g - z) / z; s += t.r * k; w += k; }
        return mix(1., clamp(s / w, 0., 1.), uAOOn); }
      vec3 finishBend(vec3 N, vec2 g, vec2 uv) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec2 s = dFdx(uv), t = dFdy(uv); vec3 bp = cross(b, N), ap = cross(N, a), T = bp * s.x + ap * t.x, B = bp * s.y + ap * t.y; float d = max(dot(T, T), dot(B, B)); return d == 0. ? N : normalize(N - (T * g.x + B * g.y) * inversesqrt(d)); }
      ${o.pars || ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      ${T ? 'vec4 fD = texture2D(uDTex, vDuv); diffuseColor.rgb *= mix(1., 1. + (fD.a - .5) * 2. * uDTone, uNrmOn);' : ''}
      ${o.albedo || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      ${T ? 'roughnessFactor = clamp(roughnessFactor * mix(1., mix(uDRgh.x, uDRgh.y, fD.b), uRghOn), .06, 1.);' : ''}
      ${o.rough || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${T ? 'normal = finishBend(normal, -(fD.rg - .5) * 2. * uDNrm * uNrmOn * faceDirection, vDuv);' : ''}
      ${o.normal || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${o.emissive || ''}`)
      .replace('#include <aomap_fragment>', `float fAO = finishAO(); reflectedLight.indirectDiffuse *= fAO; reflectedLight.directDiffuse *= mix(1., fAO, .7);
      reflectedLight.indirectSpecular *= mix(1., fAO * fAO, .85); reflectedLight.directSpecular *= mix(1., fAO, .5);`)
      .replace('#include <opaque_fragment>', `${o.end || ''}
      float fZ = lin(gl_FragCoord.z); outgoingLight = foggy(outgoingLight * exp(-uFade * uFade * fZ * fZ), fZ);
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'finish' + map + T + [o.vpars, o.vert, o.pars, o.albedo, o.rough, o.normal, o.emissive, o.end].join('|');
  mat.userData.u = U; return mat;
}

/** Objects that wear one material in the flat look and another in the finished one. */
export function wardrobe() { const all = []; return { add(m, fin) { all.push([m, m.material, fin]); return m; }, wear(f) { for (const [m, a, b] of all) m.material = f ? b : a; } }; }

// ---------- buffers ----------
const half = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
const quad = new FullScreenQuad();
function draw(renderer, mat, rt) { const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; quad.material = mat; renderer.setRenderTarget(rt); quad.render(renderer); renderer.setRenderTarget(old); renderer.autoClear = ac; }

/** Depth and normals of the solid things, for occlusion and for laying fog behind and in front of them. */
export function makeDepth() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const mat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide }), cc = new THREE.Color(); G.uDepth.value = rt.depthTexture; G.uNormal.value = rt.texture;
  return { rt, setSize(w, h) { rt.setSize(w, h); G.uFull.value.set(w, h); },
    render(renderer, scene, camera) { const m = camera.layers.mask, bg = scene.background, om = scene.overrideMaterial, a = renderer.getClearAlpha(); renderer.getClearColor(cc);
      G.uNF.value.set(camera.near, camera.far); const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); G.uTan.value.set(t * camera.aspect, t);
      camera.layers.set(SOLID); scene.background = null; scene.overrideMaterial = mat; renderer.setRenderTarget(rt); renderer.setClearColor(0x8080ff, 1); renderer.clear(); renderer.render(scene, camera);
      renderer.setRenderTarget(null); renderer.setClearColor(cc, a); scene.overrideMaterial = om; scene.background = bg; camera.layers.mask = m; } };
}

// a blur that does not cross edges; `keep` holds the depth that rides in the green channel of the occlusion buffer
const blurMat = (keep) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tMap: { value: null }, uDir: { value: new THREE.Vector2() }, uDepth: G.uDepth, uNF: G.uNF }, vertexShader: VERT,
  fragmentShader: `uniform sampler2D tMap, uDepth; uniform vec2 uDir; varying vec2 vUv; ${LIN}
    void main() { vec4 c = texture2D(tMap, vUv); float z = lin(texture2D(uDepth, vUv).r), w = 1.; vec4 s = c;
      for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 u = vUv + uDir * float(i); float k = exp(-float(i * i) * .16) / (1. + 260. * abs(lin(texture2D(uDepth, u).r) - z) / z); s += texture2D(tMap, u) * k; w += k; }
      gl_FragColor = s / w; ${keep ? 'gl_FragColor.g = c.g;' : ''} }` });

/** Ambient occlusion from depth: how much of the sky over each point the things near it cover. radius is in world units. */
export function makeAO({ radius, power = 1.5, dirs = 5, steps = 4 }) {
  const a = half({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), b = a.clone(), blur = blurMat(true);
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uDepth: G.uDepth, uNormal: G.uNormal, uNF: G.uNF, uTan: G.uTan, uR: { value: radius }, uPow: { value: power }, uPx: { value: new THREE.Vector2() } }, vertexShader: VERT,
    fragmentShader: `uniform sampler2D uDepth, uNormal; uniform vec2 uTan, uPx; uniform float uR, uPow; varying vec2 vUv; ${LIN}${IGN}
      vec3 vp(vec2 u) { float z = lin(texture2D(uDepth, u).r); return vec3((u * 2. - 1.) * uTan * z, -z); }
      void main() { float d = texture2D(uDepth, vUv).r; if (d >= 1.) { gl_FragColor = vec4(1., 1e4, 0., 1.); return; }
        vec3 P = vp(vUv), N = normalize(texture2D(uNormal, vUv).xyz * 2. - 1.); if (dot(N, P) > 0.) N = -N; float occ = 0., n1 = ign(gl_FragCoord.xy), n2 = ign(gl_FragCoord.yx + 17.3);
        vec2 r = min(uR / (-P.z * uTan) * .5, vec2(.22, .22 * uTan.x / uTan.y)); P += N * (-P.z) * .0012;
        for (int i = 0; i < ${dirs}; i++) { float a = (float(i) + n1) * ${(Math.PI * 2 / dirs).toFixed(4)}; vec2 dir = vec2(cos(a), sin(a)) * r;
          for (int j = 0; j < ${steps}; j++) { float s = (float(j) + n2 + .15) / ${steps}.; vec3 v = vp(vUv + dir * s * s) - P; float l = length(v) + 1e-5; occ += max(dot(N, v) / l - .08, 0.) * smoothstep(1., .25, l / uR); } }
        gl_FragColor = vec4(pow(clamp(1. - occ * ${(1.9 / (dirs * steps)).toFixed(4)}, 0., 1.), uPow), -P.z, 0., 1.); }` });
  G.uAOTex.value = a.texture; let w = 4, h = 4;
  return { mat, setSize(W, H, k = 0.5) { w = Math.max(4, Math.round(W * k)); h = Math.max(4, Math.round(H * k)); a.setSize(w, h); b.setSize(w, h); mat.uniforms.uPx.value.set(1 / w, 1 / h); G.uAOPx.value.set(w / W, h / H); },
    render(r) { draw(r, mat, a); blur.uniforms.tMap.value = a.texture; blur.uniforms.uDir.value.set(1 / w, 0); draw(r, blur, b); blur.uniforms.tMap.value = b.texture; blur.uniforms.uDir.value.set(0, 1 / h); draw(r, blur, a); } };
}

/** A small tiling 3D noise for fog. */
export function noise3D(n = 48, seed = 5) { const R = rng(seed), d = new Uint8Array(n * n * n), out = new Float32Array(n * n * n); let amp = 0.55, sum = 0;
  for (const P of [6, 12, 24]) { const g = Float32Array.from({ length: P * P * P }, () => R()), S = (v) => v * v * (3 - 2 * v), ax = Array.from({ length: n }, (_, i) => { const x = i / n * P, k = Math.floor(x); return [k % P, (k + 1) % P, S(x - k)]; }); sum += amp;
    for (let z = 0; z < n; z++) { const [z0, z1, fz] = ax[z]; for (let y = 0; y < n; y++) { const [y0, y1, fy] = ax[y]; for (let x = 0; x < n; x++) { const [x0, x1, fx] = ax[x], c = (i, j, k) => g[(k * P + j) * P + i];
      const a = c(x0, y0, z0) * (1 - fx) + c(x1, y0, z0) * fx, b = c(x0, y1, z0) * (1 - fx) + c(x1, y1, z0) * fx, e = c(x0, y0, z1) * (1 - fx) + c(x1, y0, z1) * fx, f = c(x0, y1, z1) * (1 - fx) + c(x1, y1, z1) * fx;
      out[(z * n + y) * n + x] += amp * ((a * (1 - fy) + b * fy) * (1 - fz) + (e * (1 - fy) + f * fy) * fz); } } } amp *= 0.55; }
  for (let i = 0; i < d.length; i++) d[i] = Math.round(out[i] / sum * 255);
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

/** Fog with volume: a ray is walked through the air for every pixel of a small buffer. `body` fills vec4 march(ro, rd, zEnd, dither): light, and how much of the picture is left. */
export function makeFog({ pars, body, uniforms, steps = 18 }) {
  const a = half(), b = half(), blur = blurMat(false); let w = 4, h = 4;
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { STEPS: steps }, uniforms: { uDepth: G.uDepth, uNF: G.uNF, uTan: G.uTan, uCam: { value: new THREE.Matrix4() }, ...uniforms }, vertexShader: VERT,
    fragmentShader: `#include <packing>
      precision highp sampler3D; uniform sampler2D uDepth; uniform vec2 uTan; uniform mat4 uCam; varying vec2 vUv; ${LIN}${IGN}${pars}
      void main() { vec3 v = vec3((vUv * 2. - 1.) * uTan, -1.); float k = length(v), d = texture2D(uDepth, vUv).r; gl_FragColor = march(uCam[3].xyz, normalize(mat3(uCam) * v), d >= 1. ? 1e4 : lin(d) * k, ign(gl_FragCoord.xy)); }
      ` });
  mat.fragmentShader = mat.fragmentShader.replace('void main()', body + '\n      void main()'); G.uFogTex.value = a.texture;
  return { mat, tex: a.texture, setSize(W, H, k = 0.5) { w = Math.max(4, Math.round(W * k)); h = Math.max(4, Math.round(H * k)); a.setSize(w, h); b.setSize(w, h); },
    steps(n) { if (mat.defines.STEPS !== n) { mat.defines.STEPS = n; mat.needsUpdate = true; } },
    render(r, camera) { mat.uniforms.uCam.value.copy(camera.matrixWorld); draw(r, mat, a); blur.uniforms.tMap.value = a.texture; blur.uniforms.uDir.value.set(1 / w, 0); draw(r, blur, b); blur.uniforms.tMap.value = b.texture; blur.uniforms.uDir.value.set(0, 1 / h); draw(r, blur, a); } };
}
/** What fills the picture where nothing solid is: the fog alone, over a flat colour. */
export function fogBackdrop(color) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uCol: { value: color }, uFogTex: G.uFogTex, uFogOn: G.uFogOn, uDepth: G.uDepth, uFull: G.uFull, uNF: G.uNF }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `uniform vec3 uCol; ${LIN}${FOG_AT} void main() { gl_FragColor = vec4(foggy(uCol, uNF.y), 1.); }` })); m.frustumCulled = false; m.renderOrder = -20; m.layers.set(FX); return m; }

/** The scene seen from under a flat plane at height y: what a wet floor or still water shows. Mip levels give the blur. */
export function makeMirror() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), cam = new THREE.PerspectiveCamera(), m = { value: new THREE.Matrix4() };
  const p = new THREE.Vector3(), f = new THREE.Vector3(), u = new THREE.Vector3(), pl = new THREE.Plane(), v4 = new THREE.Vector4(), qv = new THREE.Vector4(), up = new THREE.Vector3(0, 1, 0);
  return { rt, cam, uniforms: { uMir: { value: rt.texture }, uMirM: m }, setSize(W, H, k = 0.5) { rt.setSize(Math.max(4, Math.round(W * k)), Math.max(4, Math.round(H * k))); },
    render(renderer, scene, camera, y, before, after) {
      camera.updateMatrixWorld(); p.setFromMatrixPosition(camera.matrixWorld); if (p.y <= y + 0.01) return;
      f.set(0, 0, -1).transformDirection(camera.matrixWorld); u.set(0, 1, 0).transformDirection(camera.matrixWorld);
      cam.position.set(p.x, 2 * y - p.y, p.z); cam.up.set(u.x, -u.y, u.z); cam.lookAt(p.x + f.x, 2 * y - p.y - f.y, p.z + f.z);
      cam.near = camera.near; cam.far = camera.far; cam.fov = camera.fov; cam.aspect = camera.aspect; cam.layers.mask = camera.layers.mask; cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      m.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // cut at the plane, so nothing under it shows (Lengyel's oblique near plane, as in three's Reflector)
      pl.setFromNormalAndCoplanarPoint(up, p.set(0, y, 0)).applyMatrix4(cam.matrixWorldInverse); v4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = cam.projectionMatrix.elements;
      qv.set((Math.sign(v4.x) + P[8]) / P[0], (Math.sign(v4.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); v4.multiplyScalar(2 / v4.dot(qv)); P[2] = v4.x; P[6] = v4.y; P[10] = v4.z + 1; P[14] = v4.w;
      const ao = G.uAOOn.value, fg = G.uFogOn.value; G.uAOOn.value = G.uFogOn.value = 0; before?.(cam); const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old); after?.(); G.uAOOn.value = ao; G.uFogOn.value = fg; } };
}

// ---------- the grade: ACES filmic (Hill's fit), a split tone, a vignette and fine grain. Goes straight to the screen ----------
export class GradePass extends Pass { constructor(o = {}) { super(); this.needsSwap = false;
    this.uniforms = { tDiffuse: { value: null }, uExp: { value: o.exposure ?? 1 }, uHue: { value: o.hue ?? 0.5 }, uSat: { value: o.sat ?? 1.08 }, uCon: { value: o.contrast ?? 1.04 }, uShadow: { value: new THREE.Vector3(...(o.shadow || [0, 0, 0])) }, uLight: { value: new THREE.Vector3(...(o.light || [1, 1, 1])) }, uVig: { value: o.vignette ?? 0.3 }, uGrain: { value: o.grain ?? 0.02 }, uSeed: { value: 0 }, uAsp: { value: 1 } };
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.uniforms, vertexShader: VERT, fragmentShader: `uniform sampler2D tDiffuse; uniform float uExp, uHue, uSat, uCon, uVig, uGrain, uSeed, uAsp; uniform vec3 uShadow, uLight; varying vec2 vUv;
      vec3 fit(vec3 v) { return (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081); }
      vec3 aces(vec3 c) { c /= .6; vec3 a = vec3(dot(c, vec3(.59719, .35458, .04823)), dot(c, vec3(.07600, .90834, .01566)), dot(c, vec3(.02840, .13383, .83777))); a = fit(a);
        a = vec3(dot(a, vec3(1.60475, -.53108, -.07367)), dot(a, vec3(-.10208, 1.10813, -.00605)), dot(a, vec3(-.00327, -.07276, 1.07602))); return clamp(mix(fit(c), a, uHue), 0., 1.); }
      float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main() { vec2 d = (vUv - .5) * vec2(min(uAsp, 1.4), min(1. / uAsp, 1.4)); vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.) * uExp * uLight; c *= 1. - uVig * smoothstep(.12, .95, dot(d, d) * 2.);
        c = aces(c); c += uShadow * pow(1. - max(c.r, max(c.g, c.b)), 6.); float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, uSat), 0.);
        c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); c = mix(vec3(.42), c, uCon);
        float g = h(gl_FragCoord.xy + uSeed * 17.13) + h(gl_FragCoord.xy + uSeed * 31.7 + 91.) - 1.; c += g * (uGrain * (1. - .55 * c) + .004); gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }` }); }
  setSize(w, h) { this.uniforms.uAsp.value = w / h; }
  render(r, w, rd) { this.uniforms.tDiffuse.value = rd.texture; draw(r, this.mat, this.renderToScreen ? null : w); } }
