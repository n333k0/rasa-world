// RASA World inner pages (round 3, 2026-11-18): smooth scroll, the menu, reveals and the forms. No WebGL here.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement; root.classList.add('js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.3, wheelMultiplier: .75, touchMultiplier: .85, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  }

  // the header is a pill from the start; on a phone it opens into the menu
  const header = $('.site-header'), burger = $('.burger-btn');
  const setMenu = open => {
    header.setAttribute('data-anim', ''); header.toggleAttribute('data-menu', open);
    open ? lenis?.stop() : lenis?.start(); root.style.overflow = open ? 'hidden' : '';
    burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger?.addEventListener('click', () => setMenu(!header.hasAttribute('data-menu')));
  addEventListener('keydown', e => e.key === 'Escape' && header.hasAttribute('data-menu') && setMenu(false));

  // sections fade up as they arrive
  const rv = $$('[data-rv]');
  if ('IntersectionObserver' in window && !reduced) {
    const ob = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ob.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    rv.forEach(s => ob.observe(s));
    // safety (12-16): a block taller than the screen must never stay hidden; anything already passed shows too
    let queued = false;
    const sweep = () => { queued = false; let left = 0; rv.forEach(s => { if (s.classList.contains('in')) return; if (s.getBoundingClientRect().top < innerHeight * .95) { s.classList.add('in'); ob.unobserve(s); } else left++; }); if (!left) removeEventListener('scroll', onScroll); };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('load', sweep); sweep();
  } else rv.forEach(s => s.classList.add('in'));

  // contact: the partnership question only shows for partnerships
  const topic = $('[data-form="contact"] select[name="topic"]');
  topic?.addEventListener('change', () => $$('[data-when]').forEach(f => f.classList.toggle('on', f.dataset.when === topic.value)));

  // forms: sent to RASA's inbox by forms.js

  // ---- final run (owner, 2026-12-09): everything centred, no hanging cards, headlines out of a mask, images in 3D ----

  // short copy under a centred title is centred too (long reading text stays left)
  $$('.pg-sec > .wrap:not(.pg-split) > :is(.pg-prose, .pg-lede), .pg-band > .wrap > :is(.pg-prose, .pg-lede)').forEach(el => {
    if (el.textContent.trim().length < 700) el.classList.add('pg-c');
  });

  // card grids: pick the column count that leaves no card alone on a row; a short last row sits in the middle
  const fit = g => {
    const n = g.children.length; if (!n) return;
    const W = g.clientWidth, gap = parseFloat(getComputedStyle(g).columnGap) || 16;
    const min = g.classList.contains('pg-press') ? 300 : g.classList.contains('c2') && !g.querySelector('.pg-icard') ? 280 : 250;
    const max = Math.max(1, Math.min(4, n, Math.floor((W + gap) / (min + gap))));
    let cols = max;
    if (n % max) {
      const exact = [max - 1].filter(c => c >= 2 && n % c === 0)[0];
      if (exact) cols = exact;
      else { let best = -1; for (let c = max; c >= 2; c--) { const f = (n % c || c) / c; if (f > best + .001) { best = f; cols = c; } } }
    }
    g.style.setProperty('--cols', cols); g.dataset.cols = cols;
  };
  const grids = $$('.pg-grid');
  grids.forEach(fit);
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(es => es.forEach(e => fit(e.target))); grids.forEach(g => ro.observe(g)); }

  // headlines rise out of a mask, line by line
  const heads = $$('.pg-h1, .pg-sec .pg-h2, .pg-band .pg-h2');
  const split = h => {
    const walk = node => [...node.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const parts = c.textContent.split(/(\s+)/); const frag = document.createDocumentFragment();
        parts.forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'mw';
          const i = document.createElement('span'); i.className = 'mi'; i.textContent = t; w.append(i); frag.append(w);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
    });
    walk(h);
    h.classList.add('mask');
  };
  const lines = h => {   // stagger by line once the fonts are in, so the lines are the real ones
    let top = null, line = -1, k = 0;
    h.querySelectorAll('.mw').forEach(w => { if (Math.abs(w.offsetTop - (top ?? -99)) > 4) { top = w.offsetTop; line++; k = 0; } w.style.setProperty('--d', (line * 110 + k++ * 14) + 'ms'); });
  };
  if (!reduced) {
    heads.forEach(split);
    heads.forEach(lines); document.fonts?.ready.then(() => heads.forEach(lines));
    const show = h => requestAnimationFrame(() => h.classList.add('up'));
    if ('IntersectionObserver' in window) {
      const ho = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(e.target); ho.unobserve(e.target); } }), { threshold: .2 });
      heads.forEach(h => ho.observe(h));
    } else heads.forEach(show);
  }

  // owner (12-15, "subtle animations in the text, like Nights of Wonder"): eyebrows draw their letters in, the intro
  // copy drifts up after its headline. Transform, opacity and letter-spacing only, once each.
  if (!reduced && 'IntersectionObserver' in window) {
    const soft = $$('.pg .eyebrow, .pg .pg-k, .pg-hero .pg-lede, .pg-hero .pg-prose, .pg-band .pg-prose, .pg-sec > .wrap > .pg-lede');
    soft.forEach(el => { el.classList.add('rise'); if (el.matches('.eyebrow, .pg-k')) el.classList.add('rise-k');
      const hero = el.closest('.pg-hero, .pg-band'); if (hero && el.matches('.pg-lede, .pg-prose')) el.style.setProperty('--rd', '260ms'); });
    const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); so.unobserve(e.target); } }), { threshold: .15 });
    soft.forEach(el => so.observe(el));
  }

  // images: they arrive tilted back in 3D and settle; under a mouse they lean toward it
  const pics = $$('.pg-icard .pg-ph:not([data-tfx]), .pg-media, .pg-shot');
  if (!reduced) {
    pics.forEach(p => p.classList.add('tilt'));
    if ('IntersectionObserver' in window) {
      const po = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('tilt-in'); po.unobserve(e.target); } }), { threshold: .12 });
      pics.forEach(p => po.observe(p));
    } else pics.forEach(p => p.classList.add('tilt-in'));
    if (matchMedia('(hover: hover)').matches) pics.forEach(p => {
      const host = p.closest('.pg-card') || p;
      host.addEventListener('pointermove', e => {
        const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        p.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg'); p.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
      });
      host.addEventListener('pointerleave', () => { p.style.setProperty('--ry', '0deg'); p.style.setProperty('--rx', '0deg'); });
    });
  }
})();
