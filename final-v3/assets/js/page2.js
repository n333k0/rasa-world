// RASA World v2 / v3: page logic (from page.js, v1). New here: the three arms are cards that pass by while the world
// holds the left, each card with a dot-grid drawing (Not Human's How cards) and a glare under the pointer.
// v1 notes: Smooth scroll (Lenis), the header pill (Not Human pattern), and every scroll scene. It writes
// window.RW each frame (hero progress, active arm, portal geometry) for world.js. Every scene has a readable static
// default in CSS; this file only refines it.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// the circle the film closes into; the client site (html.site) makes it bigger so "RASA World" sits well inside it (2026-11-18)
const FV2 = document.documentElement.classList.contains('fv2'), FPLANET = document.documentElement.classList.contains('fplanet');
// fv2: the circle is the size of the floating world, and on phones it sits higher so "RASA World" can read below it
const heroD = () => FV2 ? (innerWidth < 600 ? .52 : FPLANET ? .54 : .46) : document.documentElement.classList.contains('site') ? (innerWidth < 600 ? .82 : .62) : .44;
const heroCY = () => FV2 && innerWidth < 720 ? .41 : .5;
const heroCopy = document.querySelector('.hero-copy');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const io = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const o4 = t => 1 - (1 - t) ** 4;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const RW = window.RW || (window.RW = {});
const setVar = (el, k, v) => { if (!el) return; const c = el._v || (el._v = {}); if (c[k] !== v) { c[k] = v; el.style.setProperty(k, v); } };
const pinP = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };

/* ---------------------------------------------------------------- smooth scroll */
let lenis = null;
if (!reduced && window.Lenis) {
  // Tristan (12-15): scroll a little slower so the reveals are not missed when scrolling fast
  lenis = new window.Lenis({ duration: 1.35, wheelMultiplier: .7, touchMultiplier: .85, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); const t = id.length > 1 && $(id); if (!t) return;
    e.preventDefault();
    // a link with data-glide (site.html's "Enter RASA World") travels slower and evenly, so the welcome animation it scrolls through reads
    const g = +a.dataset.glide;
    lenis.scrollTo(t, g ? { offset: 0, duration: g, easing: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 } : { offset: 0, duration: 1.6 });
  }));
}

/* ---------------------------------------------------------------- header: detaches into a floating pill */
const header = $('.site-header'), phone = matchMedia('(max-width: 767px)');
const navLinks = $$('.d-nav a'), navTargets = navLinks.map(a => { const h = a.getAttribute('href'); return h.startsWith('#') ? $(h) : null; });   // links to other pages have no section here
function onHeader() {
  header.toggleAttribute('data-scrolled', phone.matches || scrollY > 24);
  header.toggleAttribute('data-top', scrollY <= 24);   // under the ticker while it is on screen
  let cur = -1; navTargets.forEach((t, i) => { if (t) { const r = t.getBoundingClientRect(); if (r.top <= innerHeight * .5 && r.bottom > innerHeight * .5) cur = i; } });
  navLinks.forEach((a, i) => a.toggleAttribute('aria-current', i === cur));
}
const burger = $('.burger-btn');
const setMenu = open => {
  header.setAttribute('data-anim', '');
  header.toggleAttribute('data-menu', open);
  open ? lenis?.stop() : lenis?.start();
  root.style.overflow = open ? 'hidden' : '';
  burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
burger.addEventListener('click', () => setMenu(!header.hasAttribute('data-menu')));
$$('.m-nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => e.key === 'Escape' && header.hasAttribute('data-menu') && setMenu(false));
matchMedia('(min-width: 1024px)').addEventListener('change', m => m.matches && setMenu(false));

/* ---------------------------------------------------------------- 01 hero: the film closes into a circle, the circle becomes the world */
const hero = $('.hero'), heroPin = $('.hero-pin'), film = $('.film'), filmV = $('.film-v'), filmBg = $('.film-bg');
const tri = [...document.querySelectorAll('.tri-s')], triNav = [...document.querySelectorAll('.tri-nav a')], triNavEl = document.querySelector('.tri-nav');
function heroScene() {
  // v2 (site-v2.html): the first half of the pin is the intro, three photos rising one over the other with a line each
  // (client's Atlas Card reference); the film-into-world timeline then runs on the second half
  const P = pinP(hero), intro = tri.length > 0;
  const fv2 = !!hero && hero.classList.contains('hero-world');
  const p = fv2 ? .6 + .4 * P : intro ? seg(P, .47, 1) : P; RW.hero = p;
  if (triNavEl) triNavEl.style.opacity = (io(seg(P, .1, .19)) * (1 - seg(P, .39, .45))).toFixed(3);
  if (intro) tri.forEach((t, i) => {
    const a = .1 + i * .12, r = io(seg(P, a, a + .09));
    const tx = seg(P, a + .05, a + .1) * (i < 2 ? 1 - seg(P, a + .12, a + .15) : 1) * (1 - seg(P, .39, .45));
    setVar(t, '--r', r.toFixed(4)); setVar(t, '--t', tx.toFixed(3));
    if (triNav[i]) triNav[i].classList.toggle('on', r > .5 && !(tri[i + 1] && io(seg(P, .1 + (i + 1) * .12, .19 + (i + 1) * .12)) > .5));
  });
  // owner, 2026-12-09: the words leave before the film starts closing, so only the picture shrinks into the circle
  if (intro) setVar(film, '--tx', (1 - seg(P, .39, .45)).toFixed(3));
  // measured on the pinned box, not the window: on phones the box is the small viewport (100svh) while innerHeight grows
  // when the browser bars hide, and the difference squashed the circle (owner, 2026-11-19: "not always a complete circle")
  const box = heroPin.getBoundingClientRect(), W = box.width, H = box.height, D = Math.min(W, H) * heroD();
  const cy = heroCY();
  RW.heroBox = { x: box.left + W / 2, y: box.top + H * cy, D };
  const c = intro ? o4(seg(P, .02, .09)) : o4(seg(p, 0, .16));
  setVar(heroPin, '--co', (1 - c).toFixed(3)); setVar(heroPin, '--cy', (-c * 80).toFixed(1) + 'px');
  const k = io(seg(p, .06, .58));
  const w = lerp(W, D, k), h = lerp(H, D, k);
  const fc = lerp(.5, cy, k) * H;
  setVar(film, '--it', Math.max(0, fc - h / 2).toFixed(1) + 'px'); setVar(film, '--ib', Math.max(0, H - fc - h / 2).toFixed(1) + 'px');
  setVar(film, '--il', ((W - w) / 2).toFixed(1) + 'px');
  // the uncropped frame follows the circle's centre as it closes (the circle sits above the middle on phones)
  setVar(film, '--vty', (fc - H / 2).toFixed(1) + 'px');
  // the headline's links step aside once it has faded, so the intro's own links can be clicked
  if (heroCopy) heroCopy.style.pointerEvents = c > .5 ? 'none' : '';
  setVar(film, '--ir', (lerp(0, D / 2, k)).toFixed(1) + 'px'); setVar(film, '--fs', (1 + k * .35).toFixed(3));
  setVar(film, '--fo', (1 - seg(p, .56, .68)).toFixed(3));
  // fv2 (owner, 2026-12-09): "RASA World" rises out of a mask, quickly, as the world forms (less scroll than before)
  const a = FV2 ? io(seg(p, .58, .66)) * (1 - io(seg(p, .94, 1))) : seg(p, .62, .74) * (1 - seg(p, .9, 1));
  setVar(heroPin, '--ao', a.toFixed(3)); setVar(heroPin, '--ay', ((1 - a) * 30).toFixed(1));
  [filmV, filmBg].forEach(v => { if (!v) return; const vis = p < .7; if (vis && v.paused) v.play().catch(() => {}); else if (!vis && !v.paused) v.pause(); });
}

/* ---------------------------------------------------------------- 02 ecosystem: three cards pass while the world holds the left */
const eco = $('.eco'), track = $('.arms-track'), cards = $$('.acard'), ticks = $$('.arm-ticks i');
// each card's drawing: a dot grid with the path that arm takes (a brief, a stage, a data loop)
const ART = [
  'M40 200 L100 200 L140 150 L200 150 L240 100 L320 100 L360 60',
  'M200 130 L120 60 M200 130 L280 60 M200 130 L120 200 M200 130 L280 200 M120 60 L280 60 L280 200 L120 200 Z',
  'M160 90 L240 90 L240 170 L160 170 Z M240 90 L320 50 M160 170 L80 210 M240 170 L320 210 M160 90 L80 50',
];
$$('[data-art]').forEach(svg => {
  const d = ART[+svg.dataset.art] || ART[0];
  let h = '';
  for (let y = 50; y <= 210; y += 40) for (let x = 40; x <= 360; x += 40) h += `<circle class="g" cx="${x}" cy="${y}" r="2.2"/>`;
  const pts = [...d.matchAll(/(-?\d+) (-?\d+)/g)].map(m => [m[1], m[2]]);
  h += `<path class="trace" pathLength="1" d="${d}"/>`;
  [...new Set(pts.map(p => p.join(',')))].forEach(p => { const [x, y] = p.split(','); h += `<circle class="on" cx="${x}" cy="${y}" r="4"/>`; });
  const run = d.split(/ ?M/)[0] || d;
  h += `<circle class="runner" r="4.5"><animateMotion dur="4.5s" repeatCount="indefinite" path="${d.split(' M')[0]}"/></circle>`;
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); svg.innerHTML = h;
});
cards.forEach(c => c.addEventListener('pointermove', e => {
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  setVar(c, '--gx', (x * 100).toFixed(1) + '%'); setVar(c, '--gy', (y * 100).toFixed(1) + '%');
  setVar(c, '--ry', ((x - .5) * 8).toFixed(2) + 'deg'); setVar(c, '--rx', ((.5 - y) * 6).toFixed(2) + 'deg');
}));
cards.forEach(c => c.addEventListener('pointerleave', () => { setVar(c, '--ry', '0deg'); setVar(c, '--rx', '0deg'); }));
function ecoScene() {
  if (!eco || !cards.length) return;
  const p = pinP(eco), n = cards.length;
  // hold each card a while, glide between them
  const f = p * (n - 1) * 1.25 - .12, i0 = Math.floor(clamp(f, 0, n - 1)), fr = clamp(f - i0);
  const pos = Math.min(n - 1, i0 + io(seg(fr, .35, 1)));
  const step = Math.round(pos); RW.arm = step;
  const w = cards[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 20);
  setVar(track, '--tx', (-pos * w).toFixed(1) + 'px');
  cards.forEach((c, i) => {
    const d = Math.abs(i - pos);
    c.classList.toggle('on', i === step);
    // cards still to come wait dimmed on the right; a card that has passed leaves before it reaches the world
    setVar(c, '--op', (i < pos ? 1 - clamp((pos - i) * 1.6) : 1 - clamp(d) * .55).toFixed(3));
    setVar(c, '--sc', (1 - clamp(d) * .05).toFixed(3));
    const art = c.querySelector('.acard-art'); if (art) setVar(art, '--draw', (1 - clamp(d)).toFixed(3));
  });
  ticks.forEach((t, i) => setVar(t, '--p', clamp(pos + 1 - i).toFixed(3)));
}

/* ---------------------------------------------------------------- 03 the long sentence lights up word by word */
const lede = $('[data-focus]'); let words = [];
if (lede) { lede.innerHTML = lede.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' '); words = $$('.w', lede); }
function ledeScene() {
  if (!words.length) return;
  const r = lede.getBoundingClientRect(), H = innerHeight;
  const p = seg(H * .85 - r.top, 0, r.height + H * .35);
  const n = Math.round(p * words.length);
  words.forEach((w, i) => w.classList.toggle('on', i < n));
}

/* ---------------------------------------------------------------- 04 counters */
const fmt = (v, suf) => (v >= 1000 ? Math.round(v).toLocaleString('en-US') : Math.round(v)) + (suf || '');
const counters = $$('[data-count]');
if ('IntersectionObserver' in window) {
  const ob = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; ob.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now(), dur = reduced ? 0 : 1600;
    const tick = now => { const t = dur ? clamp((now - t0) / dur) : 1; el.textContent = fmt(to * o4(t), suf); if (t < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: .4 });
  counters.forEach(c => ob.observe(c));
}

/* ---------------------------------------------------------------- 05 universes: each opens through a portal grown from a glass seed */
const portals = $('.portals'), worlds = $$('.world'), pui = $('.portal-ui'), puN = $('.pu-n');
const pierV = $('.world[data-w="1"] video');
function seedAt() { const W = innerWidth, H = innerHeight; return W >= 900 ? { x: W * .74, y: H * .44 } : { x: W * .74, y: H * .2 }; }
function portalScene() {
  const r = portals.getBoundingClientRect(), H = innerHeight, W = innerWidth;
  const live = r.top <= 1 && r.bottom >= H - 1;
  root.dataset.glass = live ? 'front' : 'behind';
  const u = pinP(portals) * 3.6;
  const sd = seedAt(), seedR = Math.min(W, H) * .075;
  const Rmax = Math.hypot(Math.max(sd.x, W - sd.x), Math.max(sd.y, H - sd.y)) + 40;
  let opening = -1, kOpen = 0, open = 0;
  const ks = worlds.map((w, i) => i === 0 ? 1 : io(seg(u, i - .7, i)));
  // a world's words step aside as soon as the next portal starts to open
  const away = i => 1 - seg(ks[i + 1] ?? 0, 0, .3);
  worlds.forEach((w, i) => {
    setVar(w, '--cx', (sd.x / W * 100).toFixed(2) + '%'); setVar(w, '--cy', (sd.y / H * 100).toFixed(2) + '%');
    if (i === 0) { setVar(w, '--r', '150%'); setVar(w, '--ti', away(0).toFixed(3)); setVar(w.firstElementChild, '--z', '1'); return; }
    const k = ks[i];
    if (k > 0 && k < 1) { opening = i; kOpen = k; }
    if (k >= .5) open = i;
    setVar(w, '--r', k <= 0 ? '0px' : k >= 1 ? '150%' : (seedR + (Rmax - seedR) * k).toFixed(1) + 'px');
    setVar(w, '--ti', (seg(k, .55, 1) * away(i)).toFixed(3));
    setVar(w.firstElementChild, '--z', (1.25 - .25 * k).toFixed(3));
  });
  // the glass: a seed waiting at the next portal, a hollow rim while it opens, nothing after the last
  const P = RW.portal || (RW.portal = {});
  P.x = sd.x; P.y = sd.y; P.exact = opening > 0;
  if (!live) { P.fade = 0; P.r = seedR; P.hollow = 0; }
  else if (opening > 0) { P.r = seedR + (Rmax - seedR) * kOpen; P.hollow = 1; P.fade = 1 - seg(kOpen, .8, 1); }
  else { const next = Math.floor(u) + 1; P.r = seedR; P.hollow = 0; P.fade = next <= 3 && u >= .02 ? 1 : 0; }
  setVar(pui, '--p', (u / 3.6).toFixed(3));
  if (puN) { const t = String(open + 1).padStart(2, '0'); if (puN.textContent !== t) puN.textContent = t; }
  if (pierV) {
    const show = live && u > .3 && u < 2.05;
    if (show) { if (!pierV.src) pierV.src = pierV.dataset.src; if (pierV.paused) pierV.play().catch(() => {}); }
    else if (!pierV.paused) pierV.pause();
  }
}

/* ---------------------------------------------------------------- 06 tabulah: the phones settle as they arrive */
const tabImg = $('.tab-fig img');
function tabScene() { if (!tabImg) return; const r = tabImg.parentElement.getBoundingClientRect(); const p = seg(innerHeight - r.top, 0, innerHeight + r.height); setVar(tabImg, '--tz', (1.18 - .18 * o4(p)).toFixed(3)); }

/* ---------------------------------------------------------------- 07 moments: one photo fills the screen, then shrinks into the wall */
const moSec = $('.moments'), moGrid = $('.mo-grid'), moCopy = $('.mo-copy'); let moMain = null, moGeo = null;
function measureMoments() {
  moMain = $('.mo-main'); if (!moMain || !moGrid) return;
  const g = moGrid.getBoundingClientRect(), s = parseFloat(moGrid.style.getPropertyValue('--s')) || 1;
  // measure untransformed: offsets inside the grid ignore the scale
  const cx = moMain.offsetLeft + moMain.offsetWidth / 2, cy = moMain.offsetTop + moMain.offsetHeight / 2;
  moGeo = { cx, cy, w: moMain.offsetWidth, h: moMain.offsetHeight, gl: moGrid.offsetLeft, gt: moGrid.offsetTop };
}
function momentsScene() {
  if (!moGeo) measureMoments(); if (!moGeo) return;
  const p = pinP(moSec), W = innerWidth, H = innerHeight;
  const S0 = Math.max(W / moGeo.w, H / moGeo.h) * 1.02;
  const k = io(seg(p, .08, .78));
  const s = lerp(S0, 1, k);
  // scale round the main photo's centre, and carry that centre from the middle of the screen to its place in the grid
  const ax = moGeo.gl + moGeo.cx, ay = moGeo.gt + moGeo.cy;
  const tx = (W / 2 - ax) * (1 - k), ty = (H / 2 - ay) * (1 - k);
  moGrid.style.transformOrigin = `${moGeo.cx}px ${moGeo.cy}px`;
  moGrid.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
  setVar(moGrid, '--s', s.toFixed(3));
  setVar(moCopy, '--mc', seg(p, .7, .86).toFixed(3));
}
addEventListener('resize', () => { moGeo = null; });

/* ---------------------------------------------------------------- 08 work: the photo follows the pointer */
const peek = $('.case-peek'), peekImg = peek?.querySelector('img'); const pk = { x: 0, y: 0, tx: 0, ty: 0 };
$$('.case a').forEach(a => {
  a.addEventListener('pointerenter', () => { const src = a.dataset.img; if (!src) { peek.classList.remove('on'); return; } if (peekImg.src !== src) peekImg.src = src; peek.classList.add('on'); });
  a.addEventListener('pointerleave', () => peek.classList.remove('on'));
});
addEventListener('pointermove', e => { pk.tx = e.clientX; pk.ty = e.clientY; }, { passive: true });
function peekScene(dt) { if (!peek) return; const k = 1 - Math.exp(-dt * 10); pk.x = lerp(pk.x, pk.tx, k); pk.y = lerp(pk.y, pk.ty, k); peek.style.left = pk.x.toFixed(1) + 'px'; peek.style.top = pk.y.toFixed(1) + 'px'; }


/* ---------------------------------------------------------------- lightbox: every moment opens big on click (v2 onwards) */
const lbImgs = () => $$('.mo img, .gal-card img');
let lb = null, lbI = 0;
function openLb(i) {
  const list = lbImgs(); if (!list.length) return;
  if (!lb) {
    lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Photo');
    lb.innerHTML = '<img alt=""><p class="lb-cap"></p><button class="lb-x" type="button" aria-label="Close">×</button><button class="lb-p" type="button" aria-label="Previous photo">←</button><button class="lb-n" type="button" aria-label="Next photo">→</button>';
    document.body.append(lb);
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-x')) closeLb(); });
    lb.querySelector('.lb-p').addEventListener('click', () => showLb(lbI - 1));
    lb.querySelector('.lb-n').addEventListener('click', () => showLb(lbI + 1));
    addEventListener('keydown', e => { if (!lb.classList.contains('on')) return; if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowLeft') showLb(lbI - 1); if (e.key === 'ArrowRight') showLb(lbI + 1); });
  }
  showLb(i); lb.classList.add('on'); lenis?.stop();
  lb.querySelector('.lb-x').focus();
}
function showLb(i) { const list = lbImgs(); lbI = (i + list.length) % list.length; const im = list[lbI]; const big = lb.querySelector('img'); big.src = im.currentSrc || im.src; big.alt = im.alt; lb.querySelector('.lb-cap').textContent = im.alt; }
function closeLb() { lb.classList.remove('on'); lenis?.start(); }
document.addEventListener('click', e => { const im = e.target.closest('.mo, .gal-card'); if (!im) return; const img = im.querySelector('img'); const i = lbImgs().indexOf(img); if (i >= 0) { e.preventDefault(); openLb(i); } });

/* ---------------------------------------------------------------- one loop */
let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  lenis?.raf(now);
  onHeader(); heroScene(); ecoScene(); ledeScene(); portalScene(); tabScene(); momentsScene(); peekScene(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
