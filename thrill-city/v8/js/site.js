/* Thrill City v8, "Countdown".
   ------------------------------------------------------------------------------------------------
   THE ONE PLACE TO CHANGE THE PRESALE DATE.
   Nothing about presale is announced, so this is a placeholder. While `confirmed` is false the page
   says "date to be confirmed" and tags the timer as a placeholder. Set the real opening time and
   `confirmed: true` when RASA has it.                                                              */
const PRESALE = {
  opensAt: '2027-02-01T10:00:00-08:00',   // PLACEHOLDER, not announced
  confirmed: false,
};
/* The event date is tentative too. Set to false to take "May 1, 2027" off the page everywhere. */
const SHOW_TENTATIVE_EVENT_DATE = true;
/* ------------------------------------------------------------------------------------------------ */

(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- the tentative event date is removable ---------- */
  if (!SHOW_TENTATIVE_EVENT_DATE) {
    $$('[data-date]').forEach((el) => el.remove());
    $$('[data-nodate]').forEach((el) => { el.hidden = false; });
  }

  /* ---------- countdown ---------- */
  const target = new Date(PRESALE.opensAt).getTime();
  const cd = $('#cd');
  const nums = { d: $('[data-u="d"]', cd), h: $('[data-u="h"]', cd), m: $('[data-u="m"]', cd), s: $('[data-u="s"]', cd) };
  const minis = { d: $$('[data-cd="d"]'), h: $$('[data-cd="h"]'), m: $$('[data-cd="m"]'), s: $$('[data-cd="s"]') };
  const sr = $('#cd-sr');
  let cdVisible = true;

  if (PRESALE.confirmed && !isNaN(target)) {
    const when = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles', timeZoneName: 'short' }).format(target);
    $$('[data-cd-label]').forEach((el) => { el.textContent = 'Presale opens · ' + when; });
    $$('[data-cd-flag]').forEach((el) => el.remove());
  }

  function setDigit(cell, ch) {
    if (cell.dataset.v === ch) return;
    const first = cell.dataset.v === undefined;
    cell.dataset.v = ch;
    const old = cell.firstElementChild;
    const nw = document.createElement('b');
    nw.textContent = ch;
    cell.appendChild(nw);
    if (reduce || !cdVisible || document.hidden || !old.animate) { old.remove(); return; }
    const opt = { duration: first ? 900 : 520, easing: 'cubic-bezier(.16,1,.3,1)' };
    old.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], opt).onfinish = () => old.remove();
    nw.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], opt);
  }
  function setNum(wrap, str) {
    let cells = $$('.d', wrap);
    while (cells.length < str.length) { const c = document.createElement('i'); c.className = 'd'; c.innerHTML = '<b>0</b>'; wrap.prepend(c); cells = $$('.d', wrap); }
    while (cells.length > str.length) { cells[0].remove(); cells = $$('.d', wrap); }
    cells.forEach((c, i) => setDigit(c, str[i]));
  }
  let lastMin = -1;
  function tick() {
    const left = isNaN(target) ? 0 : Math.max(0, target - Date.now());
    const t = Math.floor(left / 1000);
    const v = { d: Math.floor(t / 86400), h: Math.floor(t / 3600) % 24, m: Math.floor(t / 60) % 60, s: t % 60 };
    const dStr = pad(v.d);
    cd.style.setProperty('--n', 6 + dStr.length);
    cd.style.setProperty('--dd', dStr.length);
    setNum(nums.d, dStr); setNum(nums.h, pad(v.h)); setNum(nums.m, pad(v.m)); setNum(nums.s, pad(v.s));
    for (const k in minis) minis[k].forEach((el) => { const x = pad(v[k]); if (el.textContent !== x) el.textContent = x; });
    if (v.m !== lastMin) {
      lastMin = v.m;
      sr.textContent = left ? `${v.d} days, ${v.h} hours and ${v.m} minutes until the ${PRESALE.confirmed ? '' : 'placeholder '}presale date.` : 'The timer has reached zero.';
    }
    if (!left) { root.classList.add('cd-zero'); }
  }
  tick();
  (function loop() { setTimeout(() => { tick(); loop(); }, 1000 - (Date.now() % 1000) + 5); })();
  new IntersectionObserver((es) => { cdVisible = es[0].isIntersecting; }).observe(cd);

  /* ---------- split the big paragraph into masked words ---------- */
  $$('[data-split]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', words.join(' '));
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}"><span>${w}</span></span>`).join(' ');
  });

  /* ---------- reveals, with a catch-up so nothing stays hidden ---------- */
  const rv = $$('[data-rv]');
  const show = (el) => el.classList.add('in');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
  rv.forEach((el) => io.observe(el));
  function catchUp() {
    const vh = innerHeight;
    rv.forEach((el) => { if (!el.classList.contains('in') && el.getBoundingClientRect().top < vh * 0.96) show(el); });
  }
  addEventListener('scroll', () => { clearTimeout(catchUp.t); catchUp.t = setTimeout(catchUp, 120); }, { passive: true });
  addEventListener('resize', catchUp);
  setInterval(catchUp, 900);
  addEventListener('beforeprint', () => rv.forEach(show));

  /* ---------- ready ---------- */
  const ready = () => root.classList.add('ready');
  if (document.readyState === 'complete') requestAnimationFrame(ready); else addEventListener('load', ready);

  /* ---------- marquees: fill the row, loop by exactly one set, run only on screen ---------- */
  const mqs = $$('.mq');
  function buildMq(mq) {
    const track = $('.mq-track', mq); const set = $('.mq-set', mq);
    $$('.mq-set', mq).slice(1).forEach((c) => c.remove());
    const w = set.getBoundingClientRect().width;
    if (!w) return;
    const copies = Math.ceil((mq.clientWidth || innerWidth) / w) + 1;
    for (let i = 0; i < copies; i++) { const c = set.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); }
    mq.style.setProperty('--w', w + 'px');
    mq.style.setProperty('--dur', (w / (+mq.dataset.speed || 40)).toFixed(2) + 's');
  }
  const buildAll = () => mqs.forEach(buildMq);
  buildAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildAll);
  let rw = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; buildAll(); } });
  if (!reduce) {
    const mio = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('run', e.isIntersecting)), { rootMargin: '10% 0px' });
    mqs.forEach((m) => mio.observe(m));
  }

  /* ---------- smooth scroll (mouse and trackpad only) ---------- */
  let lenis = null;
  if (window.Lenis && fine && !reduce) {
    try {
      lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 1 });
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    } catch (e) { lenis = null; }
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const el = id === '#top' ? document.body : document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    const off = id === '#top' ? 0 : -(parseFloat(getComputedStyle(root).getPropertyValue('--navh')) || 68) - 20;
    if (lenis) lenis.scrollTo(id === '#top' ? 0 : el, { offset: off, duration: 1.2 });
    else scrollTo({ top: id === '#top' ? 0 : el.getBoundingClientRect().top + scrollY + off, behavior: reduce ? 'auto' : 'smooth' });
    if (id === '#signup') setTimeout(() => { const f = $('#f-name'); if (f && !$('#presale-form').hidden && fine) f.focus({ preventScroll: true }); }, 1300);
    history.replaceState(null, '', id === '#top' ? location.pathname : id);
  });

  /* ---------- nav states, hero and picture parallax ---------- */
  const nav = $('#nav'); const hero = $('#hero'); const heroLogo = $('#hero-logo'); const heroPic = $('.hero-pic img'); const closeLogo = $('#close-logo');
  const pars = $$('[data-par]');
  const links = $$('.nav-links a'); const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
  let tk = false;
  function onScroll() {
    tk = false;
    const y = scrollY; const vh = innerHeight; const nh = nav.offsetHeight;
    const navTop = nav.getBoundingClientRect().top;
    nav.classList.toggle('solid', navTop <= 0 && y > hero.offsetTop + 24);
    nav.style.setProperty('--prog', Math.min(1, y / Math.max(1, root.scrollHeight - vh)).toFixed(4));
    const cl = closeLogo.getBoundingClientRect();
    nav.classList.toggle('brand', heroLogo.getBoundingClientRect().bottom < nh * 0.6 && !(cl.top < vh && cl.bottom > 0));
    nav.classList.toggle('timer', cd.getBoundingClientRect().bottom < nh);
    if (!reduce) {
      if (y < vh * 1.2) heroPic.style.setProperty('--py', (y * 0.14).toFixed(1) + 'px');
      pars.forEach((f) => { const r = f.getBoundingClientRect(); if (r.bottom > -50 && r.top < vh + 50) f.firstElementChild.style.setProperty('--p', (((r.top + r.height / 2) / vh - 0.5) * -2).toFixed(3)); });
    }
    let cur = -1;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * 0.45) cur = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === cur));
  }
  addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- the film strip: swipe, drag, arrows; only the film in front plays, and only on screen ---------- */
  const strip = $('#strip'); const wrap = strip.parentElement; const films = $$('.film', strip);
  const now = $('#strip-now'); const prev = $('#strip-prev'); const next = $('#strip-next');
  let active = -1; let stripOn = false; let hoverI = -1; const paused = new Set();
  const x0 = () => films[0].offsetLeft;
  const leftOf = (i) => films[i].offsetLeft - x0();
  function nearest() { const x = strip.scrollLeft; let b = 0; let bd = 1e9; films.forEach((f, i) => { const d = Math.abs(leftOf(i) - x); if (d < bd) { bd = d; b = i; } }); return b; }
  function sync() {
    const want = hoverI >= 0 ? hoverI : active;
    films.forEach((f, i) => {
      const v = $('video', f);
      const on = stripOn && i === want && !paused.has(i) && !document.hidden && (!reduce || f.dataset.user === '1');
      if (on) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else if (!v.paused) v.pause();
      f.classList.toggle('playing', on);
    });
  }
  function setActive(i) {
    if (i === active) return;
    active = i;
    films.forEach((f, k) => f.classList.toggle('on', k === i));
    now.textContent = pad(i + 1);
    prev.disabled = i === 0; next.disabled = i === films.length - 1;
    sync();
  }
  /* own tween for arrows and drag release: the same easing everywhere, snap is off while it runs */
  let aim = 0; let tw = 0;
  const stopTween = () => { if (tw) { cancelAnimationFrame(tw); tw = 0; strip.classList.remove('tween'); } };
  function go(i, instant) {
    aim = Math.max(0, Math.min(films.length - 1, i));
    const to = leftOf(aim); const from = strip.scrollLeft;
    stopTween();
    if (instant || reduce || Math.abs(to - from) < 2) { strip.scrollLeft = to; return; }
    strip.classList.add('tween');
    const t0 = performance.now(); const dur = Math.min(900, 420 + Math.abs(to - from) * 0.35);
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 4);
      strip.scrollLeft = from + (to - from) * e;
      if (k < 1) tw = requestAnimationFrame(step); else { tw = 0; strip.classList.remove('tween'); }
    };
    tw = requestAnimationFrame(step);
  }
  ['wheel', 'touchstart'].forEach((ev) => strip.addEventListener(ev, stopTween, { passive: true }));
  let st = 0;
  strip.addEventListener('scroll', () => { if (!st) st = requestAnimationFrame(() => { st = 0; setActive(nearest()); if (!tw) aim = active; }); }, { passive: true });
  prev.addEventListener('click', () => go(aim - 1));
  next.addEventListener('click', () => go(aim + 1));
  setActive(0);
  new IntersectionObserver((es) => { stripOn = es[0].isIntersecting; sync(); }, { threshold: 0.35 }).observe(strip);
  document.addEventListener('visibilitychange', sync);
  films.forEach((f, i) => {
    $('.film-btn', f).addEventListener('click', () => {
      if (dragged) return;
      if (i !== active && hoverI !== i) { paused.delete(i); f.dataset.user = '1'; go(i); return; }
      if (f.classList.contains('playing')) paused.add(i); else { paused.delete(i); f.dataset.user = '1'; }
      sync();
    });
    if (fine) {
      f.addEventListener('pointerenter', () => { hoverI = i; sync(); });
      f.addEventListener('pointerleave', () => { if (hoverI === i) hoverI = -1; sync(); });
    }
  });
  /* sideways wheel stays with the strip, the rest goes to the page */
  strip.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation(); }, { passive: true });

  /* drag with the mouse: a press that travels is a drag, never a click */
  let dragged = false;
  if (fine) {
    let down = false; let sx = 0; let sl = 0; let lx = 0; let lt = 0; let vx = 0;
    strip.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      stopTween(); down = true; dragged = false; sx = lx = e.clientX; sl = strip.scrollLeft; lt = e.timeStamp; vx = 0;
    });
    addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!dragged && Math.abs(dx) > 6) { dragged = true; strip.classList.add('dragging'); wrap.classList.add('grab'); }
      if (dragged) {
        strip.scrollLeft = sl - dx;
        const dt = e.timeStamp - lt; if (dt > 0) vx = (e.clientX - lx) / dt;
        lx = e.clientX; lt = e.timeStamp;
      }
    });
    const up = () => {
      if (!down) return; down = false;
      if (!dragged) return;
      let i = nearest();
      if (Math.abs(vx) > 0.5) i = Math.max(0, Math.min(films.length - 1, (vx < 0 ? Math.ceil : Math.floor)((strip.scrollLeft - vx * 180) / (leftOf(1) || 1))));
      go(i);
      strip.classList.remove('dragging'); wrap.classList.remove('grab');
      setTimeout(() => { dragged = false; }, 60);
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    strip.addEventListener('dragstart', (e) => e.preventDefault());

    /* the cursor piece */
    root.classList.add('has-cursor');
    const cur = $('.drag-cur', wrap); let cx = 0; let cy = 0; let tx = 0; let ty = 0; let over = false; let run = false;
    const follow = () => {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
      cur.style.setProperty('--x', cx.toFixed(1) + 'px'); cur.style.setProperty('--y', cy.toFixed(1) + 'px');
      if (over || Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5) requestAnimationFrame(follow); else run = false;
    };
    wrap.addEventListener('pointermove', (e) => {
      const r = wrap.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!over) { over = true; cx = tx; cy = ty; wrap.classList.add('over'); }
      wrap.classList.toggle('onbtn', !!e.target.closest('.film-btn i'));
      if (!run) { run = true; requestAnimationFrame(follow); }
    });
    wrap.addEventListener('pointerleave', () => { over = false; wrap.classList.remove('over'); });
  }

  /* ---------- the demo form: checks the fields, sends nothing ---------- */
  const form = $('#presale-form'); const done = $('#presale-done');
  const fName = $('#f-name'); const fEmail = $('#f-email');
  const setErr = (input, msg) => { $('#' + input.getAttribute('aria-describedby')).textContent = msg; if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); };
  const checkName = () => { const ok = fName.value.trim().length > 0; setErr(fName, ok ? '' : 'Add your first name.'); return ok; };
  const checkEmail = () => { const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fEmail.value.trim()); setErr(fEmail, ok ? '' : 'Add an email like name@example.com.'); return ok; };
  fName.addEventListener('input', () => { if (fName.hasAttribute('aria-invalid')) checkName(); });
  fEmail.addEventListener('input', () => { if (fEmail.hasAttribute('aria-invalid')) checkEmail(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = checkName(); const b = checkEmail();
    if (!a) { fName.focus(); return; }
    if (!b) { fEmail.focus(); return; }
    /* Demo: nothing leaves the page. No request, no storage. */
    $('[data-done-name]', done).textContent = ', ' + fName.value.trim().slice(0, 24);
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
  });
  $('[data-form-reset]').addEventListener('click', () => { form.reset(); setErr(fName, ''); setErr(fEmail, ''); done.hidden = true; form.hidden = false; fName.focus({ preventScroll: true }); });

  /* ---------- one answer open at a time ---------- */
  const qs = $$('.faq details');
  qs.forEach((d) => d.addEventListener('toggle', () => { if (d.open) qs.forEach((o) => { if (o !== d) o.open = false; }); }));
})();
