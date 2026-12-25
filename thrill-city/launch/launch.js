// Thrill City launch pages. One page, eight moments: index.html?p=presale|live|24h|tier|sale|last|out|lineup
// Every word lives in moments.js; this file draws it, fits the first screen and runs the film.
// Extras: ?date=1 shows the tentative date, ?end=2027-01-01T20:00 sets the countdown, ?still=1 keeps the film on its poster.
(() => {
  const qs = new URLSearchParams(location.search);
  const $ = (s) => document.querySelector(s);
  const MO = '../motion/out/', LO = '../loops/out/';
  const { M: P, STOPS, NIGHT, TIERS, DATE, WHAT } = window.TC_SALE;

  // Films. Every film has words and the logo baked in somewhere, so each entry is a part of a film with neither,
  // framed with zoom (from an anchor) so the centre stays readable. wide = landscape screens, tall = phones.
  const F = {
    lift: {   // The drop: the climb up the lift hill
      wide: { src: MO + 'the-drop-wide.mp4', poster: 'posters/lift-wide.jpg', from: .1, to: 2.25, rate: .55, zoom: 1.42, dip: 1 },
      tall: { src: MO + 'the-drop-story.mp4', poster: 'posters/lift-tall.jpg', from: .1, to: 2.25, rate: .55, zoom: 1.4, dip: 1 } },
    rings: {  // The drop: through the three rings
      wide: { src: MO + 'the-drop-wide.mp4', poster: 'posters/rings-wide.jpg', from: 2.7, to: 5.3, rate: .8, zoom: 1.42, dip: 1 },
      tall: { src: MO + 'the-drop-story.mp4', poster: 'posters/rings-tall.jpg', from: 2.7, to: 5.1, rate: .8, zoom: 1.4, dip: 1, dim: .5 } },
    ride: {   // The drop: the whole ride, faster
      wide: { src: MO + 'the-drop-wide.mp4', poster: 'posters/rings-wide.jpg', from: .1, to: 5.3, rate: 1.3, zoom: 1.42, dip: 1 },
      tall: { src: MO + 'the-drop-story.mp4', poster: 'posters/rings-tall.jpg', from: .1, to: 5.1, rate: 1.3, zoom: 1.4, dip: 1 } },
    eclipse: { // The Marquee flyer in motion: only the band with the eclipse and the coaster (its words and logo sit above and below)
      wide: { src: MO + 'pick-marq-story.mp4', poster: 'posters/eclipse.jpg', py: '40.5%', oy: '50%', zoom: 1.2, from: .2, to: 7.8, dip: 1, dim: .4, solid: '8%', fade: '60%' },
      tall: { src: MO + 'pick-marq-story.mp4', poster: 'posters/eclipse.jpg', py: '50%', ox: '76.5%', oy: '41.4%', zoom: 3.33, from: .2, to: 7.8, dip: 1, dim: .36, solid: '12%', fade: '64%' } },
    moon: {   // The Loop flyer in motion: only the band with the moon and the lower arc of the ring, before its words arrive
      wide: { src: MO + 'pick-loop-story.mp4', poster: 'posters/moon.jpg', py: '74%', oy: '50%', zoom: 1.2, from: 1.8, to: 4.0, rate: .7, dip: 1, dim: .3 },
      tall: { src: MO + 'pick-loop-story.mp4', poster: 'posters/moon.jpg', py: '50%', ox: '54%', oy: '73%', zoom: 3.4, from: 1.8, to: 4.0, rate: .7, dip: 1, dim: .26 } },
    station: { // After hours: the light strikes on over the waiting car (the sign itself is out of frame)
      wide: { src: MO + 'after-hours-story-clean.mp4', poster: 'posters/station-lit.jpg', py: '66%', zoom: 1 },
      tall: { src: MO + 'after-hours-story-clean.mp4', poster: 'posters/station-lit.jpg', zoom: 1.55, ox: '43%', solid: '6%' } },
    dark: {   // After hours: the dark station, the light catches twice and fails
      wide: { src: MO + 'after-hours-story-clean.mp4', poster: 'posters/station-dark.jpg', py: '66%', zoom: 1, from: 0, to: 1.32, rate: .5, grade: 'saturate(.7)', dim: .3 },
      tall: { src: MO + 'after-hours-story-clean.mp4', poster: 'posters/station-dark.jpg', zoom: 1.55, ox: '43%', solid: '6%', from: 0, to: 1.32, rate: .5, grade: 'saturate(.7)', dim: .25 } },
    streaks: { // Heartbeat loop: the light above the logo
      wide: { src: LO + 'heartbeat.mp4', poster: 'posters/streaks.jpg', py: '0%', oy: '0%', zoom: 2.25, dim: .46, tint: .72, grade: 'blur(8px) brightness(2)' },
      tall: { src: LO + 'heartbeat.mp4', poster: 'posters/streaks.jpg', py: '0%', oy: '0%', zoom: 3.9, dim: .46, tint: .72, solid: '10%', fade: '60%', grade: 'blur(5px) brightness(2)' } },
  };

  // where the subject sits in each picture when a phone crops it wide (percent from the top)
  const CROP = { scream: 38, helmet: 38, couple: 30, 'chrome-grip': 40, 'bumper-car': 40, 'red-boots': 40, 'fairy-swing': 45, 'prism-rider': 26, 'speaker-coaster': 66, 'ferris-vinyl': 44, headphones: 45, 'crowd-rainbow': 40, moth: 42, snake: 16, 'poppy-la': 30, bubble: 42, 'carousel-horse': 24, 'cherries-red': 66, 'poppy-track': 26 };

  const key = P[qs.get('p')] ? qs.get('p') : 'presale';
  const p = P[key];
  const root = document.documentElement;
  root.dataset.p = key;
  root.style.setProperty('--acc', `var(${p.acc})`);
  root.style.setProperty('--acc-h', `var(${p.hover || p.acc})`);
  document.title = `Thrill City · ${p.name} · Internal preview`;

  // ---------- words ----------
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let wi = 0;
  const head = $('#head');
  head.innerHTML = p.h.map((line, n) => `<span class="ln${n ? ' acc' : ''}">` + line.split(' ').map((w) => `<span class="w"><i style="--i:${wi++}">${esc(w)}</i></span>`).join(' ') + '</span>').join('');
  document.querySelectorAll('[data-cta]').forEach((el) => { el.textContent = p.cta; });
  $('#small').textContent = p.small;
  $('#why').innerHTML = `<span class="s">${esc(WHAT)}</span> <span class="s">${esc(p.why)}</span>`;
  $('#m-l').textContent = p.l; $('#m-r').textContent = p.r; $('#m-a').textContent = p.a; $('#m-b').textContent = p.b;
  const mc = $('#m-c');
  if (p.c.clock) mc.innerHTML = '<span class="clock" role="timer" aria-label="Time left, sample clock">24:00:00</span>';
  else if (p.c.ladder) mc.innerHTML = '<ul class="ladder" aria-label="Ticket tiers">' + TIERS.map(([n, st, c]) => `<li class="${c}">${n}${n === 'Final' ? '' : ' · ' + st.replace('Open now', 'Now')}</li>`).join('') + '</ul>';
  else mc.textContent = p.c;
  const giant = $('#giant');
  let gi = 0;
  giant.innerHTML = [...p.giant].map((ch) => ch === ' ' ? '<span class="gs"></span>' : `<span class="gl"><i style="--i:${gi++}">${esc(ch)}</i></span>`).join('');
  $('#cur-a').textContent = p.cur[0]; $('#cur-b').textContent = p.cur[1];

  // ---------- second part ----------
  const li = (html, i, cls) => `<li${cls ? ` class="${cls}"` : ''} data-in style="--i:${i}">${html}</li>`;
  $('#how-t').innerHTML = p.how.t;
  $('#steps').innerHTML = p.how.steps.map(([t, d], i) => li(`<span class="n" aria-hidden="true">${i + 1}</span><p class="k">${['What you do', 'What you get', 'When'][i]}</p><h3>${t}</h3><p class="d">${d}</p>`, i)).join('');
  if (p.panel) {   // the clock, the ladder, what the list hears, how returns work
    const n = p.panel, box = $('#panel');
    const left = n.clock ? '<span class="big clockbig" aria-hidden="true">24:00:00</span>' : `<h3 class="t-poster">${n.t}</h3>`;
    const right = n.ladder ? '<ol class="rows tiers">' + TIERS.map(([a, b, c], i) => `<li class="${c}" style="--tw:${64 + i * 12}%"><b>${a}</b><span>${b}</span></li>`).join('') + '</ol>'
      : '<ul class="rows">' + n.rows.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('') + '</ul>';
    box.innerHTML = `<div>${left}<p class="pp">${n.p}</p></div>${right}`; box.hidden = false; box.dataset.in = '';
  }
  // the sale as a coaster line: x and y in percent of the plot, the train is at "now"
  const PT = [[10, 82], [30, 61], [50, 34], [70, 20], [90, 80]];
  const SEG = ['M0 180 L100 180', 'M100 180 C170 180 230 162 300 134', 'M300 134 C370 106 430 92 500 75', 'M500 75 C570 58 630 44 700 44', 'M700 44 C800 44 800 176 900 176', 'M900 176 L1000 176'];
  const on = (i) => (i <= p.now ? ' on' : '');
  $('#ride').innerHTML = `<svg viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true">${PT.map(([x, y]) => `<path class="leg" d="M${x * 10} ${y * 2.2} V220"/>`).join('')}${SEG.map((d, i) => `<path class="rail${on(i)}" d="${d}"/>`).join('')}${SEG.map((d) => `<path class="gap" d="${d}"/>`).join('')}</svg>
    <ol class="stops">${STOPS.map((s0, i) => {
      const [t, d] = (p.stops && p.stops[i]) || s0, st = i < p.now ? 'Done' : i === p.now ? (key === 'out' ? 'Waitlist open' : key === 'lineup' ? 'Open now' : 'Now') : i === 4 && DATE.startsWith('May') ? DATE : 'To be announced';
      return `<li class="${i < p.now ? 'done' : i === p.now ? 'here' : ''}"${i === p.now ? ' aria-current="step"' : ''}><h3>${t}${i === p.now ? ` <span class="m-flag">${p.here}</span>` : ''}</h3><p>${d}</p><p class="st">${st}</p></li>`; }).join('')}</ol>
    <div class="plot stops-plot" aria-hidden="true">${PT.map(([x, y], i) => `<span class="${i < p.now ? 'done' : i === p.now ? 'here' : ''}"><i class="dot2" style="--x:${x};--y:${y}"></i>${i === p.now ? `<b class="flag" style="--x:${x};--y:${y}">${p.here}</b>` : ''}</span>`).join('')}</div>`;
  $('#night-t').innerHTML = NIGHT.t; $('#night-p').textContent = NIGHT.p;
  $('#pics').innerHTML = NIGHT.items.map(([t, d], i) => li(`<img src="img/${p.pics[i]}.jpg" alt="" loading="lazy" decoding="async" style="object-position:50% ${CROP[p.pics[i]] ?? 50}%"><div><h3 class="t-poster">${t}</h3><p>${d}</p></div>`, i)).join('');
  $('#faq').innerHTML = p.faq.map(([q, a], i) => `<div data-in style="--i:${i % 2}"><dt>${q}</dt><dd>${a}</dd></div>`).join('');
  $('#close-i').src = `img/${p.close[0]}.jpg`; $('#close-i').style.setProperty('--cx', ({ 'w-saturn': 88, 'w-ocean': 84, 'w-jungle': 10, 'w-eclipse-red': 88, 'w-lilac-clouds': 72 }[p.close[0]] ?? 50) + '%'); $('#close-t').textContent = p.close[1];
  $('#also').textContent = p.also[0]; $('#also').href = p.also[1];
  $('#ft-date').textContent = DATE;

  // ---------- countdown (24h): a sample clock unless ?end= gives a real time ----------
  const clocks = document.querySelectorAll('.clock, .clockbig');
  if (clocks.length) {
    const given = Date.parse(qs.get('end') || '');
    const end = Number.isFinite(given) ? given : Date.now() + 24 * 3600 * 1000 - 1000;
    const two = (n) => String(n).padStart(2, '0');
    const draw = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); const t = `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; clocks.forEach((c) => { c.textContent = t; }); };
    draw(); setInterval(draw, 1000);
  }

  // ---------- fitting: the headline never wider than the screen, the big word exactly as wide as the screen ----------
  // Full-page screenshot tools stretch the window to the page height: keep one screen at the height it had.
  const hero = $('.hero'), page = $('.page');
  let sane = innerHeight <= 2000 ? innerHeight : 900;
  const pin = () => { if (innerHeight <= 2000) { sane = innerHeight; root.style.removeProperty('--hh'); } else root.style.setProperty('--hh', sane + 'px'); };
  pin();
  const H = () => page.clientHeight;
  const tall = () => innerWidth <= 1100 && innerWidth / H() <= .8;
  let metrics = null;
  function measureFont() {   // where Anton's capitals sit inside a line of height 1em
    const c = document.createElement('canvas').getContext('2d');
    c.font = `400 200px ${getComputedStyle(giant).fontFamily}`;
    const m = c.measureText('HNE');
    const asc = m.fontBoundingBoxAscent / 200, desc = m.fontBoundingBoxDescent / 200, cap = m.actualBoundingBoxAscent / 200;
    const base = (1 - (asc + desc)) / 2 + asc;
    const word = p.giant, a = c.measureText(word[0]), z = c.measureText(word[word.length - 1]);
    metrics = { cap, top: base - cap, bottom: 1 - base, lsb: -a.actualBoundingBoxLeft / 200, rsb: (z.width - z.actualBoundingBoxRight) / 200 };
    giant.style.setProperty('--gt', metrics.top.toFixed(4));
    giant.style.setProperty('--gb', metrics.bottom.toFixed(4));
    giant.style.setProperty('--gl', metrics.lsb.toFixed(4));   // side bearings of the first and last letter, so the ink (not the letter box) meets the margins
    giant.style.setProperty('--gr', metrics.rsb.toFixed(4));
  }
  function fitHead() {
    head.style.fontSize = '';
    const fs = parseFloat(getComputedStyle(head).fontSize);
    const cs = getComputedStyle(hero);
    const avail = hero.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    let w = 0; head.querySelectorAll('.ln').forEach((l) => { w = Math.max(w, l.getBoundingClientRect().width); });
    if (w > avail) head.style.fontSize = (fs * avail / w).toFixed(2) + 'px';
  }
  function fitGiant(share) {  // share = how much of the screen height the capitals may take
    giant.style.fontSize = '0px';
    const room = giant.clientWidth - 1;                      // the screen minus the side margins
    giant.style.fontSize = '100px';
    let nat = 0; for (const el of giant.children) nat += el.getBoundingClientRect().width;
    const byWidth = room / (nat / 100 - metrics.lsb - metrics.rsb);
    const byHeight = H() * share / metrics.cap;
    giant.style.fontSize = Math.min(byWidth, byHeight).toFixed(2) + 'px';   // if height wins, the letters spread out to keep the full width
    return byWidth * metrics.cap / H();              // the share the word would take at its natural width
  }
  function fit() {
    if (!metrics) measureFont();
    hero.classList.remove('tight');
    fitHead();
    let share = tall() ? .3 : .5;
    share = Math.min(share, fitGiant(share));
    const barEl = $('.bar'), btn = $('#cta'), midEl = $('.mid');
    const need = Math.max(12, H() * (tall() ? .015 : .026));          // least air above the headline and under the button
    const air = () => Math.min(head.getBoundingClientRect().top - barEl.getBoundingClientRect().bottom,
                               midEl.getBoundingClientRect().top - btn.getBoundingClientRect().bottom + 4);
    const bad = () => hero.scrollHeight > hero.clientHeight + 1 || page.scrollHeight > page.clientHeight + 1 || air() < need;
    let n = 0;
    for (; n < 2 && bad(); n++) { share -= .02; fitGiant(share); }   // a slightly lower big word first
    if (bad()) { hero.classList.add('tight'); fitHead(); }          // then a tighter headline block
    for (n = 0; n < 16 && bad(); n++) { share -= .02; fitGiant(share); }   // then let the letters spread instead of growing taller
  }

  // ---------- film ----------
  const film = $('.film'), v = film.querySelector('video');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const still = qs.get('still') === '1';
  const hold = qs.has('t') ? Math.max(0, parseFloat(qs.get('t')) || 0) : null;   // ?t=1.5 holds the film on that second (for checks)
  let cur = null, seen = true, raf = 0, blob = '';
  function setFilm() {
    const f = F[p.film][tall() ? 'tall' : 'wide'];
    if (f === cur) return; cur = f;
    const set = (k, val) => val == null ? film.style.removeProperty(k) : film.style.setProperty(k, val);
    set('--zoom', f.zoom); set('--ox', f.ox); set('--oy', f.oy); set('--px', f.px); set('--py', f.py); set('--grade', f.grade);
    set('--dim', f.dim); set('--solid', f.solid); set('--fade', f.fade); set('--tint', f.tint);
    v.poster = f.poster;
    v.loop = f.to == null;
    if (calm.matches || still) { v.removeAttribute('src'); v.load(); return; }   // motion off: the poster is the picture
    const at = hold != null ? hold : f.from || 0;
    const open = (url, last) => {
      v.src = url + '#t=' + at;   // start at the part we use
      v.addEventListener('loadedmetadata', () => {
        if (cur !== f) return;
        const n = v.seekable.length, canSeek = n > 0 && v.seekable.end(n - 1) > 1;
        if (!canSeek && !last) {  // a plain file server without byte ranges: the film cannot jump, so take the whole file first
          fetch(f.src).then((r) => r.blob()).then((b) => { if (cur !== f) return; if (blob) URL.revokeObjectURL(blob); blob = URL.createObjectURL(b); open(blob, true); }).catch(() => {});
          return;
        }
        v.defaultPlaybackRate = v.playbackRate = f.rate || 1;
        if (Math.abs(v.currentTime - at) > .15) v.currentTime = at;
        sync();
      }, { once: true });
    };
    open(f.src, false);
  }
  function check() {   // loop only the part we use; dip through black at the seam so the cut is soft
    if (!cur || cur.to == null || v.seeking) return;
    const t = v.currentTime;
    if (t >= cur.to || t < (cur.from || 0) - .25) v.currentTime = cur.from || 0;
    else if (cur.dip && t >= cur.to - .3 * v.playbackRate) film.classList.add('dip');
  }
  function watch() { raf = 0; if (v.paused) return; check(); raf = requestAnimationFrame(watch); }
  v.addEventListener('timeupdate', check);   // still runs where animation frames are held back (background frames)
  v.addEventListener('seeked', () => film.classList.remove('dip'));
  v.addEventListener('playing', () => { if (!raf) raf = requestAnimationFrame(watch); });
  function sync() {
    const go = !calm.matches && !still && hold == null && !document.hidden && seen && v.getAttribute('src');
    if (go) { const pr = v.play(); if (pr) pr.catch(() => {}); } else v.pause();
  }
  document.addEventListener('visibilitychange', sync);
  calm.addEventListener('change', () => { cur = null; setFilm(); sync(); });
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); }).observe(film);

  // ---------- sign-up sheet: a demo, nothing leaves the page ----------
  const sheet = $('#sheet'), cta = $('#cta'), openers = document.querySelectorAll('[data-sheet]'); let from = cta;
  const form = $('#sh-f'), email = $('#sh-e'), ask = $('#sh-ask'), done = $('#sh-done');
  const S = p.sheet;
  $('#sh-t').textContent = S[0]; $('#sh-p').textContent = S[1]; $('#sh-b').textContent = S[2]; $('#sh-dt').textContent = S[3];
  $('#sh-dp').textContent = S[4];
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  openers.forEach((b) => b.addEventListener('click', () => {
    from = b;
    ask.hidden = false; done.hidden = true; form.reset();
    if (typeof sheet.showModal === 'function') sheet.showModal(); else sheet.setAttribute('open', '');
    root.classList.add('sheet-open'); root.classList.remove('cur');
    if (fine.matches) email.focus(); else $('#sh-x').focus();
  }));
  const shut = () => { if (sheet.open) sheet.close(); };
  $('#sh-x').addEventListener('click', shut);
  $('#sh-ok').addEventListener('click', shut);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) shut(); });   // a tap on the backdrop
  sheet.addEventListener('close', () => { root.classList.remove('sheet-open'); from.focus({ preventScroll: true }); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    form.reset();                      // the address is dropped here: no request, no storage
    ask.hidden = true; done.hidden = false; $('#sh-dt').focus();
  });

  // ---------- cursor piece: the ring sits on the pointer, the pill trails it ----------
  const ring = $('.cur-ring'), pill = $('.cur-pill');
  let mx = 0, my = 0, px = 0, py = 0, craf = 0, first = true;
  function trail() {
    craf = 0;
    const k = calm.matches ? 1 : .08;
    px += (mx - px) * k; py += (my - py) * k;
    pill.style.transform = `translate3d(${(px + 20).toFixed(1)}px, ${(py + 20).toFixed(1)}px, 0)`;
    if (Math.abs(mx - px) + Math.abs(my - py) > .3) craf = requestAnimationFrame(trail);
  }
  if (fine.matches) {
    addEventListener('mousemove', (e) => {
      if (root.classList.contains('sheet-open')) return;
      mx = e.clientX; my = e.clientY;
      if (first) { px = mx; py = my; first = false; }
      ring.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      const inFirst = e.target.closest && e.target.closest('.first');   // the custom cursor belongs to the first screen only
      root.classList.toggle('cur', !!inFirst); if (!inFirst) return;
      const t = e.target.closest ? e.target.closest('a, button') : null;
      root.classList.toggle('on-cta', t === cta);
      root.classList.toggle('on-link', !!t && t !== cta);
      if (!craf) craf = requestAnimationFrame(trail);
    }, { passive: true });
    document.addEventListener('mouseleave', () => { root.classList.remove('cur'); first = true; });
  }

  // ---------- second part: blocks slide up as they arrive. Before that, and with motion off, they are simply there. ----------
  if ('IntersectionObserver' in window && !calm.matches) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px 40px 0px' });
    document.querySelectorAll('.more [data-in]').forEach((el) => io.observe(el));
  }

  // ---------- go ----------
  let rt = 0, started = false, size = '';
  const refit = () => { const k = page.clientWidth + 'x' + H(); if (k === size) return; size = k; setFilm(); fit(); };   // a phone's address bar sliding away changes nothing here
  addEventListener('resize', () => { pin(); clearTimeout(rt); rt = setTimeout(refit, 60); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (started) { clearTimeout(rt); rt = setTimeout(refit, 60); } }).observe(page);
  setFilm();
  const fonts = document.fonts ? Promise.all([document.fonts.load('400 80px Anton'), document.fonts.load('900 40px Archivo'), document.fonts.load('500 12px Archivo'), document.fonts.ready]) : Promise.resolve();
  const start = () => { if (started) { metrics = null; fit(); return; } started = true; fit(); size = page.clientWidth + 'x' + H(); root.classList.add('ready'); if (location.hash.length > 1) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); } };
  fonts.then(start, start);
  setTimeout(start, 2500);   // never wait on a slow font: show the page, then refit when the font lands
  // for the checks
  window.__launch = { key, promos: Object.keys(P), fit };
})();
