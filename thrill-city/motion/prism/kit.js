// The small stage shared by the three flat films Rush, Eclipse and Prism (the same file sits in each folder, so every film
// stands on its own): the size from ?fmt=, one full-screen WebGL2 shader, Anton words placed by seek(t), and the end card
// (the real logo from shared/logo2d.js, "Los Angeles", the presale button). Nothing here keeps state between frames.
import { mountLogo, LOGO } from '../shared/logo2d.js';
export { LOGO };
export const q = new URLSearchParams(location.search), SHOOT = q.has('shoot'), FPS = 30;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const out3 = (x) => 1 - Math.pow(1 - clamp(x), 3), out4 = (x) => 1 - Math.pow(1 - clamp(x), 4), in3 = (x) => Math.pow(clamp(x), 3);
export const IMG = new URL('../../brand/img/', import.meta.url).href;
const $ = (id) => document.getElementById(id);

/** Size the stage from ?fmt=story|feed|wide and open the WebGL2 canvas. FMT: { story: { w, h, u, ... }, ... } */
export function makeStage(FMT, duration) {
  const fmt = FMT[q.get('fmt')] ? q.get('fmt') : 'story', F = FMT[fmt], W = F.w, H = F.h;
  const stage = $('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.setProperty('--u', F.u + 'px');
  const fit = () => { if (SHOOT) return; const k = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`; };
  addEventListener('resize', fit); fit();
  if (SHOOT) document.body.classList.add('shoot');
  const canvas = $('c'), pr = SHOOT ? devicePixelRatio : 0.75; canvas.width = Math.round(W * pr); canvas.height = Math.round(H * pr);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is not available');
  gl.viewport(0, 0, canvas.width, canvas.height);
  return { fmt, F, W, H, gl, S: { width: W, height: H, fps: FPS, duration } };
}

/** One full-screen fragment shader. vUv runs 0..1 with y down, like a picture. set({ uName: number | [x, y] | [x, y, z] | [x, y, z, w] }) */
export function quad(gl, frag) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; out vec2 vUv; void main() { vUv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\nin vec2 vUv; out vec4 outColor;\n' + frag));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const loc = {}, U = (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(pr, n)));
  return {
    set(o) { for (const k in o) { const l = U(k), v = o[k]; if (l === null) continue;
      if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2f(l, v[0], v[1]); else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]); else gl.uniform4f(l, v[0], v[1], v[2], v[3]); } },
    sampler(name, unit) { gl.uniform1i(U(name), unit); },
    vec4v(name, arr) { const l = U(name); if (l !== null) gl.uniform4fv(l, arr); },
    floats(name, arr) { const l = U(name); if (l !== null) gl.uniform1fv(l, arr); },
    draw() { gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
}
export const loadImg = (name) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture missing: ' + name)); i.src = name.includes('/') ? name : IMG + name + '.jpg'; });
/** A picture (or a canvas) as a texture, as it is: no flip, no colour conversion. wrap: 'mirror' (default) or 'clamp'. */
export function tex(gl, src, wrap = 'mirror') {
  const t = gl.createTexture(), w = wrap === 'clamp' ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT; gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
  return t;
}
export const bind = (gl, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
/** Where the centre of a picture may sit so a frame of aspect aF, zoomed z, never shows past its edge. Returns the clamped [x, y]. */
export function cover(aF, aT, z, fx, fy) {
  const h = Math.max(1, aF / aT), hx = aF / (h * aT) / 2 / z, hy = 1 / h / 2 / z;
  return [hx >= 0.5 ? 0.5 : clamp(fx, hx, 1 - hx), hy >= 0.5 ? 0.5 : clamp(fy, hy, 1 - hy)];
}

/** Anton words, drawn on their own canvas by seek(t). A block is one or more lines; each line is fitted wall to wall and
 *  each word in it lands on its own time: one frame as an outline, one pink, oversized and split in colour, then it sits.
 *  Words leave on a hard cut. (A canvas, not HTML: the browser keeps scaled HTML text as a picture and redraws it from
 *  the scale it had before, so the same t could differ by a pixel. Drawn here, the same t is the same frame.) */
export async function makeWords(W, H) {
  await document.fonts.load('400 200px Anton');
  if (!document.fonts.check('400 200px Anton')) console.error('Anton did not load: the words fall back to another face');
  const css = getComputedStyle(document.documentElement), CREAM = css.getPropertyValue('--cream').trim() || '#fff4e2', PINK = css.getPropertyValue('--pink').trim() || '#ff3f92';
  const cx = document.createElement('canvas').getContext('2d'); cx.font = '400 1000px Anton';
  const adv = (s) => cx.measureText(s).width / 1000;                                // width of a run of text, in em
  const CAP = cx.measureText('H').actualBoundingBoxAscent / 1000;                  // height of a capital, in em
  const pr = SHOOT ? devicePixelRatio : 1, wc = document.createElement('canvas'); wc.width = Math.round(W * pr); wc.height = Math.round(H * pr);
  Object.assign(wc.style, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: H + 'px' }); $('words').prepend(wc);
  const g2 = wc.getContext('2d', { willReadFrequently: true });                     // drawn in software: no glyph textures to differ between runs
  const groups = [];
  /** lines: [[['HOLD', seconds], ['TIGHT', seconds]], ...]. o: { cy, out, width .92, maxCap (share of H per line), maxH (share of H for the block), gap, colors } */
  function block(lines, o) {
    const width = (o.width ?? 0.92) * W, gap = (o.gap ?? 0.032) * W;
    const L = lines.map((ws) => { const txt = ws.map((w) => w[0].toUpperCase()), m = cx.measureText(txt.join(' '));
      return { ws, txt, fs: Math.min(width / ((m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 1000), (o.maxCap ?? 1) * H / CAP) }; });
    const total = L.reduce((s, l) => s + l.fs * CAP, 0) + gap * (L.length - 1), k = Math.min(1, (o.maxH ?? 1) * H / total);
    let y = o.cy * H - total * k / 2;
    const g = { f1: Math.round(o.out * FPS), f0: 1e9, L: L.map((l, li) => { const fs = l.fs * k, cap = fs * CAP, x0 = W / 2 - adv(l.txt.join(' ')) * fs / 2;
      const words = l.ws.map(([, at], i) => { const w = adv(l.txt[i]) * fs; return { txt: l.txt[i], w, cx: x0 + adv(l.txt.slice(0, i).join(' ') + (i ? ' ' : '')) * fs + w / 2, f0: Math.round(at * FPS) }; });
      const line = { fs, cap, font: `400 ${fs.toFixed(2)}px Anton`, oy: y + cap / 2, color: o.colors?.[li] ?? CREAM, words, top: y }; y += cap + gap * k; return line; }) };
    g.f0 = Math.min(...g.L.flatMap((l) => l.words.map((w) => w.f0))); groups.push(g); return g;
  }
  /** o.pulse: extra scale on the whole line, about its own middle (a kick) */
  function seek(t, o = {}) {
    const f = Math.floor(t * FPS + 1e-4), pulse = o.pulse ?? 1; let any = 0;
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, wc.width, wc.height); g2.textBaseline = 'alphabetic'; g2.textAlign = 'left'; g2.lineJoin = 'miter';
    for (const g of groups) { if (f < g.f0 || f >= g.f1) continue;
      for (const l of g.L) for (const w of l.words) { const k = t * FPS - w.f0; if (k < -1e-4) continue;
        any = Math.max(any, clamp(k / 2 + 0.5));
        const sc = pulse * (1 + 1.25 * Math.pow(1 - clamp(k / 4), 3) + 0.035 * clamp(k / 60)), d = l.fs * 0.035 * (1 - clamp(k / 3)), X = -w.w / 2, Y = l.cap / 2;
        g2.setTransform(pr * sc, 0, 0, pr * sc, pr * (W / 2 + (w.cx - W / 2) * pulse), pr * l.oy); g2.font = l.font;      // the word grows from the middle of its capitals
        if (d > 0.3) { g2.fillStyle = 'rgba(255,45,100,.75)'; g2.fillText(w.txt, X + d, Y); g2.fillStyle = 'rgba(0,255,235,.75)'; g2.fillText(w.txt, X - d, Y); }
        if (k < 1) { g2.lineWidth = l.fs * 0.012; g2.strokeStyle = CREAM; g2.strokeText(w.txt, X, Y); }
        else { g2.fillStyle = k < 2 ? PINK : l.color; g2.fillText(w.txt, X, Y); } } }
    return any;      // 0..1: how much of the frame the words own right now (the film dims the picture under them)
  }
  return { block, seek, CAP };
}

/** The end card: the real logo (all parts at 1 = exactly brand/logo/thrill-city.png), "Los Angeles", the presale button.
 *  F: { logo (share of W), logoY, place, cta (share of H) }. seek(t, T, mode): T = { logo, place, cta } in seconds;
 *  mode 'slam' lands the lit logo in six frames, 'strike' runs the track, strikes the script and lights CITY within a second. */
export async function makeEnd(F, W, H) {
  const cv = $('logo'), cta = $('w-cta'), place = $('w-place'), fl = $('flash');
  await Promise.all([document.fonts.load('700 40px Archivo'), document.fonts.load('400 100px Anton')]);
  const logo = await mountLogo(cv, { off: 0.1 }), lw = F.logo * W, lh = lw / LOGO.aspect;
  Object.assign(cv.style, { width: lw + 'px', height: lh + 'px', left: (W - lw) / 2 + 'px', top: (F.logoY * H - lh / 2) + 'px' });
  const FULL = { track: 1, script: 1, city: 1, power: 1, boost: 1, train: -1, flick: [1, 1, 1] };
  const rise = (el, y, t, at) => { const k = out4((t - at) / 0.42); el.style.transform = `translate(-50%, -50%) translate(0px, ${((y + (1 - k) * (1.08 - y)) * H).toFixed(2)}px)`; el.style.visibility = t >= at ? 'visible' : 'hidden'; };
  let last = '';
  return {
    logo,
    seek(t, T, mode = 'slam') {
      const dt = t - T.logo, on = dt >= 0; cv.style.visibility = on ? 'visible' : 'hidden';
      if (on) { let st = FULL, sc = 1;
        if (mode === 'slam') sc = 1 + 1.1 * Math.pow(1 - clamp(dt / 0.2), 3);
        else if (dt < 1) { const tr = out3(dt / 0.5), buzz = dt < 0.75 ? 0.8 + 0.2 * Math.sin(dt * 190) : 1;
          st = { ...FULL, track: tr, train: tr < 1 ? tr : -1, script: dt >= 0.14 ? out3((dt - 0.14) / 0.3) : 0, city: clamp((dt - 0.5) / 0.3), boost: 1 + Math.exp(-dt * 6), flick: [1, buzz, 1] }; }
        cv.style.transform = `scale(${sc.toFixed(4)})`;
        const key = JSON.stringify(st); if (key !== last) { last = key; logo.set(st); } }
      rise(place, F.place, t, T.place); rise(cta, F.cta, t, T.cta);
    },
    /** a full-frame flash over everything, the logo included, so the logo never sits on a light frame */
    flash(a, col = '#fff') { fl.style.visibility = a > 0.004 ? 'visible' : 'hidden'; fl.style.opacity = clamp(a).toFixed(3); fl.style.background = col; },
  };
}

/** ?t=2.5 shows one moment, the shooter gets frame 0, otherwise the film plays in a loop with a second of pause. */
export function run(S, seek) {
  if (q.has('t')) seek(parseFloat(q.get('t')));
  else if (SHOOT) seek(0);
  else { const t0 = performance.now(), loop = (n) => { seek(Math.min(S.duration, ((n - t0) / 1000) % (S.duration + 1))); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
