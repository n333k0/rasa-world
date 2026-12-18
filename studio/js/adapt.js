// Assets, shared by Studio and Studio OS: the cuts every approved piece comes in, and sample pieces and posts for
// every event, so no event is ever empty in the demo. RASA's creative team makes the pieces and their cuts; the apps
// only show them, pick the right cut per channel, and ask for a new one.

// the cuts a piece comes in, by what it is: [name, ratio, where it runs]
export const CUTS = {
  video: [['Story and Reels', '9:16', 'Instagram, TikTok, YouTube Shorts'], ['Feed', '4:5', 'Instagram, Facebook'], ['Square', '1:1', 'LinkedIn, X'], ['Wide', '16:9', 'YouTube, the event site, screens']],
  still: [['Story', '9:16', 'Instagram and TikTok stories'], ['Feed', '4:5', 'Instagram, Facebook'], ['Square', '1:1', 'LinkedIn, X, ads'], ['Banner', '16:9', 'Event site, email header'], ['Poster', '2:3', 'Print and out-of-home']],
  carousel: [['Feed slides', '4:5', 'Instagram, LinkedIn'], ['Square slides', '1:1', 'LinkedIn, Facebook']],
  site: [['Desktop', '16:10', 'The event site'], ['Phone', '9:19', 'The event site on phones']],
  deck: [['Slides', '16:9', 'Sponsor and press decks'], ['Page', '3:4', 'PDF one-pager']],
};
export const ALL_RATIOS = ['9:16', '4:5', '1:1', '16:9', '2:3', '16:10', '9:19', '3:4'];
// the extra sizes worth asking for, by type (a billboard, a cinema screen, a print page, a square ad)
const EXTRA = { video: ['2:3', '3:4', '21:9', '4:3'], still: ['3:4', '4:3', '21:9', '1.91:1'], carousel: ['9:16', '16:9', '3:4'], site: ['4:5', '1:1', '16:9'], deck: ['1:1', '4:5', '9:16'] };
export const moreCuts = a => { const have = cutsOf(a).map(x => x[1]); return EXTRA[typeOf(a.kind || a.name)].filter(r => !have.includes(r) && !(a.pend || []).includes(r)); };
export const typeOf = (kind = '') => /reel|video|film|cut|teaser/i.test(kind) ? 'video' : /carousel|slides/i.test(kind) ? 'carousel' : /site|page|rsvp/i.test(kind) ? 'site' : /deck|kit|press/i.test(kind) ? 'deck' : 'still';
export const TYPE_NAMES = { video: 'Video', still: 'Stills', carousel: 'Carousels', site: 'Site and pages', deck: 'Decks' };
// the cuts of one piece: the standard set for its type, plus any extra cut asked for later
export const cutsOf = a => [...CUTS[typeOf(a.kind || a.name)], ...(a.extra || []).map(r => ['Extra cut', r, 'Asked for by you'])];

// shared look, added once to whichever app uses it
const CSS = `
.cuts{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;margin:8px 0 4px}
.cut{display:grid;gap:5px;justify-items:center;width:var(--cw,92px)}
.cut>i{display:block;width:100%;aspect-ratio:var(--ar);border-radius:10px;overflow:hidden;background:rgba(255,255,255,.06);box-shadow:0 0 0 1px rgba(255,255,255,.12)}
.cut>i img{width:100%;height:100%;object-fit:cover;display:block}
.cut>b{font-size:11.5px;font-weight:500;line-height:1.2;text-align:center}
.cut>small{font-size:10.5px;line-height:1.25;opacity:.6;text-align:center}
.cut.ask>i{display:grid;place-items:center;background:repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 6px,rgba(255,255,255,.02) 6px 12px);font-size:20px;opacity:.7}
.cut.pend>i{opacity:.45}.cut.pend>small{color:#ffd6a8;opacity:1}
[data-theme=light] .cut>i{background:rgba(0,0,0,.05);box-shadow:0 0 0 1px rgba(0,0,0,.1)}
.cut.cv{background:none;border:0;padding:0;color:inherit;font:inherit;cursor:zoom-in}
.cut.cv>i{position:relative;transition:transform .2s,box-shadow .2s}.cut.cv:hover>i,.cut.cv:focus-visible>i{transform:translateY(-2px);box-shadow:0 0 0 2px #b9a6ff}
.cplay{position:absolute;inset:0;margin:auto;width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,.55);box-shadow:0 0 0 1px rgba(255,255,255,.4)}
.cplay:after{content:"";position:absolute;left:9px;top:7px;border:5px solid transparent;border-left:8px solid #fff}
.cplay.big{width:56px;height:56px}.cplay.big:after{left:22px;top:18px;border-width:10px 0 10px 15px;border-color:transparent transparent transparent #fff}
.avhero{position:relative;display:block;width:100%;padding:0;border:0;background:#0b0a12;border-radius:14px;overflow:hidden;cursor:zoom-in;color:#fff}
.avhero>img{display:block;width:100%;height:100%;max-height:min(46vh,380px);object-fit:contain}
.avopen{position:absolute;right:10px;bottom:10px;display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;background:rgba(10,8,20,.72);backdrop-filter:blur(8px);font-size:12px;font-weight:500;box-shadow:0 0 0 1px rgba(255,255,255,.18)}
.avopen svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2}
#aview{position:fixed;inset:0;z-index:8000;display:none;color:#f4f2fb;font-family:inherit}
#aview.on{display:block}
#aview .avbg{position:absolute;inset:0;background:rgba(6,5,12,.86);backdrop-filter:blur(10px)}
#aview .avbox{position:absolute;inset:16px;display:flex;flex-direction:column;gap:10px;max-width:1180px;margin:0 auto}
#aview header{display:flex;align-items:center;gap:12px}
#aview .avt{flex:1;min-width:0;display:grid}#aview .avt b{font-size:17px;font-weight:600}#aview .avt small{opacity:.65;font-size:12.5px}
#aview .avx{width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;font-size:24px;line-height:1;cursor:pointer}
#aview .avst{flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;touch-action:pan-y}
#aview .avnav{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:26px;cursor:pointer;z-index:2}
#aview .avnav.prev{left:0}#aview .avnav.next{right:0}
#aview .avf{position:relative;overflow:hidden;background:#000;box-shadow:0 20px 60px rgba(0,0,0,.5)}
#aview .avm{position:relative;overflow:hidden;background:#111}
#aview .avm>img,#aview .avm>video{display:block;width:100%;height:100%;object-fit:cover}
#aview .avf.av-phone{padding:8px;border-radius:30px;background:#16141e;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 20px 60px rgba(0,0,0,.6)}
#aview .avf.av-phone .avm{border-radius:22px}
#aview .avstory{position:absolute;left:16px;right:16px;top:16px;z-index:2;display:grid;gap:8px}
#aview .avbars{display:flex;gap:3px}#aview .avbars i{flex:1;height:2.5px;border-radius:2px;background:rgba(255,255,255,.45)}#aview .avbars i:first-child{background:#fff}
#aview .avwho{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:600;text-shadow:0 1px 4px rgba(0,0,0,.6)}#aview .avwho small{font-weight:400;opacity:.75}
#aview .avwho em,#aview .avhd em{width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#b9a6ff,#ff8fb1);flex:none}
#aview .avf.av-site .avurl{position:absolute;left:16px;right:16px;top:14px;z-index:2;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.55);font-size:11px;text-align:center;opacity:.9}
#aview .avf.av-post{background:#fff;color:#111;border-radius:14px}
#aview .avhd{display:flex;align-items:center;gap:8px;padding:9px 12px;font-size:13px}#aview .avhd small{margin-left:auto;opacity:.55}
#aview .avic{display:flex;gap:14px;padding:9px 12px 4px}#aview .avic svg{width:22px;height:22px;fill:none;stroke:#111;stroke-width:1.8}#aview .avic .fl{flex:1}
#aview .avcap{padding:0 12px 11px;font-size:13px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#aview .avcount{position:absolute;right:10px;top:10px;padding:3px 8px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:11px}
#aview .avdots{position:absolute;left:0;right:0;bottom:8px;display:flex;justify-content:center;gap:4px}#aview .avdots i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.5)}#aview .avdots i:first-child{background:#fff}
#aview .avf.av-browser{border-radius:12px;background:#1b1925}
#aview .avbar{display:flex;align-items:center;gap:6px;padding:9px 12px;font-size:11.5px}#aview .avbar i{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.25)}#aview .avbar span{flex:1;margin-left:8px;padding:4px 10px;border-radius:6px;background:rgba(255,255,255,.08);opacity:.85}
#aview .avf.av-paper{padding:10px;background:#f6f3ee;border-radius:4px}
#aview .avf.av-screen{border-radius:10px}
#aview .avprog{position:absolute;left:12px;right:12px;bottom:12px;height:3px;border-radius:3px;background:rgba(255,255,255,.3)}#aview .avprog i{display:block;height:100%;width:34%;border-radius:3px;background:#fff;animation:avp 8s linear infinite}
@keyframes avp{from{width:0}to{width:100%}}
#aview .avmeta{text-align:center;display:grid;gap:2px}#aview .avmeta b{font-size:14px;font-weight:600}#aview .avmeta small{opacity:.65;font-size:12.5px}
#aview .avstrip{display:flex;justify-content:center;align-items:flex-end;gap:10px;overflow-x:auto;padding:2px 4px 4px;scrollbar-width:none}
#aview .avstrip button{display:grid;justify-items:center;gap:4px;width:var(--cw);flex:none;padding:0;border:0;background:none;color:inherit;cursor:pointer;opacity:.6}
#aview .avstrip button.on{opacity:1}
#aview .avstrip i{display:block;width:100%;aspect-ratio:var(--ar);border-radius:6px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.2)}
#aview .avstrip button.on i{box-shadow:0 0 0 2px #b9a6ff}
#aview .avstrip img{width:100%;height:100%;object-fit:cover;display:block}#aview .avstrip small{font-size:10px}
#aview .avacts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
#aview .avacts .btn:not(.pri){color:#f4f2fb}
#aview .avkeys{margin:0;text-align:center;font-size:11px;opacity:.45}
@media (hover:none),(pointer:coarse){#aview .avkeys{display:none}}
@media (max-width:759px){#aview .avbox{inset:10px 10px calc(10px + env(safe-area-inset-bottom))}#aview .avnav{display:none}#aview .avt b{font-size:15px}}
html.av-open{overflow:hidden}
`;
export function css() { if (document.getElementById('adapt-css')) return; const s = document.createElement('style'); s.id = 'adapt-css'; s.textContent = CSS; document.head.appendChild(s); }
const ar = r => { const [a, b] = r.split(':').map(Number); return `${a}/${b}`; };
// each cut drawn at its real shape, all the same height so they read as a family; with `view`, a tap opens it big
export function cutTiles(img, a, { h = 120, pending = [], view } = {}) {
  css(); const key = view ? viewKey(img, a, view, pending) : '';
  return `<div class="cuts">${cutsOf(a).map(([n, r, where], i) => { const [x, y] = r.split(':').map(Number), w = Math.round(h * x / y), p = pending.includes(r);
    const tag = key ? `button type="button" data-aview="${key}" data-i="${i}" aria-label="View the ${n} cut, ${r}"` : 'div';
    return `<${tag} class="cut${p ? ' pend' : ''}${key ? ' cv' : ''}" style="--ar:${ar(r)};--cw:${Math.max(56, w)}px" title="${where}"><i><img src="${poster(img, a, r, view?.handle)}" alt="" loading="lazy">${key && isVid(a) ? '<em class="cplay"></em>' : ''}</i><b>${n}</b><small>${p ? 'Being made' : r}</small></${key ? 'button' : 'div'}>`; }).join('')}</div>`;
}
// the big picture of a piece: tap it to open the viewer on its first cut
export function viewHero(img, a, view, { pending = [], style = '' } = {}) {
  css(); const key = viewKey(img, a, view, pending);
  return `<button type="button" class="avhero" data-aview="${key}" data-i="0" style="${style}" aria-label="View ${view.title} in every size"><img src="${img}" alt="">${isVid(a) ? '<em class="cplay big"></em>' : ''}<span class="avopen"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>View every size</span></button>`;
}

/* ---------- the viewer: one piece, every shape it comes in, in the frame of the place it runs */
const VID = new URL('../vid/', import.meta.url).href;
const isVid = a => typeOf(a.kind || a.name) === 'video';
const tall = r => { const [x, y] = r.split(':').map(Number); return y > x; }, story = r => { const [x, y] = r.split(':').map(Number); return y / x >= 1.5; };
const pick = (img, n) => { let h = 0; for (const c of String(img)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };
// sample footage: two vertical pier clips, and a wide one (Delta's own night only for Delta's pieces)
const clip = (img, r, who = '') => VID + (tall(r) ? ['reel-tall-1', 'reel-tall-2'][pick(img, 2)] : who === 'delta' ? 'reel-wide-2' : 'reel-wide-1');
const poster = (img, a, r, who) => isVid(a) ? clip(img, r, who) + '.jpg' : img;
const REG = new Map();
function viewKey(img, a, view, pending) { const k = 'v' + pick(view.title + img + (a.kind || ''), 1e9); REG.set(k, { ...view, img, kind: a.kind || a.name, extra: a.extra, pending }); return k; }
const ICO = { heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>', chat: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/></svg>', send: '<svg viewBox="0 0 24 24"><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/></svg>', save: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>' };
let V = null;
function media(o, r) {
  const v = isVid(o), src = v ? clip(o.img, r, o.handle) : o.img;
  return v ? `<video src="${src}.mp4" poster="${src}.jpg" autoplay muted loop playsinline></video>` : `<img src="${src}" alt="">`;
}
// the frame each cut is seen in: a phone story, a feed post, a player, a browser, a slide, print
function frame(o, [n, r, where], i, total) {
  const t = typeOf(o.kind), handle = (o.handle || 'rasa.world'), m = media(o, r), car = t === 'carousel' ? `<span class="avcount">1/5</span><span class="avdots">${'<i></i>'.repeat(5)}</span>` : '';
  if (t === 'site' && tall(r)) return `<div class="avf av-phone av-site"><div class="avurl">${esc(o.url || 'rasaworld.com/e/' + slug(o.title))}</div><div class="avm">${m}</div></div>`;
  if (t === 'site') return `<div class="avf av-browser"><div class="avbar"><i></i><i></i><i></i><span>${esc(o.url || 'rasaworld.com/e/' + slug(o.title))}</span></div><div class="avm">${m}</div></div>`;
  if (t === 'deck' || r === '2:3' || r === '3:4') return `<div class="avf av-paper"><div class="avm">${m}</div></div>`;
  if (story(r)) return `<div class="avf av-phone"><div class="avstory"><span class="avbars">${'<i></i>'.repeat(t === 'video' ? 1 : 3)}</span><span class="avwho"><em></em>${esc(handle)}<small>now</small></span></div><div class="avm">${m}</div></div>`;
  if (r === '4:5' || r === '1:1' || r === '3:4' || r === '4:3') return `<div class="avf av-post"><div class="avhd"><em></em><b>${esc(handle)}</b><small>${r === '1:1' ? 'LinkedIn' : 'Instagram'}</small></div><div class="avm">${m}${car}</div><div class="avic">${ICO.heart}${ICO.chat}${ICO.send}<span class="fl"></span>${ICO.save}</div><div class="avcap"><b>${esc(handle)}</b> ${esc(o.caption || o.title)}</div></div>`;
  return `<div class="avf av-screen${t === 'video' ? ' av-player' : ''}"><div class="avm">${m}${t === 'video' ? '<span class="avprog"><i></i></span>' : ''}</div></div>`;
}
const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const slug = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function size() {
  if (!V) return; const el = V.el.querySelector('.avm'), f = V.el.querySelector('.avf'), stage = V.el.querySelector('.avst'); if (!el || !stage) return;
  const [x, y] = V.cuts[V.i][1].split(':').map(Number), chrome = f.offsetHeight - el.offsetHeight, phone = innerWidth < 760;
  const maxH = Math.max(160, stage.clientHeight - chrome - 8), maxW = Math.min(stage.clientWidth - (phone ? 8 : 40), 980);
  let w = maxW, h = w * y / x; if (h > maxH) { h = maxH; w = h * x / y; }
  el.style.width = Math.round(w) + 'px'; el.style.height = Math.round(h) + 'px'; f.style.width = Math.round(w + (f.classList.contains('av-phone') ? 16 : 0)) + 'px';
}
function draw() {
  const o = V.o, c = V.cuts[V.i], p = (o.pending || []).includes(c[1]), dl = isVid(o) ? clip(o.img, c[1], o.handle) + '.mp4' : o.img;
  V.el.querySelector('.avbox').innerHTML = `<header><div class="avt"><b>${esc(o.title)}</b><small>${esc(o.sub || o.kind)}</small></div><button type="button" class="avx" data-avx aria-label="Close">×</button></header>
  <div class="avst">${V.cuts.length > 1 ? '<button type="button" class="avnav prev" data-avs="-1" aria-label="Previous size">‹</button>' : ''}${frame(o, c, V.i, V.cuts.length)}${V.cuts.length > 1 ? '<button type="button" class="avnav next" data-avs="1" aria-label="Next size">›</button>' : ''}</div>
  <div class="avmeta"><b>${esc(c[0])} · ${c[1]}</b><small>${p ? 'Being made by RASA’s team, due in 2 working days' : esc(c[2])}</small></div>
  <div class="avstrip">${V.cuts.map(([n, r], j) => { const [x, y] = r.split(':').map(Number); return `<button type="button" class="${j === V.i ? 'on' : ''}" data-avi="${j}" style="--ar:${x}/${y};--cw:${Math.max(28, Math.round(52 * x / y))}px" aria-label="${esc(n)}, ${r}"><i><img src="${poster(o.img, o, r, o.handle)}" alt=""></i><small>${r}</small></button>`; }).join('')}</div>
  <div class="avacts">${o.actions || ''}<a class="btn sm" href="${dl}" download="${slug(o.title)}-${c[1].replace(':', 'x')}">Download this size</a></div>
  <p class="avkeys">← → switch sizes · Esc closes</p>`;
  requestAnimationFrame(size);
}
export function openViewer(o, i = 0) {
  css(); if (typeof o === 'string') o = REG.get(o); if (!o) return;
  let el = document.getElementById('aview'); if (!el) { el = document.createElement('div'); el.id = 'aview'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.innerHTML = '<div class="avbg" data-avx></div><div class="avbox"></div>'; document.body.appendChild(el); }
  V = { o, el, i: 0, cuts: cutsOf({ kind: o.kind, extra: [...(o.extra || []), ...(o.pending || [])] }), back: document.activeElement };
  V.i = Math.max(0, Math.min(V.cuts.length - 1, i)); draw(); el.classList.add('on'); document.documentElement.classList.add('av-open'); el.querySelector('.avx')?.focus({ preventScroll: true });
}
export function closeViewer() { if (!V) return; V.el.classList.remove('on'); V.el.querySelector('.avbox').innerHTML = ''; document.documentElement.classList.remove('av-open'); const b = V.back; V = null; b?.focus?.({ preventScroll: true }); }
const go = d => { if (!V) return; V.i = (V.i + d + V.cuts.length) % V.cuts.length; draw(); };
if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const t = e.target; if (!(t instanceof Element)) return;
    const op = t.closest('[data-aview]'); if (op) { e.preventDefault(); e.stopPropagation(); openViewer(op.dataset.aview, +op.dataset.i || 0); return; }
    if (!V) return;
    if (t.closest('[data-avx]')) { e.preventDefault(); closeViewer(); return; }
    const s = t.closest('[data-avs]'); if (s) { go(+s.dataset.avs); return; }
    const j = t.closest('[data-avi]'); if (j) { V.i = +j.dataset.avi; draw(); return; }
    // an action (use in a post, run as an ad…) runs in the app, and the viewer gets out of the way
    if (t.closest('.avacts [data-act], .avacts [data-open]')) setTimeout(closeViewer, 0);
  }, true);
  addEventListener('keydown', e => { if (!V) return; if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); closeViewer(); } else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); }, true);
  addEventListener('resize', () => size());
  addEventListener('hashchange', () => closeViewer());
  // swipe between sizes on a phone
  let sx = null; addEventListener('pointerdown', e => { sx = V && e.target.closest?.('.avst') ? e.clientX : null; }, true);
  addEventListener('pointerup', e => { if (sx == null || !V) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 45) go(d < 0 ? 1 : -1); }, true);
}

/* ---------- sample pieces and posts, worked out from each event so every one has something */
const POOL = ['img/m-lasers.webp', 'img/m-purple.webp', 'img/m-carousel.webp', 'img/m-club.webp', 'img/m-thrill.webp', 'img/m-lafw.webp', 'img/m-veuve.webp', 'img/m-rivian4.webp'];
const PEOPLE = ['Ana Ruiz, editor', 'Leo Park, designer', 'Mila Chen, motion', 'Sam Okafor, designer'];
const short = e => e.name.split(':')[0].replace(/\s+(2026|2027)$/, '');
const md = iso => new Date(iso + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const ticketed = e => /Festival|Ticketed|Landmark/.test(e.format || '');
// [title, kind, image, state, version, due]
export function piecesFor(e, i = 0) {
  const done = e.stage === 'done', early = e.stage === 'brief' || e.stage === 'plan';
  const list = [
    ['Key art, all sizes', 'Key art', e.hero || e.img, 'approved', early ? 1 : 2, 'Dec 12'],
    [done ? 'Aftermovie' : 'Teaser reel', done ? 'Video · 0:45' : 'Reel · 0:15', e.img || e.hero, early ? 'changes' : 'approved', 1 + (i % 2), 'Dec 14'],
    [done ? 'Recap carousel' : 'Announcement carousel', 'Carousel · 5', POOL[i % POOL.length], done ? 'approved' : 'review', 1, 'Dec 18'],
  ];
  if (!early && !done) list.push([ticketed(e) ? 'Presale story set' : 'Invitation story set', 'Story set · 6', POOL[(i + 3) % POOL.length], 'approved', 1, 'Dec 15']);
  return list.map(([title, kind, img, state, v, due], k) => ({ title, kind, img, state, v, due, by: PEOPLE[(i + k) % PEOPLE.length] }));
}
// three posts this week: one out, two on the calendar (a finished event gets its recap)
export function postsFor(e, i = 0) {
  const s = short(e), when = md(e.date), city = e.city || 'the city', tk = ticketed(e);
  if (e.stage === 'done') return [
    { caption: `Thank you, ${city}. ${s}, ${e.guests ? e.guests.toLocaleString('en-US') + ' guests, ' : ''}one night. The aftermovie is up.`, at: '2026-12-15T19:00', state: 'posted', reach: 18000 + i * 4100, ch: ['ig', 'tt'], piece: 1 },
    { caption: `${s} in ten frames. Swipe.`, at: '2026-12-18T12:00', state: 'scheduled', ch: ['ig', 'li'], piece: 2 },
  ];
  return [
    { caption: `Save the date: ${s}. ${when}, ${city}.`, at: `2026-12-1${4 + (i % 2)}T18:00`, state: 'posted', reach: 9000 + i * 3700, ch: ['ig'], piece: 0 },
    { caption: tk ? `${s}: presale opens Friday. ${when}, ${city}. Tickets on Tabulah.` : `${s}. ${when}, ${city}. Invitation only: request yours.`, at: `2026-12-1${7 + (i % 3)}T17:00`, state: 'scheduled', ch: ['ig', 'tt'], piece: 1 },
    { caption: `Behind the scenes at ${s}: the team is building it now.`, at: `2026-12-${19 + (i % 2)}T11:00`, state: 'scheduled', ch: ['li'], piece: 0 },
  ];
}
