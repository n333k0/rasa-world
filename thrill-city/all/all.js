// Everything page: builds the groups from items.js, plays a card's film while the pointer is on it, and writes the copyable list.
import { GROUPS, LIVE } from './items.js?r=1';
const abs = (h) => /^https?:/.test(h) ? h : LIVE + h, rel = (h) => /^https?:/.test(h) ? h : '../' + h;
const total = GROUPS.reduce((n, g) => n + g.items.length, 0), fresh = GROUPS.reduce((n, g) => n + g.items.filter((i) => i.n).length, 0);
document.getElementById('count').textContent = `${total} pieces · ${fresh} new in this round`;
const words = ['Thrill City 2027', 'Los Angeles', `${total} pieces`, 'Internal preview', 'Not published'];
document.getElementById('bar').innerHTML = Array(8).fill(words.map((w) => `<span>${w}</span><span>✦</span>`).join('')).join('');
document.getElementById('idx').innerHTML = GROUPS.map((g, i) => `<a href="#${g.id}"><b>${String(i + 1).padStart(2, '0')}</b>${g.name}</a>`).join('');
const card = (it) => `<a class="card${it.s === 'p' ? ' p' : ''}" href="${rel(it.h)}"${/^https?:/.test(it.h) ? ' target="_blank" rel="noopener"' : ''}>
  <div class="ph">${it.n ? '<span class="new">New</span>' : ''}<img loading="lazy" src="${rel(it.t || `all/shots/${it.id}.jpg`)}" alt="" onerror="this.remove()">${it.v ? `<video muted loop playsinline preload="none" data-src="${rel(it.v)}" hidden></video>` : ''}</div>
  <div class="tx"><h3>${it.name}</h3><p>${it.line}</p><span class="u">${abs(it.h).replace('https://', '')}</span></div></a>`;
document.getElementById('groups').innerHTML = GROUPS.map((g, i) => `<section class="grp" id="${g.id}">
  <div class="grp-h"><span class="grp-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><div><h2 class="t-wide">${g.name}</h2><p>${g.line}</p></div>${g.more ? `<a class="pill" href="${rel(g.more[0])}">${g.more[1]}</a>` : ''}</div>
  <div class="grid">${g.items.map(card).join('')}</div></section>`).join('');
// a film plays while the pointer (or keyboard focus) is on its card; phones just open it
if (matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.card video').forEach((v) => { const c = v.closest('.card');
    const on = () => { if (!v.src) v.src = v.dataset.src; v.hidden = false; v.play().catch(() => {}); }, off = () => { v.pause(); v.hidden = true; };
    c.addEventListener('pointerenter', on); c.addEventListener('pointerleave', off); c.addEventListener('focus', on); c.addEventListener('blur', off); });
}
const text = ['THRILL CITY 2027 · everything so far (internal preview, not published)', 'This page: ' + LIVE + 'all/', '',
  ...GROUPS.flatMap((g, i) => [`${String(i + 1).padStart(2, '0')} ${g.name.toUpperCase()}`, ...g.items.map((it) => `${it.name}: ${abs(it.h)}`), ''])].join('\n').trim();
document.getElementById('list').textContent = text;
document.getElementById('copy').addEventListener('click', async (e) => { const b = e.currentTarget;
  try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents(document.getElementById('list')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected: press copy'; }
  setTimeout(() => (b.textContent = 'Copy all links'), 2200); });
