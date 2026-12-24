/* Thrill City v4, "The Park". Plain script, no build. The page is complete without it: this file only refines. */
(() => {
  'use strict';
  const d = document, root = d.documentElement;
  const $ = (s, r = d) => r.querySelector(s);
  const $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const safe = (name, fn) => { try { fn(); } catch (e) { console.error('[v4] ' + name, e); } };
  const pad = (n, l = 2) => String(n).padStart(l, '0');

  root.classList.add('js');

  const hero = $('.hero'), heroMedia = $('.hero-media'), bar = $('.bar'), rail = $('.rail');
  const presale = $('#presale'), closing = $('#close');
  let lenis = null, modalOpen = false, ready = false, dirty = true;

  /* ---------- reveals: checked on scroll, on a timer and on resize, so nothing waits on one event ---------- */
  const pending = new Set($$('[data-rv]'));
  safe('stagger', () => {
    $$('[data-rv]').forEach((g) => {
      const kids = $$('.rise, .whip', g).filter((k) => k.closest('[data-rv]') === g);
      if (kids.length > 1) kids.forEach((k, i) => { if (!k.style.getPropertyValue('--i')) k.style.setProperty('--i', Math.min(i, 7)); });
    });
  });
  function reveal() {
    if (!ready || !pending.size) return;
    const vh = innerHeight;
    pending.forEach((el) => { if (el.getBoundingClientRect().top < vh * 0.9) { el.classList.add('in'); pending.delete(el); } });
  }

  /* ---------- loader: logo draws on, a short line, then the page whips up ---------- */
  safe('loader', () => {
    const line = $('.ld-track i'), num = $('.ld-num');
    const t0 = performance.now();
    const imgDone = (img) => new Promise((res) => { if (!img || img.complete) return res(); img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); });
    const tasks = [d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve(), imgDone($('.hero-media > img')), imgDone($('.ld-logo img'))];
    let n = 0, want = 0.25, shown = 0;
    tasks.forEach((p) => Promise.resolve(p).catch(() => {}).then(() => { n++; want = Math.max(want, 0.25 + 0.75 * (n / tasks.length)); }));
    setTimeout(() => { want = 1; }, 1500);                         // never hold the page for a slow asset
    const open = () => { if (ready) return; ready = true; root.classList.add('ready'); dirty = true; setTimeout(startPark, 350); setTimeout(setCountdown, 500); };
    (function tick() {
      shown += (want - shown) * 0.2; if (want - shown < 0.004) shown = want;
      if (line) line.style.transform = `scaleX(${shown})`;
      if (num) num.textContent = pad(Math.round(shown * 100), 3);
      if (shown >= 1 && performance.now() - t0 > 950) return open();
      if (root.classList.contains('ready')) return open();         // the head failsafe fired first
      requestAnimationFrame(tick);
    })();
    setTimeout(open, 3100);
  });

  /* ---------- smooth scroll ---------- */
  safe('lenis', () => {
    if (!window.Lenis || reduce) return;
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  });
  d.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = d.getElementById(id.slice(1)); if (!t) return;
    if (a.hasAttribute('download')) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { duration: 1.25 }); else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    if (id === '#presale' && fine) setTimeout(() => { const f = $('#f-name'); if (f && !f.closest('[hidden]')) f.focus({ preventScroll: true }); }, 1350);
  });

  /* ---------- hero: the live 3D park loads after the loader, over the still picture ---------- */
  const live = $('.hero-live');
  let parkOn = false, parked = false, pmx = null, pmy = null, pmDirty = false;
  const noPark = /[?&]still\b/.test(location.search);              // ?still keeps the picture (used for quick checks)
  function startPark() {
    if (!live || live.getAttribute('src') || reduce || noPark) return;
    if (navigator.connection && navigator.connection.saveData) return;
    let gl = null; try { const c = d.createElement('canvas'); gl = c.getContext('webgl2') || c.getContext('webgl'); } catch (e) { gl = null; }
    if (!gl) return;                                                // no WebGL: the still picture stays
    try {                                                           // no GPU (software WebGL): the park would crawl and take the page with it
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      const auto = /HeadlessChrome/.test(navigator.userAgent);      // screenshot tools: keep the still so checks stay fast (?park forces the 3D)
      if ((auto || /swiftshader|llvmpipe|software|basic render/i.test(name)) && !/[?&]park\b/.test(location.search)) return;
    } catch (e) { /* carry on */ }
    if ((window.devicePixelRatio || 1) >= 1.5) live.style.setProperty('--k', '1.6');   // on dense screens draw the park smaller and scale it up: same look, far fewer pixels
    live.loading = 'eager';                                         // it is clipped until it has drawn, which native lazy-loading reads as off screen
    live.src = live.dataset.src;
    let tries = 0;
    const iv = setInterval(() => {
      tries++;
      let ok = false;
      try { const w = live.contentWindow; ok = !!w && (w.__shot === true || w.document.documentElement.classList.contains('ready')); } catch (e) { ok = false; }
      if (ok) { clearInterval(iv); setTimeout(() => { if (!parkDead) { heroMedia.classList.add('live'); parkOn = true; } }, 450); }
      else if (tries > 160) { clearInterval(iv); stopPark(); }
    }, 250);
  }
  let parkDead = false, slow = 0, stalls = 0;
  function stopPark() {                                            // too slow for this device: back to the still picture
    if (parkDead) return; parkDead = true; parkOn = false;
    heroMedia.classList.remove('live');
    setTimeout(() => { try { live.removeAttribute('src'); live.src = 'about:blank'; } catch (e) { /* ignore */ } }, 50);
  }
  const dts = [];
  window.__park = () => ({ parkOn, parkDead, parked, slow, dts: dts.slice(-40).map((x) => Math.round(x)) });   // for checking the embed
  function watchPark(dt) {
    if (parkOn) dts.push(dt);                                         // the park shares this thread: if frames crawl, drop it
    if (!parkOn || parked || d.hidden) { slow = 0; stalls = 0; return; }
    if (dt > 900 && dt < 1150) return;                             // a throttled background tab ticks once a second: not a slow one
    if (dt >= 1150) { if (++stalls >= 3) stopPark(); return; }     // frames taking seconds: the machine cannot carry it
    stalls = 0;
    if (dt > 300) slow += 2; else if (dt > 110) slow += 1; else slow = Math.max(0, slow - 1);
    if (slow > 40) stopPark();
  }
  if (fine) addEventListener('pointermove', (e) => { pmx = e.clientX; pmy = e.clientY; pmDirty = true; }, { passive: true });
  function forwardPointer() {                                      // the island turns with the pointer
    if (!parkOn || parked || !pmDirty) return; pmDirty = false;
    try {
      const w = live.contentWindow; if (!w || !w.PointerEvent) return;
      w.dispatchEvent(new w.PointerEvent('pointermove', { clientX: (pmx / innerWidth) * w.innerWidth, clientY: (pmy / innerHeight) * w.innerHeight }));
    } catch (e) { /* the park is decoration: ignore */ }
  }

  /* ---------- countdown to May 1, 2027, 8 PM Pacific (PDT, UTC-7), with rolling digits ---------- */
  const TARGET = Date.UTC(2027, 4, 2, 3, 0, 0);
  const cd = $('[data-cd]'); const cdCells = {};
  safe('countdown', () => {
    if (!cd) return;
    cd.textContent = '';
    const units = [['d', 'Days', 3], ['h', 'Hrs', 2], ['m', 'Min', 2], ['s', 'Sec', 2]];
    units.forEach(([k, label, len], i) => {
      if (i) { const sep = d.createElement('span'); sep.className = 'cd-sep'; sep.textContent = ':'; sep.setAttribute('aria-hidden', 'true'); cd.appendChild(sep); }
      const cell = d.createElement('span'); cell.className = 'cd-cell';
      const digits = d.createElement('span'); digits.className = 'cd-digits'; digits.setAttribute('aria-hidden', 'true');
      cdCells[k] = [];
      for (let j = 0; j < len; j++) {
        const dg = d.createElement('span'); dg.className = 'dg';
        const strip = d.createElement('span'); strip.className = 'dg-strip';
        for (let v = 0; v < 10; v++) { const s = d.createElement('span'); s.textContent = v; strip.appendChild(s); }
        dg.appendChild(strip); digits.appendChild(dg); cdCells[k].push(strip);
      }
      const unit = d.createElement('span'); unit.className = 'cd-unit'; unit.textContent = label;
      cell.append(digits, unit); cd.appendChild(cell);
    });
    cd.setAttribute('role', 'timer');
    setInterval(setCountdown, 1000);
  });
  function setCountdown() {
    if (!cd || !cdCells.d || !ready) return;
    let s = Math.max(0, Math.floor((TARGET - Date.now()) / 1000));
    const v = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    Object.keys(cdCells).forEach((k) => { const str = pad(Math.min(v[k], k === 'd' ? 999 : 99), cdCells[k].length); cdCells[k].forEach((strip, i) => strip.style.setProperty('--v', str[i])); });
    cd.setAttribute('aria-label', `${v.d} days, ${v.h} hours, ${v.m} minutes to the tentative date`);
  }

  /* ---------- chapter rail ---------- */
  const secs = $$('[data-sec]'); let curSec = null;
  safe('rail', () => {
    const list = $('.rail-list'); if (!list) return;
    secs.forEach((s) => { const li = d.createElement('li'); const a = d.createElement('a'); a.href = '#' + s.id; const b = d.createElement('b'); b.textContent = s.dataset.n; a.append(b, s.dataset.label); li.appendChild(a); list.appendChild(li); });
  });
  function setRail() {
    if (!rail || !secs.length) return;
    const vh = innerHeight; let cur = secs[0];
    secs.forEach((s) => { if (s.getBoundingClientRect().top < vh * 0.5) cur = s; });
    if (cur === curSec) return; curSec = cur;
    $('.rail-now b').textContent = cur.dataset.n; $('.rail-now span').textContent = cur.dataset.short || cur.dataset.label;
    $$('.rail-list a').forEach((a) => a.classList.toggle('cur', a.getAttribute('href') === '#' + cur.id));
  }

  /* ---------- slow parallax on pictures ---------- */
  const plx = reduce ? [] : $$('.plx').map((el) => ({ el, img: $('img', el) })).filter((o) => o.img);
  function parallax() {
    const vh = innerHeight;
    plx.forEach((o) => {
      const r = o.el.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80) return;
      const k = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2)));
      o.img.style.transform = `translate3d(0, ${(k * -5.5).toFixed(2)}%, 0) scale(1.13)`;
    });
  }

  /* ---------- per-scroll work ---------- */
  function onScroll() {
    const y = window.scrollY, vh = innerHeight, hh = hero ? hero.offsetHeight : vh;
    reveal(); parallax(); setRail();
    if (presale && bar) {
      const pr = presale.getBoundingClientRect();
      const inForm = pr.top < vh * 0.72 && pr.bottom > vh * 0.3;
      const atEnd = closing ? closing.getBoundingClientRect().top < vh * 0.6 : false;   // the closing band has its own button
      bar.classList.toggle('on', ready && y > hh - 140 && !inForm && !atEnd && !modalOpen);
    }
    if (rail && closing) rail.classList.toggle('on', ready && y > hh - 220 && closing.getBoundingClientRect().top > vh * 0.55);
    if (heroMedia) { const p = y > hh * 1.05; if (p !== parked) { parked = p; heroMedia.classList.toggle('parked', p); } }
  }
  addEventListener('scroll', () => { dirty = true; }, { passive: true });
  addEventListener('resize', () => { dirty = true; });
  addEventListener('load', () => { dirty = true; });
  setInterval(() => { dirty = true; }, 700);

  /* ---------- cursor dot (desktop pointers only) ---------- */
  const cur = $('.cursor'); let cx = -100, cy = -100, tx = -100, ty = -100, cs = 1, ts = 1, curSeen = false;
  if (cur && fine && !reduce) {
    root.classList.add('has-cursor');
    addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY; if (!curSeen) { curSeen = true; cx = tx; cy = ty; }
      const t = e.target; ts = t && t.closest && t.closest('a, button, input, label, summary, .rides') ? 3.4 : 1;
    }, { passive: true });
    d.addEventListener('pointerleave', () => { curSeen = false; tx = ty = cx = cy = -100; });
  }
  function cursorTick() {
    if (!curSeen && cx < 0) return;
    cx += (tx - cx) * 0.24; cy += (ty - cy) * 0.24; cs += (ts - cs) * 0.2;
    cur.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${cs.toFixed(3)})`;
  }

  /* ---------- magnetic primary buttons ---------- */
  safe('magnetic', () => {
    if (!fine || reduce) return;
    $$('[data-magnetic]').forEach((b) => {
      let r = null;
      b.addEventListener('pointerenter', () => { b.style.transform = ''; r = b.getBoundingClientRect(); });
      b.addEventListener('pointermove', (e) => { if (!r) r = b.getBoundingClientRect(); const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); b.style.transform = `translate(${(x * 0.2).toFixed(1)}px, ${(y * 0.32).toFixed(1)}px)`; });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; r = null; });
    });
  });

  /* ---------- one loop ---------- */
  let lastT = 0;
  function frame(t) {
    if (lastT) watchPark(t - lastT); lastT = t;
    if (lenis) lenis.raf(t);
    if (dirty) { dirty = false; onScroll(); }
    if (cur && fine && !reduce) cursorTick();
    forwardPointer();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- the reel: plays muted in its frame, opens full screen ---------- */
  safe('reel', () => {
    const inline = $('.phone-video');
    if (inline && 'IntersectionObserver' in window) {
      new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting && !modalOpen) { inline.muted = true; const p = inline.play(); if (p && p.catch) p.catch(() => {}); } else inline.pause();
      }), { threshold: 0.35 }).observe(inline);
    }
    const modal = $('#reel-modal'), mv = $('.modal-video'), closeBtn = $('[data-reel-close]'); if (!modal) return;
    let lastFocus = null, hideT = 0;
    const openModal = (from) => {
      clearTimeout(hideT); lastFocus = from || d.activeElement; modalOpen = true;
      if (!mv.src) mv.src = mv.dataset.src;
      modal.hidden = false; void modal.offsetHeight; modal.classList.add('open'); root.classList.add('modal-open');
      if (lenis) lenis.stop(); if (inline) inline.pause();
      mv.muted = true; try { mv.currentTime = 0; } catch (e) { /* not loaded yet */ }
      const p = mv.play(); if (p && p.catch) p.catch(() => {});
      closeBtn.focus({ preventScroll: true }); dirty = true;
    };
    const closeModal = () => {
      if (!modalOpen) return; modalOpen = false; mv.pause();
      modal.classList.remove('open'); root.classList.remove('modal-open'); if (lenis) lenis.start();
      hideT = setTimeout(() => { modal.hidden = true; }, reduce ? 0 : 620);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); dirty = true;
    };
    $$('[data-reel-open]').forEach((b) => b.addEventListener('click', () => openModal(b)));
    closeBtn.addEventListener('click', closeModal);
    d.addEventListener('keydown', (e) => {
      if (!modalOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      if (e.key === 'Tab') {                                       // keep focus inside the dialog
        const f = [closeBtn, mv]; const i = f.indexOf(d.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
      }
    });
  });

  /* ---------- stages: hover, focus or tap sets the page accent ---------- */
  safe('stages', () => {
    const stages = $$('.stage'), nameEl = $('[data-acc-name]'), reset = $('[data-acc-reset]');
    const set = (b) => {
      root.style.setProperty('--acc', b ? `var(--${b.dataset.acc})` : 'var(--pink)');
      stages.forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
      if (nameEl) nameEl.textContent = b ? b.dataset.name : 'Pink';
    };
    stages.forEach((b) => {
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') set(b); });
      b.addEventListener('focus', () => set(b));
      b.addEventListener('click', () => set(b));
    });
    if (reset) reset.addEventListener('click', () => set(null));
  });

  /* ---------- rides: arrows and drag ---------- */
  safe('rides', () => {
    const track = $('.rides'); if (!track) return;
    const prev = $('[data-rides="-1"]'), next = $('[data-rides="1"]');
    const step = () => { const c = $('.ride', track); return c ? c.offsetWidth + 12 : 320; };
    const sync = () => { const max = track.scrollWidth - track.clientWidth - 2; if (prev) prev.disabled = track.scrollLeft <= 2; if (next) next.disabled = track.scrollLeft >= max; };
    [prev, next].forEach((b) => b && b.addEventListener('click', () => track.scrollBy({ left: step() * 2 * Number(b.dataset.rides), behavior: reduce ? 'auto' : 'smooth' })));
    track.addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); setTimeout(sync, 1200); setInterval(sync, 1500);
    let down = false, sx = 0, sl = 0;
    track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; sx = e.clientX; sl = track.scrollLeft; });
    addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) track.classList.add('drag'); if (track.classList.contains('drag')) track.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { down = false; track.classList.remove('drag'); });
  });

  /* ---------- know before you go ---------- */
  safe('faq', () => {
    $$('.qa').forEach((qa, i) => {
      const b = $('button', qa); if (!b) return;
      const set = (open) => { qa.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); };
      set(i === 0);
      b.addEventListener('click', () => { set(!qa.classList.contains('open')); dirty = true; });
    });
  });

  /* ---------- presale form: validates, shows a success state, sends nothing ---------- */
  safe('form', () => {
    const form = $('#presale-form'), done = $('#presale-done'); if (!form || !done) return;
    const fields = {
      'f-name': (v) => (v.trim() ? '' : 'Tell us your first name.'),
      'f-email': (v) => (!v.trim() ? 'We need an email to reach you.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'That email looks off. Check the spelling.'),
      'f-phone': (v) => { const t = v.trim(); if (!t) return ''; const n = t.replace(/\D/g, '').length; return /^[\d\s()+.\-]+$/.test(t) && n >= 7 && n <= 15 ? '' : 'That number looks off. Leave it empty to skip.'; },
    };
    const check = (id) => {
      const el = d.getElementById(id), msg = fields[id](el.value), err = d.getElementById(el.getAttribute('aria-describedby'));
      if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      el.classList.toggle('ok', !msg && !!el.value.trim());
      if (err) err.textContent = msg;
      return !msg;
    };
    Object.keys(fields).forEach((id) => {
      const el = d.getElementById(id);
      el.addEventListener('blur', () => { if (el.value.trim() || el.hasAttribute('aria-invalid')) check(id); });
      el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid') || el.classList.contains('ok')) check(id); });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = Object.keys(fields).filter((id) => !check(id));
      if (bad.length) { d.getElementById(bad[0]).focus(); return; }
      const name = $('#f-name').value.trim().split(/\s+/)[0].slice(0, 24);
      $('[data-done-name]').textContent = name ? ', ' + name : '';
      form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); dirty = true;   // nothing is sent or stored anywhere
    });
    $('[data-form-reset]').addEventListener('click', () => {
      form.reset(); Object.keys(fields).forEach((id) => { const el = d.getElementById(id); el.removeAttribute('aria-invalid'); el.classList.remove('ok'); const err = d.getElementById(el.getAttribute('aria-describedby')); if (err) err.textContent = ''; });
      const out = $('[data-share-out]'); out.hidden = true; $('[data-share]').textContent = 'Share with your crew';
      done.hidden = true; form.hidden = false; $('#f-name').focus({ preventScroll: true });
    });

    const share = $('[data-share]'), out = $('[data-share-out]');
    share.addEventListener('click', async () => {
      const url = location.href.split('#')[0].split('?')[0];
      if (navigator.share) { try { await navigator.share({ title: 'Thrill City', text: 'Thrill City, Los Angeles, May 1, 2027 (tentative). The presale list is open.', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); share.textContent = 'Link copied'; }
      catch (e) { out.hidden = false; out.textContent = 'Copy this link: ' + url; }
    });

    const ics = $('[data-ics]');
    const cal = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RASA//Thrill City preview//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:thrill-city-2027-preview@rasa.world', 'DTSTAMP:20261224T000000Z', 'DTSTART:20270502T030000Z', 'DTEND:20270502T100000Z',
      'SUMMARY:Thrill City 2027 (tentative date)', 'LOCATION:Los Angeles\\, venue to be confirmed',
      'DESCRIPTION:Tentative date: Saturday\\, May 1\\, 2027. The hours shown are the 2025 hours (8 PM to 3 AM Pacific) and are to be confirmed. 21+.',
      'STATUS:TENTATIVE', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    try { ics.href = URL.createObjectURL(new Blob([cal], { type: 'text/calendar;charset=utf-8' })); }
    catch (e) { ics.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(cal); }
  });
})();
