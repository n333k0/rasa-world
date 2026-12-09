// RASA World concept: the lists the page builds from (logos, moments, cases). Every image is RASA's own, loaded from
// rasaworld.com; each subject appears once on the page (Thrill City and Pier Play photos live in their universes).
(() => {
  const R = 'https://rasaworld.com';
  // every brand on Tristan's Atelier page (2026-12-09: "make sure all the logos are there"), in his order, then the newer
  // ones on rasaworld.com. A path starting with "local:" is one of this site's own files (L.A. Comic Con, cut from his page).
  const LOGOS = [
    ['/assets/logo-01-DZCC9xT9.svg', 'Dom Pérignon'], ['/assets/logo-05-C6PciuE7.svg', 'Kirgo'],
    ['/assets/logo-honeybirdette-D5xiYCtl.webp', 'Honey Birdette'], ['/assets/logo-playboy-BgjDph_v.webp', 'Playboy'],
    ['local:assets/img/final/logos/logo-lacomiccon.webp', 'L.A. Comic Con'], ['/assets/logo-cocacola-4LufY7pb.webp', 'Coca-Cola'],
    ['/__l5e/assets-v1/542f8518-3b28-4a9a-9c49-eba0a5047ee5/logo-oakley.webp', 'Oakley'], ['/assets/logo-hornitos-CnqmGS2z.webp', 'Hornitos'],
    ['/assets/logo-haku-CojirZ36.webp', 'Haku Vodka'], ['/assets/logo-196-D3HaoAe0.webp', '-196 Vodka Seltzer'],
    ['/assets/logo-vitaminwater-C7W6XLjo.webp', 'Vitaminwater'], ['/assets/logo-six-CR2wz6Dq.webp', 'Six Flags Magic Mountain'],
    ['/assets/logo-07-eBOm7Brk.webp', 'Rivian'], ['/assets/logo-09-DDKYYC6E.svg', 'Moët & Chandon'],
    ['/assets/logo-10-OrgLCHE_.svg', 'Aston Martin'], ['/assets/logo-11-GUM3paBh.svg', 'SoundCloud'],
    ['/assets/logo-pioneer-DaCm5N56.webp', 'Pioneer DJ'], ['/assets/logo-lafw-DM3Ie9aH.webp', 'LA Fashion Week'],
    ['/assets/logo-hawkemedia-white-C1XveWkB.webp', 'Hawke Media'], ['/assets/logo-bioderma-DCXUeg0X.webp', 'Bioderma'],
    ['/assets/logo-hlorenzo-box-BZl_FP8N.webp', 'H. Lorenzo'], ['/assets/logo-100thieves-BovwdfpI.svg', '100 Thieves'],
    ['/__l5e/assets-v1/f656fd19-a2dc-4a6b-83ad-25ea6c7e59d8/logo-sony-white.webp', 'Sony'],
    ['/__l5e/assets-v1/e067a2d3-1663-4d2c-80a5-61990d7ab217/logo-topo-chico-white.webp', 'Topo Chico'],
    ['/__l5e/assets-v1/b5329180-12fb-444a-9298-5edd58da1bf6/logo-silk-the-rich-solid-white.webp', 'Silk the Rich'],
    ['/__l5e/assets-v1/6b7e84cb-3acd-4130-a106-2caec6041c45/logo-sports-research-white.webp', 'Sports Research'],
    ['/__l5e/assets-v1/c0b7036f-4e60-4264-b591-b42babeb9a48/logo-fun-guy-white.webp', 'Fun Guy'],
    ['/__l5e/assets-v1/0ca3f14a-6334-4d75-9c64-f8816b40b3a3/logo-mr-pibb-white.webp', 'Mr Pibb'],
  ];
  // the wall of moments; `main` is the one that fills the screen first
  const MOMENTS = [
    ['/assets/gallery-1-CS34uoOq.webp', 'Candlelit Vibes'],
    ['/assets/gallery-2-BWx7be6z.webp', 'Goddess Hour'],
    ['/assets/gallery-3-DtZvYu6H.webp', 'Neon Nights'],
    ['/assets/gallery-4-BgxMr3gP.webp', 'Electric Soul'],
    ['/assets/gallery-lacc-BqGUZ9Zz.webp', 'LA Comic Con'],
    ['/assets/gallery-5-DGEtzWCb.webp', 'Future Vision'],
    ['/__l5e/assets-v1/3122c96b-074b-4156-9708-3e03bc4cc5cf/rasa-purple-stage.webp', 'RASA Main Stage', 'main'],
    ['/__l5e/assets-v1/92f360ab-ca24-40be-ae3e-4c767de8239d/pier-play-seahorse.webp', 'Pier Play Creatures'],
    ['/assets/gallery-6-BwHXiwlQ.webp', 'Stage Takeover'],
    ['/__l5e/assets-v1/049d8989-030d-4067-9c39-43d199b8ff82/rasa-red-lasers.webp', 'Laser Storm'],
    ['/assets/gallery-7-DFsBW9ve.webp', 'Festival Magic'],
    ['/assets/gallery-8-fIX-X96N.webp', 'Crowd Energy'],
    ['/assets/gallery-venue-C9Y8klu-.webp', 'Cathedral Vibes'],
  ];
  // every case links to its own page (round 3: pages/case-<slug>.html, built from rasaworld.com's case studies); all 12
  const CASES = [
    ['Santa Monica Pier, CA', 'Hawkefest 2026', 'A Renaissance takeover of the Santa Monica Pier', '/__l5e/assets-v1/eb0d7f7a-d5ab-4af2-aa88-7bb977730846/hawkefest-card.webp', 'hawkefest-2026'],
    ['H. Lorenzo, Los Angeles', 'H. Lorenzo', 'Mowalola × Miss Sixty launch', '/__l5e/assets-v1/bcb95da5-9a0b-455c-b3c2-0acde9cf8035/hlorenzo-mowalola-cover.webp', 'hlorenzo-mowalola-miss-sixty'],
    ['Mountain View', 'Google', 'Visitor Experience: Endless Summer Festival', '/assets/case-google--RZdNVEq.webp', 'google-visitor-experience'],
    ['Los Angeles', 'Portalverse', "L.A. Comic Con's official closing", '/assets/case-portalverse-Bd66J1Ry.webp', 'portalverse'],
    ['Miami', 'Delta', '80 years of service in Miami', '/__l5e/assets-v1/b7ca131a-774d-4bf6-88e0-feae76b0970a/delta-hero-collage.webp', 'delta'],
    ['Los Angeles', 'Honey Birdette × Playboy', "'Club Honey'", '/assets/case-honeybirdette-Cv8kaL8w.webp', 'honey-birdette'],
    ['Santa Monica Pier', 'Pier Play', 'Day-to-night on the Santa Monica Pier', '/assets/case-pierplay-BB06VCA4.webp', 'pier-play'],
    ['Six Flags Magic Mountain', 'Thrill City', 'Roller coasters and music, two nights', '/assets/case-sixflags-DLY0lQ8i.webp', 'thrill-city'],
    ['W Hotel Hollywood', 'LA Fashion Week 2025', 'The official afterparty', '/assets/case-lafw-C8hyXqqN.webp', 'lafw'],
    ['Nightingale, Los Angeles', 'ClickUp', 'LA Tech Week closing party', '/assets/clickup-3-BnDIYDXu.webp', 'clickup'],
    ['Los Angeles, CA', 'Rivian', 'During Frieze Los Angeles', '/assets/case-rivian-CJPJIk3o.webp', 'rivian'],
    ['Six Flags Magic Mountain', 'Aston Martin Galpin', 'A private brand experience', '/assets/astonmartin-3-BaHCbhlY.webp', 'aston-martin'],
  ];
  const BASE = document.documentElement.classList.contains('inner') ? '' : document.documentElement.classList.contains('final') ? (document.querySelector('meta[name="rw-base"]')?.content || '/') + 'pages/' : 'pages/';   // inner pages live in pages/
  const ROOT = document.documentElement.classList.contains('inner') ? '../' : (document.querySelector('meta[name="rw-base"]')?.content || '');
  const src = p => p.startsWith('local:') ? ROOT + p.slice(6) : R + p;
  window.RASA_LOGOS = LOGOS.map(([p, alt]) => ({ src: src(p), alt }));

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // final site (2026-12-09, client: "make the brands two lines"): two tracks share the logos, one moving each way
  const tracks = [...document.querySelectorAll('[data-logos]')];
  tracks.forEach((track, t) => {
    const mine = tracks.length > 1 ? LOGOS.filter((_, i) => i % tracks.length === t) : LOGOS;
    for (let k = 0; k < 2; k++) {                    // two copies so the marquee loops without a seam
      const set = el('div', 'logos-set'); if (k) set.setAttribute('aria-hidden', 'true');
      mine.forEach(([p, alt]) => { const i = el('img'); i.src = src(p); i.alt = k ? '' : alt; i.loading = 'eager'; i.decoding = 'async'; if (!k) i.fetchPriority = 'high'; set.append(i); });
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
    MOMENTS.splice(MOMENTS.findIndex(m => m[1] === 'LA Comic Con'), 1, ['/assets/stats-google-hd-t8VwnFEH.webp', 'Endless Summer Festival', 'main']);
  }
  window.RASA_MOMENTS = MOMENTS.map(([src, name]) => ({ src: R + src, name }));
  // final site: the carousel takes the client's new photos (Drive folder, 2026-12-02), served from this site
  if (document.documentElement.classList.contains('final')) {
    const F = (document.querySelector('meta[name="rw-base"]')?.content || '/') + 'assets/img/final/carousel/';
    window.RASA_MOMENTS = [
      ['pier-play-day2-4', 'Pier Play at night'], ['finca-delica-73', 'The white lotus'], ['l1010929', 'Under the RASA neon'],
      ['thrill-city-6662', 'Thrill City'], ['rasa-23-carles', 'Golden hour, Ibiza'], ['dsc07807', 'Chandelier set'],
      ['img-0459', 'Portalverse'], ['finca-delica-62', 'Floating stage'], ['pier-play-andrew-5', 'Lasers over the pier'],
      ['blondish-eiffel', 'Eiffel Tower'], ['google-esf-380', 'Endless Summer'], ['img-2859', 'Rooftop in red'],
      ['thrill-city-6294', 'Laser helmet'], ['dsc-234', 'On stage'], ['rasa-afters-2279', 'The pier carousel'],
      ['finca-delica-60', 'Cherry headpiece'], ['img-1436', 'Delta 80 Years, Miami'], ['398a8900', 'RASA after dark'],
      ['main9', 'Into the fog'], ['comic-con', 'L.A. Comic Con'],
    ].map(([f, name]) => ({ src: F + f + '.webp', name }));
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
  document.querySelectorAll('[data-logos-wall]').forEach(w => LOGOS.forEach(([p, alt]) => { const i = el('img'); i.src = src(p); i.alt = alt; i.loading = 'lazy'; w.append(i); }));
})();
