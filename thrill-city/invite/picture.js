// "Save as picture": the ticket front as a 1080 x 1920 PNG for Stories, drawn on a canvas.
// The type, lines, the logo on its ink window and the barcode are read from a hidden copy of the real ticket laid out at the output size,
// so the picture always matches the page. Only the foil is painted here by hand (same recipe as invite.css).

const W = 1080, H = 1920, TW = 640, U = TW / 100, TH = 190 * U, TX = (W - TW) / 2, TY = 420;
const LIGHT = { px: 0.72, py: 0.3 };                          // where the light sits in the picture
const DIE = 'M4.6 0H95.4A4.6 4.6 0 0 0 100 4.6V144.7A3.3 3.3 0 0 0 100 151.3V185.4A4.6 4.6 0 0 0 95.4 190H4.6A4.6 4.6 0 0 0 0 185.4V151.3A3.3 3.3 0 0 0 0 144.7V4.6A4.6 4.6 0 0 0 4.6 0Z';

const img = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image ' + src)); i.src = src; });
const tok = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const rgba = (hex, a) => { const n = parseInt(hex.replace('#', ''), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

// a CSS linear-gradient(angle, stops) over the box x,y,w,h
function linear(ctx, x, y, w, h, deg, stops) {
  const a = deg * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), len = Math.abs(w * dx) + Math.abs(h * dy), cx = x + w / 2, cy = y + h / 2;
  const g = ctx.createLinearGradient(cx - dx * len / 2, cy - dy * len / 2, cx + dx * len / 2, cy + dy * len / 2);
  stops.forEach(([p, c]) => g.addColorStop(p, c)); return g;
}
function layer(ctx, mode, alpha, fill, paint) { ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha; ctx.fillStyle = fill; if (paint) paint(); else ctx.fillRect(0, 0, TW, 148 * U + 1); ctx.restore(); }
function rings(ctx, cx, cy, pitch, lw, style) {
  ctx.save(); ctx.strokeStyle = style; ctx.lineWidth = lw; const max = Math.hypot(TW, TH);
  for (let r = pitch / 2; r < max; r += pitch) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

function paintFoil(ctx, finish, c) {
  const { px, py } = LIGHT, bodyH = 148 * U, k = TW / 344;                      // k: line pitch scaled from a phone-sized ticket
  const gx = TW * (0.5 + (px - 0.5) * 0.09), gy = TH * (0.25 + (py - 0.5) * 0.07);
  const far = (x, y) => Math.max(Math.hypot(x, y), Math.hypot(TW - x, y), Math.hypot(x, TH - y), Math.hypot(TW - x, TH - y));
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, TW, bodyH); ctx.clip();
  const none = rgba(c.cream, 0);
  if (finish === 'night') {
    ctx.fillStyle = '#0a0811'; ctx.fillRect(0, 0, TW, bodyH);
    let style = c.teal;
    if (ctx.createConicGradient) { style = ctx.createConicGradient((px * 300 + py * 120 - 90) * Math.PI / 180, TW / 2, TH * 0.25); [c.teal, c.violet, c.pink, c.amber, c.teal, c.violet, c.pink, c.amber, c.teal].forEach((col, i) => style.addColorStop(i / 8, col)); }
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.85; rings(ctx, gx, gy, 3 * k, 1 * k, style); ctx.restore();
    layer(ctx, 'screen', 0.4, linear(ctx, -(280 - 100) * U * (1 - py), 0, 280 * U, TH, 74, [[0.3, rgba(c.teal, 0)], [0.4, c.teal], [0.47, c.cream], [0.54, c.violet], [0.61, c.amber], [0.71, rgba(c.amber, 0)]]));
    const gl = ctx.createRadialGradient(px * TW, py * TH, 0, px * TW, py * TH, far(px * TW, py * TH) * 0.44); gl.addColorStop(0, rgba(c.cream, 0.5)); gl.addColorStop(1, none);
    layer(ctx, 'screen', 0.5, gl);
    const sh = ctx.createLinearGradient(0, 0, 0, TH); sh.addColorStop(0.36, 'rgba(10,8,17,0)'); sh.addColorStop(0.5, 'rgba(10,8,17,.62)'); layer(ctx, 'source-over', 1, sh);
  } else if (finish === 'pearl') {
    ctx.fillStyle = c.cream; ctx.fillRect(0, 0, TW, bodyH);
    layer(ctx, 'source-over', 0.5, linear(ctx, -200 * U * px, -(570 - 190) * U * py, 300 * U, 570 * U, 112, [c.pink, c.amber, c.cream, c.teal, c.violet, c.cream, c.pink, c.amber, c.teal, c.violet].map((col, i) => [i / 9, col])));
    rings(ctx, gx, gy, 4 * k, 1 * k, 'rgba(7,6,13,.08)');
    layer(ctx, 'multiply', 0.3, linear(ctx, -(280 - 100) * U * (1 - py), 0, 280 * U, TH, 74, [[0.3, rgba(c.teal, 0)], [0.4, c.teal], [0.47, c.cream], [0.54, c.violet], [0.61, c.amber], [0.71, rgba(c.amber, 0)]]));
    const gl = ctx.createRadialGradient(px * TW, py * TH, 0, px * TW, py * TH, far(px * TW, py * TH) * 0.5); gl.addColorStop(0, '#fff'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    layer(ctx, 'source-over', 0.85, gl);
  } else {
    ctx.fillStyle = c.acc; ctx.fillRect(0, 0, TW, bodyH);
    layer(ctx, 'soft-light', 0.86, linear(ctx, -(240 - 100) * U * px, 0, 240 * U, TH, 108, [[0.08, none], [0.22, c.cream], [0.32, c.teal], [0.42, c.violet], [0.52, c.amber], [0.62, c.cream], [0.76, none]]));
    rings(ctx, gx, gy, 4 * k, 1 * k, 'rgba(7,6,13,.17)');
    layer(ctx, 'overlay', 0.58, linear(ctx, -(280 - 100) * U * (1 - py), 0, 280 * U, TH, 74, [[0.3, rgba(c.teal, 0)], [0.4, c.teal], [0.47, c.cream], [0.54, c.violet], [0.61, c.amber], [0.71, rgba(c.amber, 0)]]));
    const gl = ctx.createRadialGradient(px * TW, py * TH, 0, px * TW, py * TH, far(px * TW, py * TH) * 0.44); gl.addColorStop(0, rgba(c.cream, 0.5)); gl.addColorStop(1, none);
    layer(ctx, 'soft-light', 1, gl);
    ctx.save(); ctx.translate(TW * 0.5, TH * 0.28); ctx.scale(1.3 * TW, 0.95 * TH); const sh = ctx.createRadialGradient(0, 0, 0.45, 0, 0, 1); sh.addColorStop(0, 'rgba(7,6,13,0)'); sh.addColorStop(1, 'rgba(7,6,13,.3)');
    ctx.fillStyle = sh; ctx.fillRect(-2, -2, 4, 4); ctx.restore();
  }
  ctx.restore();
}

// text with CSS letter-spacing: the canvas property where it exists, letter by letter where it does not
function spaced(ctx, text, x, y, ls) {
  if (!ls) { ctx.fillText(text, x, y); return; }
  if ('letterSpacing' in ctx) { ctx.letterSpacing = ls + 'px'; ctx.fillText(text, x, y); ctx.letterSpacing = '0px'; return; }
  for (const ch of text) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + ls; }
}

export async function storyPicture(state = {}) {
  const src = document.getElementById('tkFront'); if (!src) throw new Error('no ticket on this page');
  const finish = document.documentElement.dataset.foil || 'foil';
  const c = { ink: tok('--ink'), cream: tok('--cream'), pink: tok('--pink'), teal: tok('--teal'), amber: tok('--amber'), violet: tok('--violet') };
  c.acc = ({ artist: c.teal, press: c.amber, vip: c.violet })[state.type] || c.pink;

  // a hidden copy of the ticket front at the output size, flat (no tilt, no flip)
  const host = document.createElement('div'); host.className = 'tk'; host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:fixed;left:-4000px;top:0;--tw:${TW}px;--u:${U}px;width:${TW}px;height:${TH}px;perspective:none;visibility:hidden;pointer-events:none`;
  const copy = src.cloneNode(true); copy.removeAttribute('id'); copy.inert = false; copy.style.cssText = 'transform:none;-webkit-mask:none;mask:none';
  copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id')); copy.querySelectorAll('.flipbtn').forEach((el) => el.remove());
  host.appendChild(copy); document.body.appendChild(host);

  try {
    const fonts = new Set(); copy.querySelectorAll('*').forEach((el) => { const s = getComputedStyle(el); fonts.add(`${s.fontStyle} ${s.fontWeight} 40px ${s.fontFamily}`); });
    fonts.add(`normal 400 40px ${tok('--serif')}`); fonts.add(`normal 500 40px ${tok('--mono')}`);
    if (document.fonts) await Promise.all([...fonts].map((f) => document.fonts.load(f, "You're invited Admit one more").catch(() => null)));
    const logoEl = [...copy.querySelectorAll('img.tk-logo')].find((el) => getComputedStyle(el).display !== 'none');
    const [bg, logo, rasa] = await Promise.all([img(new URL('../brand/img/bubble.jpg', import.meta.url).href), img(logoEl.currentSrc || logoEl.src), img(new URL('../brand/logo/rasa-logo.svg', import.meta.url).href)]);

    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    // the brand background: ink, the picture blurred to colour fields (shrunk to a few pixels and stretched back), darkened
    ctx.fillStyle = c.ink; ctx.fillRect(0, 0, W, H);
    let soft = document.createElement('canvas'); soft.width = 9; soft.height = 16; let sx = soft.getContext('2d');
    const r = Math.max(9 / bg.width, 16 / bg.height) * 1.25; sx.drawImage(bg, (9 - bg.width * r) / 2, (16 - bg.height * r) * 0.4, bg.width * r, bg.height * r);
    for (let i = 0; i < 5; i++) {                                              // doubling five times melts the pixels into smooth fields
      const next = document.createElement('canvas'); next.width = soft.width * 2; next.height = soft.height * 2; const nx = next.getContext('2d');
      nx.imageSmoothingEnabled = true; nx.imageSmoothingQuality = 'high'; nx.drawImage(soft, 0, 0, next.width, next.height); soft = next;
    }
    ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = 0.62; ctx.drawImage(soft, 0, 0, W, H); ctx.globalAlpha = 0.42; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;

    // headline and caption
    ctx.fillStyle = c.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = `400 168px ${tok('--serif')}`; spaced(ctx, "You're invited", W / 2 + ('letterSpacing' in ctx ? -1.5 : 0), 338, 'letterSpacing' in ctx ? -3 : 0);
    ctx.font = `500 25px ${tok('--mono')}`; ctx.textAlign = 'left';
    const cap = 'THRILL CITY · LOS ANGELES', ls = 5; let cw = 0; for (const ch of cap) cw += ctx.measureText(ch).width + ls; cw -= ls;
    ctx.globalAlpha = 0.86; spaced(ctx, cap, (W - cw) / 2, TY + TH + 92, ls); ctx.globalAlpha = 1;

    // the pink glow underneath
    ctx.save(); ctx.translate(W / 2, TY + TH - TH * 0.08); ctx.scale(TW * 0.95, TH * 0.32);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); glow.addColorStop(0, rgba(c.pink, 0.85)); glow.addColorStop(0.5, rgba(c.pink, 0.36)); glow.addColorStop(1, rgba(c.pink, 0));
    ctx.fillStyle = glow; ctx.fillRect(-1, -1, 2, 2); ctx.restore();

    // the ticket, cut to its die line (corners, notches and perforation holes)
    const base = copy.getBoundingClientRect(), at = (el) => { const b = el.getBoundingClientRect(); return { x: b.left - base.left, y: b.top - base.top, w: b.width, h: b.height }; };
    let die = DIE; for (let i = 0; i < 30; i++) { const x = 7.4 + (92.6 - 7.4) * i / 29; die += `M${(x - 0.62).toFixed(2)} 148a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0Z`; }
    ctx.save(); ctx.translate(TX, TY);
    ctx.save(); ctx.scale(U, U); ctx.clip(new Path2D(die), 'evenodd'); ctx.scale(1 / U, 1 / U);
    paintFoil(ctx, finish, c);
    const stub = copy.querySelector('.tk-stub'), sb = at(stub), ss = getComputedStyle(stub);
    ctx.fillStyle = ss.backgroundColor; ctx.fillRect(0, sb.y, TW, TH - sb.y + 1);
    if (finish !== 'foil') {                                                  // bright stub: a spectral band and fine lines
      ctx.save(); ctx.beginPath(); ctx.rect(0, sb.y, TW, sb.h); ctx.clip();
      ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.95; const none = rgba(c.cream, 0);
      ctx.fillStyle = linear(ctx, -(280 - 100) * U * LIGHT.px, sb.y, 280 * U, sb.h, 108, [[0.18, none], [0.34, c.cream], [0.44, c.teal], [0.52, c.violet], [0.6, c.amber], [0.68, c.cream], [0.84, none]]); ctx.fillRect(0, sb.y, TW, sb.h);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(7,6,13,.16)'; const p = 3 * TW / 344;
      for (let y = sb.y + sb.h; y > sb.y; y -= p) ctx.fillRect(0, y - p / 3, TW, p / 3);
      ctx.restore();
    }
    // hairlines
    copy.querySelectorAll('.tk-body, .tk-body *').forEach((el) => {
      const s = getComputedStyle(el), b = at(el), t = parseFloat(s.borderTopWidth), l = parseFloat(s.borderLeftWidth);
      if (t) { ctx.fillStyle = s.borderTopColor; ctx.fillRect(b.x, b.y, b.w, Math.max(1.6, t)); }
      if (l) { ctx.fillStyle = s.borderLeftColor; ctx.fillRect(b.x, b.y, Math.max(1.6, l), b.h); }
    });
    // the logo's ink window, then the logo in its own colours, and the RASA mark
    const mark = copy.querySelector('.tk-mark');
    if (mark) { const mb = at(mark), ms = getComputedStyle(mark), mr = parseFloat(ms.borderTopLeftRadius) || 0; ctx.fillStyle = ms.backgroundColor; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(mb.x, mb.y, mb.w, mb.h, mr); else ctx.rect(mb.x, mb.y, mb.w, mb.h); ctx.fill(); }
    const lb = at(logoEl); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(logo, lb.x, lb.y, lb.w, lb.h);
    copy.querySelectorAll('.rasa').forEach((el) => {
      const b = at(el), t = document.createElement('canvas'); t.width = Math.ceil(b.w * 2); t.height = Math.ceil(b.h * 2); const tc = t.getContext('2d');
      tc.drawImage(rasa, 0, 0, t.width, t.height); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = getComputedStyle(el).color; tc.fillRect(0, 0, t.width, t.height);
      ctx.drawImage(t, b.x, b.y, b.w, b.h);
    });
    // every line of type, where the page put it
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const walk = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const raw = n.nodeValue; if (!raw.trim()) continue;
      const el = n.parentElement, s = getComputedStyle(el); if (s.display === 'none' || el.closest('[hidden]')) continue;
      range.selectNodeContents(n); const rc = range.getClientRects()[0]; if (!rc || !rc.width) continue;
      let text = raw.replace(/\s+/g, ' '); if (!n.previousSibling) text = text.replace(/^ /, ''); if (!n.nextSibling) text = text.replace(/ $/, '');
      if (s.textTransform === 'uppercase') text = text.toUpperCase();
      ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; ctx.fillStyle = s.color;
      const m = ctx.measureText('Hg'), asc = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent, lsp = parseFloat(s.letterSpacing) || 0;
      spaced(ctx, text, rc.left - base.left, rc.top - base.top + asc, lsp);
    }
    // barcode
    const bars = copy.querySelector('.bars'), bb = at(bars); ctx.fillStyle = getComputedStyle(bars).color;
    bars.querySelectorAll('rect').forEach((rc) => ctx.fillRect(bb.x + (+rc.getAttribute('x')) * bb.w / 100, bb.y, (+rc.getAttribute('width')) * bb.w / 100, bb.h));
    ctx.restore();
    // the cut edge catches a little light
    ctx.save(); ctx.scale(U, U); ctx.strokeStyle = rgba(c.cream, 0.5); ctx.lineWidth = 2.2 / U; ctx.stroke(new Path2D(DIE)); ctx.restore();
    ctx.restore();

    return await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('no picture'))), 'image/png'));
  } finally { host.remove(); }
}
