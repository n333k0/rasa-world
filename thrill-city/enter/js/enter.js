/* Thrill City 2027 · Enter. Plain script, no libraries.
   URL switches: ?offer=presale|ticket|upgrade|drink|plusone · ?intro=1 (force) / ?intro=0 (skip) · ?date=1 (tentative date on)
   For review only: ?step=night (open step 3), ?yes=all or ?yes=coasters,techno (preset picks), ?at=2.4 (freeze the intro at a time). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const qs = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- the offer ---------- */
  // Only "presale" is real. The others are concepts: no odds, no winners, nothing promised.
  const OFFERS = {
    presale: { h: 'First access to presale', p: 'Sign up and the presale link reaches you before general sale opens. Dates and prices are to be announced.',
      done: 'This is where your presale spot gets confirmed.' },
    ticket: { concept: true, h: 'Win a pair of tickets', p: 'The idea: everyone who signs up for presale goes into one draw for a pair of tickets. The prize, the dates and the rules are not set.',
      done: 'If the draw goes ahead, this sign-up would be your entry. No draw is running yet.' },
    upgrade: { concept: true, h: 'Skip the line once', p: 'The idea: presale sign-ups get one express pass, good for one skip on one coaster. Which rides and how many passes are not set.',
      done: 'If this goes ahead, your pass would arrive with your presale link. No passes exist yet.' },
    drink: { concept: true, h: 'First round on us', p: 'The idea: presale sign-ups get one drink token for the bar, cocktail or mocktail. How it is redeemed is not set.',
      done: 'If this goes ahead, your drink token would come with your ticket. No tokens exist yet.' },
    plusone: { concept: true, h: 'Bring a friend', p: 'The idea: your sign-up comes with one extra presale code to pass on. How many codes go out is not set.',
      done: 'If this goes ahead, your extra code would arrive with your presale link. No codes exist yet.' },
  };
  const offerKey = OFFERS[qs.get('offer')] ? qs.get('offer') : 'presale';
  const offer = OFFERS[offerKey];
  $('#offer-h').textContent = offer.h;
  $('#offer-p').textContent = offer.p;
  $('#offer-tag').hidden = !offer.concept;
  $('#done-offer').textContent = offer.done;

  if (qs.get('date') === '1') {   // the date is tentative and off by default
    $('#tk-date').hidden = false;
    $('#fly-loop').src = '../campaign/out/p-loop-story.jpg';
    $('#fly-marq').src = '../campaign/out/p-marq-story.jpg';
  }

  /* ---------- masked word reveals (the static page is complete; this only refines) ---------- */
  function split(el) {
    let i = 0;
    [...el.childNodes].forEach((n) => {
      if (n.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', i++);
        const s = document.createElement('span'); s.textContent = part; w.append(s); frag.append(w);
      });
      n.replaceWith(frag);
    });
  }
  const rvs = $$('.rv');
  rvs.forEach(split);
  const io = 'IntersectionObserver' in window && !reduce
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' })
    : null;
  function watch() {
    rvs.forEach((el) => { if (el.classList.contains('in')) return; if (io && el.offsetParent) io.observe(el); else if (!io) el.classList.add('in'); });
    // catch-up: anything already above the fold line never stays hidden
    setTimeout(() => rvs.forEach((el) => { if (el.offsetParent && el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }), 900);
  }

  /* ---------- sound: a soft heartbeat, synthesised, off until asked for ---------- */
  const soundBtn = $('#sound');
  let ctx = null, master = null, soundOn = false;
  function thump(level = 1) {
    if (!soundOn || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + .01;
    [[0, 88, .5], [.17, 70, .32]].forEach(([d, f, g]) => {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t + d); o.frequency.exponentialRampToValueAtTime(40, t + d + .2);
      a.gain.setValueAtTime(.0001, t + d); a.gain.exponentialRampToValueAtTime(g * level, t + d + .014); a.gain.exponentialRampToValueAtTime(.0001, t + d + .3);
      o.connect(a).connect(master); o.start(t + d); o.stop(t + d + .34);
    });
  }
  if (window.AudioContext || window.webkitAudioContext) {
    soundBtn.hidden = false;
    soundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      soundOn = !soundOn;
      if (soundOn && !ctx) {   // created inside the click, so the browser allows it
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain(); master.gain.value = .55;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
        master.connect(lp).connect(ctx.destination);
      }
      if (ctx) (soundOn ? ctx.resume() : ctx.suspend()).then(() => { if (soundOn) thump(.8); }).catch(() => {});
      soundBtn.setAttribute('aria-pressed', String(soundOn));
      $('[data-sound-state]').textContent = soundOn ? 'on' : 'off';
    });
  }

  /* ---------- the phrase intro ---------- */
  const intro = $('#intro'), skipBtn = $('#skip'), beatsEl = $('#beats');
  const behind = [$('#main'), $('#bar'), $('.foot'), $('.skiplink')];
  const T = 6750, EXIT = 6200;                       // ms: whole intro, moment the panel leaves
  const EO = 'cubic-bezier(.16,1,.3,1)', EI = 'cubic-bezier(.7,0,.84,0)', EIO = 'cubic-bezier(.76,0,.24,1)';
  const BEATS = [                                     // l: lines on a wide screen, p: lines on a tall one
    { at: 120, out: 1480, gap: 110, l: [['When', 'the', 'world'], ['sleeps,']], p: [['When', 'the'], ['world'], ['sleeps,']] },
    { at: 1800, out: 3020, gap: 130, acc: true, l: [['The', 'park'], ['awakens.']], p: [['The', 'park'], ['awakens.']] },
    { at: 5050, out: 0, gap: 150, l: [['Hold', 'tight.']], p: [['Hold'], ['tight.']] },
  ];
  let anims = [], timers = [], playing = false, built = false;
  const lock = (on) => behind.forEach((el) => { if (el) el.inert = on; });
  if (root.classList.contains('intro-on')) lock(true);   // the calm screen is already up while the poster face loads

  function build() {
    const tall = innerHeight > innerWidth * 1.05;
    $$('.beat-words', beatsEl).forEach((b) => b.remove());
    BEATS.forEach((b) => {
      const el = document.createElement('div'); el.className = 'beat beat-words'; b.el = el; b.words = [];
      (tall ? b.p : b.l).forEach((line, li, all) => {
        const ln = document.createElement('p'); ln.className = 'ln' + (b.acc && li === all.length - 1 ? ' acc' : '');
        line.forEach((word) => { const w = document.createElement('span'); w.className = 'w'; const s = document.createElement('span'); s.textContent = word; w.append(s); ln.append(w); b.words.push(s); });
        el.append(ln);
      });
      beatsEl.append(el);
    });
    built = true; fit();
  }
  // every line is set as wide as the screen allows, then the stack is scaled to fit the height
  function fit() {
    if (!built) return;
    const W = Math.min(innerWidth * .92, 1600), H = innerHeight * .66;
    BEATS.forEach((b) => {
      const lns = $$('.ln', b.el);
      lns.forEach((l) => { l.style.fontSize = '100px'; });
      let sizes = lns.map((l) => Math.min(100 * W / l.offsetWidth, H * .62 / .9));
      const total = sizes.reduce((a, s) => a + s * .95, 0);
      if (total > H) sizes = sizes.map((s) => s * H / total);
      lns.forEach((l, i) => { l.style.fontSize = sizes[i].toFixed(1) + 'px'; });
    });
  }
  function kf(el, frames) {   // frames: [ms, properties, easing to the next frame]
    const k = frames.map(([t, p, e]) => Object.assign({ offset: Math.min(1, t / T) }, p, e ? { easing: e } : {}));
    if (k[0].offset > 0) k.unshift(Object.assign({ offset: 0 }, frames[0][1]));
    if (k[k.length - 1].offset < 1) k.push(Object.assign({ offset: 1 }, frames[frames.length - 1][1]));
    anims.push(el.animate(k, { duration: T, fill: 'both' }));
  }
  const DOWN = { transform: 'translateY(135%)' }, HOME = { transform: 'translateY(0)' }, UP = { transform: 'translateY(-135%)' };

  function playIntro() {
    if (playing) return;
    playing = true;
    try { sessionStorage.setItem('tc-enter-intro', '1'); } catch (e) {}
    root.classList.add('intro-on'); scrollTo(0, 0);
    lock(true);
    build();
    anims = [];
    BEATS.forEach((b) => {
      b.words.forEach((s, i) => {
        const tin = b.at + i * b.gap, f = [[tin, DOWN, EO], [tin + 480, HOME]];
        if (b.out) f.push([b.out + i * 25, HOME, EI], [b.out + i * 25 + 240, UP]);
        kf(s, f);
      });
      kf(b.el, [[b.at, { transform: 'scale(1.07)' }, EO], [b.at + 900, { transform: 'scale(1)' }]]);
    });
    // pictures: the sleeping sky, then the park wipes in from below, then a dark scrim for the logo
    kf($('.ib-1'), [[0, { transform: 'scale(1.14)' }, 'cubic-bezier(.2,.6,.3,1)'], [2200, { transform: 'scale(1)' }]]);
    kf($('.ib-2'), [[1650, { clipPath: 'inset(100% 0 0 0)', transform: 'scale(1.16)' }, EO], [2250, { clipPath: 'inset(0% 0 0 0)', transform: 'scale(1.1)' }, 'linear'], [EXIT, { clipPath: 'inset(0% 0 0 0)', transform: 'scale(1.02)' }]]);
    kf($('.ib-scrim'), [[3150, { clipPath: 'inset(100% 0 0 0)' }, EO], [3600, { clipPath: 'inset(0% 0 0 0)' }]]);
    // the real logo, wiped in from below and out through the top
    kf($('#beat-logo img'), [[3300, { clipPath: 'inset(100% 0 0 0)', transform: 'translateY(14%)' }, EO], [3950, { clipPath: 'inset(0% 0 0 0)', transform: 'translateY(0)' }],
      [4740, { clipPath: 'inset(0% 0 0 0)', transform: 'translateY(0)' }, EI], [4990, { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(-12%)' }]]);
    kf($('#beat-logo .w > span'), [[3680, DOWN, EO], [4160, HOME], [4720, HOME, EI], [4940, UP]]);
    kf($('.intro-line i'), [[0, { transform: 'scaleX(0)' }], [EXIT, { transform: 'scaleX(1)' }]]);
    kf(intro, [[EXIT, { transform: 'translateY(0)' }, EIO], [T, { transform: 'translateY(-100%)' }]]);

    const at = parseFloat(qs.get('at'));
    if (!isNaN(at)) { anims.forEach((a) => { a.pause(); a.currentTime = Math.min(T - 1, at * 1000); }); return; }   // review: a still frame
    timers = [140, 1820, 3320, 5070].map((t, i) => setTimeout(() => thump(i === 3 ? 1 : .8), t));
    timers.push(setTimeout(endIntro, T + 30));
  }
  function endIntro() {
    if (!playing && !root.classList.contains('intro-on')) return;   // also works before the first beat has started
    playing = false;
    timers.forEach(clearTimeout); timers = [];
    anims.forEach((a) => a.cancel()); anims = [];
    const hadFocus = intro.contains(document.activeElement) || document.activeElement === skipBtn;
    root.classList.remove('intro-on');
    lock(false);
    if (hadFocus) $(root.dataset.step === 'night' ? '#night-h' : '#pick-h').focus({ preventScroll: true });
    watch();
  }
  intro.addEventListener('click', endIntro);                                   // tap anywhere
  skipBtn.addEventListener('click', (e) => { e.stopPropagation(); endIntro(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') endIntro(); });
  addEventListener('resize', () => { if (playing) fit(); });
  const replay = $('#replay');
  if (!reduce) { replay.hidden = false; replay.addEventListener('click', playIntro); }

  /* ---------- step 2: the choices ---------- */
  const cards = $$('.card'), bar = $('#bar'), goBtn = $('#continue');
  const picks = new Map();
  const yeses = () => cards.filter((c) => picks.get(c.dataset.id) === 'yes');
  function setPick(card, val) {
    const id = card.dataset.id, next = picks.get(id) === val ? null : val;   // pressing the lit button again clears it
    if (next) picks.set(id, next); else picks.delete(id);
    if (next) card.dataset.state = next; else delete card.dataset.state;
    $$('[data-pick]', card).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === next)));
    if (next === 'yes') thump(.7);
    updateBar();
  }
  function updateBar() {
    const n = yeses().length;
    $('#bar-n').textContent = n;
    $('#bar-txt').textContent = n === 0 ? 'Say yes to one to continue' : n === 1 ? 'yes so far' : 'yeses so far';
    bar.classList.toggle('has', n > 0);
    goBtn.setAttribute('aria-disabled', String(n === 0));
    goBtn.firstChild.textContent = n === 0 ? 'Continue ' : 'See your night ';
  }
  cards.forEach((card) => card.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) setPick(card, b.dataset.pick); }));
  goBtn.addEventListener('click', () => {
    if (yeses().length) { goNight(false); return; }
    bar.classList.remove('nudge'); void bar.offsetWidth; bar.classList.add('nudge');   // nothing chosen yet: point at the message
  });
  $('#show-all').addEventListener('click', () => goNight(true));
  const fitBar = () => root.style.setProperty('--barh', bar.offsetHeight + 'px');
  addEventListener('resize', fitBar);

  /* ---------- step 3: your night ---------- */
  function fillTicket(all) {
    const list = all ? cards : yeses();
    $('#tk-h').textContent = all ? 'The whole night' : 'You said yes to';
    $('#night-lede').textContent = all ? 'Here is everything on offer.' : 'Here is what you said yes to.';
    const ol = $('#tk-list'); ol.textContent = '';
    list.forEach((c, i) => {
      const li = document.createElement('li'), n = document.createElement('span'), t = document.createElement('span');
      n.className = 'n'; n.textContent = String(i + 1).padStart(2, '0'); t.className = 't'; t.textContent = c.dataset.title;
      li.append(n, t); ol.append(li);
    });
    ol.toggleAttribute('data-many', list.length > 6);
    $('#tk-n').textContent = String(list.length).padStart(2, '0');
    $('#tk-word').textContent = all ? 'in all' : list.length === 1 ? 'yes' : 'yeses';
  }
  function show(step, focus) {
    root.dataset.step = step;
    scrollTo(0, 0);
    const sec = $('#' + step);
    if (!reduce) { sec.classList.remove('entering'); void sec.offsetWidth; sec.classList.add('entering'); }
    $$('.rv', sec).forEach((el) => el.classList.remove('in'));
    watch(); fitBar();
    if (focus) $(step === 'night' ? '#night-h' : '#pick-h').focus({ preventScroll: true });
  }
  function goNight(all, push = true) {
    fillTicket(all);
    if (push) history.pushState({ step: 'night', all }, '', '#night');
    show('night', true);
  }
  $('#back').addEventListener('click', (e) => { e.preventDefault(); if (history.state && history.state.step === 'night') history.back(); else { history.replaceState(null, '', location.pathname + location.search); show('pick', true); } });
  addEventListener('popstate', (e) => { if (e.state && e.state.step === 'night') goNight(e.state.all, false); else show('pick', true); });

  /* ---------- the demo sign-up: nothing leaves the page, nothing is stored ---------- */
  const form = $('#form'), done = $('#done'), share = $('#share');
  const fName = $('#f-name'), fEmail = $('#f-email');
  function check(input, msg) {
    const err = $('#' + input.getAttribute('aria-describedby'));
    err.textContent = msg; input.setAttribute('aria-invalid', String(!!msg));
    return !msg;
  }
  const vName = () => check(fName, fName.value.trim() ? '' : 'Tell us your first name.');
  const vEmail = () => check(fEmail, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fEmail.value.trim()) ? '' : 'That email does not look right.');
  fName.addEventListener('input', () => { if (fName.getAttribute('aria-invalid') === 'true') vName(); });
  fEmail.addEventListener('input', () => { if (fEmail.getAttribute('aria-invalid') === 'true') vEmail(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = vName(), b = vEmail();
    if (!a) { fName.focus(); return; }
    if (!b) { fEmail.focus(); return; }
    const name = fName.value.trim().slice(0, 24);
    $('#done-name').textContent = name ? ', ' + name : '';
    form.hidden = true; done.hidden = false; share.classList.add('on');
    done.focus({ preventScroll: true });
    thump(1);
    watch();
  });
  $('#reset').addEventListener('click', () => { form.reset(); done.hidden = true; form.hidden = false; share.classList.remove('on'); fName.focus({ preventScroll: true }); });

  /* ---------- share ---------- */
  const copyBtn = $('#copy'), copyOut = $('#copy-out');
  const shareUrl = location.origin + location.pathname + (offerKey === 'presale' ? '' : '?offer=' + offerKey);
  copyBtn.addEventListener('click', async () => {
    let ok = false;
    try { await Promise.race([navigator.clipboard.writeText(shareUrl), wait(900).then(() => { throw new Error('slow'); })]); ok = true; } catch (e) {
      try { const ta = document.createElement('textarea'); ta.value = shareUrl; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.append(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e2) {}
    }
    copyBtn.textContent = ok ? 'Link copied' : 'Copy the link';
    copyOut.textContent = ok ? shareUrl : 'Copy it from here: ' + shareUrl;
    if (ok) setTimeout(() => { copyBtn.textContent = 'Copy the link'; }, 2400);
  });

  /* ---------- a little life: the picture drifts as you scroll ---------- */
  if (!reduce) {
    const imgs = $$('.bg-img'); let tick = false;
    addEventListener('scroll', () => { if (tick) return; tick = true; requestAnimationFrame(() => { tick = false; const y = Math.max(-innerHeight * .045, -scrollY * .03); imgs.forEach((im) => { im.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)'; }); }); }, { passive: true });
  }

  /* ---------- start ---------- */
  const preset = qs.get('yes');
  if (preset && preset !== 'all') cards.forEach((c) => { if (preset.split(',').includes(c.dataset.id)) setPick(c, 'yes'); });
  updateBar(); fitBar();
  if (root.dataset.step === 'night') { fillTicket(!yeses().length); history.replaceState({ step: 'night', all: !yeses().length }, '', location.href); }
  try { history.scrollRestoration = 'manual'; } catch (e) {}

  const fontsReady = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('400 100px Anton'), wait(1600)]).catch(() => {}) : Promise.resolve();
  fontsReady.then(() => {
    if (root.classList.contains('intro-on')) playIntro(); else watch();
    fitBar();
    root.classList.add('ready');
  });
})();
