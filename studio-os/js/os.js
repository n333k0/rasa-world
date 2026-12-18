// Studio OS shell: a canvas of windows (drag, resize, pan, zoom), four views (Space, Grid, Focus, Chat),
// phase layouts, the Conductor bar at the bottom and the Needs-you tray. On phones: Chat plus a list of windows.
import { S, save, reset, ev, evs, cur, ws, mine, esc, ic, money, cls, toast, A, act, setRender, me, can, wsOk, msgs, session, newChat, avatar } from './core.js?v=17';
import { WORKSPACES, im, TEAM, ROLES } from './data.js?v=17';
import { KINDS, D, needCard, onChange } from './kinds.js?v=17';
import { C, ask } from './conductor.js?v=17';
import './tips.js?v=17';
import './more.js?v=17';
import './ops.js?v=17';
import { notesHtml, unread } from './apps.js?v=17';
import { startTour, offerTour as offer } from './tour.js?v=17';
import { hear, openTalk, plain } from '../../studio/js/talk.js?v=27';
import { say as speak, hush, warm } from '../../studio/js/speak.js?v=27';

const $ = s => document.querySelector(s);
const space = $('#space'), plane = $('#plane');
const phone = () => innerWidth < 760;
const GAP = 22;

export const LAYOUTS = {
  // each phase of an event gets the windows that phase is about, most important first (top left)
  today: { name: 'Today', k: ['today', 'needs', 'events', 'social', 'assets'] },
  plan: { name: 'Plan', k: ['event', 'tasks', 'budget', 'venues', 'talent', 'timeline'] },
  produce: { name: 'Produce', k: ['event', 'tasks', 'run', 'deliveries', 'assets', 'needs'] },
  marketing: { name: 'Marketing', k: ['funnel', 'assets', 'social', 'ads', 'audience', 'inbox'] },
  showday: { name: 'Show day', k: ['run', 'sales', 'inbox', 'needs', 'activity'] },
  wrap: { name: 'Wrap', k: ['closeout', 'reports', 'dashboard', 'funnel', 'finance', 'assets'] },
};

/* ================================================================== windows */
let top = 10;
const mk = k => ({ id: 'w' + Math.random().toString(36).slice(2, 7), k, x: 0, y: 0, w: KINDS[k].w, h: KINDS[k].h, z: ++top });
const room = () => Math.max(700, (space.clientWidth - 48) / (S.cam.z || 1));
function arrange(list) { // masonry columns across the visible width; wide kinds span two columns
  const maxW = room(), cols = Math.max(1, Math.floor((maxW + GAP) / (400 + GAP))), cw = (maxW - GAP * (cols - 1)) / cols, hs = Array(cols).fill(0);
  list.forEach(w => {
    const span = cols >= 3 && KINDS[w.k].w >= 600 ? 2 : 1; let best = 0, bh = Infinity;
    for (let c = 0; c + span <= cols; c++) { const h = Math.max(...hs.slice(c, c + span)); if (h < bh - 1) { bh = h; best = c; } }
    w.x = Math.round(best * (cw + GAP)); w.y = Math.round(bh); w.w = Math.round(cw * span + GAP * (span - 1)); w.h = KINDS[w.k].h;
    for (let c = best; c < best + span; c++) hs[c] = bh + w.h + GAP;
  });
  return list;
}
// a new window takes the first free spot, reading left to right and top to bottom, so the board fills in as a block
function slot(w) {
  const xs = [0, ...S.wins.map(x => x.x + x.w + GAP)], ys = [0, ...S.wins.map(x => x.y + x.h + GAP)], R = Math.max(room(), w.w);
  const hit = (x, y) => S.wins.some(o => x < o.x + o.w + GAP - 1 && x + w.w + GAP - 1 > o.x && y < o.y + o.h + GAP - 1 && y + w.h + GAP - 1 > o.y);
  const spots = ys.flatMap(y => xs.map(x => ({ x, y }))).filter(p => p.x + w.w <= R).sort((a, b) => a.y - b.y || a.x - b.x);
  return spots.find(p => !hit(p.x, p.y)) || { x: 0, y: S.wins.reduce((m, x) => Math.max(m, x.y + x.h), 0) + GAP };
}
function layout(name) { S.layout = name; S.cam.z = 1; S.wins = S.saved[name] ? JSON.parse(JSON.stringify(S.saved[name])) : arrange(LAYOUTS[name].k.filter(k => !hidden(k)).map(mk)); S.cam = { x: 24, y: 24, z: 1 }; if (S.view === 'focus') S.focus = S.wins[0]?.id; save(); render(); }
const STAFF = ['apps', 'agents', 'dashboard', 'news', 'budget', 'guide', 'finance', 'sponsors', 'usage', 'runs', 'brief', 'closeout'];
const hidden = k => me().role === 'client' && STAFF.includes(k);
function openWin(k, quiet) {
  if (hidden(k)) { toast('That’s run by RASA’s team. Ask in the chat if you need something from it.'); return; }
  let w = S.wins.find(x => x.k === k);
  if (!w) { w = mk(k); Object.assign(w, slot(w)); S.wins.push(w); }
  w.z = ++top; if (S.view === 'chat' && !quiet && !phone()) S.view = 'space';
  if (phone() || S.view === 'focus') { S.focus = w.id; if (phone()) S.view = 'focus'; }
  else if (S.view === 'space' && !quiet) { const W = space.clientWidth, H = space.clientHeight - 140; S.cam.z = 1;
    S.cam.x = Math.round((W - w.w) / 2 - w.x); S.cam.y = Math.round(w.h < H ? (H - w.h) / 2 - w.y : 24 - w.y); glide(); }
  save(); render(); setTimeout(() => { const n = document.querySelector(`[data-w="${w.id}"]`); n?.classList.add('flash'); if (!quiet && (S.view === 'grid' || S.view === 'page')) n?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
}
window.__os = { openWin, layout, LAYOUTS, showAnswer, switchUser: id => switchUser(id), setView: v => setView(v), tray: on => openTray(on) };

/* ================================================================== render */
const keepFocus = () => { const a = document.activeElement; return a?.dataset?.d ? { d: a.dataset.d, w: a.closest('[data-w]')?.dataset.w, s: a.selectionStart, e: a.selectionEnd } : null; };
function restore(f) { if (!f) return; const el = document.querySelector(`[data-w="${f.w}"] [data-d="${f.d}"]`) || document.querySelector(`[data-d="${f.d}"]`); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(f.s, f.e); } catch {} } }
function render() {
  const f = keepFocus();
  document.body.className = `v-${S.view}${phone() ? ' ph' : ''}${S.shared?.mode === 'view' ? ' ro' : ''} role-${me().role}`; theme();
  if (!S.wins?.length && S.view !== 'chat') { S.wins = arrange(LAYOUTS[S.layout || 'today'].k.filter(k => !hidden(k)).map(mk)); }
  top = Math.max(top, ...S.wins.map(w => w.z || 0));
  topbar(); railR(); wins(); tray(); chat(); cam(); sharedBar();
  restore(f);
}
setRender(render);

function frame(w) {
  const K = KINDS[w.k], e = cur();
  return `<header class="wh"><span class="wi">${ic(K.i)}</span><b>${esc(K.t)}</b>${K.sub && e ? `<small>${esc(e.name)}</small>` : ''}<span class="fl"></span>
  <button data-wa="comment" aria-label="Comments" data-tip="Comments on this window">${ic('msg')}${(S.comments[ckey(w.k)] || []).length ? `<em class="cc">${S.comments[ckey(w.k)].length}</em>` : ''}</button><button data-wa="share" aria-label="Share" data-tip="Share this window: view, comment or edit">${ic('globe')}</button><button data-wa="focus" aria-label="${S.view === 'focus' ? 'Back' : 'Focus'}" data-tip="${S.view === 'focus' ? 'Back to all windows' : 'Open it big, in Focus'}">${ic(S.view === 'focus' ? 'grid' : 'eye')}</button><button data-wa="close" aria-label="Close" data-tip="Close the window">${ic('x')}</button></header>`;
}
function wins() {
  const list = S.view === 'focus' ? S.wins.filter(w => w.id === (S.focus || S.wins[0]?.id)) : S.view === 'chat' ? [] : S.wins;
  const have = new Set(list.map(w => w.id));
  plane.querySelectorAll('.win').forEach(n => { if (!have.has(n.dataset.w)) n.remove(); });
  list.forEach((w, i) => {
    let n = plane.querySelector(`[data-w="${w.id}"]`);
    if (!n) { n = document.createElement('section'); n.className = 'win'; n.dataset.w = w.id; n.innerHTML = `<div class="wh-slot"></div><div class="wb"></div><span class="wr" title="Resize"></span>`; plane.appendChild(n); }
    const st = Object.assign(n.style, S.view === 'space' ? { left: w.x + 'px', top: w.y + 'px', width: w.w + 'px', height: w.h + 'px', zIndex: w.z, order: '' } : { left: '', top: '', width: '', height: '', gridRowEnd: '', gridColumnEnd: '', zIndex: '', order: i });
    void st; n.dataset.k = w.k;
    n.querySelector('.wh-slot').innerHTML = frame(w);
    const b = n.querySelector('.wb'), sc = b.scrollTop; b.innerHTML = KINDS[w.k].body(w); b.scrollTop = sc;
  });
  if (S.view === 'grid') bento();
  // focus view: a strip of the other windows to jump between
  $('#strip').innerHTML = S.view === 'page' ? S.wins.map(w => `<button data-pg="${w.id}">${ic(KINDS[w.k].i)}<span>${esc(KINDS[w.k].t)}</span></button>`).join('') + `<button data-act="add-menu" class="add">${ic('plus')}</button>` : S.view === 'focus' ? `<button class="back" data-view="space">${ic('grid')}<span>All windows</span></button>` + S.wins.map(w => `<button class="${w.id === (S.focus || S.wins[0]?.id) ? 'on' : ''}" data-fw="${w.id}">${ic(KINDS[w.k].i)}<span>${esc(KINDS[w.k].t)}</span></button>`).join('') + `<button data-act="add-menu" class="add">${ic('plus')}</button>` : '';
}
/* Grid view as a bento board: each block is as tall as what's in it (up to a cap, then it scrolls), wide windows take
   two columns when there's room, and the board packs the gaps, so it reflows whenever a window opens, closes or grows. */
const BGAP = 16, BIG = new Set(['social', 'dashboard', 'apps', 'sponsors', 'funnel', 'brief', 'closeout']), TALL = new Set(['today', 'needs', 'creative', 'deliveries', 'event', 'settings', 'guide', 'news', 'brain', 'runs']);
function bento() {
  if (S.view !== 'grid') return;
  const ns = [...plane.querySelectorAll('.win')]; if (!ns.length) return;
  const cols = Math.max(1, getComputedStyle(plane).gridTemplateColumns.split(' ').filter(Boolean).length);
  const tall = Math.round(Math.max(420, Math.min(620, innerHeight * .64))), short = Math.round(tall * .64);
  const own = n => S.wins.find(x => x.id === n.dataset.w) || {}; // a block you resized keeps your size
  ns.forEach(n => { const k = n.dataset.k, o = own(n), wide = BIG.has(k) && cols >= 3; n.style.gridColumnEnd = `span ${Math.min(cols, o.gs || (wide ? 2 : 1))}`; n.style.height = o.gh ? o.gh + 'px' : 'auto'; });
  ns.forEach(n => { const o = own(n), cap = BIG.has(n.dataset.k) || TALL.has(n.dataset.k) ? tall : short, h = o.gh || Math.round(Math.min(cap, Math.max(200, n.offsetHeight))); n.style.height = h + 'px'; n.style.gridRowEnd = `span ${h + BGAP}`; });
}
let bentoT = 0; const bentoSoon = () => { clearTimeout(bentoT); bentoT = setTimeout(bento, 60); };
addEventListener('resize', bentoSoon);
plane.addEventListener('load', bentoSoon, true); // images arriving change a block's height
function glide() { plane.classList.add('glide'); clearTimeout(glide.t); glide.t = setTimeout(() => plane.classList.remove('glide'), 520); }
function cam() { plane.style.transform = S.view === 'space' ? `translate(${S.cam.x}px,${S.cam.y}px) scale(${S.cam.z})` : ''; const zv = $('#zoomv'); zv.textContent = Math.round(S.cam.z * 100) + '%'; zv.classList.toggle('off', Math.abs(S.cam.z - 1) > .004); }

function topbar() {
  const w = ws(), e = cur(), n = mine(S.needs).filter(x => !x.state || x.state === 'open').length;
  $('#wsb').innerHTML = `<img src="${w.img}" alt=""><span><b>${esc(w.name)}</b><small>${esc(w.sub)}</small></span>${ic('down')}`;
  $('#evsel').innerHTML = evs().map(x => `<option value="${x.id}"${x.id === e?.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('');
  document.querySelectorAll('#views [data-view], #tabs [data-view], #rail [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === S.view));
  $('#laysel').innerHTML = `<option value="" disabled${LAYOUTS[S.layout] || S.saved[S.layout] ? '' : ' selected'}>Your own</option>` + Object.entries(LAYOUTS).map(([k, l]) => `<option value="${k}"${S.layout === k ? ' selected' : ''}>${esc(l.name)}</option>`).join('') + Object.keys(S.saved).filter(k => !LAYOUTS[k]).map(k => `<option value="${esc(k)}"${S.layout === k ? ' selected' : ''}>${esc(k)}</option>`).join('') + `<option value="__save">Save this layout…</option>`;
  const u = me(); $('#meb').innerHTML = avatar(u); $('#meb').dataset.tip = `${u.name} · ${ROLES[u.role][0]}`;
  document.querySelectorAll('.ncount').forEach(b => { b.textContent = n || ''; b.hidden = !n; });
}
// the rail: Work and Chat light up for the view you're in; a window that's open gets a small dot, not a pressed look
// the rail lists every window, in sections, and scrolls between Chat and your profile: one tap opens any of them
let railFor = '';
function railApps() { const key = me().role; if (railFor === key) return; railFor = key;
  $('#rapps').innerHTML = [['', ['guide']], ...GROUPS].map(([g, ks]) => { const list = ks.filter(k => KINDS[k] && !hidden(k) && k !== 'settings' && (g || k === 'guide') && !(g && k === 'guide')); return list.length ? (g ? `<small class="rg">${esc(g)}</small>` : '') + list.map(k => `<button data-open="${k}" data-tip="${esc(KINDS[k].t)}"><svg class="i"><use href="#i-${KINDS[k].i}"/></svg><span>${esc(KINDS[k].t)}</span></button>`).join('') : ''; }).join(''); }
function railR() { railApps(); document.querySelectorAll('#rail [data-open]').forEach(b => b.classList.toggle('open', S.wins.some(w => w.k === b.dataset.open))); const wk = $('#rail .rv-work'); wk && wk.classList.toggle('on', ['space', 'grid', 'focus', 'list'].includes(S.view)); }

/* ================================================================== tray: Needs you */
function tray() {
  const list = mine(S.needs).filter(n => !n.state || n.state === 'open');
  const t = D.trayTab || 'needs', u = unread();
  $('#traytabs').innerHTML = `<button class="${t === 'needs' ? 'on' : ''}" data-act="tray-tab" data-k="needs">Needs you${list.length ? ` · ${list.length}` : ''}</button><button class="${t === 'updates' ? 'on' : ''}" data-act="tray-tab" data-k="updates">Updates${u ? ` · ${u}` : ''}</button>`;
  $('#traynote').textContent = t === 'needs' ? 'Anything that posts, sends or spends. You see exactly what happens; it runs once.' : 'What happened: deliveries, comments, alerts, milestones, news and agents. Tap one to go there.';
  $('#trayb').innerHTML = t === 'updates' ? notesHtml() : list.map(needCard).join('') || `<div class="calm">${ic('check')}<b>Nothing needs you.</b><small>Agents keep working inside your limits.</small></div>`;
  document.querySelectorAll('.bell').forEach(b => b.classList.toggle('unr', !!u));
}
const openTray = on => { document.documentElement.classList.toggle('tray-on', on); };

/* ================================================================== the Conductor */
function chat() {
  const M = msgs();
  $('#log').innerHTML = M.length ? M.map(m => `<div class="cm ${m.who}">${m.who === 'me' ? '' : `<span class="cav">${ic('spark')}</span>`}<div class="cb">${m.html}</div></div>`).join('') : `<div class="hello"><h2>What should happen next?</h2><p class="muted">Ask about anything in your events, build a board, or tell the crew what to do. Posting, sending and spending always wait for you.</p></div>`;
  if (S.view === 'chat') { const l = $('#log'); l.scrollTop = l.scrollHeight; }
  const mineC = (S.chats[S.user] || []).slice().sort((a, b) => b.at - a.at), sc = session();
  $('#clist').innerHTML = `<div class="row"><small class="mono muted fl">Your chats</small><button class="btn sm" data-act="chat-new">${ic('plus')}New</button></div>` + mineC.map(c => `<div class="cl${c.id === sc.id ? ' on' : ''}"><button class="fl" data-chat="${c.id}"><b>${esc(c.title)}</b><small>${c.msgs.length} message${c.msgs.length === 1 ? '' : 's'}</small></button><button class="ib" data-act="chat-del" data-id="${c.id}" aria-label="Delete this chat" data-tip="Delete this chat">${ic('trash')}</button></div>`).join('') + `<p class="muted sm">Only you see your chats. Approvals, Activity and the Brain are shared with your team.</p>`;
  $('#wlist').innerHTML = S.wins.map(w => `<button class="wl" data-fw="${w.id}">${ic(KINDS[w.k].i)}<span><b>${esc(KINDS[w.k].t)}</b><small>${esc(KINDS[w.k].sub ? cur()?.name || '' : '')}</small></span>${ic('right')}</button>`).join('') + `<button class="wl add" data-act="add-menu">${ic('plus')}<span><b>Open a window</b></span></button>`;
  document.querySelectorAll('#modes [data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === C.mode));
  $('#cin').placeholder = (innerWidth < 760 ? { ask: 'Ask about your events…', build: 'Set up a board…', do: 'Tell the crew…' } : { ask: 'Ask anything about your events…', build: 'Build a board: “set up the marketing board”', do: 'Tell the crew: “post the carousel tomorrow”' })[C.mode];
}
function showAnswer() {
  if (S.view === 'chat') { $('#ans').hidden = true; return; }
  const last = [...msgs()].reverse().find(m => m.who !== 'me'), q = [...msgs()].reverse().find(m => m.who === 'me');
  $('#ans').innerHTML = last ? `<div class="ah"><small>${q ? q.html : ''}</small><button data-act="ans-x" title="Close">${ic('x')}</button></div><div class="cb">${last.html}</div><button class="lnk" data-view="chat">Open the whole chat ${ic('right')}</button>` : '';
  $('#ans').hidden = !last;
}
act('ans-x', () => { $('#ans').hidden = true; hush(); });
// files: + or drop them on the bar. Text files are read so the Brain can answer from them
let atts = [], spoke = false, dict = null;
const fsz = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
const drawAtts = () => { $('#catts').hidden = !atts.length; $('#catts').innerHTML = atts.map((f, i) => `<span class="att">${ic('file')}<b>${esc(f.name)}</b><small>${fsz(f.size)}</small><button type="button" data-attx="${i}" aria-label="Remove ${esc(f.name)}">${ic('x')}</button></span>`).join(''); };
async function addFiles(list) {
  const add = await Promise.all([...list].slice(0, 8).map(async f => ({ name: f.name || 'File', size: f.size, text: /^text\/|json|csv|markdown/.test(f.type) || /\.(txt|md|csv|json)$/i.test(f.name) ? (await f.text().catch(() => '')).replace(/\r/g, '').replace(/([^.!?:\s])\s*\n+/g, '$1. ').replace(/\s+/g, ' ').slice(0, 12000) : '' })));
  atts = atts.concat(add).slice(0, 8); drawAtts(); $('#cin').focus();
}
act('c-att', () => $('#cfile').click());
// on a phone the chat box can fold down to a slim bar (tap it to type, or Talk to speak), and open again
act('c-min', () => { $('#cin').blur(); $('#cond').classList.add('min'); });
act('c-open', () => { $('#cond').classList.remove('min'); $('#cin').focus(); });
$('#cfile').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
$('#catts').addEventListener('click', e => { const x = e.target.closest('[data-attx]'); if (x) { atts.splice(+x.dataset.attx, 1); drawAtts(); } });
const cond = $('#cond');
cond.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); $('#cform').classList.add('drop'); } });
cond.addEventListener('dragleave', e => { if (!cond.contains(e.relatedTarget)) $('#cform').classList.remove('drop'); });
cond.addEventListener('drop', e => { if (!e.dataTransfer?.files?.length) return; e.preventDefault(); $('#cform').classList.remove('drop'); addFiles(e.dataTransfer.files); });
$('#cin').addEventListener('paste', e => { const fl = [...(e.clipboardData?.files || [])]; if (fl.length) { e.preventDefault(); addFiles(fl); } });
function submit() {
  const t = $('#cin').value.trim(); if (!t && !atts.length) return;
  const fs = atts; atts = []; drawAtts(); $('#cin').value = ''; grow(); ask(t, fs);
  if (spoke) { spoke = false; const m = [...msgs()].reverse().find(x => x.who !== 'me'); if (m) speak(replyText(m), toast); }
}
$('#cform').addEventListener('submit', e => { e.preventDefault(); if (dict) return dictStop(true); submit(); });
// what the Conductor said, as words to read out loud
const replyText = m => { const t = plain(m.html); return m.html.includes('class="plan"') ? `${t} Say “run it”, or tap Run plan.` : t; };

// voice: the mic dictates (tap again to send, and the answer is read out loud); the wave button is a conversation
function dictStop(go) { const d = dict; dict = null; d.ctl.stop(go).then(t => { $('#cform').classList.remove('rec'); $('[data-act=c-mic]').classList.remove('rec'); $('#cin').placeholder = d.ph; if (!go) { $('#cin').value = d.orig; grow(); return; } $('#cin').value = (d.base + (t || '')).trim(); grow(); if ($('#cin').value || atts.length) { spoke = true; submit(); } }); }
act('c-mic', () => {
  if (dict) return dictStop(true);
  hush(); const box = $('#cin'), mic = $('[data-act=c-mic]'), orig = box.value, base = orig ? orig.trim() + ' ' : '';
  $('#cform').classList.add('rec'); mic.classList.add('rec');
  dict = { orig, base, ph: box.placeholder, ctl: null };
  box.placeholder = 'Listening… tap the mic again to send';
  dict.ctl = hear({ onWords: t => { box.value = (base + t).trimStart(); grow(); }, onLevel: v => mic.style.setProperty('--lv', v.toFixed(3)), onNote: m => { if (m) box.placeholder = m; },
    onFail: m => { toast(m); if (dict) dictStop(false); } });
});
act('c-talk', () => {
  if (dict) dictStop(false);
  openTalk({ title: 'Talking with the Conductor', greet: 'Hi, I’m listening.', try: 'Try “make a teaser video for the launch”, “how are the ads doing?” or “what needs me?”',
    ask: async q => { ask(q); const m = [...msgs()].reverse().find(x => x.who !== 'me'); return m ? replyText(m) : 'Done.'; } });
});
const grow = () => { const t = $('#cin'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, innerWidth < 760 ? Math.round(innerHeight * .34) : 140) + 'px'; };
$('#cin').addEventListener('input', grow);
$('#cin').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#cform').requestSubmit(); } });

/* ================================================================== events: clicks, inputs, changes */
document.addEventListener('click', e => {
  const t = e.target;
  const a = t.closest('[data-act]'); if (a && A[a.dataset.act]) { e.preventDefault(); if (allowed(a.dataset.act)) A[a.dataset.act](a, e); return; }
  const us = t.closest('[data-user]'); if (us) { closeMenus(); switchUser(us.dataset.user); return; }
  const ch = t.closest('[data-chat]'); if (ch) { S.chatCur[S.user] = ch.dataset.chat; save(); render(); return; }
  const o = t.closest('[data-open]'); if (o) { e.preventDefault(); openWin(o.dataset.open); if (o.closest('#addm')) closeMenus(); return; }
  const q = t.closest('[data-q]'); if (q) { e.preventDefault(); ask(q.dataset.q); return; }
  const v = t.closest('[data-view]'); if (v) { setView(v.dataset.view); return; }
  const md = t.closest('[data-mode]'); if (md) { C.mode = md.dataset.mode; chat(); $('#cin').focus(); return; }
  const fw = t.closest('[data-fw]'); if (fw) { S.focus = fw.dataset.fw; setView('focus'); return; }
  const pg = t.closest('[data-pg]'); if (pg) { document.querySelector(`[data-w="${pg.dataset.pg}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const evb = t.closest('[data-ev]'); if (evb) { S.ev = evb.dataset.ev; openWin('event'); return; }
  const wsb = t.closest('[data-ws]'); if (wsb) { S.ws = wsb.dataset.ws; S.ev = null; S.ev = cur()?.id; closeMenus(); save(); render(); toast('Workspace: ' + ws().name); return; }
  const wa = t.closest('[data-wa]'); if (wa) { winAct(wa.dataset.wa, wa.closest('[data-w]').dataset.w, wa); return; }
  if (!t.closest('.menu, #wsb, .shr, #meb')) closeMenus();
  const wn = t.closest('.win'); if (wn) { const w = S.wins.find(x => x.id === wn.dataset.w); if (w && w.z < top) { w.z = ++top; wn.style.zIndex = w.z; } }
});
document.addEventListener('input', e => { const d = e.target.dataset?.d; if (!d) return; const [a, b] = d.split('.'); if (b) D[a][b] = e.target.value; else D[a] = e.target.value; if (d === 'appQ') render(); });
document.addEventListener('change', e => { const t = e.target;
  if (t.dataset.actChange && onChange[t.dataset.actChange]) { if (!allowed(t.dataset.actChange, true)) { render(); return; } return onChange[t.dataset.actChange](t); }
  // text is already kept on input; redrawing on blur would swallow the click that caused it
  if (t.dataset.d) { if (t.tagName === 'SELECT') { const [a, b] = t.dataset.d.split('.'); if (b) D[a][b] = t.value; else D[a] = t.value; render(); } return; }
  if (t.id === 'evsel') { S.ev = t.value; save(); render(); }
  if (t.id === 'laysel') { if (t.value === '__save') { const n = prompt('Name this layout', 'My board'); if (n) { S.saved[n] = JSON.parse(JSON.stringify(S.wins)); S.layout = n; save(); toast(`Saved “${n}”. It’s in the Layout menu.`); } render(); } else layout(t.value); }
});
document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (!f || f.id === 'cform') return; e.preventDefault(); if (allowed(f.dataset.form)) A[f.dataset.form]?.(f); });
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#cin').focus(); }
  if (e.key === '/' && !e.target.closest('input,textarea,select')) { e.preventDefault(); $('#cin').focus(); }
  if (e.key === 'Escape' && dict) { dictStop(false); return; }
  if (e.key === 'Escape') { openTray(false); closeMenus(); $('#ans').hidden = true; hush(); }
});
function setView(v) { closeMenus(); if (v === 'chat') $('#cond').classList.remove('min'); S.view = phone() && (v === 'space' || v === 'grid' || v === 'page') ? 'list' : v; if (v === 'focus' && !S.focus) S.focus = S.wins[0]?.id; save(); render(); if (v === 'chat') setTimeout(() => $('#cin').focus(), 50); }
function winAct(a, id, btn) {
  const w = S.wins.find(x => x.id === id); if (!w) return;
  if (a === 'close') { S.wins = S.wins.filter(x => x.id !== id); if (S.focus === id) S.focus = S.wins[0]?.id; if (phone() && S.view === 'focus') S.view = 'list'; save(); render(); return; }
  if (a === 'focus') { if (S.view === 'focus') { setView(phone() ? 'list' : 'space'); } else { S.focus = id; setView('focus'); } return; }
  if (a === 'share') { closeMenus(); btn.closest('.win').appendChild(shareMenu('window', w.k)); }
  if (a === 'comment') { closeMenus(); btn.closest('.win').appendChild(commentMenu(w.k)); setTimeout(() => $('#cmtin')?.focus(), 30); }
}
/* ---------- share: a link that opens exactly this board view (or one window), with view, comment or edit */
const ckey = k => KINDS[k]?.sub ? `${k}:${cur()?.id || ''}` : k;
const b64 = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = t => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));
function shareLink(kind, k, mode) {
  const o = { ws: S.ws, ev: cur()?.id, m: mode, by: me().name };
  if (kind === 'board') Object.assign(o, { l: S.layout, v: S.view === 'chat' ? 'space' : S.view, c: S.cam, w: S.wins.map(x => [x.k, Math.round(x.x), Math.round(x.y), Math.round(x.w), Math.round(x.h)]) });
  else o.k = k;
  return `${location.origin}${location.pathname}#${kind === 'board' ? 'board' : 'win'}=${b64(o)}`;
}
function shareMenu(kind, k) {
  const m = document.createElement('div'); m.className = 'menu shr';
  const t = kind === 'board' ? 'Share this board view' : 'Share ' + KINDS[k].t;
  const what = kind === 'board' ? `The same ${S.wins.length} windows, layout and event (${esc(cur()?.name || '')}), in ${esc(ws().name)}.` : `Only this window, for ${esc(cur()?.name || ws().name)}.`;
  m.innerHTML = `<b>${t}</b><small class="muted">${what}</small><label><small class="muted">People with the link</small><select class="inp sm" id="shrm"><option value="view">Can view</option><option value="comment">Can comment</option><option value="edit">Can edit</option></select></label><small class="muted">Only people in ${esc(ws().name)} can open it. Clients see their own workspace only.</small><button class="btn sm go" data-act="share-copy" data-kind="${kind}" data-k="${k || ''}">${ic('globe')}Copy link</button>`;
  return m;
}
act('share-copy', el => { const mode = $('#shrm')?.value || 'view', url = shareLink(el.dataset.kind, el.dataset.k, mode); navigator.clipboard?.writeText(url).catch(() => {}); S.lastShare = url; save(); closeMenus(); toast(`Link copied · ${mode === 'view' ? 'can view' : mode === 'comment' ? 'can comment' : 'can edit'}. It opens this exact ${el.dataset.kind === 'board' ? 'board view' : 'window'}.`); });
// opening a shared link: the board (or window) as it was shared, with a bar that says what you can do
function openShared() {
  const h = location.hash.match(/^#(board|win)=([\w-]+)/); if (!h) return;
  let o; try { o = unb64(h[2]); } catch (e) { return; }
  history.replaceState(null, '', location.pathname + location.search);
  if (o.ws && !wsOk(o.ws)) { toast('That link is for a workspace you’re not in.'); return; }
  if (o.ws) S.ws = o.ws; if (o.ev) S.ev = o.ev;
  if (h[1] === 'board' && o.w) { S.wins = o.w.map(([k, x, y, w, hh], i) => ({ id: 'w' + i + Math.random().toString(36).slice(2, 6), k, x, y, w, h: hh, z: 10 + i })).filter(w => KINDS[w.k]); S.layout = o.l || ''; S.cam = o.c || S.cam; S.view = phone() ? 'list' : o.v || 'space'; }
  if (h[1] === 'win' && KINDS[o.k]) { openWin(o.k, true); const w = S.wins.find(x => x.k === o.k); S.focus = w.id; S.view = 'focus'; }
  S.shared = { mode: o.m || 'view', kind: h[1], by: o.by || 'Someone' }; save();
}
function sharedBar() {
  const b = $('#sharedbar'); if (!S.shared) { b.hidden = true; return; }
  const sh = S.shared, m = { view: 'can view', comment: 'can comment', edit: 'can edit' }[sh.mode];
  b.hidden = false; b.innerHTML = `${ic('globe')}<span>Shared ${sh.kind === 'board' ? 'board view' : 'window'} from <b>${esc(sh.by)}</b> · you ${m}</span><button class="btn sm" data-act="shared-x">${sh.mode === 'edit' ? 'Done' : 'Leave'}</button>`;
}
act('shared-x', () => { S.shared = null; save(); render(); });
/* ---------- comments on a window, for the team (and the client in their workspace) */
function commentMenu(k) {
  const m = document.createElement('div'); m.className = 'menu shr cmt'; const list = S.comments[ckey(k)] || [];
  m.innerHTML = `<b>Comments · ${esc(KINDS[k].t)}</b>${list.map(c => `<div class="cmi">${avatar(S.team.find(u => u.id === c.u))}<span><b>${esc(S.team.find(u => u.id === c.u)?.name || 'Someone')}</b> <small class="muted">${esc(c.t)}</small><p>${esc(c.x)}</p></span></div>`).join('') || '<small class="muted">No comments yet. Ask a question or leave a note for the team.</small>'}
  <form class="row" data-form="cmt" data-k="${k}"><input class="inp sm fl" id="cmtin" placeholder="Add a comment…" autocomplete="off"><button class="btn sm go" type="submit">Post</button></form>`;
  return m;
}
act('cmt', f => { const x = $('#cmtin').value.trim(); if (!x) return; const k = f.dataset.k, key = ckey(k); (S.comments[key] = S.comments[key] || []).push({ u: S.user, x, t: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) }); save(); render(); const n = document.querySelector(`.win[data-k="${k}"]`); if (n) n.appendChild(commentMenu(k)); toast('Comment posted.'); });
/* ---------- you and your team: switch person (demo), see your role */
act('me-menu', el => { closeMenus(); const u = me(), m = document.createElement('div'); m.className = 'menu mem';
  m.innerHTML = `<div class="meh">${avatar(u)}<span><b>${esc(u.name)}</b><small>${esc(u.title)} · ${ROLES[u.role][0]}</small></span></div><small class="mono muted">Switch person</small>` + S.team.filter(x => x.id !== u.id).map(x => `<button data-user="${x.id}">${avatar(x)}<span><b>${esc(x.name)}</b><small>${ROLES[x.role][0]} · ${esc(x.title.split(', ').pop())}</small></span></button>`).join('') + `<button data-open="settings">${ic('gear')}<span><b>Team and access</b><small>Who can do what</small></span></button>`;
  document.body.appendChild(m); const r = el.getBoundingClientRect(); m.style.left = (r.right + 10) + 'px'; m.style.bottom = Math.max(12, innerHeight - r.bottom) + 'px'; });
export function switchUser(id) { S.user = id; const u = me(); if (u.role === 'client') S.wins = S.wins.filter(w => !hidden(w.k)); if (!wsOk(S.ws)) { S.ws = u.ws[0]; S.ev = null; S.ev = cur()?.id; } S.shared = null; save(); render(); toast(`You’re ${u.name} now · ${ROLES[u.role][0]}${u.role === 'client' ? ': ' + ws().name + ' only' : ''}.`); }
act('chat-new', () => { newChat(); save(); render(); $('#cin').focus(); });
act('chat-del', el => { const list = S.chats[S.user] || [], i = list.findIndex(c => c.id === el.dataset.id); if (i < 0) return; list.splice(i, 1); if (S.chatCur[S.user] === el.dataset.id) S.chatCur[S.user] = list[0]?.id; save(); render(); toast('Chat deleted.'); });
/* ---------- who may do what: one check for every button, so the rules are the same everywhere */
const NEEDS_PERM = { 'm-add': 'apps', 'm-add-o': 'apps', app: 'apps', 'team-role': 'team', 'team-add': 'team', 'team-rm': 'team', 'ag-run': 'agents', 's-post': 'operate', 'i-send': 'operate', 'i-draft': 'operate', 'i-hand': 'operate', 'a-pause': 'operate', 'a-raise': 'operate', 'r-send': 'operate', 'v-hold': 'operate', 't-book': 'operate' };
const CHANGE_PERM = { 'm-on': 'apps', route: 'agents', smart: 'agents', 'ag-level': 'agents', 'g-above': 'limits', 'g-cap': 'limits', 'g-alert': 'limits', 'g-stop': 'limits', 'team-role': 'team' };
const WHY = { apps: 'Only an owner or admin can connect apps.', team: 'Only an owner or admin can change the team.', limits: 'Only an owner or admin can change the spend limits.', agents: 'The RASA team sets what the agents may do.', operate: 'RASA’s team runs this for you. Ask in the chat, and approve what comes in Needs you.' };
const RO = /^(n-|d-ok|d-chg|d-ask|d-v2|b-deliver|brief|s-post|i-send|i-draft|i-hand|a-pause|a-raise|r-send|v-hold|t-book|app$|ag-|plan-run|reset|c-att|team-)/;
function allowed(name, change) {
  if (S.shared?.mode === 'view' && name === 'cmt') { toast('This link is view only. Ask for comment access.'); return false; }
  const p = (change ? CHANGE_PERM : NEEDS_PERM)[name]; if (p && !can(p)) { toast(WHY[p]); return false; }
  if (S.shared && S.shared.mode !== 'edit' && (RO.test(name) || (change && CHANGE_PERM[name]))) { toast(S.shared.mode === 'comment' ? 'This link lets you view and comment. Ask for edit access to change things.' : 'This link is view only. Ask for edit access to change things.'); return false; }
  return true;
}
function closeMenus() { document.querySelectorAll('.menu').forEach(m => m.remove()); }
act('ws-menu', el => { closeMenus(); const m = document.createElement('div'); m.className = 'menu wsm'; m.innerHTML = `<small class="mono muted">Workspaces</small>` + WORKSPACES.filter(w => wsOk(w.id)).map(w => `<button data-ws="${w.id}" class="${w.id === S.ws ? 'on' : ''}"><img src="${w.img}" alt=""><span><b>${esc(w.name)}</b><small>${esc(w.sub)}</small></span></button>`).join(''); el.parentElement.appendChild(m); });
// the + menu, in sections, so forty windows stay findable
const GROUPS = [['Events', ['today', 'events', 'event', 'timeline', 'calendar', 'run', 'venues', 'talent']], ['Content', ['assets', 'creative', 'deliveries', 'social', 'inbox']], ['Growth', ['funnel', 'ads', 'audience', 'sales', 'sponsors']],
  ['Money and results', ['brief', 'budget', 'finance', 'dashboard', 'reports', 'goals', 'closeout']], ['Team and work', ['needs', 'tasks', 'team', 'playbooks', 'activity']], ['System', ['brain', 'agents', 'runs', 'apps', 'news', 'usage', 'guide', 'settings']]];
act('add-menu', el => { closeMenus(); const m = document.createElement('div'); m.className = 'menu addm'; m.id = 'addm'; const seen = new Set(GROUPS.flatMap(g => g[1]));
  const groups = [...GROUPS, ['More', Object.keys(KINDS).filter(k => !seen.has(k))]];
  m.innerHTML = `<small class="mono muted">Open a window</small>` + groups.map(([g, ks]) => { const list = ks.filter(k => KINDS[k] && !hidden(k)); return list.length ? `<h6>${esc(g)}</h6><div class="ag3">${list.map(k => `<button data-open="${k}">${ic(KINDS[k].i)}<span>${esc(KINDS[k].t)}</span></button>`).join('')}</div>` : ''; }).join(''); document.body.appendChild(m); });
act('tray', () => openTray(!document.documentElement.classList.contains('tray-on')));
act('tray-x', () => openTray(false));
act('tray-tab', el => { D.trayTab = el.dataset.k; tray(); });
act('tray-needs', () => { D.trayTab = 'needs'; tray(); openTray(true); });
act('share-all', el => { closeMenus(); const m = shareMenu('board'); m.classList.add('shb'); document.body.appendChild(m); const r = el.getBoundingClientRect(); m.style.top = (r.bottom + 10) + 'px'; m.style.right = Math.max(12, innerWidth - r.right) + 'px'; });
act('reset', () => { if (confirm('Reset the demo? Your changes in this browser are cleared.')) reset(); });
const ZS = [.35, .5, .67, .8, 1, 1.25, 1.5];
act('zoom-in', () => { const z = S.cam.z, n = ZS.find(v => v > z + .01) || 1.5; glide(); zoomBy(n / z); });
act('zoom-out', () => { const z = S.cam.z, n = [...ZS].reverse().find(v => v < z - .01) || .35; glide(); zoomBy(n / z); });
act('zoom-100', () => { glide(); zoomBy(1 / S.cam.z); });
act('tour', () => startTour()); act('tour-play', () => startTour(true));
act('fit', () => { glide(); fit(); toast(`Zoomed to ${Math.round(S.cam.z * 100)}% to show every window.`); }); act('tidy', () => { arrange(S.wins); S.cam = { x: 24, y: 24, z: S.cam.z }; glide(); save(); render(); toast('Lined up in rows, nothing overlapping.'); });

/* ================================================================== look and feel: theme and background */
const BOARD_BG = { today: 'bg-home', plan: 'bg-venues', produce: 'bg-crew', marketing: 'bg-audience', showday: 'bg-live', wrap: 'bg-insights' };
const CYCLE = ['bg-live', 'bg-venues', 'bg-audience', 'bg-crew', 'bg-events', 'bg-home'];
let cyc = 0, shownBg = undefined;
function theme() {
  const h = document.documentElement, t = S.theme || 'glass'; h.dataset.theme = t;
  const img = S.bg === 'board' ? BOARD_BG[S.layout] || 'bg-home' : S.bg === 'cycle' ? CYCLE[cyc % CYCLE.length] : /^bg-/.test(S.bg || '') ? S.bg : null;
  h.dataset.bg = img ? 'img' : (S.bg || 'aurora');
  if (img === shownBg) return; shownBg = img;
  const box = $('.bg'); box.querySelectorAll('.ly.on').forEach(n => { n.classList.remove('on'); setTimeout(() => n.remove(), 1300); });
  if (!img) return;
  const ly = document.createElement('div'); ly.className = 'ly'; const im2 = new Image(); im2.alt = ''; im2.src = `../studio/img/${img}.webp`;
  ly.appendChild(im2); box.appendChild(ly); const on = () => requestAnimationFrame(() => ly.classList.add('on')); im2.complete ? on() : (im2.onload = on);
}
setInterval(() => { if (S.bg === 'cycle' && !document.hidden) { cyc++; theme(); } }, 30000);

/* ================================================================== canvas: pan, zoom, drag, resize */
function zoomBy(f, cx = space.clientWidth / 2, cy = space.clientHeight / 2) { const z = S.cam.z; let nz = Math.max(.35, Math.min(1.5, z * f)); if (Math.abs(nz - 1) < .025) nz = 1; S.cam.x = cx - (cx - S.cam.x) * nz / z; S.cam.y = cy - (cy - S.cam.y) * nz / z; S.cam.z = nz; cam(); saveSoon(); }
function fit() { if (!S.wins.length) return; const x0 = Math.min(...S.wins.map(w => w.x)), y0 = Math.min(...S.wins.map(w => w.y)), x1 = Math.max(...S.wins.map(w => w.x + w.w)), y1 = Math.max(...S.wins.map(w => w.y + w.h));
  const z = Math.max(.35, Math.min(1, (space.clientWidth - 60) / (x1 - x0), (space.clientHeight - 150) / (y1 - y0))); S.cam = { z, x: (space.clientWidth - (x1 - x0) * z) / 2 - x0 * z, y: 24 - y0 * z }; cam(); saveSoon(); }
let st; const saveSoon = () => { clearTimeout(st); st = setTimeout(save, 300); };
space.addEventListener('wheel', e => {
  if (S.view !== 'space') return;
  const b = e.target.closest('.wb'); if (b && !e.ctrlKey && !e.metaKey && (Math.abs(e.deltaY) > Math.abs(e.deltaX)) && b.scrollHeight > b.clientHeight + 2) { const can = e.deltaY < 0 ? b.scrollTop > 0 : b.scrollTop + b.clientHeight < b.scrollHeight - 1; if (can) return; }
  e.preventDefault(); const r = space.getBoundingClientRect();
  if (e.ctrlKey || e.metaKey) zoomBy(Math.exp(-e.deltaY * 0.0035), e.clientX - r.left, e.clientY - r.top);
  else { S.cam.x -= e.deltaX; S.cam.y -= e.deltaY; cam(); saveSoon(); }
}, { passive: false });
let drag = null;
space.addEventListener('pointerdown', e => {
  if (S.view !== 'space' || e.button !== 0) return;
  // the zoom bar and any other control on the canvas keep their own clicks (the pan used to swallow them)
  if (!e.target.closest('.win') && e.target.closest('#zoom, button, a, input, select, textarea, label')) return;
  const wh = e.target.closest('.wh'), wr = e.target.closest('.wr'), wn = e.target.closest('.win');
  if (wh && !e.target.closest('button')) { const w = S.wins.find(x => x.id === wn.dataset.w); w.z = ++top; wn.style.zIndex = w.z; drag = { t: 'move', w, n: wn, sx: e.clientX, sy: e.clientY, ox: w.x, oy: w.y }; }
  else if (wr) { const w = S.wins.find(x => x.id === wn.dataset.w); drag = { t: 'size', w, n: wn, sx: e.clientX, sy: e.clientY, ow: w.w, oh: w.h }; }
  else if (!wn) { drag = { t: 'pan', sx: e.clientX, sy: e.clientY, ox: S.cam.x, oy: S.cam.y }; space.classList.add('panning'); }
  else { // anywhere else on a window: it becomes a move once the pointer travels, so a press is still a click
    const b = e.target.closest('.wb'), onBar = b && e.target === b && e.offsetX >= b.clientWidth;
    if (e.pointerType === 'touch' || onBar || e.target.closest('input, textarea, select, [contenteditable], .wr')) return;
    const w = S.wins.find(x => x.id === wn.dataset.w); if (w) pend = { w, n: wn, sx: e.clientX, sy: e.clientY, ox: w.x, oy: w.y, id: e.pointerId };
    return;
  }
  space.setPointerCapture(e.pointerId); e.preventDefault();
});
let pend = null;
space.addEventListener('pointermove', e => {
  if (pend && !drag) { if (Math.hypot(e.clientX - pend.sx, e.clientY - pend.sy) < 6) return;
    drag = { t: 'move', w: pend.w, n: pend.n, sx: pend.sx, sy: pend.sy, ox: pend.ox, oy: pend.oy }; pend.w.z = ++top; pend.n.style.zIndex = pend.w.z;
    try { space.setPointerCapture(pend.id); } catch {} pend = null; getSelection()?.removeAllRanges(); }
  if (!drag) return; e.preventDefault(); const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, z = S.cam.z;
  if (drag.t === 'pan') { S.cam.x = drag.ox + dx; S.cam.y = drag.oy + dy; cam(); }
  if (drag.t === 'move') { drag.w.x = drag.ox + dx / z; drag.w.y = drag.oy + dy / z; drag.n.style.left = drag.w.x + 'px'; drag.n.style.top = drag.w.y + 'px'; drag.n.classList.add('lift'); }
  if (drag.t === 'size') { drag.w.w = Math.max(320, drag.ow + dx / z); drag.w.h = Math.max(240, drag.oh + dy / z); drag.n.style.width = drag.w.w + 'px'; drag.n.style.height = drag.w.h + 'px'; } });
// a press that travelled was a drag, never a click: the button it started or ended on doesn't fire
let downAt = null;
addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY }; }, true);
addEventListener('click', e => { if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8 && e.detail) { e.stopPropagation(); e.preventDefault(); } downAt = null; }, true);
const end = () => { pend = null; if (!drag) return; if (drag.w) { const sn = v => Math.round(v / 8) * 8; drag.w.x = sn(drag.w.x); drag.w.y = sn(drag.w.y); drag.n.style.left = drag.w.x + 'px'; drag.n.style.top = drag.w.y + 'px'; drag.n.classList.remove('lift'); } drag = null; space.classList.remove('panning'); save(); };
space.addEventListener('pointerup', end); space.addEventListener('pointercancel', end);

/* Grid: drag a block anywhere that isn't a control to move it, the others make room; pull the corner to resize it
   (the width snaps to columns). The order and sizes are kept. */
let gd = null;
space.addEventListener('pointerdown', e => {
  if (S.view !== 'grid' || e.button !== 0) return; const n = e.target.closest('.win'); if (!n) return;
  const w = S.wins.find(x => x.id === n.dataset.w); if (!w) return;
  if (e.target.closest('.wr')) { gd = { t: 'size', n, w, sx: e.clientX, sy: e.clientY, ow: n.offsetWidth, oh: n.offsetHeight }; space.setPointerCapture(e.pointerId); e.preventDefault(); return; }
  if (e.target.closest('button, a, input, select, textarea, label, [contenteditable]')) return;
  const b = e.target.closest('.wb'); if (b && e.target === b && e.offsetX >= b.clientWidth) return; // its scrollbar
  if (e.pointerType === 'touch' && !e.target.closest('.wh')) return;
  const r = n.getBoundingClientRect(); gd = { t: 'pend', n, w, sx: e.clientX, sy: e.clientY, gx: e.clientX - r.left, gy: e.clientY - r.top, id: e.pointerId };
});
space.addEventListener('pointermove', e => {
  if (!gd) return;
  if (gd.t === 'pend') { if (Math.hypot(e.clientX - gd.sx, e.clientY - gd.sy) < 6) return; gd.t = 'move'; gd.n.classList.add('lift', 'gdrag'); try { space.setPointerCapture(gd.id); } catch {} getSelection()?.removeAllRanges(); }
  e.preventDefault();
  if (gd.t === 'size') { const cols = Math.max(1, getComputedStyle(plane).gridTemplateColumns.split(' ').filter(Boolean).length), cw = (plane.clientWidth + 16) / cols;
    gd.w.gs = Math.max(1, Math.min(cols, Math.round((gd.ow + e.clientX - gd.sx + 16) / cw))); gd.w.gh = Math.max(200, Math.round(gd.oh + e.clientY - gd.sy));
    gd.n.style.gridColumnEnd = `span ${gd.w.gs}`; gd.n.style.height = gd.w.gh + 'px'; gd.n.style.gridRowEnd = `span ${gd.w.gh + BGAP}`; return; }
  const n = gd.n; n.style.transform = ''; const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.win');
  if (under && under !== n) { const a = S.wins.indexOf(gd.w), b = S.wins.findIndex(x => x.id === under.dataset.w); if (a > -1 && b > -1) { S.wins.splice(a, 1); S.wins.splice(b, 0, gd.w); S.wins.forEach((x, i) => { const m = plane.querySelector(`[data-w="${x.id}"]`); if (m) m.style.order = i; }); } }
  const base = n.getBoundingClientRect(); n.style.transform = `translate(${Math.round(e.clientX - gd.gx - base.left)}px,${Math.round(e.clientY - gd.gy - base.top)}px)`;
  const sr = space.getBoundingClientRect(); if (e.clientY > sr.bottom - 70) space.scrollTop += 14; else if (e.clientY < sr.top + 40) space.scrollTop -= 14;
});
const gend = () => { if (!gd) return; const n = gd.n, moved = gd.t !== 'pend'; n.style.transform = ''; n.classList.remove('lift', 'gdrag'); gd = null; if (moved) { save(); bento(); } };
space.addEventListener('pointerup', gend); space.addEventListener('pointercancel', gend);

/* ================================================================== boot */
let pw = phone();
addEventListener('resize', () => { if (phone() !== pw) { pw = phone(); if (pw && (S.view === 'space' || S.view === 'grid' || S.view === 'page')) S.view = 'list'; if (!pw && S.view === 'list') S.view = 'space'; render(); } });
if (phone() && (S.view === 'space' || S.view === 'grid' || S.view === 'page')) S.view = 'list';
if (!phone() && S.view === 'list') S.view = 'space';
if (!S.wins) layout(S.layout || 'today');
openShared(); render();
addEventListener('hashchange', () => { if (/^#(board|win)=/.test(location.hash)) { openShared(); render(); } });
if (!S.ev) S.ev = cur()?.id;
document.documentElement.classList.remove('boot');
// on a phone the chat box starts folded to a slim bar, so the work fills the screen (the Chat tab opens it)
if (phone() && S.view !== 'chat') $('#cond').classList.add('min');
offer(); setTimeout(warm, 1200);
