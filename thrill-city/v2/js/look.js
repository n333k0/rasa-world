// Thrill City v2: the "photograph" layer. Sky with sun or eclipse, cloud banks, far ridges, and a film finish pass.
import * as THREE from 'three';

// ---------- sky dome: gradient, glow around the sun, cloud banks lit from below, stars ----------
export function makeSky(cur) {
  const uniforms = {
    top: { value: cur.top }, mid: { value: cur.mid }, hor: { value: cur.hor }, glow: { value: cur.glow },
    sunDir: { value: new THREE.Vector3(0.15, 0.12, -1).normalize() }, sunSize: { value: 0.07 }, eclipse: { value: 1 },
    cloud: { value: cur.cloud }, uTime: { value: 0 }, stars: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, mid, hor, glow, cloud, sunDir; uniform float uTime, sunSize, eclipse, stars; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<6;i++){ s+=a*n2(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
      void main(){
        vec3 d = normalize(vP); float y = d.y;
        vec3 c = mix(hor, mid, smoothstep(-0.02, 0.22, y));
        c = mix(c, top, smoothstep(0.18, 0.75, y));
        float sd = max(dot(d, sunDir), 0.);
        // wide warm bloom around the sun, low on the horizon
        c += glow * (pow(sd, 8.) * 0.4 + pow(sd, 60.) * 0.7) * (1. - smoothstep(0.05, 0.6, y) * 0.7) * smoothstep(-0.15, 0.02, y);
        // sun disc or eclipse ring
        float ang = acos(clamp(dot(d, sunDir), -1., 1.));
        float disc = smoothstep(sunSize, sunSize * 0.97, ang);
        float ring = exp(-pow((ang - sunSize) / (sunSize * 0.05), 2.)) * 3.0 + exp(-pow((ang - sunSize) / (sunSize * 0.35), 2.)) * 0.6;
        vec3 sunCol = mix(vec3(1.0, 0.96, 0.86) * 2.6 * disc, top * 0.25 * disc + glow * ring * 1.6, eclipse);
        c = mix(c, sunCol, disc * (1. - eclipse * 0.85)) + glow * ring * eclipse * 1.4;
        // cloud banks: long streaks lit from below by the horizon glow
        vec2 uv = vec2(atan(d.z, d.x) * 2.2, y * 9.0);
        float cl = fbm(uv * vec2(1.2, 2.6) + vec2(uTime * 0.004, 0.));
        float band = smoothstep(0.02, 0.12, y) * (1. - smoothstep(0.28, 0.5, y));
        float cm = smoothstep(0.52, 0.78, cl) * band;
        vec3 lit = mix(cloud * 0.35, cloud * 1.5 + glow * pow(sd, 3.) * 1.4, smoothstep(0.55, 0.85, cl));
        c = mix(c, lit, cm * 0.85);
        // stars, above the clouds
        vec2 g = floor(vec2(atan(d.z, d.x), asin(y)) * 320.);
        float s = step(0.9978, h(g)) * smoothstep(0.2, 0.7, y) * (1. - cm) * stars;
        s *= 0.55 + 0.45 * sin(uTime * 2. + h(g + 3.) * 40.);
        // haze below the horizon
        c = mix(c, top * 0.6, smoothstep(0.0, -0.25, y));
        gl_FragColor = vec4(c + s * vec3(1., .95, .9) * 0.9, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1000, 64, 32), mat);
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

// ---------- far ridges: three rings of mountains fading into haze (Santa Clarita / San Gabriel silhouettes) ----------
export function makeRidges(cur, fbm) {
  const group = new THREE.Group();
  const layers = [
    { r: 520, h: 70, k: 0.6, seed: 3 },
    { r: 640, h: 110, k: 0.45, seed: 11 },
    { r: 780, h: 160, k: 0.32, seed: 23 },
  ];
  const mats = [];
  layers.forEach((L, li) => {
    const seg = 512; const pos = []; const idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const ridge = Math.pow(fbm(Math.cos(a) * 3 + L.seed, Math.sin(a) * 3 + L.seed), 1.6) * L.h * 1.9 + fbm(a * 18 + L.seed, 2) * L.h * 0.18;
      const x = Math.cos(a) * L.r, z = Math.sin(a) * L.r;
      pos.push(x, -60, z, x, ridge - 20, z);
      if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: false, depthWrite: true,
      uniforms: { hor: { value: cur.hor }, mid: { value: cur.mid }, glow: { value: cur.glow }, k: { value: L.k } },
      vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 hor, mid, glow; uniform float k; varying float vY; void main(){ vec3 base = mix(mid*0.22, hor*0.55, k); float rim = smoothstep(-40., 120., vY); gl_FragColor = vec4(mix(base, base*0.7 + glow*0.06, rim), 1.); }',
    });
    mats.push(m);
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = -9 + li; group.add(mesh);
  });
  return { group, mats };
}

// ---------- film finish: halation, chromatic fringe, grain, vignette, slight lift in the blacks ----------
export const FilmShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.06 }, uVig: { value: 0.9 }, uCA: { value: 0.0016 }, uTint: { value: new THREE.Color('#ffd9a8') }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uGrain, uVig, uCA; uniform vec3 uTint; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot(c, c);
      vec2 off = c * uCA * (1. + r2 * 4.);
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      // halation: warm spill around the brightest pixels
      vec3 hal = vec3(0.);
      for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; vec2 o = vec2(cos(a), sin(a)) * 3.5 / uRes; vec3 s = texture2D(tDiffuse, vUv + o).rgb; hal += max(s - 0.75, 0.); }
      col += hal * uTint * 0.06;
      // vignette
      col *= mix(1., smoothstep(0.85, 0.15, r2 * 1.6), uVig * 0.55);
      // lifted blacks, film-like
      col = col * 0.97 + 0.012 * uTint;
      // grain (luma weighted, animated)
      float g = h(vUv * uRes + fract(uTime * 13.7) * 100.) - 0.5;
      col += g * uGrain * (0.35 + 0.65 * (1. - dot(col, vec3(0.299, 0.587, 0.114))));
      gl_FragColor = vec4(col, 1.);
    }`,
};
