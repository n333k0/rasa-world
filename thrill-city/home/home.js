// The entry page: builds the sections from items.js, plays a card's film while the pointer is on it, and writes the list to copy.
import { GROUPS, LIVE } from './items.js?r=5';
const out = (h) => /^https?:/.test(h), abs = (h) => out(h) ? h : LIVE + h, $ = (id) => document.getElementById(id);
const n2 = (i) => String(i + 1).padStart(2, '0');
$('bar').innerHTML = Array(8).fill(['Thrill City 2027', 'Los Angeles', 'Internal preview', 'Not published'].map((w) => `<span>${w}</span><span>✦</span>`).join('')).join('');
$('idx').innerHTML = GROUPS.map((g) => `<a href="#${g.id}">${g.name}</a>`).join('');
const card = (it) => `<article class="card${it.s === 'p' ? ' p' : ''}">
  <a class="go" href="${it.h}"${out(it.h) ? ' target="_blank" rel="noopener"' : ''}><div class="ph">${it.n ? '<span class="new">New</span>' : ''}<img loading="lazy" src="${it.t || `home/shots/${it.id}.jpg`}" alt="">${it.v ? `<video muted loop playsinline preload="none" data-src="${it.v}" hidden></video>` : ''}</div>
  <div class="tx"><h3>${it.name}</h3><p>${it.line}</p></div></a>${it.sub ? `<div class="sub">${it.sub.map(([a, h]) => `<a href="${h}">${a}</a>`).join('')}</div>` : ''}</article>`;
$('groups').innerHTML = GROUPS.map((g, i) => `<section class="grp" id="${g.id}">
  <div class="grp-h"><span class="grp-n" aria-hidden="true">${n2(i)}</span><div><h2 class="t-wide">${g.name}</h2><p>${g.line}</p></div>${g.more ? `<a class="pill" href="${g.more[0]}">${g.more[1]}</a>` : ''}</div>
  <div class="grid${g.id === 'start' ? ' two' : ''}">${g.items.map(card).join('')}</div></section>`).join('');
// a film plays while the pointer (or keyboard focus) is on its card; phones just open it
if (matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.card video').forEach((v) => { const c = v.closest('.card');
    const on = () => { if (!v.src) v.src = v.dataset.src; v.hidden = false; v.play().catch(() => {}); }, off = () => { v.pause(); v.hidden = true; };
    c.addEventListener('pointerenter', on); c.addEventListener('pointerleave', off); c.addEventListener('focusin', on); c.addEventListener('focusout', off); });
}
// the section you are in stays lit in the header, and its chip stays in view on phones
const chips = [...$('idx').children];
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) chips.forEach((c) => { const on = c.hash === '#' + e.target.id; c.toggleAttribute('data-on', on); if (on) $('idx').scrollTo({ left: c.offsetLeft - 60, behavior: 'smooth' }); }); }), { rootMargin: '-30% 0px -65% 0px' });
document.querySelectorAll('.grp').forEach((s) => io.observe(s));
const text = ['THRILL CITY 2027 · everything so far (internal preview, not published)', LIVE, '',
  ...GROUPS.flatMap((g, i) => [`${n2(i)} ${g.name.toUpperCase()}`, ...g.items.flatMap((it) => [`${it.name}: ${abs(it.h)}`, ...(it.sub || []).map(([a, h]) => `   ${a}: ${abs(h)}`)]), ''])].join('\n').trim();
$('list').textContent = text;
$('copy').addEventListener('click', async (e) => { const b = e.currentTarget;
  try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { document.querySelector('.links details').open = true; const r = document.createRange(); r.selectNodeContents($('list')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected: press copy'; }
  setTimeout(() => (b.textContent = 'Copy all links'), 2200); });
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();   // the sections are built here, so an address with a section needs a nudge
