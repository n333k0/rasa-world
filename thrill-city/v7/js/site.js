/* Thrill City 2027 · v7 "Poster". Everything here is an extra on top of a page that already reads without it. */
(function () {
  'use strict';
  window.__v7 = true;
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var still = !root.classList.contains('anim');           // reduced motion, or ?still
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var safe = function (name, fn) { try { fn(); } catch (e) { console.error('[v7] ' + name, e); } };
  var lenis = null, lbOpen = false;

  /* ---- the films (one source for the cards and the player) ---- */
  var M = '../motion/out/', L = '../loops/out/', LP = '../loops/assets/poster/';
  var FMT = { story: ['Story 9:16', 0.5625], feed: ['Feed 4:5', 0.8], wide: ['Wide 16:9', 1.7778], square: ['Square 1:1', 1] };
  var set3 = function (id) { return { wide: [M + id + '-wide.mp4', M + id + '-wide.jpg'], feed: [M + id + '-feed.mp4', M + id + '-feed.jpg'], story: [M + id + '-story.mp4', M + id + '-story.jpg'] }; };
  var set2 = function (id) { return { feed: [M + id + '-feed.mp4', M + id + '-feed.jpg'], story: [M + id + '-story.mp4', M + id + '-story.jpg'] }; };
  var FILMS = {
    'the-drop': { name: 'The drop', kind: 'Ride film', dur: '0:10', line: 'Front seat at night. The chain lift clacks, the train hangs at the top, then three neon rings and the brakes.', f: set3('the-drop') },
    'ticket-drop': { name: 'Ticket drop', kind: 'Physics film', dur: '0:09', line: 'Presale tickets land at your feet until the sign strikes on above the pile.', f: set3('ticket-drop') },
    'power-on': { name: 'Power on', kind: 'Logo film', dur: '0:09', line: 'A dead neon sign on a wet lot gets its spark back, letter by letter.', f: set3('power-on') },
    'presale-ad': { name: 'Presale ad', kind: 'Edit', dur: '0:13', line: 'Thirteen seconds for paid social, cut on the beat of its own score.', f: set2('presale-ad') },
    'after-hours': { name: 'After hours', kind: '3D scene', dur: '0:06', line: 'The station after closing. An empty car on wet concrete and the sign coming on.', f: { story: [M + 'after-hours-story.mp4', M + 'after-hours-story.jpg'] } },
    'pick-loop': { name: 'Loop', kind: 'Flyer in motion', dur: '0:08', line: 'The track lights, the sign strikes, the park follows. The last frame is the flyer.', f: set2('pick-loop') },
    'pick-marq': { name: 'Marquee', kind: 'Flyer in motion', dur: '0:08', line: 'Los Angeles lands first, then the sign comes on under the eclipse.', f: set2('pick-marq') },
    'neon-on': { name: 'Neon on', kind: 'Logo loop', dur: '0:06', line: 'Hat first, then Thrill, then CITY. It buzzes, holds and cuts out.', f: { square: [L + 'neon-on.mp4', LP + 'neon-on.jpg'], story: [L + 'neon-on-9x16.mp4', LP + 'neon-on-9x16.jpg'] } },
    'heartbeat': { name: 'Heartbeat', kind: 'Logo loop', dur: '0:08', line: 'The logo kicking on the beat, over fog and long streaks of light.', f: { square: [L + 'heartbeat.mp4', LP + 'heartbeat.jpg'] } }
  };

  /* ---- marquee: fill the bar, then run ---- */
  safe('marquee', function () {
    var track = $('.mq-track'), set = $('.mq-set');
    if (!track || !set || still) return;
    root.classList.add('mq-on');
    var base = $$(':scope > *', set), guard = 0;
    while (set.scrollWidth < Math.max(innerWidth, 1200) * 1.15 && guard++ < 10) base.forEach(function (n) { set.appendChild(n.cloneNode(true)); });
    track.appendChild(set.cloneNode(true));
    track.style.setProperty('--mqd', Math.round(set.scrollWidth / 46) + 's');
  });

  /* ---- big headlines: one mask per word ---- */
  safe('split', function () {
    $$('[data-split]').forEach(function (h) {
      var text = h.textContent.trim();
      h.setAttribute('aria-label', text);
      h.innerHTML = text.split(/\s+/).map(function (w, i) { return '<span class="w" aria-hidden="true"><span class="wi" style="--i:' + i + '">' + w + '</span></span>'; }).join(' ');
    });
  });

  /* ---- the colour field: words light up as you scroll ---- */
  var state = $('[data-light]'), lws = [], lit = -1;
  safe('light', function () {
    if (!state || still) return;
    var text = state.textContent.trim();
    state.setAttribute('aria-label', text);
    state.innerHTML = text.split(/ +/).map(function (w) { return '<span class="lw" aria-hidden="true">' + w + '</span>'; }).join(' ');
    lws = $$('.lw', state);
    state.classList.add('dim');
  });

  /* ---- smooth scrolling ---- */
  safe('lenis', function () {
    if (!window.Lenis || still) return;
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true });
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  });
  safe('anchors', function () {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var t = document.getElementById(a.getAttribute('href').slice(1));
      if (!t) return;
      e.preventDefault();
      var navh = parseFloat(getComputedStyle(root).getPropertyValue('--navh')) || 68;
      if (lenis) lenis.scrollTo(t, { offset: -(navh + 26), duration: 1.2 });
      else t.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
      if (t.id === 'presale') setTimeout(function () { var f = $('#f-name'); if (f && fine && !$('#presale-form').hidden) f.focus({ preventScroll: true }); }, 1300);
    });
  });

  /* ---- scroll work: reveals (with catch-up), card scale, the stack, the lit words ---- */
  var rv = $$('.rv'), films = $$('.film'), ncs = $$('.nc'), stack = $('.stack'), hero = $('.hero');
  function reveal() {
    var vh = innerHeight;
    // catch-up: at the end of the page (or in a full-page capture) everything is shown
    var end = vh > 2400 || scrollY + vh >= document.documentElement.scrollHeight - 4;
    rv.forEach(function (el) { if (!el.classList.contains('in') && (end || el.getBoundingClientRect().top < vh * 0.94)) el.classList.add('in'); });
  }
  function frame() {
    ticking = false;
    reveal();
    if (still) return;
    var vh = innerHeight, vw = innerWidth;
    // film cards grow a little as they come up
    var cols = vw < 600 ? 2 : 3;
    films.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 400) return;
      var p = clamp((vh - r.top - (i % cols) * 46) / (vh * 0.6), 0, 1);
      el.style.setProperty('--s', (0.9 + 0.1 * (1 - Math.pow(1 - p, 3))).toFixed(4));
    });
    // night cards: the one underneath steps back as the next covers it
    ncs.forEach(function (el, i) {
      var r = el.getBoundingClientRect(), next = ncs[i + 1], cov = 0;
      if (next) cov = clamp(1 - (next.getBoundingClientRect().top - r.top - 12) / r.height, 0, 1);
      el.style.setProperty('--s', (1 - 0.05 * cov).toFixed(4));
      el.style.setProperty('--b', (1 - 0.5 * cov).toFixed(3));
      var c = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.setProperty('--py', (clamp(c, -1, 1) * -4).toFixed(2) + '%');
    });
    // hero films push in slightly while the hero leaves
    if (stack && hero) stack.style.setProperty('--z', (1 + 0.14 * clamp(scrollY / Math.max(hero.offsetHeight, 1), 0, 1)).toFixed(4));
    // lit words
    if (lws.length) {
      var sr = state.getBoundingClientRect();
      var n = Math.round(clamp((vh * 0.86 - sr.top) / (sr.height + vh * 0.36), 0, 1) * lws.length);
      if (n !== lit) { lws.forEach(function (w, i) { w.classList.toggle('on', i < n); }); lit = n; }
    }
  }
  var ticking = false;
  function tick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  safe('scroll', function () {
    addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', tick);
    addEventListener('load', tick);
    tick(); setTimeout(tick, 400); setTimeout(tick, 1600);
  });

  /* ---- videos play only while they are on screen ---- */
  var seen = new Set();
  function playV(v) { if (still || lbOpen) return; if (v.dataset.src && !v.getAttribute('src')) v.src = v.dataset.src; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  safe('videos', function () {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { seen.add(e.target); playV(e.target); } else { seen.delete(e.target); e.target.pause(); }
      });
    }, { threshold: 0.2 });
    $$('main video').forEach(function (v) { io.observe(v); });
    document.addEventListener('visibilitychange', function () { seen.forEach(function (v) { if (document.hidden) v.pause(); else playV(v); }); });
  });

  /* ---- the film player ---- */
  safe('player', function () {
    var dlg = $('#lb'), video = $('#lb-video'), stage = $('.lb-stage'), chips = $('#lb-chips');
    if (!dlg || !video) return;
    var cur = null;
    function show(id, fmt) {
      var film = FILMS[id]; if (!film) return;
      if (!film.f[fmt]) fmt = Object.keys(film.f)[0];
      cur = id;
      $('#lb-name').textContent = film.name; $('#lb-kind').textContent = film.kind; $('#lb-dur').textContent = film.dur; $('#lb-line').textContent = film.line;
      stage.style.setProperty('--ar', FMT[fmt][1]);
      video.poster = film.f[fmt][1]; video.src = film.f[fmt][0]; video.muted = true;
      chips.innerHTML = Object.keys(film.f).map(function (k) { return '<button type="button" class="chip' + (k === fmt ? ' on' : '') + '" data-lb-fmt="' + k + '"' + (k === fmt ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + FMT[k][0] + '</button>'; }).join('');
      if (!dlg.open) {
        if (typeof dlg.showModal !== 'function') { location.href = film.f[fmt][0]; return; }
        lbOpen = true; seen.forEach(function (v) { v.pause(); });
        if (lenis) lenis.stop();
        dlg.showModal();
      }
      if (!still) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    }
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-film], [data-lb-fmt], [data-lb-close]') : null;
      if (!t) { if (e.target === dlg) dlg.close(); return; }
      if (t.hasAttribute('data-lb-close')) dlg.close();
      else if (t.hasAttribute('data-lb-fmt')) show(cur, t.getAttribute('data-lb-fmt'));
      else show(t.getAttribute('data-film'), t.getAttribute('data-fmt'));
    });
    dlg.addEventListener('close', function () {
      video.pause(); video.removeAttribute('src'); video.load();
      lbOpen = false; if (lenis) lenis.start();
      seen.forEach(playV);
    });
  });

  /* ---- cursor pill over the film cards ---- */
  safe('cursor', function () {
    var cur = $('.cur');
    if (!cur || !fine || still) return;
    var x = -200, y = -200, tx = x, ty = y, run = false;
    function loop() {
      x += (tx - x) * 0.22; y += (ty - y) * 0.22;
      cur.style.setProperty('--x', x.toFixed(1) + 'px'); cur.style.setProperty('--y', y.toFixed(1) + 'px');
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.3) requestAnimationFrame(loop); else run = false;
    }
    addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      var on = !!(e.target.closest && e.target.closest('.card, .film-media'));
      if (on && !cur.classList.contains('on')) { x = tx; y = ty; }
      cur.classList.toggle('on', on);
      if (!run) { run = true; requestAnimationFrame(loop); }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { cur.classList.remove('on'); });
    addEventListener('scroll', function () { cur.classList.remove('on'); }, { passive: true });
  });

  /* ---- nav: mark the section you are in ---- */
  safe('nav', function () {
    if (!('IntersectionObserver' in window)) return;
    var links = {}; $$('.nav-links a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var a = links[e.target.id]; if (a) a.classList.toggle('on', e.isIntersecting); });
    }, { rootMargin: '-50% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  });

  /* ---- FAQ ---- */
  safe('faq', function () {
    $$('.qa').forEach(function (qa, i) {
      var b = $('.qa-q', qa);
      var set = function (open) { qa.classList.toggle('open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); };
      b.addEventListener('click', function () { set(!qa.classList.contains('open')); });
      if (i === 0) set(true);
    });
  });

  /* ---- presale form: a demo, it sends nothing ---- */
  safe('form', function () {
    var form = $('#presale-form'), done = $('#presale-done');
    if (!form || !done) return;
    var name = $('#f-name'), email = $('#f-email');
    function check(input, msg, ok) {
      var bad = !ok; input.setAttribute('aria-invalid', bad ? 'true' : 'false');
      $('#' + input.getAttribute('aria-describedby')).textContent = bad ? msg : '';
      return !bad;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = check(name, 'Add a first name.', name.value.trim().length > 0);
      var b = check(email, 'That email does not look right.', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim()));
      if (!a) { name.focus(); return; }
      if (!b) { email.focus(); return; }
      $('[data-done-name]', done).textContent = name.value.trim().split(/\s+/)[0].slice(0, 18);
      form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
    });
    [name, email].forEach(function (i) { i.addEventListener('input', function () { if (i.getAttribute('aria-invalid') === 'true') { i.setAttribute('aria-invalid', 'false'); $('#' + i.getAttribute('aria-describedby')).textContent = ''; } }); });
    $('[data-form-reset]', done).addEventListener('click', function () { form.reset(); done.hidden = true; form.hidden = false; name.focus({ preventScroll: true }); });
  });

  /* ---- ready (the screenshot tool waits for this) ---- */
  var ready = function () { root.classList.add('ready'); tick(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready); else ready();
})();
