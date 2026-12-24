// "Neon on": the neon logo is switched on like a real sign. Hat first (crown, brim, hook), then "Thrill", then "CITY".
// It buzzes, holds, and cuts out. The tubes are brand/logo/logo-neon.png seen through masks made by tools/neon-masks.py.
import { play, FIXED, FPS, loadImg, canvas, hash2, rng, clamp } from './kit.js';

const DUR = 6;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const TUBES = ['crown', 'brim', 'hook', 'thrill', 'city'];
const [logo, ...masks] = await Promise.all([loadImg('../brand/logo/logo-neon.png'), ...TUBES.map((k) => loadImg(`assets/neon-${k}.png`))]);

// ---- the switch-on, written in video frames (30 a second). 1 = lit, 0 = dark, in between = a weak strike.
const ON = {
  crown: [10, [1, 0, 0, 0.5, 1, 0, 1, 0, 0, 0, 1, 1, 0.4, 0, 1]],
  brim: [24, [0.6, 0, 1, 1, 0, 0, 0.5, 1]],
  hook: [34, [1, 0, 0, 1, 0, 0.5, 1]],
  thrill: [46, [0.5, 0, 0, 0, 1, 0, 0.4, 1, 0, 0, 1, 0, 1, 1, 0.3, 0, 1, 1, 0, 1]],
  city: [72, [1, 0, 0, 1]],
};
const DIPS = { thrill: [[108, [0.35, 1, 0.6]], [131, [0.5]]], crown: [[96, [0.2, 1, 0.5]]], hook: [[120, [0, 0.4]]], city: [[115, [0.3]]], brim: [[138, [0.4, 1, 0.2]]] };
const OFF = { crown: 150, brim: 150, hook: 150, thrill: 150, city: 152 };       // the cut. "CITY" hangs on two frames longer
const LAST = [0.5, 1, 0.25, 1, 1, 0.6];                                           // everything stutters just before it dies
const AFTER = [0.22, 0.1, 0.045, 0.02];                                           // gas afterglow, a few frames
function level(k, f) {
  const [f0, pat] = ON[k], off = OFF[k];
  if (f < f0) return 0;
  if (f >= off) return AFTER[f - off] ?? 0;
  if (f - f0 < pat.length) return pat[f - f0];
  if (f >= 144 && f < 150) return LAST[f - 144] * (k === 'city' ? 1 : 1);
  for (const [d0, dp] of DIPS[k] || []) if (f >= d0 && f < d0 + dp.length) return dp[f - d0];
  return 0.95 + 0.05 * hash2(f, k.length * 31 + f0);                              // the buzz: a faint shimmer on every frame
}

// ---- everything below is built once per window size
let L = null;
function build() {
  const dpr = FIXED ? 1 : Math.min(devicePixelRatio || 1, 2);
  const W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
  cv.width = W; cv.height = H;
  const u = Math.min(W, H) / 1080, tall = H / W > 1.25;
  const lw = Math.round(W * (tall ? 0.88 : 0.78)), lh = Math.round(lw * logo.height / logo.width);
  const lx = Math.round((W - lw) / 2), ly = Math.round(H * (tall ? 0.46 : 0.5) - lh / 2);
  const pad = Math.round(330 * u), q = 0.25;                                       // glows are soft, so they are made at quarter size
  const tubes = TUBES.map((k, i) => {
    const c = canvas(lw, lh), x = c.getContext('2d');
    x.drawImage(logo, 0, 0, lw, lh); x.globalCompositeOperation = 'destination-in'; x.drawImage(masks[i], 0, 0, lw, lh);
    // tint pulls a glow towards the brand pink, so the wall reads pink and the gold only warms it
    const mk = (r, f, tint) => { const g = canvas((lw + pad * 2) * q, (lh + pad * 2) * q), gx = g.getContext('2d'); gx.filter = `blur(${r * u * q}px) ${f}`; gx.drawImage(c, pad * q, pad * q, lw * q, lh * q); gx.filter = 'none';
      if (tint) { gx.globalCompositeOperation = 'source-atop'; gx.globalAlpha = tint; gx.fillStyle = '#ff3f92'; gx.fillRect(0, 0, g.width, g.height); } return g; };
    return { k, lit: c, halo: mk(k === 'city' ? 3.2 : 8, 'saturate(1.8)', k === 'thrill' || k === 'hook' ? 0.35 : k === 'city' ? 0.5 : 0), spill: mk(95, 'saturate(2) brightness(1.5)', k === 'city' ? 0.75 : k === 'thrill' || k === 'hook' ? 0.6 : 0.3) };
  });
  const off = canvas(lw, lh), ox = off.getContext('2d'); ox.filter = 'brightness(0.2) saturate(0.35)'; ox.drawImage(logo, 0, 0, lw, lh);

  // the wall: painted brick, built from a fixed seed so it is the same wall on every frame and every render
  const wall = canvas(W, H), wx = wall.getContext('2d'), R = rng(2027);
  wx.fillStyle = '#8a8a8a'; wx.fillRect(0, 0, W, H);
  const bh = 44 * u, bw = 132 * u, m = 3.2 * u;
  for (let row = -1, y = -bh * 0.3; y < H + bh; row++, y += bh) {
    for (let x = -bw * (row & 1 ? 0.5 : 0.0) - bw * 0.2; x < W + bw; x += bw) {
      const v = 118 + Math.floor(R() * 60), jx = (R() - 0.5) * 5 * u, jy = (R() - 0.5) * 2.4 * u;
      wx.fillStyle = `rgb(${v},${v - 2},${v - 5})`; wx.fillRect(x + m + jx, y + m + jy, bw - m * 2, bh - m * 2);
      wx.fillStyle = 'rgba(255,255,255,.1)'; wx.fillRect(x + m + jx, y + m + jy, bw - m * 2, 1.4 * u);      // a lit top edge
      wx.fillStyle = 'rgba(0,0,0,.22)'; wx.fillRect(x + m + jx, y + bh - m + jy - 1.6 * u, bw - m * 2, 1.6 * u);
    }
  }
  // paint and wear: soft blotches, then fine grit
  for (const [n, s, a] of [[26, 220, 0.16], [140, 60, 0.1]]) for (let i = 0; i < n; i++) {
    const x = R() * W, y = R() * H, r = (0.4 + R()) * s * u, g = wx.createRadialGradient(x, y, 0, x, y, r), d = R() > 0.5 ? 255 : 0;
    g.addColorStop(0, `rgba(${d},${d},${d},${a})`); g.addColorStop(1, `rgba(${d},${d},${d},0)`); wx.fillStyle = g; wx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const grit = canvas(256, 256), gx = grit.getContext('2d'), id = gx.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) { const v = 90 + Math.floor(R() * 150); id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 70; }
  gx.putImageData(id, 0, 0); wx.globalCompositeOperation = 'overlay'; wx.fillStyle = wx.createPattern(grit, 'repeat'); wx.fillRect(0, 0, W, H);
  wx.globalCompositeOperation = 'source-over';

  const vig = canvas(W, H), vx = vig.getContext('2d'), vg = vx.createRadialGradient(W / 2, ly + lh / 2, Math.min(W, H) * 0.25, W / 2, ly + lh / 2, Math.hypot(W, H) * 0.62);
  vg.addColorStop(0, 'rgba(7,6,13,0)'); vg.addColorStop(1, 'rgba(7,6,13,.86)'); vx.fillStyle = vg; vx.fillRect(0, 0, W, H);
  L = { W, H, u, lw, lh, lx, ly, pad, tubes, off, wall, vig, light: canvas(W, H) };
}

function draw(t) {
  if (!L) build();
  const { W, H, lw, lh, lx, ly, pad, tubes, off, wall, vig, light } = L;
  const f = Math.floor(t * FPS + 1e-3), lv = tubes.map((tb) => level(tb.k, f));
  // 1. light on the wall: a whisper of room light, plus the spill of every lit tube (pink from the letters leads)
  const lx2 = light.getContext('2d');
  lx2.globalCompositeOperation = 'source-over'; lx2.globalAlpha = 1; lx2.fillStyle = '#100d19'; lx2.fillRect(0, 0, W, H);
  lx2.globalCompositeOperation = 'lighter';
  tubes.forEach((tb, i) => { if (lv[i] <= 0) return; const gain = tb.k === 'thrill' ? 0.9 : tb.k === 'city' ? 0.5 : 0.6;
    lx2.globalAlpha = clamp(lv[i] * gain); lx2.drawImage(tb.spill, lx - pad, ly - pad, lw + pad * 2, lh + pad * 2); });
  // far spill: the pink of the letters reaches the whole wall, softly
  const far = lv[3] * 0.34 + (lv[0] + lv[1] + lv[2]) * 0.035 + lv[4] * 0.03;
  if (far > 0) { const cx = lx + lw / 2, cy = ly + lh * 0.6, g = lx2.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.72); g.addColorStop(0, 'rgba(255,63,146,1)'); g.addColorStop(0.45, 'rgba(214,40,130,.42)'); g.addColorStop(1, 'rgba(120,30,140,0)'); lx2.globalAlpha = clamp(far); lx2.fillStyle = g; lx2.fillRect(0, 0, W, H); }
  lx2.globalAlpha = 1; lx2.globalCompositeOperation = 'multiply'; lx2.drawImage(wall, 0, 0);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(light, 0, 0);
  ctx.drawImage(vig, 0, 0);
  // 2. the sign: dark glass first, then each tube that is lit, with its halo
  ctx.drawImage(off, lx, ly);
  tubes.forEach((tb, i) => { if (lv[i] <= 0) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(lv[i] * (tb.k === 'city' ? 0.3 : 0.6)); ctx.drawImage(tb.halo, lx - pad, ly - pad, lw + pad * 2, lh + pad * 2);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = clamp(lv[i]); ctx.drawImage(tb.lit, lx, ly);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(lv[i] * (tb.k === 'city' ? 0 : 0.14)); ctx.drawImage(tb.lit, lx, ly); });
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
play({ dur: DUR, draw, onResize: () => { L = null; } });
