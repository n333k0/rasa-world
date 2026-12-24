// "Heartbeat": the flat logo over moving light and texture (colour fog, anamorphic streaks, grain) in the three stage
// colours, pulsing on a 124 bpm beat. Light and texture only: nothing here is a drawn shape.
// 16 beats, snapped to whole video frames: 232 frames at 30 a second (7.73 s), which plays at 124.1 bpm.
import { play, FIXED, FPS, TAU, loadImg, canvas, hash, hash2, rng, clamp, lerp } from './kit.js';

const BEATS = 16, FRAMES = 232, DUR = FRAMES / FPS;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const logo = await loadImg('../brand/logo/logo-flat-cream.png');
const TEAL = [47, 214, 230], AMBER = [255, 178, 74], VIOLET = [181, 107, 255], PINK = [255, 63, 146];
const STAGE = [TEAL, AMBER, VIOLET];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

let L = null;
function build() {
  const dpr = FIXED ? 1 : Math.min(devicePixelRatio || 1, 2);
  const W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr); cv.width = W; cv.height = H;
  const u = Math.min(W, H) / 1080, tall = H / W > 1.25;
  const lw = Math.round(W * (tall ? 0.8 : 0.62)), lh = Math.round(lw * logo.height / logo.width);
  const mark = canvas(lw, lh); mark.getContext('2d').drawImage(logo, 0, 0, lw, lh);
  const tint = (c) => { const t = canvas(lw / 2, lh / 2), x = t.getContext('2d'); x.drawImage(logo, 0, 0, t.width, t.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = rgba(c, 1); x.fillRect(0, 0, t.width, t.height); return t; };
  const echo = STAGE.map(tint);
  // fog texture: soft cloud that tiles, so it can drift forever and the loop still closes
  const R = rng(124), N = 8, T = 256, grid = Array.from({ length: N * N }, () => R());
  const fog = canvas(T, T), fx = fog.getContext('2d'), id = fx.createImageData(T, T);
  const val = (x, y, n) => { const gx = x * n, gy = y * n, i = Math.floor(gx), j = Math.floor(gy), a = gx - i, b = gy - j, s = (k) => k * k * (3 - 2 * k), g = (p, q) => grid[((q % n) + n) % n * N + ((p % n) + n) % n]; return lerp(lerp(g(i, j), g(i + 1, j), s(a)), lerp(g(i, j + 1), g(i + 1, j + 1), s(a)), s(b)); };
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const v = 0.6 * val(x / T, y / T, 4) + 0.4 * val(x / T + 0.37, y / T + 0.11, 8); const o = (y * T + x) * 4; id.data[o] = id.data[o + 1] = id.data[o + 2] = 0; id.data[o + 3] = Math.round(clamp(1.25 - v * 1.6) * 255); }
  fx.putImageData(id, 0, 0);
  // streak texture: every row has its own brightness, like light dragged sideways through a lens
  const rowv = Array.from({ length: 128 }, () => Math.pow(R(), 5));   // repeats every 128 rows: the slip below travels exactly 128 per loop
  const rows = canvas(4, 512), rx = rows.getContext('2d'); for (let y = 0; y < 512; y++) { const v = rowv[y % 128]; rx.fillStyle = `rgba(255,255,255,${v})`; rx.fillRect(0, y, 4, 1); }
  // grain: sheets of fine coloured specks, one stage colour per speck, about one in fifty lit
  // (a sheet is as many specks wide as the loop has frames: it slides one speck per frame and is back where it began)
  const grain = [0, 1, 2, 3].map(() => { const g = canvas(FRAMES, 300), gx = g.getContext('2d'), d = gx.createImageData(FRAMES, 300);
    for (let i = 0; i < d.data.length; i += 4) { const c = STAGE[Math.floor(R() * 3)], a = R() < 0.02 ? 0.35 + 0.65 * R() : 0; d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = Math.round(a * 255); }
    gx.putImageData(d, 0, 0); return g; });
  const lo = canvas(W / 4, H / 4);
  L = { W, H, u, tall, lw, lh, mark, echo, fog, rows, grain, lo };
}

function draw(t) {
  if (!L) build();
  const { W, H, u, lw, lh, mark, echo, fog, rows, grain, lo } = L;
  const f = Math.floor(t * FPS + 1e-3), k = t / DUR, w = k * TAU, b = k * BEATS + 1e-6, ph = b % 1, beat = Math.floor(b), bar = Math.floor(b / 4) % 4;
  const kick = Math.exp(-5.5 * ph), kick2 = Math.exp(-2.6 * ph), down = beat % 4 === 0 ? 1 : 0.62;     // hits hard, lets go
  const col = (i) => (bar === 3 ? STAGE[i % 3] : STAGE[(bar + (i % 3 === 2 ? 1 : 0)) % 3]);              // each bar leans on one stage, the fourth uses all three
  const cx = W / 2, cy = H / 2;

  // ---- colour fog, drawn small and scaled up so it stays soft
  const x = lo.getContext('2d'), w4 = lo.width, h4 = lo.height;
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#07060d'; x.fillRect(0, 0, w4, h4);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const a = w * (i % 2 ? 1 : -1) + i * 1.9, px = w4 * (0.5 + 0.36 * Math.cos(a + i)), py = h4 * (0.5 + 0.34 * Math.sin(a * (i < 3 ? 1 : 2) + i * 0.7));
    const r = Math.max(w4, h4) * (0.42 + 0.1 * Math.sin(w * 2 + i)) * (1 + 0.1 * kick2), g = x.createRadialGradient(px, py, 0, px, py, r), c = col(i), s = (0.2 + 0.22 * kick2 * down) * (i < 3 ? 1 : 0.7);
    g.addColorStop(0, rgba(c, s)); g.addColorStop(0.5, rgba(c, s * 0.35)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(0, 0, w4, h4);
  }
  // cloud structure: the tile drifts two tiles sideways and one up per loop
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.62;
  const ts = Math.max(w4, h4) * 0.9, pat = x.createPattern(fog, 'repeat');
  pat.setTransform(new DOMMatrix().translate(-((k * 2) % 1) * ts, -(k % 1) * ts).scale(ts / fog.width));
  x.fillStyle = pat; x.fillRect(0, 0, w4, h4);
  x.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(lo, 0, 0, W, H);

  // ---- anamorphic streaks: long flat flares that flare up on the beat and slide across
  ctx.globalCompositeOperation = 'lighter';
  const flare = (px, py, len, thick, c, a) => { if (a <= 0.003) return; ctx.save(); ctx.translate(px, py); ctx.scale(len, thick); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba([255, 255, 255], a)); g.addColorStop(0.06, rgba(c, a * 0.9)); g.addColorStop(0.4, rgba(c, a * 0.22)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); };
  for (let i = 0; i < 7; i++) {
    const yy = H * (0.5 + 0.42 * Math.sin(w * (1 + (i % 3)) + i * 2.4)), xx = W * (0.5 + 0.5 * Math.sin(w * (i % 2 ? 2 : -1) + i * 1.3));
    const on = hash2(beat, i * 7 + 3) < (i < 2 ? 1 : 0.55) ? 1 : 0.25;                                // which flares fire changes with every beat
    flare(xx, yy, W * (0.7 + 0.5 * kick), (5 + 9 * kick + (i === 0 ? 8 : 0)) * u, col(i), (0.2 + 0.75 * kick * down) * on);
  }
  flare(cx, cy + lh * 0.06, W * (0.9 + 0.6 * kick), (10 + 30 * kick) * u, bar === 3 ? PINK : col(0), 0.35 + 0.65 * kick * down);   // the one behind the name
  // streak texture across the whole frame, slipping sideways; it breathes with the beat
  ctx.globalAlpha = 0.04 + 0.1 * kick2; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(rows, 0, ((k * 512) % 512) * 0.25, 4, 220, 0, 0, W, H);
  ctx.globalAlpha = 1;

  // ---- the logo: echoes thrown outward by each beat, then the mark itself kicking in size
  const sc = 1 + (0.075 * down + 0.015) * kick;
  for (let e = 0; e < 3; e++) {
    const age = ph + e * 0.0, grow = 1 + (0.1 + e * 0.11) * (1 - Math.exp(-4 * age)) + 0.02, a = (0.5 - e * 0.12) * Math.exp(-4.2 * age) * down;
    if (a < 0.01) continue; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    const ew = lw * sc * grow, eh = lh * sc * grow; ctx.drawImage(echo[(beat + e) % 3], cx - ew / 2, cy - eh / 2, ew, eh);
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.drawImage(mark, cx - lw * sc / 2, cy - lh * sc / 2, lw * sc, lh * sc);

  // ---- grain in the stage colours. The specks ride sideways with the streaks, one speck width per frame, and are back
  // where they began when the loop ends. (Grain that changed on every frame made the 1080 video 36 MB; a sheet that
  // slides by whole specks is something a video encoder can follow.)
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.28;
  const sp = Math.max(1, Math.round(u * 2)), gw = FRAMES * sp, gh = 300 * sp, gx0 = -((f % FRAMES) * sp);
  ctx.imageSmoothingEnabled = false;
  for (let yy = 0, r = 0; yy < H; yy += gh, r++) for (let xx = gx0; xx < W; xx += gw) ctx.drawImage(grain[r % 4], xx, yy, gw, gh);
  ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
play({ dur: DUR, draw, onResize: () => { L = null; } });
