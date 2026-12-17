// The tour engine, shared by Studio and Studio OS. It opens with a launcher (look, voice, speed, and what to watch:
// everything, a story, or "How do I…"), then a cursor walks the real app: it clicks, types and picks exactly as you would,
// and the voice reads each step. Next/Back step by hand; Play runs on its own at the speed you pick. Esc or × ends it.
// Each app gives it its steps, its tours, its "How do I" list and how to read and set the look (setupTour).
import { say, hush as hush0, done, natural, onNatural, warm, unlock, prefetch } from './speak.js?v=18';
const hush = () => hush0(true);

export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const phone = () => innerWidth < 760;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// a target can be several selectors, "a|b": the first one showing wins
export const pick = sel => !sel ? null : typeof sel !== 'string' ? sel : sel.split('|').map(x => $$(x.trim()).find(e => vis(e))).find(Boolean) || $(sel.split('|')[0].trim());
let cfg = null;
export function setupTour(c) { cfg = c; window.__tour = { launcher, begin: k => { ui(); begin(k); }, show: n => show(n), steps, end, cfg, setSpeed: v => { sp = v; } }; }

/* ---------- preferences, kept in this browser */
const P = { get: (k, d) => { try { return localStorage.getItem('rasa-tour-' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('rasa-tour-' + k, v); } catch {} } };
const SPEEDS = [[0.75, 'Slow'], [1, 'Normal'], [1.5, 'Fast'], [2, 'Faster']];
let sp = +P.get('speed', 1); if (!SPEEDS.some(x => x[0] === sp)) sp = 1;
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
const ICON = { x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg>', on: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>' };
function ui() {
  if (box) return box;
  box = document.createElement('div'); box.id = 'gtour';
  box.innerHTML = `<div class="tring"></div><div class="tcur" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3.5 19 12l-6.2 1.6L9.6 19.5z"/></svg><i></i></div><div class="tbub" role="dialog" aria-live="polite"></div>`;
  document.body.appendChild(box);
  box.addEventListener('click', onClick);
  addEventListener('resize', place);
  onNatural(() => { const v = box.querySelector('.vst'); if (v) v.textContent = vstate(); });
  setInterval(() => { if (box.classList.contains('on') && !box.classList.contains('launch')) place(); }, 500);
  return box;
}
const vstate = () => { const n = natural(); return n.state === 'ready' ? 'Bella · ready' : n.state === 'loading' ? (n.progress > .98 ? 'Getting the voice ready…' : `Installing the voice · ${Math.round(n.progress * 100)}%`) : n.state === 'failed' ? 'The voice couldn’t load here' : 'Bella'; };
const seg = (name, list, on) => `<div class="tseg" role="group" aria-label="${name}">${list.map(([v, l]) => `<button data-tl${name}="${v}" class="${String(v) === String(on) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
function onClick(e) {
  const t = e.target.closest('button, input'); if (!t) return; unlock();
  const d = t.dataset;
  if (d.tltheme) { cfg.setTheme(d.tltheme); if (before) before.theme = d.tltheme; return launcher(); }
  if (d.tlvoice != null) { voiceOn = d.tlvoice === '1'; P.set('voice', voiceOn ? '1' : '0'); if (voiceOn) warm(); else hush(); return box.classList.contains('launch') ? launcher() : chrome(); }
  if (d.tlspeed) { sp = +d.tlspeed; P.set('speed', sp); return launcher(); }
  if (d.go) return begin(d.go);
  if (t.id === 'tauto') { P.set('auto', t.checked ? '1' : '0'); return; }
  const a = d.t; if (!a) return;
  if (a === 'x' || a === 'later') end();
  if (a === 'next') { stop(); show(i + 1); }
  if (a === 'back') { stop(); show(i - 1); }
  if (a === 'play') { if (playing) { stop(); hush(); } else play(); }
  if (a === 'menu') { stop(); launcher(); }
  if (a === 'spd') { const k = SPEEDS.findIndex(x => x[0] === sp); sp = SPEEDS[(k + 1) % SPEEDS.length][0]; P.set('speed', sp); chrome(); }
  if (a === 'vo') { voiceOn = !voiceOn; P.set('voice', voiceOn ? '1' : '0'); if (voiceOn) { warm(); speakStep(); } else hush(); chrome(); }
}
// the launcher: the look, the voice, the speed, and what to watch
export function launcher(greet) {
  const b = ui(); tok++; hush(); closeMenus(); b.classList.add('on', 'launch', 'none'); b.classList.remove('moving'); document.documentElement.classList.add('touring');
  b.querySelector('.tcur').classList.remove('on');
  const n = id => (cfg.tours[id] || cfg.how[id]).ids.filter(s => cfg.steps[s] && !(phone() && cfg.steps[s].skipPhone) && !(cfg.steps[s].only && !cfg.steps[s].only())).length + 1;
  b.querySelector('.tbub').innerHTML = `<button class="tx" data-t="x" aria-label="Close the tour">${ICON.x}</button>
  <div class="tl"><small class="tn">RASA Studio · Tour</small><b class="tt">${cfg.title || 'See everything RASA Studio does'}</b>
  <p class="td">Watch it all, follow a story, or pick what you want to do. The cursor does it in the real app, step by step, and Bella explains each one out loud.</p>
  <div class="tset"><label>Look</label>${seg('theme', [['glass', 'Glass'], ['flat', 'Flat'], ['light', 'Light']], cfg.getTheme() || 'flat')}
  <label>Voice</label><div class="tvo">${seg('voice', [['1', 'On'], ['0', 'Off']], voiceOn ? '1' : '0')}<small class="vst">${vstate()}</small></div>
  <label>Speed</label>${seg('speed', SPEEDS, sp)}</div>
  <small class="tlh">Tours</small><div class="tch">${Object.entries(cfg.tours).map(([k, x]) => `<button data-go="${k}" class="${k === 'all' ? 'big' : ''}">${x.name}<em>${n(k)}</em></button>`).join('')}</div>
  <small class="tlh">How do I…</small><div class="tch how">${Object.entries(cfg.how).map(([k, x]) => `<button data-go="${k}">${x.name}</button>`).join('')}</div>
  <div class="tfoot"><label class="tauto"><input type="checkbox" id="tauto" ${P.get('auto', '1') === '1' ? 'checked' : ''}>Open this when Studio starts</label><span class="fl"></span><button class="btn sm" data-t="later">Not now</button><button class="btn sm go pri" data-go="all">▶ Play everything</button></div></div>`;
  place();
  if (greet && voiceOn) say('Hi, I’m Bella. Pick a look and a speed, then press Play everything, and I’ll walk you through all of it.', null, { speed: 1, tour: true });
}
function begin(k) {
  cur = k; const x = pack(k); cfg.onBegin?.(x); unlock();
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
  b.querySelector('.tbub').innerHTML = `<button class="tx" data-t="x" aria-label="End the tour">${ICON.x}</button><small class="tn">${pack(cur).name}${s.ch && s.id !== 'intro' ? ' · ' + s.ch : ''} · ${i + 1} of ${L.length}</small><b class="tt"></b><p class="td"></p>
  <div class="tdots"><i style="width:${((i + 1) / L.length * 100).toFixed(1)}%"></i></div>
  <div class="tnav"><button class="tic" data-t="menu" aria-label="All tours" data-tip="All tours and How do I">${ICON.menu}</button><button class="tic" data-t="vo" aria-label="${voiceOn ? 'Mute the voice' : 'Read it out loud'}">${voiceOn ? ICON.on : ICON.off}</button><button class="tic spd" data-t="spd" aria-label="Speed">${sp}×</button><span class="fl"></span>
  <button class="btn sm" data-t="back" ${i === 0 ? 'disabled' : ''}>Back</button><button class="btn sm playt" data-t="play">${playing ? '❚❚ Pause' : '▶ Play'}</button><button class="btn sm go pri" data-t="next">${i === L.length - 1 ? 'Done' : 'Next'}</button></div>`;
  b.querySelector('.tt').textContent = s.t;
  b.querySelector('.td').textContent = text(s);
  if (voiceOn && natural().state !== 'ready') b.querySelector('.tdots').insertAdjacentHTML('afterend', `<small class="vst">${vstate()}</small>`);
}
const text = s => pack(cur).say?.[s.id] || (phone() && s.ph ? s.ph : s.d);
const vsp = () => Math.min(1.25, Math.max(.9, .85 + sp * .2)), line = s => `${s.t}. ${text(s)}`;
// Bella reads the step, and gets the next one ready while she talks, so there's no pause between steps
const speakStep = () => { const L = steps(), s = L[i]; if (!s || !voiceOn) return; say(line(s), null, { speed: vsp(), max: 900, tour: true }); if (L[i + 1]) prefetch(line(L[i + 1]), { speed: vsp(), max: 900 }); };
async function show(n) {
  const L = steps(); if (n < 0) n = 0; if (n >= L.length) return end();
  const my = ++tok; i = n; const s = L[i], b = ui(); hush();
  b.classList.add('on', 'moving'); b.classList.remove('launch'); document.documentElement.classList.add('touring');
  const t0 = Date.now();
  try { if (s.set) await s.set(); } catch (e) { if (e !== STOP) console.warn('tour', s.id, e); }
  if (my !== tok) return;
  chrome(); place(); b.classList.remove('moving'); speakStep();
  try { if (s.go) await s.go(); else await glide(phone() && s.phSel ? s.phSel : s.sel); } catch (e) { if (e !== STOP) console.warn('tour', s.id, e); }
  if (my !== tok) return; place();
  if (!playing) return;
  const words = (s.t + ' ' + text(s)).split(/\s+/).length, read = Math.min(15000, Math.max(3800, 1600 + words * 250)) / sp;
  const spoken = !voiceOn ? null : natural().state === 'ready' ? done() : Promise.race([done(), new Promise(r => setTimeout(r, 25000))]);
  await Promise.all([new Promise(r => setTimeout(r, Math.max(400, read - (Date.now() - t0)))), spoken]);
  if (my === tok && playing) setTimeout(() => { if (my === tok && playing) show(i + 1); }, 450 / sp);
}
function play() { playing = true; const L = steps(); show(i >= L.length - 1 ? 0 : i + 1); }
function stop() { playing = false; const p = box?.querySelector('[data-t=play]'); if (p) p.innerHTML = '▶ Play'; }
function place() {
  if (!box || !box.classList.contains('on')) return;
  const ring = box.querySelector('.tring'), bub = box.querySelector('.tbub'), bw = bub.offsetWidth, bh = bub.offsetHeight;
  if (box.classList.contains('launch')) { box.classList.add('none'); bub.style.left = Math.max(10, (innerWidth - bw) / 2) + 'px'; bub.style.top = Math.max(10, (innerHeight - bh) / 2) + 'px'; return; }
  const s = steps()[i]; if (!s) return;
  const el = pick(phone() && s.phSel ? s.phSel : s.sel), r = el && vis(el), ok = !!r && !el.hidden;
  box.classList.toggle('none', !ok);
  if (ok) { const p = 6, x = Math.max(4, r.left - p), y = Math.max(4, r.top - p), w = Math.min(innerWidth - 8 - x, r.width + p * 2), h = Math.min(innerHeight - 8 - y, r.height + p * 2); Object.assign(ring.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }
  let bx, by;
  if (phone()) { bx = 10; by = ok && r.top > innerHeight / 2 ? 70 : innerHeight - bh - 150; }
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
function end() {
  tok++; stop(); hush(); restore(); closeMenus();
  box?.classList.remove('on', 'launch'); box?.querySelector('.tcur')?.classList.remove('on'); document.documentElement.classList.remove('touring');
  try { sessionStorage.setItem(cfg.key + '-tour-seen', '1'); } catch {}
}
// Tour at the top: the launcher. A story or a "How do I" can also start straight away.
export function startTour(k) { if (k) { ui(); begin(k); } else launcher(true); }
export const touring = () => !!box?.classList.contains('on');
addEventListener('keydown', e => {
  if (!box?.classList.contains('on')) return; const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
  if (e.key === 'Escape') { e.stopPropagation(); end(); }
  if (box.classList.contains('launch') || typing) return;
  if (e.key === 'ArrowRight') { stop(); show(i + 1); } if (e.key === 'ArrowLeft') { stop(); show(i - 1); } if (e.key === ' ') { e.preventDefault(); playing ? stop() : play(); }
}, true);
// every new visit opens the launcher (unless switched off there, or ?tour=0)
export function offerTour(delay = 600) {
  if (/[?&]tour=0/.test(location.search) || P.get('auto', '1') === '0') return;
  try { if (sessionStorage.getItem(cfg.key + '-tour-seen')) return; sessionStorage.setItem(cfg.key + '-tour-seen', '1'); } catch {}
  setTimeout(launcher, delay);
}
