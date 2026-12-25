// The one way around Thrill City. Every page loads it once:
//   <script type="module" src="<path to>/brand/nav.js?r=1"></script>
// It adds a small pill (bottom left): back to everything, the menu of every section, previous and next in this section.
// Not shown inside a frame, in film mode (?film=1), or with ?bare=1 (clean screenshots and screen recordings).
// Optional on the script tag: data-side="right" or data-lift="80" (px up; data-lift-m for phones) where the corner is taken on that page.
import { GROUPS } from '../home/items.js?r=5';
const me = document.querySelector('script[src*="brand/nav.js"]');
const q = new URLSearchParams(location.search);
const ROOT = new URL('../', import.meta.url);
const hidden = window.self !== window.top || q.get('film') === '1' || q.has('bare');
const url = (h) => /^https?:/.test(h) ? h : new URL(h, ROOT).href;
// every place in reading order; a grouped item (sub) brings its own doors along
const flat = GROUPS.flatMap((g) => [...g.items, ...(g.more ? [{ name: g.more[1], h: g.more[0] }] : [])].flatMap((i) => [{ ...i, g }, ...(i.sub || []).map(([name, h]) => ({ name: `${i.name} · ${name}`, h, g, child: i }))])).filter((i) => !/\.(mp4|jpg|png)$/.test(i.h) && !/^https?:/.test(i.h));
const norm = (u) => { const x = new URL(u, location.href); return x.pathname.replace(/index\.html$/, '') + ['p', 'offer', 'set'].filter((k) => x.searchParams.get(k)).map((k) => `|${k}=${x.searchParams.get(k)}`).join(''); };
const here = norm(location.href), bare = here.split('|')[0];
let at = flat.findIndex((i) => norm(url(i.h)) === here); if (at < 0) at = flat.findIndex((i) => norm(url(i.h)).split('|')[0] === bare);
if (at < 0) at = flat.reduce((b, i, n) => { const p = norm(url(i.h)).split('|')[0]; return p !== ROOT.pathname && p.endsWith('/') && bare.startsWith(p) && p.length > (b < 0 ? 0 : norm(url(flat[b].h)).split('|')[0].length) ? n : b; }, -1);
const cur = flat[at];
function build() {
  const host = document.createElement('div'); host.id = 'tc-nav';
  const side = me?.dataset.side === 'right' ? 'right' : 'left', lift = +(me?.dataset.lift || 0), liftM = +(me?.dataset.liftM ?? lift);
  const sibs = cur ? flat.filter((i) => i.g === cur.g) : [], k = sibs.indexOf(cur), prev = sibs[(k - 1 + sibs.length) % sibs.length], next = sibs[(k + 1) % sibs.length];
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const link = (i) => `<li${i.child ? ' class="ch"' : ''}><a href="${url(i.h)}"${i === cur ? ' aria-current="page"' : ''}>${esc(i.child ? i.name.split(' · ').slice(1).join(' · ') : i.name)}</a></li>`;
  const r = host.attachShadow({ mode: 'open' });
  r.innerHTML = `<style>
  :host{all:initial;position:fixed;z-index:2147483000;${side}:max(14px,env(safe-area-inset-${side}));bottom:calc(max(14px,env(safe-area-inset-bottom)) + ${lift}px);font-family:Archivo,Inter,system-ui,sans-serif;color:#fff4e2}
  *{box-sizing:border-box}a{color:inherit;text-decoration:none}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
  .p{display:flex;align-items:stretch;height:44px;border-radius:99px;background:#110e1c;box-shadow:0 0 0 1px rgba(255,244,226,.22);overflow:hidden}
  .p>*{display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;line-height:1;letter-spacing:.02em;min-width:44px;transition:background .18s,color .18s;white-space:nowrap}
  .arr{padding:0}
  .p>*+*{border-left:1px solid rgba(255,244,226,.16)}
  .p>*:hover,.p>*:focus-visible{background:#ff3f92;color:#07060d}
  .home{padding:0 16px 0 13px;gap:8px}.home span{white-space:nowrap}
  .now{padding:0 14px 0 16px;gap:8px;max-width:210px}.now b{overflow:hidden;text-overflow:ellipsis;font-weight:600}
  svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
  :focus-visible{outline:2px solid #ff3f92;outline-offset:2px}.p :focus-visible{outline-offset:-3px;outline-color:#07060d}
  dialog{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;border:0;padding:0;background:#07060d;color:#fff4e2;overflow:auto;overscroll-behavior:contain}
  dialog::backdrop{background:#07060d}
  .m{min-height:100%;padding:clamp(16px,2.6vw,44px);display:grid;gap:clamp(20px,3vw,48px);align-content:start}
  .h{display:flex;align-items:center;gap:14px}.h img{height:56px;width:auto}.h a{margin-right:auto;display:block}
  .x{min-height:44px;padding:0 20px;border-radius:99px;box-shadow:inset 0 0 0 1px rgba(255,244,226,.34);font-weight:700;font-size:12px;letter-spacing:.08em;text-transform:uppercase}.x:hover{background:#fff4e2;color:#07060d}
  .c{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(24px,3vw,52px) clamp(16px,2vw,36px)}
  h2{margin:0 0 .4em;font:400 clamp(28px,2.7vw,48px)/.95 Anton,Impact,sans-serif;text-transform:uppercase}h2 a:hover{color:#ff3f92}
  ul{list-style:none;margin:0;padding:0}li a{display:block;padding:6px 0;font-size:15px;line-height:1.25;font-weight:500;opacity:.86}li.ch a{padding-left:16px;font-size:13.5px;opacity:.62}
  li a:hover,li a[aria-current]{color:#ff3f92;opacity:1}
  @media(max-width:1000px){.c{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:560px){:host{left:auto;right:12px;bottom:calc(max(14px,env(safe-area-inset-bottom)) + ${liftM}px)}.home,.now{padding:0;width:48px}.home span,.now b,.arr{display:none}h2{font-size:27px}li a{padding:9px 0;font-size:14px}.c{column-gap:18px}}
  @media print{:host{display:none}}
  </style>
  <nav class="p" aria-label="Thrill City pages">
    <a class="home" href="${ROOT.href}${cur ? '#' + cur.g.id : ''}" aria-label="Back to everything made for Thrill City"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg><span>All</span></a>
    <button class="now" type="button" aria-haspopup="dialog" aria-label="Open the menu"><b>${cur ? esc(cur.child ? cur.name.split(' · ').pop() : cur.name) : 'Menu'}</b><svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></svg></button>
    ${sibs.length > 1 ? `<a class="arr" href="${url(prev.h)}" title="${esc(prev.name)}" aria-label="Previous: ${esc(prev.name)}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></a><a class="arr" href="${url(next.h)}" title="${esc(next.name)}" aria-label="Next: ${esc(next.name)}"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></a>` : ''}
  </nav>
  <dialog aria-label="Every Thrill City page"><div class="m"><div class="h"><a href="${ROOT.href}"><img src="${ROOT.href}brand/logo/thrill-city-480.png" alt="Thrill City, everything"></a><button class="x" type="button">Close</button></div><div class="c"></div></div></dialog>`;
  document.body.append(host);
  const d = r.querySelector('dialog'), c = r.querySelector('.c');
  r.querySelector('.now').onclick = () => { if (!c.children.length) c.innerHTML = GROUPS.map((g) => { const l = flat.filter((i) => i.g === g); return l.length ? `<section><h2><a href="${ROOT.href}#${g.id}">${esc(g.name)}</a></h2><ul>${l.map(link).join('')}</ul></section>` : ''; }).join(''); d.showModal(); };
  r.querySelector('.x').onclick = () => d.close(); c.addEventListener('click', (e) => { if (e.target.closest('a')) d.close(); });
  // pages with their own key and wheel handling must not react behind the menu
  ['keydown', 'wheel', 'touchmove', 'pointerdown'].forEach((t) => host.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
}
if (!hidden) document.body ? build() : addEventListener('DOMContentLoaded', build);
