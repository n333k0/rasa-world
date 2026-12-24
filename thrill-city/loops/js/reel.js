// Shared kit for the three vertical videos (1080x1920). Everything is drawn on one canvas as a function of time,
// with the brand fonts, so a frame can be rendered exactly. Keep the action between y = 250 and y = 1500:
// the top and bottom of a 9:16 post are covered by the app's own buttons.
import { loadImg, loadFonts, canvas, clamp, outP4, outP5, inP3, FPS } from './kit.js';
export const W = 1080, H = 1920;
export const INK = '#07060d', CREAM = '#fff4e2', PINK = '#ff3f92', TEAL = '#2fd6e6', AMBER = '#ffb24a', VIOLET = '#b56bff';
export const SERIF = '"Instrument Serif", "Times New Roman", serif', CAPS = 'Montserrat, sans-serif', MONO = '"JetBrains Mono", ui-monospace, monospace';

export async function setup(names) {
  const cv = document.getElementById('c'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const [imgs, logo] = await Promise.all([
    Promise.all(names.map((n) => loadImg(`../brand/img/${n}.jpg`))),
    loadImg('../brand/logo/thrill-city.png'),
    loadFonts([`400 200px ${SERIF}`, `600 30px ${CAPS}`, `700 30px ${CAPS}`, `500 30px ${MONO}`]),
  ]);
  const pics = Object.fromEntries(names.map((n, i) => [n, imgs[i]]));
  // the logo's own glow, made once
  const q = 0.25, lw = 800, lh = Math.round(lw * logo.height / logo.width), pad = 160;
  const halo = canvas((lw + pad * 2) * q, (lh + pad * 2) * q), hx = halo.getContext('2d');
  hx.filter = `blur(${26 * q}px) saturate(1.2)`; hx.drawImage(logo, pad * q, pad * q, lw * q, lh * q);
  return { cv, ctx, pics, logo, halo, lw, lh, pad };
}

// a picture filling the frame, zoomed about a focal point (fx, fy in 0..1 of the picture)
export function cover(ctx, img, z = 1, fx = 0.5, fy = 0.5, dim = 0) {
  const s = Math.max(W / img.width, H / img.height) * z, w = img.width * s, h = img.height * s;
  const x = clamp(W / 2 - fx * w, W - w, 0), y = clamp(H / 2 - fy * h, H - h, 0);
  ctx.drawImage(img, x, y, w, h);
  if (dim > 0) { ctx.fillStyle = `rgba(7,6,13,${dim})`; ctx.fillRect(0, 0, W, H); }
}
// the cut: the picture punches in hard for a few frames, then keeps creeping
export const punch = (tau, len, a = 0.16, creep = 0.05) => 1.03 + a * outP5(tau / 0.2) + creep * clamp(tau / len);
export function shade(ctx, top = 0.6, bottom = 0.82) {
  let g = ctx.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, `rgba(7,6,13,${top})`); g.addColorStop(1, 'rgba(7,6,13,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 520);
  g = ctx.createLinearGradient(0, H - 900, 0, H); g.addColorStop(0, 'rgba(7,6,13,0)'); g.addColorStop(0.75, `rgba(7,6,13,${bottom})`); g.addColorStop(1, `rgba(7,6,13,${bottom})`); ctx.fillStyle = g; ctx.fillRect(0, H - 900, W, 900);
}
// one frame of light on a cut, gone two frames later
export function flash(ctx, f, cutF, color = '255,63,146', a = 0.34) { const d = f - cutF; if (d < 0 || d > 2) return; ctx.fillStyle = `rgba(${color},${a * [1, 0.4, 0.12][d]})`; ctx.fillRect(0, 0, W, H); }

export function mono(ctx, text, x, y, { size = 26, align = 'left', color = CREAM, alpha = 1, track = 0.16, weight = 500, font = MONO } = {}) {
  ctx.save(); ctx.font = `${weight} ${size}px ${font}`; ctx.letterSpacing = `${size * track}px`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color; ctx.globalAlpha = alpha;
  ctx.fillText(text.toUpperCase(), align === 'right' ? x + size * track : align === 'center' ? x + size * track / 2 : x, y); ctx.restore();
}
// big serif lines that slam in. k: 0..1 arrival per line, o: 0..1 exit per line.
// from 'below' rises out of its own baseline (masked); 'left' / 'right' whip across.
export function serif(ctx, lines, { x = W / 2, y, size, lead = 0.86, align = 'center', color = CREAM, k = [], o = [], from = 'below', maxW = W - 120 } = {}) {
  ctx.save(); ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
  let fs = size; ctx.font = `400 ${fs}px ${SERIF}`; ctx.letterSpacing = `${-fs * 0.02}px`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { fs = Math.floor(fs * maxW / widest); ctx.font = `400 ${fs}px ${SERIF}`; ctx.letterSpacing = `${-fs * 0.02}px`; }
  lines.forEach((line, i) => {
    const a = k[i] ?? 1, out = o[i] ?? 0, by = y + i * fs * lead; if (a <= 0 || out >= 1) return;
    const e = outP4(a), ex = inP3(out);
    ctx.save();
    if (from === 'below') { ctx.beginPath(); ctx.rect(0, by - fs * 0.95, W, fs * 1.27); ctx.clip(); ctx.fillText(line, x, by + (1 - e) * fs * 1.3 - ex * fs * 1.3); }
    else { const dir = from === 'left' ? -1 : 1; ctx.fillText(line, x + dir * (1 - e) * W * 1.05 - dir * ex * W * 1.05, by); }
    ctx.restore();
  });
  ctx.restore(); return fs;
}
export function logoMark(ctx, K, cx, cy, w, { glow = 0.7 } = {}) {
  const h = w * K.logo.height / K.logo.width, s = w / K.lw;
  if (glow > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = glow; ctx.drawImage(K.halo, cx - w / 2 - K.pad * s, cy - h / 2 - K.pad * s, w + K.pad * 2 * s, h + K.pad * 2 * s); ctx.restore(); }
  ctx.drawImage(K.logo, cx - w / 2, cy - h / 2, w, h);
}
export function pill(ctx, text, cx, cy, { w = 640, h = 112, fill = CREAM, color = INK, size = 31 } = {}) {
  ctx.save(); ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill();
  ctx.font = `700 ${size}px ${CAPS}`; ctx.letterSpacing = `${size * 0.17}px`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(text.toUpperCase(), cx + size * 0.085, cy + 2); ctx.restore();
}
// the closing card every video shares: logo drops in, the city rises, the call to action rises, details last.
// tau = seconds since the card started. beat = seconds per beat. Things arrive one beat apart.
export function endCard(ctx, K, tau, beat, { head = 'Los Angeles', cta = 'Sign up for presale', foot = 'RASA presents · 21+ · Link in bio', date = '', chips = null, sub = '' } = {}) {
  const a0 = clamp(tau / 0.27), a1 = clamp((tau - beat) / 0.23), a2 = clamp((tau - beat * 2) / 0.23), a3 = clamp((tau - beat * 3) / 0.2);
  const e0 = outP4(a0);
  if (date) mono(ctx, date, W / 2, 330 - (1 - outP4(a3)) * 60, { align: 'center', size: 27, alpha: a3 > 0 ? 1 : 0 });
  if (a0 > 0) { ctx.save(); const w = 800 * (1 + 0.16 * (1 - e0)); logoMark(ctx, K, W / 2, 720 - (1 - e0) * 1200, w, { glow: 0.75 }); ctx.restore(); }
  serif(ctx, [head], { y: 1252, size: 176, k: [a1] });
  if (sub) mono(ctx, sub, W / 2, 1330 + (1 - outP4(a2)) * 500, { align: 'center', size: 27, color: CREAM, alpha: a2 > 0 ? 1 : 0 });
  if (cta && a2 > 0) pill(ctx, cta + '  ↗', W / 2, 1384 + (1 - outP4(a2)) * 700);
  if (chips && a2 > 0) chips.forEach(([label, color], i) => { const a = clamp((tau - beat * 2 - i * 0.1) / 0.23); if (a <= 0) return; mono(ctx, label, W / 2 + (i - 1) * 300, 1420 + (1 - outP4(a)) * 600, { align: 'center', size: 30, color, weight: 700, font: CAPS, track: 0.2 }); });
  if (foot && a3 > 0) mono(ctx, foot, W / 2, 1492 + (1 - outP4(a3)) * 500, { align: 'center', size: 23, alpha: 0.78 });
}
export { FPS };
