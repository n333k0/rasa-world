// Thrill City invitation: envelope, holographic ticket, personalisation, RSVP, share.
import { TYPES, cleanType, cleanFoil, cleanName, inviteLink, barcodeRects, copyText } from './shared.js';

const d = document.documentElement;
const q = new URLSearchParams(location.search);
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const OUT = 'cubic-bezier(.16,1,.3,1)', IN = 'cubic-bezier(.7,0,.84,0)';

const state = { to: cleanName(q.get('to') || ''), from: cleanName(q.get('from') || ''), type: cleanType(q.get('type')), foil: cleanFoil(q.get('foil')), nodate: q.has('nodate') };
const shot = q.get('shot');

const tk = $('#tk'), front = $('#tkFront'), back = $('#tkBack'), rise = $('#rise'), riseIn = $('#riseIn');
const nameEl = $('#tkName'), nameBox = $('#tkNameBox'), fromEl = $('#tkFrom');

/* ---------- personalise ---------- */
function fitName() {
  nameEl.style.setProperty('--ns', 1);
  const box = nameBox.clientWidth; let w = nameEl.scrollWidth;
  if (!box || !w) return;
  if (w > box) { let k = box / w * 0.985; nameEl.style.setProperty('--ns', k.toFixed(4)); w = nameEl.scrollWidth; if (w > box) nameEl.style.setProperty('--ns', (k * box / w * 0.985).toFixed(4)); }
}
function apply() {
  const T = TYPES[state.type];
  if (state.type === 'presale') delete d.dataset.type; else d.dataset.type = state.type;
  if (state.foil === 'foil') delete d.dataset.foil; else d.dataset.foil = state.foil;
  nameEl.textContent = state.to || 'Thrill seeker';
  fromEl.textContent = '';
  if (state.from) { fromEl.append('from '); const b = document.createElement('b'); b.textContent = state.from; fromEl.append(b); }
  $('#tkType').textContent = T.label;
  $('#tkBars').innerHTML = barcodeRects(state.to + '|' + state.type).map(([x, w]) => `<rect x="${x}" width="${w}" height="40"/>`).join('');
  // the one action
  const cta = $('#cta');
  if (T.rsvp) { cta.setAttribute('href', '#rsvp'); cta.setAttribute('role', 'button'); $('#ctaText').textContent = rsvpSent ? "You're in" : 'RSVP'; cta.querySelector('i').textContent = rsvpSent ? '✓' : '→'; }
  else { cta.setAttribute('href', '../presale/'); cta.removeAttribute('role'); $('#ctaText').textContent = 'Sign up for presale'; cta.querySelector('i').textContent = '↗'; }
  $('#rsvpKick').textContent = T.rsvp ? `RSVP · ${T.label}` : 'RSVP';
  // envelope address
  const envTo = $('#envTo');
  envTo.textContent = ''; envTo.hidden = !state.to;
  if (state.to) { envTo.append('For ' + state.to); if (state.from) { const s = document.createElement('small'); s.textContent = 'from ' + state.from; envTo.append(s); } }
  document.querySelectorAll('[data-date]').forEach((el) => { el.hidden = state.nodate; });
  document.title = (state.to ? `${state.to}, you're invited` : "You're invited") + ' · Thrill City, Los Angeles';
  tk.setAttribute('aria-label', `Ticket for ${state.to || 'a thrill seeker'}`);
  fitName();
}
let rsvpSent = false;

/* ---------- foil and tilt: pointer on desktop, tilt or drag on phones ---------- */
let tx = 0.5, ty = 0.5, cx = 0.5, cy = 0.5, raf = 0;
function paint() { tk.style.setProperty('--px', cx.toFixed(4)); tk.style.setProperty('--py', cy.toFixed(4)); tk.style.setProperty('--ry', ((cx - 0.5) * 26).toFixed(2)); tk.style.setProperty('--rx', ((0.5 - cy) * 18).toFixed(2)); }
function loop() { cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16; paint(); raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.0006 ? requestAnimationFrame(loop) : 0; }
function aim(x, y) { tx = clamp(x); ty = clamp(y); if (!raf) raf = requestAnimationFrame(loop); }
let drag = null, moved = false, tilting = false;
function fromPointer(e, spread) { const r = tk.getBoundingClientRect(); aim(0.5 + (e.clientX - (r.left + r.width / 2)) / (r.width * spread), 0.5 + (e.clientY - (r.top + r.height / 2)) / (r.height * spread)); }
function bindHolo() {
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !drag) { fromPointer(e, 2.2); return; }
    if (drag && e.pointerId === drag.id) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) moved = true; fromPointer(e, 1.05); }
  }, { passive: true });
  d.addEventListener('pointerleave', () => { if (!drag && !tilting) aim(0.5, 0.5); });
  tk.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; moved = false; });
  const end = (e) => { if (!drag || e.pointerId !== drag.id) return; const touch = e.pointerType !== 'mouse'; drag = null; if (touch && !tilting) aim(0.5, 0.5); setTimeout(() => { moved = false; }, 0); };   // the click that follows a drag is not a flip
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  const scrolls = () => { tk.style.touchAction = d.scrollHeight > innerHeight + 2 ? 'pan-y' : 'none'; };
  scrolls(); window.addEventListener('resize', scrolls);
}
/* device tilt */
let base = null;
function onTilt(e) {
  if (e.gamma == null || e.beta == null) return;
  if (!base) base = { b: e.beta, g: e.gamma };
  base.b += (e.beta - base.b) * 0.003; base.g += (e.gamma - base.g) * 0.003;   // the resting pose drifts to how the phone is held
  tilting = true; if (!drag) aim(0.5 + (e.gamma - base.g) / 46, 0.5 + (e.beta - base.b) / 46);
}
function bindTilt() {
  const btn = $('#tiltBtn'), DOE = window.DeviceOrientationEvent;
  const touch = q.has('touch') || matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  if (!DOE || !touch) return;
  if (typeof DOE.requestPermission === 'function' || q.has('touch')) {       // iOS asks first, and only from a tap
    btn.hidden = false;
    btn.addEventListener('click', async () => {
      let ok = true;
      if (typeof DOE.requestPermission === 'function') { try { ok = (await DOE.requestPermission()) === 'granted'; } catch { ok = false; } }
      if (ok) { window.addEventListener('deviceorientation', onTilt); btn.hidden = true; toast('Tilt is on. Move your phone.'); }
      else toast('Motion is blocked. Drag the ticket instead.');
    });
  } else window.addEventListener('deviceorientation', onTilt);
}

/* ---------- flip ---------- */
let flipped = false;
function flip(to = !flipped) { flipped = to; tk.classList.toggle('flipped', flipped); front.inert = flipped; back.inert = !flipped; punch(); }
tk.addEventListener('click', (e) => { if (moved) { moved = false; return; } if (e.target.closest('a')) return; flip(); });

/* ---------- sound: made with Web Audio, off until asked for ---------- */
let ac = null, soundOn = false;
function noise(t, dur, freq, type, gain) {
  const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 2.5;
  const g = ac.createGain(); g.gain.value = gain; src.connect(f).connect(g).connect(ac.destination); src.start(t);
}
function thump(t, f0, f1, dur, gain) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
}
function punch() { if (!soundOn || !ac) return; const t = ac.currentTime + 0.01; noise(t, 0.03, 3400, 'highpass', 0.5); thump(t, 190, 58, 0.09, 0.5); noise(t + 0.05, 0.02, 5200, 'highpass', 0.2); }
function clack() { if (!soundOn || !ac) return; let t = ac.currentTime + 0.02, gap = 0.13; for (let i = 0; i < 7; i++) { noise(t, 0.035, 1500 + i * 90, 'bandpass', 0.55); thump(t, 150, 90, 0.04, 0.22); t += gap; gap *= 0.84; } }
$('#soundBtn').addEventListener('click', (e) => {
  soundOn = !soundOn; e.currentTarget.setAttribute('aria-pressed', String(soundOn));
  if (soundOn) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); punch(); toast('Sound on'); } else toast('Sound off');
});

/* ---------- toast and sheets ---------- */
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
let openSheet = null;
function showSheet(el, focusSel) {
  if (openSheet && openSheet !== el) hideSheet();
  openSheet = el; el.inert = false; el.classList.remove('off'); el.classList.add('on');
  const f = focusSel && $(focusSel, el); if (f) setTimeout(() => f.focus({ preventScroll: true }), 60);
}
function hideSheet() { if (!openSheet) return; openSheet.classList.add('off'); openSheet.classList.remove('on'); openSheet.inert = true; openSheet = null; }
document.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) hideSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideSheet(); });
document.addEventListener('pointerdown', (e) => { if (openSheet && !e.target.closest('.sheet-in') && !e.target.closest('.dock')) hideSheet(); });

/* ---------- RSVP (demo: nothing is sent) ---------- */
const rsvpForm = $('#rsvpForm');
$('#cta').addEventListener('click', (e) => {
  if (!TYPES[state.type].rsvp) return;                 // presale: a plain link to ../presale/
  e.preventDefault();
  if (!rsvpSent && !rsvpForm.elements.name.value) rsvpForm.elements.name.value = state.to;
  showSheet($('#rsvpSheet'), rsvpSent ? '#rsvpDoneH' : (state.to ? 'input[name=email]' : 'input[name=name]'));
});
rsvpForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const n = rsvpForm.elements.name, m = rsvpForm.elements.email, err = $('#rsvpErr');
  const name = n.value.trim(), mail = m.value.trim(), okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail);
  n.classList.toggle('bad', !name); m.classList.toggle('bad', !okMail);
  if (!name) { err.textContent = 'Add your name.'; n.focus(); return; }
  if (!okMail) { err.textContent = 'That email looks off. Check it and try again.'; m.focus(); return; }
  err.textContent = '';
  const first = cleanName(name).split(' ')[0] || 'you';
  $('#rsvpDoneH').textContent = `You're in, ${first}`;
  $('#rsvpDoneP').textContent = (rsvpForm.elements.plus.checked ? 'Plus one noted. ' : '') + (state.nodate ? 'Hold tight for the date.' : 'Hold May 1, 2027 for now. The date is tentative.');
  rsvpForm.hidden = true; $('#rsvpDone').hidden = false; rsvpSent = true; apply(); punch();
  $('#rsvpDoneH').focus({ preventScroll: true });
});

/* ---------- send to a friend ---------- */
const sendForm = $('#sendForm'), linkOut = $('#sendLink');
$('#sendBtn').addEventListener('click', () => {
  if (!sendForm.elements.from.value) sendForm.elements.from.value = state.to;
  $('#shareBtn').textContent = navigator.share ? 'Share' : 'Make link';
  showSheet($('#sendSheet'), 'input[name=to]');
});
function friendLink() {
  const to = cleanName(sendForm.elements.to.value), from = cleanName(sendForm.elements.from.value);
  sendForm.elements.to.classList.toggle('bad', !to);
  if (!to) { $('#sendErr').textContent = "Add your friend's name."; sendForm.elements.to.focus(); return null; }
  $('#sendErr').textContent = '';
  const link = inviteLink({ to, from, foil: state.foil, nodate: state.nodate });   // a friend gets a presale ticket, never a guest or VIP one
  linkOut.textContent = link; linkOut.hidden = false;
  return { link, to };
}
sendForm.addEventListener('submit', async (e) => {
  e.preventDefault(); const r = friendLink(); if (!r) return;
  if (navigator.share) { try { await navigator.share({ title: 'Thrill City, Los Angeles', text: `${r.to}, you're invited to Thrill City.`, url: r.link }); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
  toast((await copyText(r.link)) ? 'Link copied' : 'Copy the link below');
});
$('#copyBtn').addEventListener('click', async () => { const r = friendLink(); if (r) toast((await copyText(r.link)) ? 'Link copied' : 'Copy the link below'); });

/* ---------- save as picture: 1080 x 1920, drawn on a canvas ---------- */
$('#picBtn').addEventListener('click', async (e) => {
  const btn = e.currentTarget; if (btn.dataset.busy) return; btn.dataset.busy = '1'; const label = btn.textContent; btn.textContent = 'Drawing…';
  try {
    const { storyPicture } = await import('./picture.js?r=2');
    const blob = await storyPicture(state);
    const name = `thrill-city-invite${state.to ? '-' + state.to.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : ''}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    const touch = matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); btn.textContent = label; delete btn.dataset.busy; return; } catch (er) { if (er && er.name === 'AbortError') { btn.textContent = label; delete btn.dataset.busy; return; } } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    punch(); toast('Picture saved. Post it to your story.');
  } catch (er) { console.error(er); toast('Could not draw the picture. Take a screenshot instead.'); }
  btn.textContent = label; delete btn.dataset.busy;
});

/* ---------- envelope: flap opens, ticket rises, envelope drops away ---------- */
const envB = $('#envBtn');
let auto = 0, mouth = 0;
function seat() {                                         // hide the ticket inside the envelope: clip everything below its mouth
  riseIn.style.transform = 'none'; rise.style.clipPath = 'none';
  const m = envB.getBoundingClientRect(), r = rise.getBoundingClientRect();
  mouth = r.bottom - (m.top + 2);
  rise.style.clipPath = `inset(-200vh -100vw ${mouth}px -100vw)`;
  riseIn.style.transform = `translateY(${m.top - r.top + 10}px)`;
  return m.top - r.top + 10;
}
function openEnvelope() {
  if (!d.classList.contains('sealed')) return;
  clearTimeout(auto); window.removeEventListener('resize', seat);
  const from = seat(), vh = innerHeight, K = Math.min(20, Math.max(1, +q.get('slow') || 1));
  const steps = [
    [0, () => { d.classList.replace('sealed', 'opening'); clack(); }],
    [230, () => { d.classList.replace('opening', 'rising'); riseIn.animate([{ transform: `translateY(${from}px)` }, { transform: 'translateY(0)' }], { duration: 620 * K, easing: OUT, fill: 'both' }); }],
    // the clip line travels with the envelope, so the ticket is uncovered as the envelope falls away
    [640, () => { d.classList.replace('rising', 'dropping'); rise.animate([{ clipPath: `inset(-200vh -100vw ${mouth}px -100vw)` }, { clipPath: `inset(-200vh -100vw ${mouth - vh * 1.1}px -100vw)` }], { duration: 500 * K, easing: IN, fill: 'both' }); }],
    [900, () => { d.classList.remove('intro'); punch(); }],
    [1180, () => {
      d.classList.remove('dropping'); d.classList.add('open');
      rise.getAnimations().concat(riseIn.getAnimations()).forEach((a) => a.cancel());
      rise.style.clipPath = ''; riseIn.style.transform = '';
      window.dispatchEvent(new Event('resize'));
    }],
  ];
  if (q.has('freeze')) {                                   // review hook: ?freeze=450 holds the opening at 450 ms
    const F = +q.get('freeze') || 0, born = new Map();
    for (const [t, run] of steps) { if (t > F) break; run(); void document.body.offsetHeight; document.getAnimations().forEach((a) => { if (!born.has(a)) born.set(a, t); }); }
    document.getAnimations().forEach((a) => { a.pause(); a.currentTime = Math.min((F - (born.get(a) || 0)) * K, a.effect.getComputedTiming().endTime); });
    return;
  }
  steps.forEach(([t, run]) => setTimeout(run, t * K));
}
$('#env').addEventListener('click', openEnvelope);

/* share-picture mode (?shot=front|tilt|envelope): the page poses for the screenshot tool */
function pose() {
  if (shot === 'tilt') { cx = tx = 0.86; cy = ty = 0.26; paint(); }
  else { tk.style.setProperty('--px', q.get('px') || 0.72); tk.style.setProperty('--py', q.get('py') || 0.3); }   // light only, the ticket stays flat
  if (shot === 'envelope') {
    d.classList.add('rising');
    const m = envB.getBoundingClientRect(), r = rise.getBoundingClientRect(), h = $('.env-h').getBoundingClientRect();
    const top = h.bottom + innerHeight * 0.035;
    rise.style.clipPath = `inset(-200vh -100vw ${r.bottom - (m.top + 2)}px -100vw)`;
    riseIn.style.transform = `translateY(${top - r.top}px)`;
  }
}

/* ---------- go ---------- */
apply(); bindHolo(); bindTilt();
window.__invite = { set(next) { Object.assign(state, { to: cleanName(next.to || ''), from: cleanName(next.from || ''), type: cleanType(next.type), foil: cleanFoil(next.foil), nodate: !!next.nodate }); rsvpSent = false; rsvpForm.hidden = false; $('#rsvpDone').hidden = true; apply(); }, flip, state };
new ResizeObserver(fitName).observe(nameBox);
const fontsIn = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
fontsIn.then(() => {
  fitName();
  if (shot) pose();
  else if (d.classList.contains('sealed')) { seat(); window.addEventListener('resize', seat); if (q.has('freeze')) openEnvelope(); else if (!q.has('hold')) auto = setTimeout(openEnvelope, 2500); }
  if (q.has('pic')) {                                       // review hook: show the picture "Save as picture" makes
    return import('./picture.js?r=2').then((m) => m.storyPicture(state)).then((blob) => new Promise((res) => {
      const im = new Image(); im.onload = res; im.src = URL.createObjectURL(blob); im.alt = 'Saved picture';
      im.style.cssText = 'position:fixed;inset:0;z-index:99;width:100vw;height:100vh;object-fit:contain;background:#000'; document.body.append(im);
    }));
  }
}).catch((er) => console.error(er)).then(() => d.classList.add('ready'));
