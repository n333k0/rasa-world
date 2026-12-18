// The tour engine, shared by Studio and Studio OS. It opens with a launcher (look, voice, speed, and what to watch:
// everything, a story, or "How do I…"), then a cursor walks the real app: it clicks, types and picks exactly as you would,
// and the voice reads each step. Next/Back step by hand; Play runs on its own at the speed you pick. Esc or × ends it.
// Each app gives it its steps, its tours, its "How do I" list and how to read and set the look (setupTour).
import { say, hush as hush0, done, natural, onNatural, warm, unlock } from './speak.js?v=26';
import { playLine, stopClip, unlockClip, warmLine, pauseClip, resumeClip, clipPos } from './clips.js?v=26';
import { closeViewer } from './adapt.js?v=26';
const hush = () => { hush0(true); stopClip(); };
const PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.4z"/></svg>';

export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const phone = () => innerWidth < 760;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// a target can be several selectors, "a|b": the first one showing wins
// (among several matches, one that starts in plain view wins over one tucked under the top bar)
const inView = e => { const r = vis(e); return r && r.top >= (phone() ? 60 : 0) && r.top < innerHeight * .8; };
export const pick = sel => !sel ? null : typeof sel !== 'string' ? sel : sel.split('|').map(x => { const all = $$(x.trim()).filter(e => vis(e)); return all.find(inView) || all[0]; }).find(Boolean) || $(sel.split('|')[0].trim());
let cfg = null;
export function setupTour(c) { cfg = c; window.__tour = { launcher, begin: k => { ui(); begin(k); }, show: n => show(n), steps, end, cfg, setSpeed: v => { sp = v; }, match: tourAsk }; }
// “start the tour”, “start the complete tour”, “show me the launch week tour”, “tours”: the chat can start any tour.
// Returns { k, name } (k null opens the launcher to choose), or null when the words aren't about the tour.
const norm = x => ' ' + String(x).toLowerCase().replace(/[“”"’'.,!?;:()…]/g, ' ').replace(/\s+/g, ' ') + ' ';
export function tourAsk(text) {
  const t = norm(text);
  const about = /\b(tour|tours|walk ?through|show me around|guided)\b/.test(t);
  if (!about) return null;
  // “tour” can be part of an event name: only a request to start, take or see one counts
  const bare = /^ (the |a )?(complete |full |whole |entire |guided )?(tour|tours|walk ?through)( please)? $/.test(t);
  const verb = /\b(start|begin|restart|take|give|run|play|open|launch|show|watch|see|do|resume|walk me|want|need|pick|choose|let'?s|lets)\b[^]*\b(tour|tours|walk ?through|around)\b/.test(t);
  const list = /\b(which|what|other|more) tours\b|\btour options\b|\blist (the |all )?tours\b/.test(t);
  if (list) return { k: null, name: 'the tours' };
  const wants = bare || (verb && !/\b(how (are|is|did|many|much)|sales|tickets|sold|selling|budget|dates?|when)\b/.test(t));
  if (!wants) return null;
  if (/\b(which|what|list|pick|choose|options|other|all the) tours?\b|\btours\b(?! of)/.test(t) && !/\b(complete|full|whole|entire|everything)\b/.test(t)) return { k: null, name: 'the tours' };
  const all = [...Object.entries(cfg.tours || {}), ...Object.entries(cfg.how || {})];
  const hit = all.filter(([k]) => k !== 'all').map(([k, x]) => [k, x.name]).sort((a, b) => b[1].length - a[1].length).find(([, n]) => t.includes(norm(n).trim()));
  if (hit && !/\b(complete|full|whole|entire)\b/.test(t)) return { k: hit[0], name: hit[1] };
  return { k: 'all', name: 'complete' };
}

/* ---------- preferences, kept in this browser */
const P = { get: (k, d) => { try { return localStorage.getItem('rasa-tour-' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('rasa-tour-' + k, v); } catch {} } };
const SPEEDS = [[0.75, '0.75×'], [1, '1×'], [1.25, '1.25×'], [1.5, '1.5×'], [2, '2×']];
// 1.25× is the default (the presentation pace); a speed picked since this default keeps
let sp = +P.get('pace', 1.25); if (!SPEEDS.some(x => x[0] === sp)) sp = 1.25;
let voiceOn = P.get('voice', '1') === '1';
// the Tour button pulses until a tour has been played once in this browser
if (P.get('played', '0') !== '1') document.documentElement.classList.add('tour-new');

/* ---------- timing: every wait follows the speed, and stops the moment you move on */
export const STOP = Symbol('stop'); let tok = 0;
export const W = ms => { const t = tok; return new Promise((ok, no) => setTimeout(() => (t === tok ? ok() : no(STOP)), reduce ? Math.min(ms, 60) : ms / sp)); };

/* ---------- the cursor: glides to things, taps them, types and picks */
export const vis = el => { const r = el?.getBoundingClientRect(); return r && r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && getComputedStyle(el).visibility !== 'hidden' ? r : null; };
export async function glide(sel) {
  const c = box?.querySelector('.tcur'), el = typeof sel === 'string' ? pick(sel) : sel; if (!c) return null;
  if (el && !vis(el)) { el.scrollIntoView({ block: 'center', inline: 'center' }); await W(160); }
  const r = el && vis(el); if (!r) { c.classList.remove('on'); return null; }
  c.style.transitionDuration = (reduce ? 0 : .6 / sp) + 's';
  c.classList.add('on'); c.style.left = Math.round(r.left + Math.min(r.width / 2, 70)) + 'px'; c.style.top = Math.round(r.top + Math.min(r.height / 2, 22)) + 'px';
  await W(650); return el;
}
export async function tap(sel, after = 450) {
  const el = await glide(sel); if (!el) return false;
  const c = box.querySelector('.tcur'); c.classList.remove('tap'); void c.offsetWidth; c.classList.add('tap'); await W(200);
  if (el.click) el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await W(after); return true;
}
export async function type(sel, text) {
  const el = await glide(sel); if (!el) return false;
  el.focus({ preventScroll: true }); el.value = '';
  for (const ch of text) { el.value += ch; el.dispatchEvent(new Event('input', { bubbles: true })); await W(26); }
  await W(250); return true;
}
export async function choose(sel, value) {
  const el = await glide(sel); if (!el) return false;
  const c = box.querySelector('.tcur'); c.classList.remove('tap'); void c.offsetWidth; c.classList.add('tap'); await W(250);
  el.value = String(value); el.dispatchEvent(new Event('change', { bubbles: true })); await W(500); return true;
}
/* ================================================================== the engine */
let cur = null, i = 0, playing = false, box = null, before = null;
// the bubble: where you dragged it (kept from step to step, unless it would cover what's shown), and whether its words show
let manual = null, dragging = false, dragged = false, descOpen = null;
const descShown = () => descOpen ?? !voiceOn;
const pack = k => cfg.tours[k] || cfg.how[k];
// the list is fixed when a tour starts, so a step that changes the app (a client preview, a theme) never reshuffles it
let frozen = null;
function steps() {
  if (frozen && frozen.k === cur) return frozen.list;
  const x = pack(cur); if (!x) return [];
  const list = x.ids.map(id => ({ id, ...cfg.steps[id] })).filter(s => s.t && !(phone() && s.skipPhone) && !(s.only && !s.only()));
  return [{ id: 'intro', t: x.name, d: x.intro, sel: null, ch: cfg.how[cur] ? 'How do I' : 'Tour' }, ...list];
}
const closeMenus = () => cfg.closeMenus?.();
const ICON = { chev: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg>', on: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>' };
function ui() {
  if (box) return box;
  box = document.createElement('div'); box.id = 'gtour';
  box.innerHTML = `<div class="tring"></div><div class="tcur" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3.5 19 12l-6.2 1.6L9.6 19.5z"/></svg><i></i></div><div class="tbub" role="dialog" aria-live="polite"></div>`;
  document.body.appendChild(box);
  box.addEventListener('click', onClick);
  const bub = box.querySelector('.tbub');
  bub.addEventListener('pointerdown', e => {
    if (box.classList.contains('launch') || e.button > 0 || e.target.closest('button, input, label, a')) return;
    const r = bub.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; let on = false;
    const mv = ev => {
      if (!on && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!on) { on = dragging = true; bub.classList.add('drag'); try { bub.setPointerCapture(e.pointerId); } catch {} }
      manual = { x: r.left + ev.clientX - x0, y: r.top + ev.clientY - y0 }; put(manual.x, manual.y); ev.preventDefault();
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (on) { dragged = true; setTimeout(() => { dragged = false; }, 300); } dragging = false; bub.classList.remove('drag'); };
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  addEventListener('resize', place);
  onNatural(() => { const v = box.querySelector('.vst'); if (v) v.textContent = vstate(); });
  setInterval(() => { if (box.classList.contains('on') && !box.classList.contains('launch')) place(); }, 500);
  return box;
}
const vstate = () => 'Bella, your guide';
const seg = (name, list, on) => `<div class="tseg" role="group" aria-label="${name}">${list.map(([v, l]) => `<button data-tl${name}="${v}" class="${String(v) === String(on) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
function onClick(e) {
  if (dragged) { dragged = false; return; }
  const t = e.target.closest('button, input, [data-t]'); if (!t) return; unlock();
  const d = t.dataset;
  if (d.tltheme) { cfg.setTheme(d.tltheme); if (before) before.theme = d.tltheme; return launcher(); }
  if (d.tlvoice != null) { voiceOn = d.tlvoice === '1'; descOpen = null; P.set('voice', voiceOn ? '1' : '0'); if (voiceOn) warm(); else hush(); return box.classList.contains('launch') ? launcher() : chrome(); }
  if (d.tlspeed) { sp = +d.tlspeed; P.set('pace', sp); return launcher(); }
  if (d.go) return begin(d.go);
  if (t.id === 'tauto') { P.set('auto', t.checked ? '1' : '0'); return; }
  const a = d.t; if (!a) return;
  if (a === 'x' || a === 'later') { end(); hint(); }
  if (a === 'desc') { descOpen = !descShown(); box.querySelector('.td')?.classList.toggle('shut', !descOpen); t.setAttribute('aria-expanded', descOpen); return place(); }
  if (a === 'next') { stop(); show(i + 1); }
  if (a === 'seek') { const L = steps(), r = t.getBoundingClientRect(), n = Math.max(0, Math.min(L.length - 1, Math.floor((e.clientX - r.left) / r.width * L.length))); if (n !== i) show(n); }
  if (a === 'back') { stop(); show(i - 1); }
  if (a === 'play') { if (playing) { stop(); if (!pauseClip()) hush0(true); } else play(); }
  if (a === 'menu') { stop(); launcher(); }
  if (a === 'spd') { const k = SPEEDS.findIndex(x => x[0] === sp); sp = SPEEDS[(k + 1) % SPEEDS.length][0]; P.set('pace', sp); chrome(); }
  if (a === 'vo') { voiceOn = !voiceOn; descOpen = null; P.set('voice', voiceOn ? '1' : '0'); if (voiceOn) { warm(); speakStep(); } else hush(); chrome(); }
}
const GREET = 'Hi, I’m Bella. Pick a look and a speed, then press Play everything, and I’ll walk you through all of it.';
// the launcher: the look, the voice, the speed, and what to watch
export function launcher(greet) {
  const b = ui(); tok++; hush(); closeMenus(); manual = null; b.classList.add('on', 'launch', 'none'); b.classList.remove('moving'); document.documentElement.classList.add('touring');
  b.querySelector('.tcur').classList.remove('on');
  const n = id => (cfg.tours[id] || cfg.how[id]).ids.filter(s => cfg.steps[s] && !(phone() && cfg.steps[s].skipPhone) && !(cfg.steps[s].only && !cfg.steps[s].only())).length + 1;
  b.querySelector('.tbub').innerHTML = `<button class="tx" data-t="x" aria-label="Close the tour">${ICON.x}</button>
  <div class="tl"><small class="tn">RASA Studio · Tour</small><b class="tt">${cfg.title || 'See everything RASA Studio does'}</b>
  <p class="td">Watch it all, follow a story, or pick what you want to do. The cursor does it in the real app, step by step, and Bella explains each one out loud.</p>
  <div class="ttop"><button class="btn go pri tplay" data-go="all">${PLAY}Play everything</button><button class="btn" data-t="later">Not now</button></div>
  <label class="tauto"><input type="checkbox" id="tauto" ${P.get('auto', '1') === '1' ? 'checked' : ''}>Open this when Studio starts</label>
  <div class="tset"><label>Look</label>${seg('theme', [['glass', 'Glass'], ['flat', 'Flat'], ['light', 'Light']], cfg.getTheme() || 'flat')}
  <label>Voice</label><div class="tvo">${seg('voice', [['1', 'On'], ['0', 'Off']], voiceOn ? '1' : '0')}<small class="vst">${vstate()}</small></div>
  <label>Speed</label>${seg('speed', SPEEDS, sp)}</div>
  <small class="tlh">Tours</small><div class="tch">${Object.entries(cfg.tours).map(([k, x]) => `<button data-go="${k}" class="${k === 'all' ? 'big' : ''}">${x.name}<em>${n(k)}</em></button>`).join('')}</div>
  <small class="tlh">How do I…</small><div class="tch how">${Object.entries(cfg.how).map(([k, x]) => `<button data-go="${k}">${x.name}</button>`).join('')}</div></div>`;
  place(); b.querySelector('.tbub').scrollTop = 0;
  if (greet && voiceOn) playLine(GREET).then(r => { if (r === 'missing') say(GREET, null, { speed: 1, tour: true }); });
}
function begin(k) {
  cur = k; const x = pack(k); cfg.onBegin?.(x); unlock(); unlockClip();
  P.set('played', '1'); document.documentElement.classList.remove('tour-new');
  if (!before) before = cfg.snapshot();
  if (voiceOn) warm();
  frozen = null; frozen = { k, list: steps() };
  playing = true; box.classList.remove('launch'); show(0);
}
export function restore() { if (!before) return; const b = before; before = null; cfg.restore(b); }
// the bubble's own words and buttons
function chrome() {
  const L = steps(), s = L[i], b = box; if (!s) return;
  b.querySelector('.tbub').innerHTML = `<button class="tx" data-t="x" aria-label="End the tour">${ICON.x}</button><i class="tgrip" aria-hidden="true"></i><small class="tn">${pack(cur).name}${s.ch && s.id !== 'intro' ? ' · ' + s.ch : ''} · ${i + 1} of ${L.length}</small><div class="thead" data-t="desc" role="button" tabindex="0" aria-expanded="${descShown()}" aria-label="Show or hide what it says"><b class="tt"></b><span class="tmore">${ICON.chev}</span></div><p class="td ${descShown() ? '' : 'shut'}"></p>
  <div class="tbars"><button class="tdots" data-t="seek" aria-label="Jump to a step" data-tip="The whole tour: click to jump to a step"><i style="width:${((i + 1) / L.length * 100).toFixed(1)}%"></i></button><span class="tstep" data-tip="This step: when it fills, it's time for Next"><i></i></span><small class="ttime"></small></div>
  <div class="tnav"><button class="tic" data-t="menu" aria-label="All tours" data-tip="All tours and How do I">${ICON.menu}</button><button class="tic" data-t="vo" aria-label="${voiceOn ? 'Mute the voice' : 'Read it out loud'}">${voiceOn ? ICON.on : ICON.off}</button><button class="tic spd" data-t="spd" aria-label="Speed">${sp}×</button><span class="fl"></span>
  <button class="btn sm" data-t="back" ${i === 0 ? 'disabled' : ''}>Back</button><button class="btn sm playt" data-t="play">${playing ? PAUSE + 'Pause' : PLAY + 'Play'}</button><button class="btn sm go pri" data-t="next">${i === L.length - 1 ? 'Done' : 'Next'}</button></div>`;
  b.querySelector('.tt').textContent = s.t;
  b.querySelector('.td').textContent = text(s);
}
const text = s => pack(cur).say?.[s.id] || (phone() && s.ph ? s.ph : s.d);
const vsp = () => Math.min(1.25, Math.max(.9, .85 + sp * .2)), line = s => `${s.t}. ${text(s)}`;
const RATE = () => ({ 0.75: .9, 1: 1, 1.25: 1.1, 1.5: 1.18, 2: 1.3 })[sp] || 1;
// Bella reads the step from her recording (or live, for a line with none yet), and the next line loads while she talks.
// It resolves when she's finished: 'ok', or why not.
function speakStep() {
  const L = steps(), s = L[i]; if (!s || !voiceOn) return Promise.resolve('off');
  const ln = line(s); if (L[i + 1]) warmLine(line(L[i + 1]));
  return playLine(ln, RATE(), cur + ':' + i).then(r => {
    if (r === 'blocked') { const v = box?.querySelector('.tbars'); if (v && !box.querySelector('.vst')) v.insertAdjacentHTML('afterend', '<small class="vst">Tap anywhere to hear Bella</small>'); }
    if (r !== 'missing') return r;
    say(ln, null, { speed: vsp(), max: 900, tour: true });
    return (natural().state === 'ready' ? done() : Promise.race([done(), new Promise(z => setTimeout(z, 25000))])).then(() => 'ok');
  });
}
async function show(n) {
  const L = steps(); if (n < 0) n = 0; if (n >= L.length) { end(); return hint(); }
  const my = ++tok; i = n; const s = L[i], b = ui(); hush(); if (!s.keepView) closeViewer();
  // a menu the last step opened closes as the next one begins
  if (cfg.pops && $$(cfg.pops).some(m => vis(m) && !box?.contains(m))) closeMenus();
  b.classList.add('on', 'moving'); b.classList.remove('launch'); document.documentElement.classList.add('touring');
  const t0 = Date.now(); clk = { my, t0, len: 0, done: false, timer: false };
  try { if (s.set) await s.set(); } catch (e) { if (e !== STOP) console.warn('tour', s.id, e); }
  if (my !== tok) return;
  chrome(); place(); b.classList.remove('moving'); const vo = speakStep();
  const words = (s.t + ' ' + text(s)).split(/\s+/).length, read = Math.min(15000, Math.max(3800, 1600 + words * 250)) / sp;
  clk.len = read; vo.then(r => { if (clk.my !== my) return; if (r === 'ok' || !playing) clk.done = true; else clk.timer = true; });
  try { if (s.go) await s.go(); else await glide(phone() && s.phSel ? s.phSel : s.sel); } catch (e) { if (e !== STOP) console.warn('tour', s.id, e); }
  if (my !== tok) return; place();
  try { await clear(); } catch (e) { if (e !== STOP) console.warn('tour', s.id, e); }
  if (my !== tok) return;
  if (!playing) return;
  // a step lasts as long as Bella takes to explain it (or the cursor's actions, if longer); with the voice off, a reading time
  waitTok = my; const r = await vo; if (my !== tok) return;
  if (r !== 'ok') await new Promise(z => setTimeout(z, Math.max(400, read - (Date.now() - t0))));
  if (clk.my === my) clk.done = true; next(my);
}
let waitTok = -1, clk = { my: -1 };
// the step's own bar: how much of Bella's explanation is left (or of the reading time with the voice off).
// When it's full and the tour isn't playing by itself, Next lights up.
function tick() {
  if (!box?.classList.contains('on') || box.classList.contains('launch')) return;
  const bar = box.querySelector('.tstep i'), tm = box.querySelector('.ttime'), nx = box.querySelector('[data-t=next]'); if (!bar) return;
  let f = 0, left = 0; const c = clipPos();
  if (clk.done) f = 1;
  else if (c && c.d > 0 && c.key === cur + ':' + i) { f = c.t / c.d; left = (c.d - c.t) / (c.rate || 1); }
  else if (clk.timer || (!voiceOn && playing)) { const el = Date.now() - clk.t0; f = Math.min(1, el / clk.len); left = (clk.len - el) / 1000; }
  bar.style.width = (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%';
  tm.textContent = f >= 1 ? '' : left > 0 ? Math.ceil(left) + 's' : '';
  nx?.classList.toggle('ready', f >= 1 && !playing);
}
setInterval(tick, 150);
const next = my => { if (my === tok && playing) setTimeout(() => { if (my === tok && playing) show(i + 1); }, 350 / sp); };
// Play carries on: a line that was paused halfway picks up where it stopped, then the tour moves on
function play() {
  playing = true;
  const my = tok;
  if (resumeClip(cur + ':' + i, waitTok === my ? null : () => next(my))) { const p = box?.querySelector('[data-t=play]'); if (p) p.innerHTML = PAUSE + 'Pause'; return; }
  const L = steps(); show(i >= L.length - 1 ? 0 : i + 1);
}
function stop() { playing = false; const p = box?.querySelector('[data-t=play]'); if (p) p.innerHTML = PLAY + 'Play'; }
const put = (x, y) => { const b = box.querySelector('.tbub'); b.style.left = Math.max(6, Math.min(innerWidth - b.offsetWidth - 6, x)) + 'px'; b.style.top = Math.max(6, Math.min(innerHeight - b.offsetHeight - 6, y)) + 'px'; };
const cover = (a, b) => Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) * Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
// on a phone, what the step shows scrolls up under the top bar, so the bubble at the bottom never sits on it
async function clear() {
  if (!phone() || !box) return; const s = steps()[i]; if (!s) return;
  const el = pick(s.phSel || s.sel), r = el && vis(el); if (!r || (cfg.pops && $$(cfg.pops).some(m => vis(m) && !box.contains(m)))) return;
  for (let n = el; n && n !== document.body; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') return; }
  const bh = box.querySelector('.tbub').offsetHeight, free = innerHeight - bh - 22;
  if ((r.top >= 64 && r.bottom <= free) || r.height > free - 76) return;
  el.style.scrollMarginTop = '78px'; el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  await W(500); el.style.scrollMarginTop = ''; place();
}
function place() {
  if (!box || !box.classList.contains('on') || dragging) return;
  const ring = box.querySelector('.tring'), bub = box.querySelector('.tbub'), bw = bub.offsetWidth, bh = bub.offsetHeight;
  if (box.classList.contains('launch')) { box.classList.add('none'); bub.style.left = Math.max(10, (innerWidth - bw) / 2) + 'px'; bub.style.top = Math.max(10, (innerHeight - bh) / 2) + 'px'; return; }
  const s = steps()[i]; if (!s) return;
  const el = pick(phone() && s.phSel ? s.phSel : s.sel); let r = el && vis(el); const ok = !!r && !el.hidden;
  // a menu or panel that's open grows the ring, so it frames what just opened as well as what opened it
  if (ok && cfg.pops) for (const m of $$(cfg.pops)) { const q = vis(m); if (!q || box.contains(m)) continue;
    const L = Math.min(r.left, q.left), T = Math.min(r.top, q.top), Rt = Math.max(r.right, q.right), B = Math.max(r.bottom, q.bottom); r = { left: L, top: T, right: Rt, bottom: B, width: Rt - L, height: B - T }; }
  box.classList.toggle('none', !ok);
  if (ok) { const p = 6, x = Math.max(4, r.left - p), y = Math.max(4, r.top - p), w = Math.min(innerWidth - 8 - x, r.width + p * 2), h = Math.min(innerHeight - 8 - y, r.height + p * 2); Object.assign(ring.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }
  let bx, by;
  const ringR = ok ? { left: r.left - 6, right: r.right + 6, top: r.top - 6, bottom: r.bottom + 6 } : null;
  if (manual) { const m = { left: manual.x, top: manual.y, right: manual.x + bw, bottom: manual.y + bh }; if (!ringR || cover(m, ringR) < 400) return put(manual.x, manual.y); }
  if (phone()) {
    // low by default, over the tab bar; at the top when what's shown is down there
    bx = 10; const lo = innerHeight - bh - 10, hi = 10;
    if (!ringR) by = lo;
    else { const at = y => ({ left: 10, right: innerWidth - 10, top: y, bottom: y + bh }); by = cover(at(lo), ringR) <= cover(at(hi), ringR) ? lo : hi; }
  }
  else if (!ok) { bx = (innerWidth - bw) / 2; by = (innerHeight - bh) / 2; }
  else {
    const room = { right: innerWidth - r.right, left: r.left, below: innerHeight - r.bottom, above: r.top };
    if (r.width > innerWidth * .45 && r.height > innerHeight * .45) { bx = (innerWidth - bw) / 2; by = innerHeight - bh - 104; }
    else if (room.below > bh + 24) { bx = r.left + r.width / 2 - bw / 2; by = r.bottom + 14; }
    else if (room.right > bw + 24) { bx = r.right + 14; by = r.top; }
    else if (room.left > bw + 24) { bx = r.left - bw - 14; by = r.top; }
    else { bx = r.left + r.width / 2 - bw / 2; by = r.top - bh - 14; }
  }
  bub.style.left = Math.max(10, Math.min(innerWidth - bw - 10, bx)) + 'px'; bub.style.top = Math.max(10, Math.min(innerHeight - bh - 10, by)) + 'px';
}
// after a tour is closed, a short note says where to find it again, and the Tour button glows for a moment
function hint() {
  if (!cfg.find) return; let t = $('#ttoast'); if (!t) { t = document.createElement('div'); t.id = 'ttoast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = phone() && cfg.findPh ? cfg.findPh : cfg.find; t.classList.add('on'); document.documentElement.classList.add('tour-hint');
  clearTimeout(hint.t); hint.t = setTimeout(() => { t.classList.remove('on'); document.documentElement.classList.remove('tour-hint'); }, 4200);
}
function end() {
  tok++; stop(); hush(); closeViewer(); restore(); closeMenus(); manual = null;
  box?.classList.remove('on', 'launch'); box?.querySelector('.tcur')?.classList.remove('on'); document.documentElement.classList.remove('touring');
  try { sessionStorage.setItem(cfg.key + '-tour-seen', '1'); } catch {}
}
// Tour at the top: the launcher. A story or a "How do I" can also start straight away.
export function startTour(k) { if (k) { ui(); begin(k); } else launcher(true); }
export const touring = () => !!box?.classList.contains('on');
addEventListener('keydown', e => {
  if (!box?.classList.contains('on')) return; const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
  if (e.key === 'Escape') { e.stopPropagation(); end(); hint(); }
  if (box.classList.contains('launch') || typing) return;
  if (e.key === 'ArrowRight') { stop(); show(i + 1); } if (e.key === 'ArrowLeft') { stop(); show(i - 1); } if (e.key === ' ') { e.preventDefault(); playing ? stop() : play(); }
}, true);
// every new visit opens the launcher (unless switched off there, or ?tour=0)
export function offerTour(delay = 600, since = Date.now()) {
  if (/[?&]tour=0/.test(location.search) || P.get('auto', '1') === '0') return;
  try { if (sessionStorage.getItem(cfg.key + '-tour-seen')) return; sessionStorage.setItem(cfg.key + '-tour-seen', '1'); } catch {}
  // it never jumps in front of someone who has started doing something (typing, tapping) since it was offered
  const t0 = since; setTimeout(() => { if (touchedAt > t0 || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || document.querySelector('#docx')) return; launcher(); }, delay);
}
let touchedAt = 0; ['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { touchedAt = Date.now(); }, { capture: true, passive: true }));
