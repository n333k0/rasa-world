// Small helpers shared by every scene.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ENT[c]);
export const ic = (n, cls = '') => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const money = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(n % 1e6 ? 2 : 0).replace(/\.?0+$/, '') + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n);
export const num = n => Math.round(n).toLocaleString('en-US');
export const pct = x => Math.round(x * 100) + '%';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const day = (iso, year) => { if (!iso) return 'TBD'; const m = +iso.slice(5, 7), d = +iso.slice(8, 10); return `${MON.at(m - 1)} ${d}${year ? ', ' + iso.slice(0, 4) : ''}`; };
export const daysTo = (iso, from = '2026-12-16') => Math.round((Date.parse(iso) - Date.parse(from)) / 864e5);
// sentences stay whole: a second sentence drops to its own line instead of leaving a word behind
export const sents = str => esc(str).split(/(?<=[.?!])\s+/).map(t => `<span class="snt">${t}</span>`).join(' ');
// a title whose last phrase is in the gradient
export const title = (a, b) => `${esc(a)} <span class="acc">${esc(b)}</span>`;
export const head = (eyebrow, a, b, lede = '', acts = '') => `<header class="sh rv"><div class="t"><span class="mono">${esc(eyebrow)}</span><h1>${title(a, b)}</h1>${lede ? `<p>${sents(lede)}</p>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</header>`;
export const chip = (t, cls = '') => `<span class="chip ${cls}"><i></i>${esc(t)}</span>`;
export const bar = (v, cls = '') => `<div class="bar ${cls}"><i style="--w:${Math.max(0, Math.min(100, v * 100)).toFixed(1)}%"></i></div>`;
export const ring = (p, big, small, cls = '') => `<div class="ring ${cls}" style="--p:${Math.round(p * 100)}"><b>${esc(big)}${small ? `<small>${esc(small)}</small>` : ''}</b></div>`;

export function toast(text) {
  const box = $('#toasts'), el = document.createElement('div');
  el.className = 'toast'; el.innerHTML = `<i class="rl"></i><span>${esc(text)}</span>`;
  box.appendChild(el); while (box.children.length > 2) box.firstElementChild.remove(); setTimeout(() => { el.style.transition = 'opacity .4s'; el.style.opacity = 0; setTimeout(() => el.remove(), 400); }, 3200);
}

// a tiny line chart drawn as SVG from numbers (no library)
export function spark(vals, { w = 320, h = 90, labels = [], fill = true } = {}) {
  const mx = Math.max(...vals) * 1.1 || 1, step = w / (vals.length - 1);
  const pts = vals.map((v, i) => [i * step, h - (v / mx) * (h - 14) - 4]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const id = 'g' + Math.random().toString(36).slice(2, 7);
  return `<svg class="chart" viewBox="0 0 ${w} ${h + (labels.length ? 16 : 0)}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#b49cff"/><stop offset=".5" stop-color="#8fd3ff"/><stop offset="1" stop-color="#ff9fd8"/></linearGradient><linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff" stop-opacity=".25"/><stop offset="1" stop-color="#8fd3ff" stop-opacity="0"/></linearGradient></defs>${fill ? `<path d="${d}L${w} ${h}L0 ${h}Z" fill="url(#${id}f)"/>` : ''}<path d="${d}" fill="none" stroke="url(#${id})" stroke-width="2" vector-effect="non-scaling-stroke"/>${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5" fill="#fff"/>`).join('')}${labels.map((l, i) => `<text x="${Math.min(w - 4, Math.max(4, i * step))}" y="${h + 13}" text-anchor="${i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}">${esc(l)}</text>`).join('')}</svg>`;
}
export function bars(rows, { w = 320, h = 110 } = {}) {
  const mx = Math.max(...rows.map(r => r[1])) || 1, bw = w / rows.length;
  return `<svg class="chart" viewBox="0 0 ${w} ${h + 16}" aria-hidden="true"><defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3b2ff"/><stop offset="1" stop-color="#8fd3ff" stop-opacity=".55"/></linearGradient></defs>${rows.map((r, i) => { const bh = (r[1] / mx) * (h - 6); return `<rect x="${(i * bw + bw * .18).toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="url(#bg1)"/><text x="${(i * bw + bw / 2).toFixed(1)}" y="${h + 13}" text-anchor="middle">${esc(r[0])}</text>`; }).join('')}</svg>`;
}

// a person: their photo if they chose one, otherwise initials on the holo gradient
export const avatar = (name, img) => img ? `<img class="avi" src="${img}" alt="">` : `<span class="avi avh">${esc(String(name || '?').split(' ').map(w => w[0]).slice(0, 2).join(''))}</span>`;

// the inside of every composer (the agent panel's and the ones on pages): files, text, a full-width voice wave, and the tool row
export const compBody = (ph, ctx = '') => `<span class="beam"></span><div class="atts"></div>
<textarea rows="1" placeholder="${esc(ph)}" enterkeyhint="send" aria-label="${esc(ph)}"></textarea>
<div class="vbar"><button class="rb" type="button" data-vx aria-label="Cancel voice">${ic('x')}</button><canvas class="vwave" aria-hidden="true"></canvas><button class="rb send" type="button" data-vok aria-label="Send what you said">${ic('check')}</button></div>
<div class="crow"><button class="rb" type="button" data-att aria-label="Add files" title="Add files or photos">${ic('plus')}</button><input type="file" multiple hidden data-file>${ctx}<span class="fl"></span><button class="rb" type="button" data-mic aria-label="Dictate" title="Dictate: speak, then tap ✓">${ic('mic')}</button><button class="rb tk" type="button" data-talk aria-label="Voice conversation" title="Voice conversation: talk it through, hands-free">${ic('wave')}</button><button class="rb send" type="submit" aria-label="Send">${ic('up')}</button></div>`;
// on a phone a menu is a full-width sheet under the top bar, above the tab bar; on a computer it drops from its button
export function sheetAt(m, anchor, wide = 320) {
  const r = anchor.getBoundingClientRect();
  if (innerWidth < 760) {
    const bar = $('.mtop')?.getBoundingClientRect(), top = Math.round(Math.max(r.bottom, bar?.bottom || 0) + 16), tb = $('.tabbar')?.getBoundingClientRect();
    Object.assign(m.style, { width: 'auto', left: '8px', right: '8px', top: top + 'px', maxHeight: Math.round((tb && tb.height ? tb.top : innerHeight) - top - 12) + 'px' });
    m.classList.add('sheet'); return;
  }
  const w = Math.min(wide, innerWidth - 24); m.classList.remove('sheet');
  Object.assign(m.style, { width: w + 'px', right: '', maxHeight: '', top: Math.round(r.bottom + 14) + 'px', left: Math.round(Math.max(12, Math.min(innerWidth - w - 12, r.left < innerWidth / 3 ? r.left : r.right - w))) + 'px' });
}
// on a phone, the tap that closes a menu or panel only closes it: it doesn't also press whatever was underneath
export function eatTap() { if (innerWidth >= 760) return; const f = e => { e.preventDefault(); e.stopPropagation(); }; addEventListener('click', f, { capture: true, once: true }); setTimeout(() => removeEventListener('click', f, { capture: true }), 700); }
