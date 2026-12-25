import { start, setProgress, onFrame, CHAPTERS, PALETTES, setPalette, stageScreen, state } from './park.js?r=3';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const SHOT = new URLSearchParams(location.search).get('shot');
if (SHOT) document.documentElement.classList.add(SHOT === 'ui' ? 'shot-ui' : 'shot');

// ---------- loader ----------
const ld = $('#loader'), ldNum = $('.ld-num b'), ldBar = $('.ld-track i');
let shown = 0, want = 0;
(function tick() { shown += (want - shown) * 0.12; if (want - shown < 0.006) shown = want; const v = Math.round(shown * 100); ldNum.textContent = String(v).padStart(3, '0'); ldBar.style.transform = `scaleX(${shown})`; if (shown < 0.995) requestAnimationFrame(tick); else { ldNum.textContent = '100'; setTimeout(() => document.documentElement.classList.add('ready'), 250); } })();

// ---------- ride progress ----------
const ride = $('#ride');
let lenis = null;
if (window.Lenis && !SHOT) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
  (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
}
const progress = () => { const r = ride.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };

// ---------- chapters ----------
const list = $('.index-list');
CHAPTERS.forEach((c) => { const li = document.createElement('li'); li.innerHTML = `<a href="#" data-go="${c.id}"><b>${c.n}</b> ${c.label}</a>`; list.appendChild(li); });
list.addEventListener('click', (e) => { const a = e.target.closest('[data-go]'); if (!a) return; e.preventDefault(); const c = CHAPTERS.find((x) => x.id === a.dataset.go); goTo(c.a + (c.b - c.a) * 0.35); });
function goTo(p) { const y = ride.offsetTop + p * (ride.offsetHeight - innerHeight); lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo({ top: y, behavior: 'smooth' }); }
$('.scroll-cue').addEventListener('click', (e) => { e.preventDefault(); goTo(CHAPTERS[1].a + 0.02); });

// stagger line delays
$$('.ch, .nights').forEach((ch) => $$('.ln > span', ch).forEach((s, i) => s.style.setProperty('--d', `${i * 70}ms`)));

const ticks = $('.ticks'); const NT = 32; for (let i = 0; i < NT; i++) ticks.appendChild(document.createElement('i'));
const tickEls = $$('i', ticks);

let lastCh = null;
function chapterAt(p) { return CHAPTERS.find((c) => p >= c.a && p < c.b) || CHAPTERS[CHAPTERS.length - 1]; }
function setChapter(c) {
  if (c === lastCh) return; lastCh = c;
  const order = CHAPTERS.map((x) => x.id); const i = order.indexOf(c.id);
  $$('[data-ch]').forEach((el) => { const j = order.indexOf(el.dataset.ch); el.classList.toggle('on', j === i); el.classList.toggle('past', j < i); });
  $('.index-now b').textContent = c.n; $('.index-now span').textContent = c.label;
  $$('.index-list a').forEach((a) => a.classList.toggle('cur', a.dataset.go === c.id));
  document.documentElement.dataset.ch = c.id;
}

// ---------- stage labels ----------
const labels = Object.fromEntries($$('.stage-l').map((el) => [el.dataset.s, el]));
onFrame((p) => {
  tickEls.forEach((el, i) => el.classList.toggle('lit', i / NT < p));
  if (p > 0.83) stageScreen().forEach((s) => { const el = labels[s.id]; el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`; el.style.opacity = s.vis ? '' : 0; });
});

// ---------- nights (palette picker) ----------
const nl = $('.nights-list');
Object.entries(PALETTES).forEach(([k, p], i) => {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.night = k;
  b.innerHTML = `<span class="sw" style="background:linear-gradient(180deg, ${p.top} 0%, ${p.mid} 45%, ${p.hor} 100%)"><i style="background:${p.accent}"></i><i style="background:${p.petalA}"></i></span><span class="nm"><b>0${i + 1}</b>${p.name}</span>`;
  b.addEventListener('click', () => pick(k));
  nl.appendChild(b);
});
function pick(k) {
  setPalette(k);
  $$('.nights-list button').forEach((b) => b.classList.toggle('sel', b.dataset.night === k));
  $('.nights-sel b').textContent = PALETTES[k].name;
  $('.nights-h b').textContent = `0${Object.keys(PALETTES).indexOf(k) + 1} / 04`;
}
pick(new URLSearchParams(location.search).get('night') || (window.TC && window.TC.night) || 'jungle');

// ---------- store grid ----------
const CARDS = [
  ['General admission', 'The park after dark', 'Rides, all three stages and every after-hours transformation.', 'On sale soon', 'logo'],
  ['VIP', 'Keys to the good side', 'Priority entry, heated lounges, private bars and VIP bathrooms.', 'On sale soon', 'hat'],
  ['The rides', 'Coasters after dark', 'The headline coasters run late, lit up and loud.', 'All night', 'loop'],
  ['Three stages', 'Wired between the rides', 'Three stages across the park. Lineup drops soon.', 'Lineup soon', 'stage'],
  ['The lounges', 'Warm hands, cold night', 'Heated VIP lounges with their own bars.', 'VIP', 'flower'],
  ['Getting there', 'Six Flags Magic Mountain', '26101 Magic Mountain Pkwy, Valencia, CA.', 'Valencia, CA', 'moon'],
  ['The train', 'Front row, always', 'Doors at 8PM. The last ride leaves at 3AM.', '8PM–3AM', 'train'],
  ['House rules', 'Grown-ups only', '21+ with ID. All sales final.', '21+', 'track'],
];
$('.store-grid').innerHTML = CARDS.map(([k, t, d, m, img], i) => `
  <article class="card">
    <div class="card-img"><img src="../v1/assets/cards/${img}.jpg" alt="" loading="lazy" width="800" height="600"></div>
    <div class="card-meta mono"><span>${String(i + 1).padStart(2, '0')} / 08</span><span>${k}</span></div>
    <h3>${t}</h3>
    <p>${d}</p>
    <div class="card-foot mono"><span>${m}</span><a href="#tickets">View ↗</a></div>
  </article>`).join('');

// ---------- music: a soft generated pad + pulse ----------
let ac = null, out = null, playing = false;
function buildAudio() {
  ac = new (window.AudioContext || window.webkitAudioContext)();
  out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.7; lp.connect(out);
  const lfo = ac.createOscillator(); lfo.frequency.value = 0.07; const lg = ac.createGain(); lg.gain.value = 500; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  [[110, 'sawtooth'], [164.81, 'sawtooth'], [220.5, 'triangle'], [277.18, 'sine'], [329.63, 'sine']].forEach(([f, type], i) => {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = (i % 2 ? 7 : -7);
    const g = ac.createGain(); g.gain.value = type === 'sawtooth' ? 0.05 : 0.07; o.connect(g); g.connect(lp); o.start();
  });
  // soft four-on-the-floor at 122 bpm
  const beat = 60 / 122; let next = ac.currentTime + 0.1;
  (function sched() {
    while (next < ac.currentTime + 0.3) {
      const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(120, next); o.frequency.exponentialRampToValueAtTime(42, next + 0.18);
      g.gain.setValueAtTime(0.0001, next); g.gain.exponentialRampToValueAtTime(0.5, next + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, next + 0.32);
      o.connect(g); g.connect(out); o.start(next); o.stop(next + 0.35); next += beat;
    }
    setTimeout(sched, 80);
  })();
}
$$('.music').forEach((btn) => btn.addEventListener('click', () => {
  if (!ac) buildAudio();
  playing = !playing; ac.resume();
  out.gain.setTargetAtTime(playing ? 0.35 : 0, ac.currentTime, 0.4);
  document.documentElement.classList.toggle('playing', playing);
  btn.setAttribute('aria-pressed', playing);
}));

// ---------- go ----------
function loop() { const p = SHOT ? state.p : progress(); setProgress(p); setChapter(chapterAt(p)); document.documentElement.classList.toggle('in-store', $('#tickets').getBoundingClientRect().top < innerHeight * 0.5); requestAnimationFrame(loop); }
start((v) => { want = v; }).then(() => {
  if (SHOT) { const p = parseFloat(new URLSearchParams(location.search).get('p') || '0'); state.p = p; state.ps = p; window.__shot = true; }
  loop();
});
