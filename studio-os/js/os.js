// Studio OS shell: a canvas of windows (drag, resize, pan, zoom), four views (Space, Grid, Focus, Chat),
// phase layouts, the Conductor bar at the bottom and the Needs-you tray. On phones: Chat plus a list of windows.
import { S, save, reset, ev, evs, cur, ws, mine, esc, ic, money, cls, toast, A, act, setRender } from './core.js?v=4';
import { WORKSPACES, im } from './data.js?v=4';
import { KINDS, D, needCard, onChange } from './kinds.js?v=4';
import { C, ask } from './conductor.js?v=4';
import './tips.js?v=4';
import { startTour, offerTour as offer } from './tour.js?v=4';
import { hear, openTalk, plain } from '../../studio/js/talk.js?v=14';
import { say as speak, hush } from '../../studio/js/speak.js?v=14';

const $ = s => document.querySelector(s);
const space = $('#space'), plane = $('#plane');
const phone = () => innerWidth < 760;
const GAP = 22;

export const LAYOUTS = {
  today: { name: 'Today', k: ['today', 'needs', 'social', 'ads', 'sales'] },
  plan: { name: 'Plan', k: ['event', 'budget', 'venues', 'talent', 'brain'] },
  produce: { name: 'Produce', k: ['event', 'run', 'budget', 'needs', 'deliveries', 'activity'] },
  marketing: { name: 'Marketing', k: ['creative', 'deliveries', 'social', 'ads', 'inbox', 'sales'] },
  showday: { name: 'Show day', k: ['run', 'sales', 'inbox', 'needs', 'activity'] },
  wrap: { name: 'Wrap', k: ['sales', 'ads', 'budget', 'activity', 'brain'] },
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
function layout(name) { S.layout = name; S.wins = S.saved[name] ? JSON.parse(JSON.stringify(S.saved[name])) : arrange(LAYOUTS[name].k.map(mk)); S.cam = { x: 24, y: 24, z: 1 }; if (S.view === 'focus') S.focus = S.wins[0]?.id; save(); render(); }
function openWin(k, quiet) {
  let w = S.wins.find(x => x.k === k);
  if (!w) { w = mk(k); const r = S.wins.reduce((m, x) => Math.max(m, x.x + x.w), 0); const fits = r + GAP + w.w <= room();
    w.x = fits ? r + GAP : 0; w.y = fits ? 0 : S.wins.reduce((m, x) => Math.max(m, x.y + x.h), 0) + GAP; S.wins.push(w); }
  w.z = ++top;
  if (phone() || S.view === 'focus') { S.focus = w.id; if (phone()) S.view = 'focus'; }
  else if (S.view === 'space' && !quiet) { const z = S.cam.z; S.cam.x = Math.min(24, -(w.x * z) + 40); S.cam.y = Math.min(24, -(w.y * z) + 24); }
  save(); render(); setTimeout(() => document.querySelector(`[data-w="${w.id}"]`)?.classList.add('flash'), 30);
}
window.__os = { openWin, layout, LAYOUTS, showAnswer, setView: v => setView(v), tray: on => openTray(on) };

/* ================================================================== render */
const keepFocus = () => { const a = document.activeElement; return a?.dataset?.d ? { d: a.dataset.d, w: a.closest('[data-w]')?.dataset.w, s: a.selectionStart, e: a.selectionEnd } : null; };
function restore(f) { if (!f) return; const el = document.querySelector(`[data-w="${f.w}"] [data-d="${f.d}"]`) || document.querySelector(`[data-d="${f.d}"]`); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(f.s, f.e); } catch {} } }
function render() {
  const f = keepFocus();
  document.body.className = `v-${S.view}${S.pro ? ' pro' : ''}${phone() ? ' ph' : ''}`;
  if (!S.wins?.length && S.view !== 'chat') { S.wins = arrange(LAYOUTS[S.layout || 'today'].k.map(mk)); }
  top = Math.max(top, ...S.wins.map(w => w.z || 0));
  topbar(); railR(); wins(); tray(); chat(); cam();
  restore(f);
}
setRender(render);

function frame(w) {
  const K = KINDS[w.k], e = cur();
  return `<header class="wh"><span class="wi">${ic(K.i)}</span><b>${esc(K.t)}</b>${K.sub && e ? `<small>${esc(e.name)}</small>` : ''}<span class="fl"></span>
  <button data-wa="share" aria-label="Share" data-tip="Share this window: view, comment or edit">${ic('globe')}</button><button data-wa="focus" aria-label="${S.view === 'focus' ? 'Back' : 'Focus'}" data-tip="${S.view === 'focus' ? 'Back to all windows' : 'Open it big, in Focus'}">${ic(S.view === 'focus' ? 'grid' : 'eye')}</button><button data-wa="close" aria-label="Close" data-tip="Close the window">${ic('x')}</button></header>`;
}
function wins() {
  const list = S.view === 'focus' ? S.wins.filter(w => w.id === (S.focus || S.wins[0]?.id)) : S.view === 'chat' ? [] : S.wins;
  const have = new Set(list.map(w => w.id));
  plane.querySelectorAll('.win').forEach(n => { if (!have.has(n.dataset.w)) n.remove(); });
  list.forEach((w, i) => {
    let n = plane.querySelector(`[data-w="${w.id}"]`);
    if (!n) { n = document.createElement('section'); n.className = 'win'; n.dataset.w = w.id; n.innerHTML = `<div class="wh-slot"></div><div class="wb"></div><span class="wr" title="Resize"></span>`; plane.appendChild(n); }
    const st = Object.assign(n.style, S.view === 'space' ? { left: w.x + 'px', top: w.y + 'px', width: w.w + 'px', height: w.h + 'px', zIndex: w.z, order: '' } : { left: '', top: '', width: '', height: S.view === 'grid' ? Math.min(Math.max(w.h, 420), 620) + 'px' : '', zIndex: '', order: i });
    void st; n.dataset.k = w.k;
    n.querySelector('.wh-slot').innerHTML = frame(w);
    const b = n.querySelector('.wb'), sc = b.scrollTop; b.innerHTML = KINDS[w.k].body(w); b.scrollTop = sc;
  });
  // focus view: a strip of the other windows to jump between
  $('#strip').innerHTML = S.view === 'focus' ? S.wins.map(w => `<button class="${w.id === (S.focus || S.wins[0]?.id) ? 'on' : ''}" data-fw="${w.id}">${ic(KINDS[w.k].i)}<span>${esc(KINDS[w.k].t)}</span></button>`).join('') + `<button data-act="add-menu" class="add">${ic('plus')}</button>` : '';
}
function cam() { plane.style.transform = S.view === 'space' ? `translate(${S.cam.x}px,${S.cam.y}px) scale(${S.cam.z})` : ''; $('#zoomv').textContent = Math.round(S.cam.z * 100) + '%'; }

function topbar() {
  const w = ws(), e = cur(), n = mine(S.needs).filter(x => !x.state || x.state === 'open').length;
  $('#wsb').innerHTML = `<img src="${w.img}" alt=""><span><b>${esc(w.name)}</b><small>${esc(w.sub)}</small></span>${ic('down')}`;
  $('#evsel').innerHTML = evs().map(x => `<option value="${x.id}"${x.id === e?.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('');
  document.querySelectorAll('#views [data-view], #tabs [data-view], #rail [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === S.view));
  $('#laysel').innerHTML = `<option value="" disabled${LAYOUTS[S.layout] || S.saved[S.layout] ? '' : ' selected'}>Layout</option>` + Object.entries(LAYOUTS).map(([k, l]) => `<option value="${k}"${S.layout === k ? ' selected' : ''}>${esc(l.name)}</option>`).join('') + Object.keys(S.saved).filter(k => !LAYOUTS[k]).map(k => `<option value="${esc(k)}"${S.layout === k ? ' selected' : ''}>${esc(k)}</option>`).join('') + `<option value="__save">Save this layout…</option>`;
  $('#pro').classList.toggle('on', S.pro); $('#pro').innerHTML = S.pro ? 'Pro' : 'Simple';
  document.querySelectorAll('.ncount').forEach(b => { b.textContent = n || ''; b.hidden = !n; });
}
// the rail: Work and Chat light up for the view you're in; a window that's open gets a small dot, not a pressed look
function railR() { document.querySelectorAll('#rail [data-open]').forEach(b => b.classList.toggle('open', S.wins.some(w => w.k === b.dataset.open))); const wk = $('#rail .rv-work'); wk && wk.classList.toggle('on', ['space', 'grid', 'focus', 'list'].includes(S.view)); }

/* ================================================================== tray: Needs you */
function tray() {
  const list = mine(S.needs).filter(n => !n.state || n.state === 'open');
  $('#trayb').innerHTML = list.map(needCard).join('') || `<div class="calm">${ic('check')}<b>Nothing needs you.</b><small>Agents keep working inside your limits.</small></div>`;
}
const openTray = on => { document.documentElement.classList.toggle('tray-on', on); };

/* ================================================================== the Conductor */
function chat() {
  $('#log').innerHTML = S.chat.length ? S.chat.map(m => `<div class="cm ${m.who}">${m.who === 'me' ? '' : `<span class="cav">${ic('spark')}</span>`}<div class="cb">${m.html}</div></div>`).join('') : `<div class="hello"><h2>What should happen next?</h2><p class="muted">Ask about anything in your events, build a board, or tell the crew what to do. Posting, sending and spending always wait for you.</p></div>`;
  if (S.view === 'chat') { const l = $('#log'); l.scrollTop = l.scrollHeight; }
  $('#wlist').innerHTML = S.wins.map(w => `<button class="wl" data-fw="${w.id}">${ic(KINDS[w.k].i)}<span><b>${esc(KINDS[w.k].t)}</b><small>${esc(KINDS[w.k].sub ? cur()?.name || '' : '')}</small></span>${ic('right')}</button>`).join('') + `<button class="wl add" data-act="add-menu">${ic('plus')}<span><b>Open a window</b></span></button>`;
  document.querySelectorAll('#modes [data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === C.mode));
  $('#cin').placeholder = (innerWidth < 760 ? { ask: 'Ask about your events…', build: 'Set up a board…', do: 'Tell the crew…' } : { ask: 'Ask anything about your events…', build: 'Build a board: “set up the marketing board”', do: 'Tell the crew: “post the carousel tomorrow”' })[C.mode];
}
function showAnswer() {
  if (S.view === 'chat') { $('#ans').hidden = true; return; }
  const last = [...S.chat].reverse().find(m => m.who !== 'me'), q = [...S.chat].reverse().find(m => m.who === 'me');
  $('#ans').innerHTML = last ? `<div class="ah"><small>${q ? q.html : ''}</small><button data-act="ans-x" title="Close">${ic('x')}</button></div><div class="cb">${last.html}</div><button class="lnk" data-view="chat">Open the whole chat ${ic('right')}</button>` : '';
  $('#ans').hidden = !last;
}
act('ans-x', () => { $('#ans').hidden = true; });
// files: + or drop them on the bar. Text files are read so the Brain can answer from them
let atts = [], spoke = false, dict = null;
const fsz = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
const drawAtts = () => { $('#catts').hidden = !atts.length; $('#catts').innerHTML = atts.map((f, i) => `<span class="att">${ic('file')}<b>${esc(f.name)}</b><small>${fsz(f.size)}</small><button type="button" data-attx="${i}" aria-label="Remove ${esc(f.name)}">${ic('x')}</button></span>`).join(''); };
async function addFiles(list) {
  const add = await Promise.all([...list].slice(0, 8).map(async f => ({ name: f.name || 'File', size: f.size, text: /^text\/|json|csv|markdown/.test(f.type) || /\.(txt|md|csv|json)$/i.test(f.name) ? (await f.text().catch(() => '')).replace(/\r/g, '').replace(/([^.!?:\s])\s*\n+/g, '$1. ').replace(/\s+/g, ' ').slice(0, 12000) : '' })));
  atts = atts.concat(add).slice(0, 8); drawAtts(); $('#cin').focus();
}
act('c-att', () => $('#cfile').click());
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
  if (spoke) { spoke = false; const m = [...S.chat].reverse().find(x => x.who !== 'me'); if (m) speak(replyText(m), toast); }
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
  openTalk({ title: 'Talking with the Conductor', greet: 'Hi. Ask about your events, or tell the crew what to do. For example: make a teaser video for the launch.',
    ask: async q => { ask(q); const m = [...S.chat].reverse().find(x => x.who !== 'me'); return m ? replyText(m) : 'Done.'; } });
});
const grow = () => { const t = $('#cin'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 140) + 'px'; };
$('#cin').addEventListener('input', grow);
$('#cin').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#cform').requestSubmit(); } });

/* ================================================================== events: clicks, inputs, changes */
document.addEventListener('click', e => {
  const t = e.target;
  const a = t.closest('[data-act]'); if (a && A[a.dataset.act]) { e.preventDefault(); A[a.dataset.act](a, e); return; }
  const o = t.closest('[data-open]'); if (o) { e.preventDefault(); openWin(o.dataset.open); if (o.closest('#addm')) closeMenus(); return; }
  const q = t.closest('[data-q]'); if (q) { e.preventDefault(); ask(q.dataset.q); return; }
  const v = t.closest('[data-view]'); if (v) { setView(v.dataset.view); return; }
  const md = t.closest('[data-mode]'); if (md) { C.mode = md.dataset.mode; chat(); $('#cin').focus(); return; }
  const fw = t.closest('[data-fw]'); if (fw) { S.focus = fw.dataset.fw; setView('focus'); return; }
  const evb = t.closest('[data-ev]'); if (evb) { S.ev = evb.dataset.ev; openWin('event'); return; }
  const wsb = t.closest('[data-ws]'); if (wsb) { S.ws = wsb.dataset.ws; S.ev = null; S.ev = cur()?.id; closeMenus(); save(); render(); toast('Workspace: ' + ws().name); return; }
  const wa = t.closest('[data-wa]'); if (wa) { winAct(wa.dataset.wa, wa.closest('[data-w]').dataset.w, wa); return; }
  if (!t.closest('.menu, #wsb, .shr')) closeMenus();
  const wn = t.closest('.win'); if (wn) { const w = S.wins.find(x => x.id === wn.dataset.w); if (w && w.z < top) { w.z = ++top; wn.style.zIndex = w.z; } }
});
document.addEventListener('input', e => { const d = e.target.dataset?.d; if (!d) return; const [a, b] = d.split('.'); if (b) D[a][b] = e.target.value; else D[a] = e.target.value; if (d === 'appQ') render(); });
document.addEventListener('change', e => { const t = e.target;
  if (t.dataset.actChange && onChange[t.dataset.actChange]) return onChange[t.dataset.actChange](t);
  // text is already kept on input; redrawing on blur would swallow the click that caused it
  if (t.dataset.d) { if (t.tagName === 'SELECT') { const [a, b] = t.dataset.d.split('.'); if (b) D[a][b] = t.value; else D[a] = t.value; render(); } return; }
  if (t.id === 'evsel') { S.ev = t.value; save(); render(); }
  if (t.id === 'laysel') { if (t.value === '__save') { const n = prompt('Name this layout', 'My board'); if (n) { S.saved[n] = JSON.parse(JSON.stringify(S.wins)); S.layout = n; save(); toast(`Saved “${n}”. It’s in the Layout menu.`); } render(); } else layout(t.value); }
});
document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (!f || f.id === 'cform') return; e.preventDefault(); A[f.dataset.form]?.(f); });
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#cin').focus(); }
  if (e.key === '/' && !e.target.closest('input,textarea,select')) { e.preventDefault(); $('#cin').focus(); }
  if (e.key === 'Escape' && dict) { dictStop(false); return; }
  if (e.key === 'Escape') { openTray(false); closeMenus(); $('#ans').hidden = true; }
});
function setView(v) { S.view = phone() && (v === 'space' || v === 'grid') ? 'list' : v; if (v === 'focus' && !S.focus) S.focus = S.wins[0]?.id; save(); render(); if (v === 'chat') setTimeout(() => $('#cin').focus(), 50); }
function winAct(a, id, btn) {
  const w = S.wins.find(x => x.id === id); if (!w) return;
  if (a === 'close') { S.wins = S.wins.filter(x => x.id !== id); if (S.focus === id) S.focus = S.wins[0]?.id; if (phone() && S.view === 'focus') S.view = 'list'; save(); render(); return; }
  if (a === 'focus') { if (S.view === 'focus') { setView(phone() ? 'list' : 'space'); } else { S.focus = id; setView('focus'); } return; }
  if (a === 'share') { closeMenus(); const m = document.createElement('div'); m.className = 'menu shr'; m.innerHTML = `<b>Share ${esc(KINDS[w.k].t)}</b><small class="muted">Anyone with the link sees only this window.</small><select class="inp sm" id="shrm"><option>Can view</option><option>Can comment</option><option>Can edit</option></select><button class="btn sm go" data-act="share-copy" data-k="${w.k}">${ic('globe')}Copy link</button>`; btn.closest('.win').appendChild(m); }
}
act('share-copy', el => { const mode = $('#shrm')?.value || 'Can view', url = `${location.origin}${location.pathname}#share/${el.dataset.k}`; navigator.clipboard?.writeText(url).catch(() => {}); closeMenus(); toast(`Link copied · ${mode.toLowerCase()}. Shared links are a preview in this demo.`); });
function closeMenus() { document.querySelectorAll('.menu').forEach(m => m.remove()); }
act('ws-menu', el => { closeMenus(); const m = document.createElement('div'); m.className = 'menu wsm'; m.innerHTML = `<small class="mono muted">Workspaces</small>` + WORKSPACES.map(w => `<button data-ws="${w.id}" class="${w.id === S.ws ? 'on' : ''}"><img src="${w.img}" alt=""><span><b>${esc(w.name)}</b><small>${esc(w.sub)}</small></span></button>`).join(''); el.parentElement.appendChild(m); });
act('add-menu', el => { closeMenus(); const m = document.createElement('div'); m.className = 'menu addm'; m.id = 'addm'; m.innerHTML = `<small class="mono muted">Open a window</small><div class="ag3">` + Object.entries(KINDS).map(([k, K]) => `<button data-open="${k}">${ic(K.i)}<span>${esc(K.t)}</span></button>`).join('') + '</div>'; document.body.appendChild(m); });
act('tray', () => openTray(!document.documentElement.classList.contains('tray-on')));
act('tray-x', () => openTray(false));
act('pro', () => { S.pro = !S.pro; save(); render(); toast(S.pro ? 'Pro: action classes, payloads and costs shown everywhere.' : 'Simple: the essentials.'); });
act('share-all', () => { navigator.clipboard?.writeText(location.href).catch(() => {}); toast('Board link copied · can view. Shared links are a preview in this demo.'); });
act('reset', () => { if (confirm('Reset the demo? Your changes in this browser are cleared.')) reset(); });
act('zoom-in', () => zoomBy(1.15)); act('zoom-out', () => zoomBy(1 / 1.15));
act('tour', () => startTour()); act('tour-play', () => startTour(true));
act('fit', () => fit()); act('tidy', () => { arrange(S.wins); S.cam = { x: 24, y: 24, z: S.cam.z }; save(); render(); toast('Tidied.'); });

/* ================================================================== canvas: pan, zoom, drag, resize */
function zoomBy(f, cx = space.clientWidth / 2, cy = space.clientHeight / 2) { const z = S.cam.z, nz = Math.max(.35, Math.min(1.5, z * f)); S.cam.x = cx - (cx - S.cam.x) * nz / z; S.cam.y = cy - (cy - S.cam.y) * nz / z; S.cam.z = nz; cam(); saveSoon(); }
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
  const wh = e.target.closest('.wh'), wr = e.target.closest('.wr'), wn = e.target.closest('.win');
  if (wh && !e.target.closest('button')) { const w = S.wins.find(x => x.id === wn.dataset.w); w.z = ++top; wn.style.zIndex = w.z; drag = { t: 'move', w, n: wn, sx: e.clientX, sy: e.clientY, ox: w.x, oy: w.y }; }
  else if (wr) { const w = S.wins.find(x => x.id === wn.dataset.w); drag = { t: 'size', w, n: wn, sx: e.clientX, sy: e.clientY, ow: w.w, oh: w.h }; }
  else if (!wn) { drag = { t: 'pan', sx: e.clientX, sy: e.clientY, ox: S.cam.x, oy: S.cam.y }; space.classList.add('panning'); }
  else return;
  space.setPointerCapture(e.pointerId); e.preventDefault();
});
space.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, z = S.cam.z;
  if (drag.t === 'pan') { S.cam.x = drag.ox + dx; S.cam.y = drag.oy + dy; cam(); }
  if (drag.t === 'move') { drag.w.x = drag.ox + dx / z; drag.w.y = drag.oy + dy / z; drag.n.style.left = drag.w.x + 'px'; drag.n.style.top = drag.w.y + 'px'; drag.n.classList.add('lift'); }
  if (drag.t === 'size') { drag.w.w = Math.max(320, drag.ow + dx / z); drag.w.h = Math.max(240, drag.oh + dy / z); drag.n.style.width = drag.w.w + 'px'; drag.n.style.height = drag.w.h + 'px'; } });
const end = () => { if (!drag) return; if (drag.w) { const sn = v => Math.round(v / 8) * 8; drag.w.x = sn(drag.w.x); drag.w.y = sn(drag.w.y); drag.n.style.left = drag.w.x + 'px'; drag.n.style.top = drag.w.y + 'px'; drag.n.classList.remove('lift'); } drag = null; space.classList.remove('panning'); save(); };
space.addEventListener('pointerup', end); space.addEventListener('pointercancel', end);

/* ================================================================== boot */
let pw = phone();
addEventListener('resize', () => { if (phone() !== pw) { pw = phone(); if (pw && (S.view === 'space' || S.view === 'grid')) S.view = 'list'; if (!pw && S.view === 'list') S.view = 'space'; render(); } });
if (phone() && (S.view === 'space' || S.view === 'grid')) S.view = 'list';
if (!phone() && S.view === 'list') S.view = 'space';
if (!S.wins) layout(S.layout || 'today'); else render();
if (!S.ev) S.ev = cur()?.id;
document.documentElement.classList.remove('boot');
offer();
