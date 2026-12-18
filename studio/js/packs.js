// The Monday brief and the close-out pack, shared by Studio and Studio OS: each app works out the numbers from its own
// data and hands them over in one shape, and both draw them the same way.
const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tag = r => r.tag ? `<span class="mbtag ${r.tone || ''}">${esc(r.tag)}</span>` : '';
const rowEl = r => r.attrs ? (/^\s*href=/.test(r.attrs) ? `<a class="mbrow" ${r.attrs}>` : `<button type="button" class="mbrow" ${r.attrs}>`) : '<div class="mbrow">';
const rowEnd = r => r.attrs ? (/^\s*href=/.test(r.attrs) ? '</a>' : '</button>') : '</div>';
const row = r => `${rowEl(r)}<span class="mbtx"><b>${esc(r.t)}</b>${r.d ? `<small>${esc(r.d)}</small>` : ''}</span>${tag(r)}${rowEnd(r)}`;

// b = { tiles: [{ v, l, d, tone }], blocks: [{ h, rows: [{ t, d, tag, tone, attrs }] }], acts }
export function briefView(b) {
  css();
  return `<div class="mb">
  <div class="mbtiles">${b.tiles.map(x => `<div class="mbtile ${x.tone || ''}"><b>${esc(x.v)}</b><span>${esc(x.l)}</span>${x.d ? `<small>${esc(x.d)}</small>` : ''}</div>`).join('')}</div>
  ${b.acts ? `<div class="mbacts">${b.acts}</div>` : ''}
  <div class="mbgrid">${b.blocks.map(k => `<section class="mbblk"><h4>${esc(k.h)}<em>${k.rows.length}</em></h4>${k.rows.map(row).join('') || '<p class="mbnone">Nothing this week.</p>'}</section>`).join('')}</div></div>`;
}
// the brief as words: read out by the voice, or pasted into an email
export const briefText = (b, hello = 'Good morning, Ahmad.') => [hello, ...b.tiles.map(x => `${x.l}: ${x.v}${x.d ? ` (${x.d})` : ''}.`),
  ...b.blocks.filter(k => k.rows.length).map(k => `${k.h}: ${k.rows.slice(0, 3).map(r => r.t + (r.d ? `, ${r.d}` : '')).join('; ')}.`)].join('\n');
// shorter, for the voice: the headline numbers and what needs a person
export const briefSpoken = (b, hello = 'Good morning, Ahmad.') => [hello, b.tiles.slice(0, 3).map(x => `${x.l}: ${x.v}.`).join(' '),
  ...b.blocks.filter(k => k.rows.length && k.say).map(k => `${k.h}: ${k.rows.slice(0, 2).map(r => r.t).join(', and ')}.`)].join(' ');

// c = { goal: { label, now, target, beat }, stats: [{ v, l }], hero, posts: [{ img, t, d }], press: [{ t, d }],
//       sponsors: [{ n, what, roi }], invoice: { t, d, tag, tone, attrs }, status: [label, tone], acts }
export function closeView(c) {
  css(); const g = c.goal, p = Math.max(0, Math.min(1, g.ratio ?? 1));
  return `<div class="co">
  <div class="cotop"><div class="cohero">${c.hero}</div><div class="cogoal"><span class="mbtag ${c.status[1]}">${esc(c.status[0])}</span><small>The goal in the brief</small><b>${esc(g.label)}</b>
    <div class="coring" style="--p:${Math.round(p * 100)}"><span><b>${esc(g.now)}</b><small>of ${esc(g.target)}</small></span></div><p>${esc(g.beat)}</p></div></div>
  <div class="mbtiles">${c.stats.map(x => `<div class="mbtile"><b>${esc(x.v)}</b><span>${esc(x.l)}</span></div>`).join('')}</div>
  <div class="mbgrid">
    <section class="mbblk"><h4>Best posts<em>${c.posts.length}</em></h4><div class="coposts">${c.posts.map(x => `<figure><img src="${x.img}" alt="" loading="lazy"><figcaption><b>${esc(x.t)}</b><small>${esc(x.d)}</small></figcaption></figure>`).join('')}</div></section>
    <section class="mbblk"><h4>Press<em>${c.press.length}</em></h4>${c.press.map(row).join('')}</section>
    <section class="mbblk"><h4>Sponsors: what they got<em>${c.sponsors.length}</em></h4>${c.sponsors.map(s => row({ t: s.n, d: s.what, tag: s.roi, tone: 'good' })).join('') || '<p class="mbnone">No sponsors on this event.</p>'}</section>
    <section class="mbblk"><h4>Final invoice</h4>${row(c.invoice)}</section>
  </div>
  ${c.acts ? `<div class="mbacts">${c.acts}</div>` : ''}</div>`;
}

const CSS = `
.mb,.co{display:grid;gap:12px}
.mbtiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
.mbtile{padding:12px 14px;border-radius:14px;background:rgba(var(--w),.05);box-shadow:inset 0 0 0 1px rgba(var(--w),.08);display:grid;gap:2px;min-width:0}
.mbtile b{font-size:22px;font-weight:500;line-height:1.15;letter-spacing:-.01em}.mbtile span{font-size:12.5px;opacity:.8}.mbtile small{font-size:11.5px;opacity:.58;line-height:1.35}
.mbtile.good b{color:#8ff0b8}.mbtile.warn b{color:#ffd39a}
[data-theme=light] .mbtile.good b{color:#11804a}[data-theme=light] .mbtile.warn b{color:#9a5a00}
.mbgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px}
.mbblk{padding:12px;border-radius:14px;background:rgba(var(--w),.035);box-shadow:inset 0 0 0 1px rgba(var(--w),.07);display:grid;gap:4px;align-content:start;min-width:0}
.mbblk h4{margin:0 2px 4px;font-size:12px;font-weight:600;letter-spacing:.02em;text-transform:uppercase;opacity:.7;display:flex;gap:8px;align-items:center}
.mbblk h4 em{font-style:normal;font-weight:500;opacity:.7;padding:0 7px;border-radius:999px;background:rgba(var(--w),.08);text-transform:none}
.mbrow{display:flex;align-items:center;gap:10px;padding:8px 9px;border-radius:10px;border:0;background:none;color:inherit;font:inherit;text-align:left;text-decoration:none;width:100%}
a.mbrow,button.mbrow{cursor:pointer}a.mbrow:hover,button.mbrow:hover{background:rgba(var(--w),.06)}
.mbtx{flex:1;min-width:0;display:grid;gap:1px}.mbtx b{font-size:13.5px;font-weight:500;line-height:1.3}.mbtx small{font-size:12px;opacity:.62;line-height:1.35}
.mbtag{flex:none;padding:3px 9px;border-radius:999px;font-size:11px;white-space:nowrap;background:rgba(var(--w),.08)}
.mbtag.good{background:rgba(94,227,154,.13);color:#8ff0b8}.mbtag.warn{background:rgba(255,196,120,.15);color:#ffd39a}.mbtag.bad{background:rgba(255,120,150,.15);color:#ffb3c1}.mbtag.sky{background:rgba(var(--accr),.18)}
[data-theme=light] .mbtag.good{color:#11804a}[data-theme=light] .mbtag.warn{color:#9a5a00}[data-theme=light] .mbtag.bad{color:#b0244a}
.mbnone{margin:4px 9px;font-size:12.5px;opacity:.6}
.mbacts{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center}
.cotop{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(220px,1fr);gap:12px;align-items:stretch}
.cohero .avhero{width:100%;aspect-ratio:16/9;max-height:60vh;border-radius:14px;overflow:hidden}
.cohero .avhero>img{width:100%;height:100%;object-fit:cover}
.cogoal{padding:14px;border-radius:14px;background:rgba(var(--w),.05);box-shadow:inset 0 0 0 1px rgba(var(--w),.08);display:grid;gap:6px;justify-items:center;text-align:center;align-content:center}
.cogoal>small{opacity:.6;font-size:11.5px}.cogoal>b{font-size:15px;font-weight:500}.cogoal p{margin:0;font-size:12.5px;opacity:.75;text-wrap:balance}
.coring{--p:50;position:relative;width:118px;height:118px;display:grid;place-items:center}
.coring:before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--acc) calc(var(--p)*1%),rgba(var(--w),.12) 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 10px),#000 calc(100% - 9px));mask:radial-gradient(farthest-side,transparent calc(100% - 10px),#000 calc(100% - 9px))}
.coring>span{position:relative;display:grid;place-content:center;text-align:center}
.coring b{font-size:22px;font-weight:500}.coring small{font-size:11px;opacity:.6}
.coposts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.coposts figure{margin:0;display:grid;gap:4px}.coposts img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:10px}
.coposts figcaption{display:grid;font-size:11.5px;line-height:1.3}.coposts figcaption small{opacity:.6}
@media (max-width:759px){.cotop{grid-template-columns:1fr}.mbtiles{grid-template-columns:repeat(2,1fr)}.mbgrid{grid-template-columns:1fr}}
`;
export function css() { if (document.getElementById('mb-css')) return; const s = document.createElement('style'); s.id = 'mb-css'; s.textContent = CSS; document.head.appendChild(s); }
