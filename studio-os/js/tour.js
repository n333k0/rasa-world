// The tour: Play or Next walks through every view and the main windows, doing a little of each
// (a plan, a brief, a delivery, a Brain answer) so the demo shows itself. Esc or × ends it.
import { S, save, A, render } from './core.js?v=4';
import { D, brainAnswer } from './kinds.js?v=4';
import { ask, C } from './conductor.js?v=4';

const $ = s => document.querySelector(s);
const os = () => window.__os;
const wait = ms => new Promise(r => setTimeout(r, ms));
const phone = () => innerWidth < 760;
const focusOn = async k => { os().openWin(k, true); const w = S.wins.find(x => x.k === k); S.focus = w.id; os().setView('focus'); await wait(150); };
const typeInto = async (t) => { const el = $('#cin'); el.value = ''; for (const ch of t) { el.value += ch; await wait(14); } };

const STEPS = [
  { t: 'Welcome to RASA Studio', d: 'Everything marketing for your events, in windows you arrange. Press Next to go step by step, or Play to watch it run on its own.', pre: async () => { os().tray(false); os().setView('space'); os().layout('today'); } },
  { sel: '#wsb', t: 'Workspaces', d: 'RASA World, or one client at a time. Each workspace sees only its own events.' },
  { sel: '.evp', t: 'The event', d: 'Every window follows the event picked here.' },
  { sel: '#views', phSel: '#tabs', t: 'Four views', d: 'The same windows, four ways to see them: Space, Grid, Focus and Chat.', ph: 'Chat and your windows, a tap apart in the tabs at the bottom. On a computer there are four views: Space, Grid, Focus and Chat.' },
  { sel: '#space', click: '#views [data-view=space]', t: 'Space', d: 'Windows on a canvas. Drag a window by its title, resize it from the corner, scroll to move around, ⌘ + scroll to zoom.', pre: async () => os().setView('space'), ph: 'On a phone the windows are a list; tap one to open it.' },
  { sel: '#zoom', t: 'Zoom, Fit and Tidy', d: 'Fit brings every window into view. Tidy lines them up again.', skipPhone: true },
  { sel: '#plane', click: '#views [data-view=grid]', t: 'Grid', d: 'Every window in tidy columns: the quickest way to scan everything at once.', pre: async () => os().setView('grid'), skipPhone: true },
  { sel: '#strip', click: '#views [data-view=focus]', t: 'Focus', d: 'One window, big. The tabs at the top switch between your open windows.', pre: async () => os().setView('focus') },
  { sel: '#chatv', click: '#views [data-view=chat]', phClick: '#tabs [data-view=chat]', t: 'Chat', d: 'The whole conversation with the Conductor, with your open windows on the side.', pre: async () => os().setView('chat') },
  { sel: '#laysel', click: '#laysel', t: 'Layouts for each phase', d: 'Today, Plan, Produce, Marketing, Show day and Wrap: each opens the windows that phase needs. Arrange your own and save it here.', pre: async () => { os().setView('space'); os().layout('marketing'); }, skipPhone: true },
  { sel: '#cond', click: '#cin', t: 'The Conductor', d: 'Ask a question, build a board, or tell the crew what to do. Type it, or say it.', pre: async () => { C.mode = 'do'; render(); await typeInto('Make a teaser video for the launch'); } },
  { sel: '#ans', click: '#cform .send', phSel: '#log', phPre: async () => { $('#cin').value = ''; ask('Make a teaser video for the launch'); os().setView('chat'); await wait(250); }, t: 'A plan before anything runs', d: 'Each step is labelled: read and write run right away; send and spend always wait for you. Video is never generated here: it’s briefed to RASA’s creative team.', pre: async () => { $('#cin').value = ''; ask('Make a teaser video for the launch'); await wait(250); } },
  { sel: '#cform', t: 'Talk to it', d: 'The wave button starts a voice conversation: talk it through hands-free, like a call, and say “run it” to run a plan. The mic dictates, and + adds files to the Brain.', ph: 'The wave button starts a voice conversation: talk it through hands-free, like a call. + adds files to the Brain.', point: '[data-act=c-talk]' },
  { sel: '.win[data-k=creative]', click: '#ans [data-act=plan-run]', t: 'Creative desk', d: 'The plan ran: the brief is with RASA’s team. In the demo, “Play RASA’s delivery” brings the draft back right away.', pre: async () => { const b = $('#ans [data-act=plan-run]'); if (b) A['plan-run'](b); $('#ans').hidden = true; await focusOn('creative'); } },
  { sel: '.win[data-k=deliveries]', click: '.win[data-k=creative] [data-act=b-deliver]', t: 'Deliveries', d: 'Drafts from RASA land here. Approve in one tap, or send a line back for the next version.', pre: async () => { const b = S.briefs.find(x => x.ev === S.ev && x.state !== 'delivered'); if (b) A['b-deliver']({ dataset: { id: b.id } }); await focusOn('deliveries'); } },
  { sel: '#tray', click: '#rail [data-act=tray]', phClick: '#tabs [data-act=tray]', t: 'Needs you', d: 'Anything that posts, sends or spends waits here, with exactly what will happen and what it costs. Approve runs it once and leaves a receipt.', pre: async () => { os().tray(true); } },
  { sel: '.win[data-k=apps]', click: '#rail [data-open=apps]', phClick: '#tabs [data-open=apps]', t: 'Apps', d: 'Instagram, TikTok, YouTube, the ad platforms, Tabulah, Stripe, RASA’s creative tools, Slack and more. Each asks only for the permissions shown.', pre: async () => { os().tray(false); await focusOn('apps'); } },
  { sel: '.win[data-k=agents]', click: '#rail [data-open=agents]', t: 'Agents', d: 'The crew: Producer, Promoter, Social, Ads and Finance, plus Ophelia on Tabulah’s side. Set how much each may do on its own, and when it runs.', pre: async () => focusOn('agents') },
  { sel: '.win[data-k=brain]', click: '#rail [data-open=brain]', t: 'Brain', d: 'Answers from your documents, with the source: contracts, riders, briefs, reports. Here it found the curfew in the pier contract. Add your own files with +.', pre: async () => { D.q = 'What time is the curfew?'; D.ans = brainAnswer(D.q); await focusOn('brain'); } },
  { sel: '.win[data-k=activity]', click: '#rail [data-open=activity]', t: 'Activity', d: 'Every action leaves a receipt: who, what, which kind, what it cost. Nothing here can be edited.', pre: async () => focusOn('activity') },
  { sel: '.win[data-k=settings]', click: '#rail [data-open=settings]', t: 'Settings', d: 'Spend limits with a hard stop, and Simple or Pro: Pro shows the class, payload and cost of everything.', pre: async () => focusOn('settings') },
  { sel: '#rail .tourb', t: 'That’s the tour', d: 'Take it again from here any time. The Guide walks the marketing loop step by step.', pre: async () => { os().setView('space'); os().layout('today'); }, ph: 'Take it again from the Tour button on Today any time.' },
];

let i = 0, playing = false, timer = null, box = null, busy = false, queued = null;
function ui() {
  if (box) return box;
  box = document.createElement('div'); box.id = 'tour';
  box.innerHTML = `<div class="tring"></div><div class="tcur" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3.5 19 12l-6.2 1.6L9.6 19.5z"/></svg><i></i></div><div class="tbub" role="dialog" aria-live="polite"><button class="tx" data-t="x" aria-label="End the tour">×</button><small class="tn"></small><b class="tt"></b><p class="td"></p><div class="tnav"><button class="btn sm" data-t="back">Back</button><span class="tdots"></span><button class="btn sm playt" data-t="play"></button><button class="btn sm go" data-t="next">Next</button></div></div>`;
  document.body.appendChild(box);
  box.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; if (t === 'x') end(); if (t === 'next') { stop(); next(); } if (t === 'back') { stop(); show(i - 1); } if (t === 'play') playing ? stop() : play(); });
  addEventListener('resize', place);
  return box;
}
// the cursor: glides to what the step is about, and clicks what it presses
const vis = el => { const r = el?.getBoundingClientRect(); return r && r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden' ? r : null; };
async function glide(sel, tap) {
  const c = box?.querySelector('.tcur'), el = sel && $(sel), r = vis(el); if (!c) return;
  if (!r) { c.classList.remove('on'); return; }
  c.classList.add('on'); c.style.left = Math.round(r.left + Math.min(r.width / 2, 60)) + 'px'; c.style.top = Math.round(r.top + r.height / 2) + 'px';
  await wait(reduce ? 0 : 620);
  if (tap) { c.classList.remove('tap'); void c.offsetWidth; c.classList.add('tap'); await wait(220); }
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const steps = () => STEPS.filter(s => !(phone() && s.skipPhone));
function place() {
  if (!box || !box.classList.contains('on')) return;
  const s = steps()[i], ring = box.querySelector('.tring'), bub = box.querySelector('.tbub');
  const sel = phone() && s.phSel ? s.phSel : s.sel, el = sel && $(sel), r = el && el.getBoundingClientRect(), ok = r && r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden' && !el.hidden;
  box.classList.toggle('none', !ok);
  if (ok) { const p = 6, x = Math.max(4, r.left - p), y = Math.max(4, r.top - p), w = Math.min(innerWidth - 8, r.width + p * 2), h = Math.min(innerHeight - 8 - y, r.height + p * 2); Object.assign(ring.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }
  const bw = bub.offsetWidth, bh = bub.offsetHeight;
  let bx, by;
  if (phone()) { bx = 10; by = ok && r.top > innerHeight / 2 ? 76 : innerHeight - bh - 160; }
  else if (!ok) { bx = (innerWidth - bw) / 2; by = (innerHeight - bh) / 2; }
  else {
    const room = { right: innerWidth - r.right, left: r.left, below: innerHeight - r.bottom, above: r.top };
    if (r.width > innerWidth * .55 && r.height > innerHeight * .5) { bx = innerWidth - bw - 28; by = innerHeight - bh - 120; }
    else if (room.below > bh + 24) { bx = r.left + r.width / 2 - bw / 2; by = r.bottom + 14; }
    else if (room.right > bw + 24) { bx = r.right + 14; by = r.top; }
    else if (room.left > bw + 24) { bx = r.left - bw - 14; by = r.top; }
    else { bx = r.left + r.width / 2 - bw / 2; by = r.top - bh - 14; }
  }
  bub.style.left = Math.max(10, Math.min(innerWidth - bw - 10, bx)) + 'px'; bub.style.top = Math.max(10, Math.min(innerHeight - bh - 10, by)) + 'px';
}
async function show(n) {
  const L = steps(); if (n < 0) return; if (busy) { queued = n; return; } if (n >= L.length) return end();
  busy = true; i = n; const s = L[i], b = ui(); b.classList.add('on', 'moving'); document.documentElement.classList.add('touring');
  try { await glide(phone() && s.phClick ? s.phClick : s.click, true); const pre = phone() && s.phPre ? s.phPre : s.pre; if (pre) await pre(); } catch (e) { console.warn('tour step', e); }
  await wait(220);
  b.querySelector('.tn').textContent = `${i + 1} of ${L.length}`;
  b.querySelector('.tt').textContent = s.t;
  b.querySelector('.td').textContent = phone() && s.ph ? s.ph : s.d;
  b.querySelector('.tdots').innerHTML = `<i style="width:${((i + 1) / L.length * 100).toFixed(1)}%"></i>`;
  b.querySelector('[data-t=back]').disabled = i === 0;
  b.querySelector('[data-t=next]').textContent = i === L.length - 1 ? 'Done' : 'Next';
  b.querySelector('[data-t=play]').innerHTML = playing ? '❚❚ Pause' : '▶ Play';
  place(); setTimeout(place, 450); b.classList.remove('moving'); busy = false;
  if (!s.click || s.point) glide(s.point || (phone() && s.phSel ? s.phSel : s.sel), false).catch(() => {});
  if (queued != null) { const q = queued; queued = null; return show(q); }
  if (playing) { clearTimeout(timer); timer = setTimeout(() => (i < L.length - 1 ? next() : stop()), 6200); }
}
const next = () => show((queued ?? i) + 1);
function play() { playing = true; show(i === steps().length - 1 ? 0 : i + 1); }
function stop() { playing = false; clearTimeout(timer); if (box) box.querySelector('[data-t=play]').innerHTML = '▶ Play'; }
function end() { stop(); box?.classList.remove('on'); box?.querySelector('.tcur')?.classList.remove('on'); document.documentElement.classList.remove('touring'); localStorage.setItem('rasa-os-toured', '1'); }
export function startTour(auto) { playing = !!auto; show(0); }
addEventListener('keydown', e => { if (!box?.classList.contains('on')) return; if (e.key === 'Escape') { e.stopPropagation(); end(); } if (e.key === 'ArrowRight' && document.activeElement?.id !== 'cin') { stop(); next(); } if (e.key === 'ArrowLeft' && document.activeElement?.id !== 'cin') { stop(); show(i - 1); } }, true);
// first visit: offer it
export function offerTour() { if (localStorage.getItem('rasa-os-toured') || /[?&]tour=0/.test(location.search)) return; setTimeout(() => show(0), 700); }
