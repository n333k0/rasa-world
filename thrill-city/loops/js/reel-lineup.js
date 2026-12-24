// "Lineup soon": a split-flap board. The placeholder rows ("Headliner One", "Artist Name") spin like a slot machine
// and land on "Lineup drops soon", then the logo and "Three stages". No artist is named anywhere.
import { play, FPS, beatFrame, clamp, outP4, hash2, BEAT, TAU } from './kit.js';
import { setup, cover, shade, flash, mono, serif, endCard, logoMark, W, H, INK, PINK, CREAM, TEAL, AMBER, VIOLET, CAPS } from './reel.js';

const COLS = 13, ROWS = 7, CW = 70, CH = 104, GX = 6, GY = 12;
const BX = (W - (COLS * CW + (COLS - 1) * GX)) / 2, BY = 590;
const FROM = ['HEADLINER ONE', 'HEADLINER TWO', 'ARTIST NAME', 'ARTIST NAME', 'ARTIST NAME', 'ARTIST NAME', 'STAGE 01'];
const TO = ['', 'LINEUP', 'DROPS', 'SOON', '', 'LOS ANGELES', ''];
const HOT = [0, 1, 1, 1, 0, 0, 0];                                   // rows that land in pink
const SET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const SPIN0 = 52, FLIP = 2;                                           // frame the spin starts; frames per flap
const END_B = 15, TOTAL_B = 21, endF = beatFrame(END_B), FRAMES = beatFrame(TOTAL_B), DUR = FRAMES / FPS;
const K = await setup(['headphones']);
const { ctx, pics } = K;

// what one flap shows on a frame: { a: char now, b: char it is flipping to, p: 0..1 through the flip, hot }
function cell(r, c, f) {
  const from = FROM[r][c] || ' ', to = TO[r][c] || ' ';
  const start = SPIN0 + r * 3 + c, steps = 14 + r * 6 + Math.floor(hash2(r, c) * 5) + (from === ' ' && to === ' ' ? -8 : 0);
  // before the spin, a flap ticks over once in a while and comes straight back, so the board feels live
  if (f < start) { const tick = 18 + Math.floor(hash2(r * 31, c * 17) * 30); if (from !== ' ' && f >= tick && f < tick + FLIP * 2) { const s = Math.floor((f - tick) / FLIP), rnd = SET[Math.floor(hash2(r * 7 + 1, c * 13 + 2) * SET.length)]; return { a: s ? rnd : from, b: s ? from : rnd, p: ((f - tick) % FLIP) / FLIP, hot: 0 }; } return { a: from, b: from, p: 0, hot: 0 }; }
  const s = Math.floor((f - start) / FLIP), p = ((f - start) % FLIP) / FLIP;
  const ch = (i) => (i <= 0 ? from : i >= steps ? to : SET[Math.floor(hash2(r * 97 + c * 13, i * 7 + 5) * SET.length)]);
  return s >= steps ? { a: to, b: to, p: 0, hot: HOT[r], landed: f - (start + steps * FLIP) } : { a: ch(s), b: ch(s + 1), p, hot: 0 };
}
const lastLand = Math.max(...FROM.flatMap((_, r) => Array.from({ length: COLS }, (_, c) => SPIN0 + r * 3 + c + (14 + r * 6 + 5) * FLIP)));

function glyph(ch, x, y, color) { if (ch === ' ') return; ctx.fillStyle = color; ctx.fillText(ch, x + CW / 2, y + CH / 2 + 3); }
function flap(x, y, st) {
  const color = st.hot ? PINK : CREAM, mid = y + CH / 2;
  ctx.fillStyle = '#15121f'; ctx.beginPath(); ctx.roundRect(x, y, CW, CH, 7); ctx.fill();
  if (st.p === 0 || st.a === st.b) glyph(st.a, x, y, color);
  else {
    // mid-flip: the new top half is already showing, the old bottom half is still there, and the falling leaf is half way down
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, CW, CH / 2); ctx.clip(); glyph(st.b, x, y, CREAM); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(x, mid, CW, CH / 2); ctx.clip(); glyph(st.a, x, y, CREAM); ctx.restore();
    ctx.save(); ctx.translate(0, mid); ctx.scale(1, 0.45); ctx.translate(0, -mid); ctx.fillStyle = '#211c30'; ctx.fillRect(x, y, CW, CH / 2);
    ctx.beginPath(); ctx.rect(x, y, CW, CH / 2); ctx.clip(); glyph(st.a, x, y, 'rgba(255,244,226,.75)'); ctx.restore();
  }
  ctx.fillStyle = INK; ctx.fillRect(x, mid - 1.5, CW, 3);            // the hinge
  if (st.landed >= 0 && st.landed < 3 && st.a !== ' ') { ctx.fillStyle = `rgba(255,244,226,${[0.5, 0.22, 0.08][st.landed]})`; ctx.beginPath(); ctx.roundRect(x, y, CW, CH, 7); ctx.fill(); }
}

function draw(t) {
  const f = Math.min(FRAMES - 1, Math.floor(t * FPS + 1e-3));
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
  if (f < endF) {
    const tau = f / FPS;
    cover(ctx, pics.headphones, 1.06 + 0.16 * (1 - Math.pow(1 - clamp(tau / 0.2), 5)) + 0.012 * tau, 0.5, 0.42, 0.56);
    shade(ctx, 0.75, 0.9);
    flash(ctx, f, 0, '47,214,230', 0.3); flash(ctx, f, lastLand, '255,63,146', 0.3);
    mono(ctx, 'Thrill City', 70, 300); mono(ctx, 'Los Angeles', W - 70, 300, { align: 'right' });
    serif(ctx, ['Turn it up'], { y: 520, size: 200, k: [clamp((f + 1) / 7)], o: [clamp((f - endF + 5) / 4)] });
    ctx.font = `700 60px ${CAPS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '0px';
    for (let r = 0; r < ROWS; r++) {
      const rise = outP4(clamp((f - 2 - r * 2 + 1) / 7)), y = BY + r * (CH + GY) + (1 - rise) * (H - BY);
      if (rise <= 0) continue;
      for (let c = 0; c < COLS; c++) flap(BX + c * (CW + GX), y, cell(r, c, f));
    }
    const done = f >= lastLand;
    mono(ctx, done ? 'Lineup drops soon' : 'Lineup', 70, 1452, { color: PINK });
    mono(ctx, done ? 'Names to be announced' : 'Placeholder names', 70, 1492, { alpha: 0.8 });
  } else {
    const tau = (f - endF) / FPS, w = tau * 0.8;
    // three stage colours as light, behind the logo
    ctx.globalCompositeOperation = 'lighter';
    [[TEAL, 0.24, 0], [AMBER, 0.5, 2.1], [VIOLET, 0.76, 4.2]].forEach(([c, x, ph], i) => { const a = clamp((tau - BEAT * 2 - i * 0.1) / 0.1) > 0 ? 1 : 0.35, px = W * x + Math.cos(w + ph) * 60, py = 760 + Math.sin(w + ph) * 90, g = ctx.createRadialGradient(px, py, 0, px, py, 760);
      g.addColorStop(0, c + (a === 1 ? '5c' : '26')); g.addColorStop(0.5, c + (a === 1 ? '1c' : '0d')); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); });
    ctx.globalCompositeOperation = 'source-over';
    flash(ctx, f, endF, '255,244,226', 0.5);
    endCard(ctx, K, tau, BEAT, { head: 'Three stages', cta: '', chips: [['Stage 01', TEAL], ['Stage 02', AMBER], ['Stage 03', VIOLET]], foot: 'Lineup drops soon · Los Angeles · 21+' });
  }
}
play({ dur: DUR, draw });
