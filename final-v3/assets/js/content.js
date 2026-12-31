// RASA World concept: the lists the page builds from (logos, moments, cases). Every image is RASA's own, loaded from
// rasaworld.com; each subject appears once on the page (Thrill City and Pier Play photos live in their universes).
(() => {
  // every image is the site's own copy (12-15): rasaworld.com will point at this site, so nothing may load from it
  const R = (document.documentElement.classList.contains('inner') ? '../' : (document.querySelector('meta[name="rw-base"]')?.content || '')) + '../final/assets/img/rw';
  // every brand on Tristan's Atelier page (2026-12-09: "make sure all the logos are there"), in his order, then the newer
  // ones on rasaworld.com. A path starting with "local:" is one of this site's own files (L.A. Comic Con, cut from his page).
  // owner (12-15): every logo is this site's own file, trimmed to its ink, and sized by how big it LOOKS, not by its
  // height: [file, name, width/height of the ink, how much of that box is ink]. A wide wordmark gets shorter, a compact
  // or light mark (100 Thieves, Hawke Media) gets taller, so all of them carry the same visual weight.
  // client round (12-24): cut Fun Guy, Silk the Rich, Rivian and Mr. Pibb; add Delta, Transamerica Pyramid Center, Cove Beach
  // and Santa Monica Pier (the last three once their logo files are in)
  const LOGOS = [
    ['dom-perignon.svg', 'Dom Pérignon', 4.3, .19], ['kirgo.svg', 'Kirgo', 7.55, .44], ['honey-birdette.webp', 'Honey Birdette', 4.37, .15],
    ['playboy.webp', 'Playboy', 3.01, .28], ['la-comic-con.webp', 'L.A. Comic Con', 2.15, .62], ['coca-cola.webp', 'Coca-Cola', 3.17, .34],
    ['oakley.webp', 'Oakley', 2.67, .28], ['hornitos.webp', 'Hornitos', 6.9, .33], ['haku-vodka.webp', 'Haku Vodka', 1.97, .27],
    ['196-vodka-seltzer.webp', '-196 Vodka Seltzer', 1.12, .41], ['vitaminwater.webp', 'Vitaminwater', 7.41, .43],
    ['six-flags-magic-mountain.webp', 'Six Flags Magic Mountain', 2.12, .27],
    ['moet-chandon.svg', 'Moët & Chandon', 9.33, .25], ['aston-martin.svg', 'Aston Martin', 4.38, .26], ['soundcloud.svg', 'SoundCloud', 8.31, .32],
    ['pioneer-dj.webp', 'Pioneer DJ', 2.11, .62], ['la-fashion-week.webp', 'LA Fashion Week', 2.68, .26], ['hawke-media.webp', 'Hawke Media', 2.82, .16],
    ['bioderma.webp', 'Bioderma', 5.04, .33], ['h-lorenzo.webp', 'H. Lorenzo', 4.69, .37], ['100-thieves.svg', '100 Thieves', 1.68, .25],
    ['sony.webp', 'Sony', 5.41, .44], ['topo-chico.webp', 'Topo Chico', 3.68, .36],
    ['sports-research.webp', 'Sports Research', 3.84, .23], ['delta.svg', 'Delta', 6.49, .29],
  ];
  // V3 (Ahmad, 12-28): only the most exciting names, the ones a guest would be glad to see next to us
  if (document.documentElement.classList.contains('fv3')) {
    const KEEP = ['Dom Pérignon', 'Moët & Chandon', 'Aston Martin', 'Playboy', 'Six Flags Magic Mountain', 'Delta', 'Sony', 'Coca-Cola', 'Oakley',
      'LA Fashion Week', '100 Thieves', 'Honey Birdette', 'SoundCloud', 'Pioneer DJ', 'H. Lorenzo', 'L.A. Comic Con'];
    LOGOS.splice(0, LOGOS.length, ...KEEP.map(n => LOGOS.find(l => l[1] === n)).filter(Boolean));
  }
  // optical size: about equal area (dampened), nudged by ink density; 1 = a 4:1 wordmark of average weight
  const K = (ar, d) => Math.min(1.6, Math.max(.68, Math.pow(4 / ar, .42) * Math.min(1.2, Math.max(.85, Math.pow(.3 / d, .25)))));
  const logoImg = ([f, alt, ar, d], hidden) => { const i = el('img'); i.src = ROOT + '../final/assets/img/final/logos/brands/' + f; i.alt = hidden ? '' : alt;
    i.width = Math.round(ar * 60); i.height = 60; i.style.setProperty('--k', K(ar, d).toFixed(3)); i.decoding = 'async'; return i; };
  // the wall of moments; `main` is the one that fills the screen first
  const MOMENTS = [
    ['/gallery-1-CS34uoOq.webp', 'Candlelit Vibes'],
    ['/gallery-2-BWx7be6z.webp', 'Goddess Hour'],
    ['/gallery-3-DtZvYu6H.webp', 'Neon Nights'],
    ['/gallery-4-BgxMr3gP.webp', 'Electric Soul'],
    ['/gallery-lacc-BqGUZ9Zz.webp', 'LA Comic Con'],
    ['/gallery-5-DGEtzWCb.webp', 'Future Vision'],
    ['/rasa-purple-stage.webp', 'RASA Main Stage', 'main'],
    ['/pier-play-seahorse.webp', 'Pier Play Creatures'],
    ['/gallery-6-BwHXiwlQ.webp', 'Stage Takeover'],
    ['/rasa-red-lasers.webp', 'Laser Storm'],
    ['/gallery-7-DFsBW9ve.webp', 'Festival Magic'],
    ['/gallery-8-fIX-X96N.webp', 'Crowd Energy'],
    ['/gallery-venue-C9Y8klu-.webp', 'Cathedral Vibes'],
  ];
  // every case links to its own page (round 3: pages/case-<slug>.html, built from rasaworld.com's case studies); all 12
  const CASES = [
    ['Santa Monica Pier, CA', 'Hawkefest 2026', 'A Renaissance takeover of the Santa Monica Pier', '/hawkefest-card.webp', 'hawkefest-2026'],
    ['H. Lorenzo, Los Angeles', 'H. Lorenzo', 'Mowalola × Miss Sixty launch', '/hlorenzo-mowalola-cover.webp', 'hlorenzo-mowalola-miss-sixty'],
    ['Mountain View', 'Google', 'Visitor Experience: Endless Summer Festival', '/case-google--RZdNVEq.webp', 'google-visitor-experience'],
    ['Los Angeles', 'Portalverse', "L.A. Comic Con's official closing", '/case-portalverse-Bd66J1Ry.webp', 'portalverse'],
    ['Miami', 'Delta', '80 years of service in Miami', '/delta-hero-collage.webp', 'delta'],
    ['Los Angeles', 'Honey Birdette × Playboy', "'Club Honey'", '/case-honeybirdette-Cv8kaL8w.webp', 'honey-birdette'],
    ['Santa Monica Pier', 'Pier Play', 'Day-to-night on the Santa Monica Pier', '/case-pierplay-BB06VCA4.webp', 'pier-play'],
    ['Six Flags Magic Mountain', 'Thrill City', 'Roller coasters and music, two nights', '/case-sixflags-DLY0lQ8i.webp', 'thrill-city'],
    ['W Hotel Hollywood', 'LA Fashion Week 2025', 'The official afterparty', '/case-lafw-C8hyXqqN.webp', 'lafw'],
    ['Nightingale, Los Angeles', 'ClickUp', 'LA Tech Week closing party', '/clickup-3-BnDIYDXu.webp', 'clickup'],
    ['Los Angeles, CA', 'Rivian', 'During Frieze Los Angeles', '/frieze-live-painting.webp', 'rivian'],
    ['Six Flags Magic Mountain', 'Aston Martin Galpin', 'A private brand experience', '/astonmartin-3-BaHCbhlY.webp', 'aston-martin'],
  ];
  const BASE = document.documentElement.classList.contains('inner') ? '' : document.documentElement.classList.contains('final') ? (document.querySelector('meta[name="rw-base"]')?.content || '/') + 'pages/' : 'pages/';   // inner pages live in pages/
  const ROOT = document.documentElement.classList.contains('inner') ? '../' : (document.querySelector('meta[name="rw-base"]')?.content || '');
  const src = p => p.startsWith('local:') ? ROOT + p.slice(6) : R + p;
  window.RASA_LOGOS = LOGOS.map(([f, alt]) => ({ src: ROOT + '../final/assets/img/final/logos/brands/' + f, alt }));

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // final site (2026-12-09, client: "make the brands two lines"): two tracks share the logos, one moving each way
  const tracks = [...document.querySelectorAll('[data-logos]')];
  tracks.forEach((track, t) => {
    const mine = tracks.length > 1 ? LOGOS.filter((_, i) => i % tracks.length === t) : LOGOS;
    for (let k = 0; k < 2; k++) {                    // two copies so the marquee loops without a seam
      const set = el('div', 'logos-set'); if (k) set.setAttribute('aria-hidden', 'true');
      mine.forEach(l => { const i = logoImg(l, k); i.loading = 'eager'; if (!k) i.fetchPriority = 'high'; set.append(i); });
      track.append(set);
    }
  });
  // both lines run at the same speed (owner, 2026-12-09): each loop's length sets its own duration
  const LOGO_SPEED = innerWidth < 720 ? 34 : 48;   // px per second
  const pace = () => tracks.forEach(t => { const tr = t.closest('.logos-track') || t; const w = tr.scrollWidth / 2; if (w > 0) tr.style.animationDuration = (w / LOGO_SPEED).toFixed(1) + 's'; });
  pace(); addEventListener('load', pace); addEventListener('resize', pace);
  tracks.forEach(t => t.querySelectorAll('img').forEach(i => i.addEventListener('load', pace, { once: true })));

  // v3 onwards (owner, 2026-11-12: the zoomed photo must be sharp): the photo that fills the screen is RASA's one HD frame
  // (1920 px, Google's Endless Summer Festival); the main stage joins the wall and L.A. Comic Con leaves it (Portalverse
  // already shows it)
  if (document.documentElement.classList.contains('v3')) {
    const i = MOMENTS.findIndex(m => m[2] === 'main'); MOMENTS[i] = [MOMENTS[i][0], MOMENTS[i][1]];
    MOMENTS.splice(MOMENTS.findIndex(m => m[1] === 'LA Comic Con'), 1, ['/stats-google-hd-t8VwnFEH.webp', 'Endless Summer Festival', 'main']);
  }
  window.RASA_MOMENTS = MOMENTS.map(([src, name]) => ({ src: R + src, name }));
  // final site: the carousel takes the client's new photos (Drive folder, 2026-12-02), served from this site
  if (document.documentElement.classList.contains('final')) {
    // client round (12-24): none of the photos of the "social entertainment" block above (they were repeated); paths are
    // relative to ../final/assets/img/
    const I = (document.querySelector('meta[name="rw-base"]')?.content || '/') + '../final/assets/img/';
    window.RASA_MOMENTS = [
      ['final/carousel/l1010929', 'Under the RASA neon'], ['final/cases/when-justice/05-when-neon', 'WHEN Justice, Pier Play'],
      ['rw/gallery-2-BWx7be6z', 'Goddess Hour'], ['final/carousel/img-0459', 'Portalverse'], ['final/cases/ibiza/03-venue-ibiza-7-hr', 'White Party, Ibiza'],
      ['rw/rasa-purple-stage', 'RASA Main Stage'], ['final/carousel/img-2859', 'Rooftop in red'], ['rw/gallery-4-BgxMr3gP', 'Electric Soul'],
      ['final/cases/cove-beach/01-venue-cove-2-hr', 'Cove Beach, Dubai'], ['rw/pier-play-seahorse', 'Pier Play Creatures'], ['final/carousel/dsc-234', 'On stage'],
      ['rw/gallery-venue-C9Y8klu-', 'Cathedral Vibes'], ['final/cases/transamerica/02-social-sf-event-clean', 'The Social SF, Transamerica'],
      ['rw/gallery-3-DtZvYu6H', 'Neon Nights'], ['final/carousel/img-1436', 'Delta 80 Years, Miami'], ['rw/gallery-6-BwHXiwlQ', 'Stage Takeover'],
      ['final/cases/ibiza/06-venue-ibiza-1-hr', 'Finca Delica, Ibiza'], ['rw/gallery-1-CS34uoOq', 'Candlelit Vibes'], ['final/carousel/pier-play-day2-4', 'Pier Play at night'],
      ['rw/gallery-7-DFsBW9ve', 'Festival Magic'],
    ].map(([f, name]) => ({ src: I + f + '.webp', name }));
  }
  const grid = document.querySelector('[data-moments]');
  if (grid) MOMENTS.forEach(([src, name, main]) => {
    const f = el('figure', 'mo' + (main ? ' mo-main' : ''));
    f.innerHTML = `<img src="${R + src}" alt="${name}" loading="${main ? 'eager' : 'lazy'}" decoding="async"><figcaption>${name}</figcaption>`;
    grid.append(f);
  });

  const list = document.querySelector('[data-cases]');
  if (list) CASES.forEach(([where, who, what, img, slug], n) => {
    const li = el('li', 'case');
    li.innerHTML = `<a href="${BASE}case-${slug}.html"${img ? ` data-img="${R + img}"` : ''}><span class="c-n">${String(n + 1).padStart(2, '0')}</span><span class="c-where">${where}</span><span class="c-t"><b>${who}</b> <span>${what}</span></span>${img ? `<img class="c-thumb" src="${R + img}" alt="" loading="lazy" decoding="async">` : ''}<svg class="ar" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4.2 3H9v4.8"/></svg></a>`;
    list.append(li);
  });

  // inner pages: a wall of every partner logo where rasaworld.com shows its logo marquee ("Trusted by")
  document.querySelectorAll('[data-logos-wall]').forEach(w => LOGOS.forEach(l => { const i = logoImg(l); i.loading = 'lazy'; w.append(i); }));
})();
