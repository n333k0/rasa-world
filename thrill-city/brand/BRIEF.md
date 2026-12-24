# Thrill City 2027: shared brief for everyone building a piece

Read this whole file before you write anything. It is the single source of truth for facts, look and rules.

## What we are making and why

Thrill City is RASA's after-hours takeover of a theme park near Los Angeles: roller coasters, house and techno on
several stages, art installations, 21+. It ran in 2024 and on March 22, 2025 (Six Flags Magic Mountain, sold out).
The next edition is being planned. **The goal of every piece is to sell tickets and grow followers**, starting with
presale sign-ups before the lineup is announced. The owner (Ahmad at RASA) likes the existing logo and the 2025
designs, so we build on that identity. The designer reviewing this work wants many versions,
real craft, more motion and "more thrill".

Everything here is an **internal preview for review**. Nothing is published to the public or sent to anyone.

## Facts (use exactly these; do not invent others)

**2027 edition: all tentative, nothing announced**
- Tentative date: Saturday, May 1, 2027. Possibly two days (May 1 + 2). Three stages. 21+.
- Venue, lineup, final dates, prices, ticket link: NOT confirmed. Use visible placeholders ("Venue TBA",
  "Lineup drops soon", "Artist Name", "Stage 01 / 02 / 03"). Never invent artist names, prices or a ticket URL.
- Working call to action: "Sign up for presale". Lead with "Thrill City" and "Los Angeles".
- Presale pieces leave out venue, artists, stage count and number of days. The date must be removable.

**2025 edition: real, usable as "last time" proof** (source: rasa.fyi event page, Flaunt)
- Saturday, March 22, 2025, 8 PM to 3 AM, Six Flags Magic Mountain, 26101 Magic Mountain Pkwy, Valencia, CA. 21+.
- Tagline: "When the world sleeps, the park awakens." Also: "We're back, thrill seekers."
- Lineup (A to Z): A-Trak, Birds of Mind, Colyn, Darius, DJ Harvey, Lara G, Malas, Masha Mar b2b Heidi Lawden,
  Mia Moretti, Parallelle, Rhye (acoustic set), Rony Seikaly, Shimza, WhoMadeWho (hybrid DJ set).
- Stages: Aurora Loop (with Rivian), Wild Wild RASA (with Kirgo), Thrill Seeker (RASA).
- Rides that ran: X2, Tatsu, Full Throttle, Viper, The New Revolution, Ninja, The Grand Carousel. VIP rode the
  Magic People Mover up to Wild Wild RASA. (X2 has since closed for good; do not promise it for 2027.)
- Art installations by: Olivia Steele (neon text), Maejor (a "Vibration Forest" of healing-frequency sound),
  Secular Sabbath (ambient calm area), Punkmetender (butterfly street art), Liquid PXL (LED sculpture, Los Angeles),
  Mr Dallars (could not be verified). Details and a California shortlist: `brand/data/artists.json`.
- Also: full bar, cocktails and mocktails, food trucks, hidden art and side quests. Season passes did not grant entry.
- Tables: reservations@rasa.world. Instagram: @rasa.us. Playlist: https://open.spotify.com/playlist/4f0cBMaVdUhEg54j5LUQJv
- Any page that shows the park, the 2025 lineup or the 2025 stages must say plainly, once, that it is a concept based
  on the 2025 edition and that the 2027 venue and lineup are to be confirmed.

## Look

- Tokens and fonts: link `brand/brand.css` (colours `--ink --cream --pink --cherry --teal --amber --violet`, fonts
  `--serif` Instrument Serif for headlines, `--caps` Montserrat for names and labels, `--mono` JetBrains Mono for
  details, `--body` Inter). Do not add other fonts or colours. The page background is `--ink` everywhere, one black.
- Three stages = three colour worlds: Stage 01 teal (Neon Jungle), Stage 02 amber (Gold Rush), Stage 03 violet.
- Headline voice: short ride commands in big serif, sentence case: "Hold tight", "After dark", "One more",
  "Eyes open", "Hands up", "Let go", "No brakes", "Turn it up", "Double drop". Details in small mono caps.
- **Logo (owner's rule, 2026-12-24): there is ONE logo, `brand/logo/thrill-city.png`, in its own colours.** It is a
  3D render with transparency: a gold coaster-track hat, the word "Thrill" as glossy rose neon with a cream core, and
  "CITY" in cream. 1322x1076 (ratio 1.2286). Also `thrill-city.webp`, `thrill-city-900.(png|webp)`,
  `thrill-city-480.(png|webp)` for the web. Rules:
  - Use only this file wherever the logo sits still. Never recolour it, never tint it with a CSS filter, never flatten it
    to one colour, never redraw it, never let an image model draw it. A soft dark `drop-shadow` for legibility is fine;
    a coloured glow is not.
  - The old variants (`logo-neon`, `logo-flat-*`, `logo-chrome-gpt`) are retired. Do not use them.
  - "CITY" is cream, so the logo only goes on backgrounds dark or saturated enough for it to read: ink, night
    pictures, deep colour. Never on white, cream, pale sky or a busy bright area. Check it by eye at final size.
  - Clear space: at least the height of the letters of "CITY" on every side. Minimum width about 120 px on screen.
  - In motion: animate the real image (reveal with masks, light sweeps, parallax, light spilling onto the scene), or use
    a 3D model that matches it in shape and colour and resolves to it. Its colours, sampled from the file:
    gold `#d6954c` (lit) / `#824816` (mid) / `#592a04` (shadow), rose `#e14e63` (lit) / `#981723` (mid) / `#740712`
    (shadow), cream `#fdfbea`.
  - RASA mark: `rasa-logo.svg` (uses currentColor; show it with a CSS mask as in `campaign/studio.css` `.rasa`).
- Pictures: `brand/img/*.jpg` (39 surreal photographs made for this brand, 1122x1402 portrait; names starting `w-` are
  wide 16:9). Sizes in `brand/img/_sizes.json`. Good heroes: `neon-loop-moon` (the pick), `eclipse-palms`,
  `chrome-grip`, `poppy-la`, `bubble`, `cherries-red`, `ferris-vinyl`, `bumper-car`, `moth`, `star-sky`, `helmet`,
  `fairy-swing`, `speaker-coaster`, `red-boots`, `snake`, `carousel-horse`, `headphones`, `crowd-rainbow`, `scream`,
  `couple`, `prism-rider`, `poppy-track`, `island-pink`. The pictures that contained a logo drawn by an image model
  (pendant, jackets, passes, the foil ticket, the alternative wordmarks, the entrance) were removed on 2026-12-24: one logo.
  Never repeat the same picture on one page. Never invent an image path: if it is not in the folder it does not exist.
- Video: `brand/video/reel-2025.mp4` (RASA's own 27 s vertical recap of 2025, 720x1280, with sound). Start it muted.
- Finished flyers (JPG, 1080 wide): `campaign/out/` (`p-*` presale, `l-*` lineup, `s-*` poster series, `o-*` on-sale status posts; `-feed` 4:5
  and `-story` 9:16). The owner chose two presale directions on 2026-12-24: `p-loop` (Loop) and `p-marq` (Marquee). Source: `campaign/index.html` (studio.js, studio.css).
- The live 3D park: `v2/` (floating island) and `v3/` (valley) share `v2/js/park.js`. It can be embedded with an
  iframe, e.g. `../v2/?shot=1&night=jungle&nologo` hides the UI; `&p=0.4` sets the ride progress 0..1.
  Real park data from OpenStreetMap: `v2/js/osm.js` (`EDGE`, `PATHS`, `CHAINS`), placed by `v2/js/parkmap.js`
  (`PARK`, `RIDES`, `RIDDEN`, `TOWERS`, `STAGE_SPOTS`). OSM needs the credit "© OpenStreetMap contributors".

## Motion studio (films, loops, 3D)

- The skill is at `~/.claude/skills/motion-studio/` (SKILL.md, `scripts/shoot.py`, `scripts/motion.py`,
  `assets/stage.html`, `references/`). Its loop is the method: brief, block out, look at your own frames, fix the most
  fake thing, repeat; one clock (`window.studio.seek(t)`), numbers for the motion, sound from the hit list.
- Libraries for films live in `motion/node_modules` (not committed; `cd motion && npm install`): three 0.187,
  postprocessing 6.39 (bloom, focus, grain), three.quarks 0.18 (sparks, smoke, trails), Rapier 0.21 (physics),
  GSAP 3.15 (timelines, type), Tone.js 15 (music and hits, rendered offline to WAV), lottie-web 5.13, three-gpu-pathtracer
  0.0.31 (+ three-mesh-bvh), gltfpack 1.3. Import them in a film page with an import map pointing at
  `/thrill-city/motion/node_modules/...` (the local server on port 8765 serves the repo root). Take one to three per
  film, none if plain three.js or HTML does it. A page that ships to the public site must not depend on `node_modules`:
  use a pinned CDN import map there, as `v2/index.html` does.
- Blender 4.5.6 LTS is installed (`blender` on PATH). Run it headless: `blender -b -P script.py` (the live MCP link is
  off). Machine: Intel i7-9750H, AMD Radeon Pro 5500M, 64 GB RAM, macOS: Eevee is fast, Cycles is slow, so time one
  frame before promising a film. Keep one script that rebuilds each scene.
- Not available here, do not try: LYGIA (noncommercial licence, this is paid client work), Genesis, Infinigen, UniRig
  (they need an NVIDIA GPU or a heavy Linux stack), Unreal, CesiumJS (needs a token and on-screen credits).
- Sound: no copyrighted music. Make it with Tone.js from the film's own hit list (see
  `references/sound-export.md`), aim near -14 LUFS, true peak at or below -1 dB, and say plainly that a person should
  listen before it is used.
- **The logo in films: `motion/shared/logo.js` (three.js) and `motion/shared/logo2d.js` (plain canvas).** Both draw the
  real logo image and can light it in parts, so a film can switch it on and still end on the exact file:
  `const maps = await loadLogo(); const logo = logoMesh(maps, widthInSceneUnits); setLogo(logo, { track, script, city,
  power, train, flick: [t, s, c], boost, off })`. `track` 0..1 lights the gold coaster track along the route a train
  would take, `train` 0..1 is a hot spot riding it (-1 = none), `script` 0..1 writes "Thrill" on, `city` 0..1 lights
  C, I, T, Y one by one, `off` is how visible the dead tubes are, `boost` > 1 pushes the cores for bloom. With
  everything at 1 and boost 1 it is exactly `brand/logo/thrill-city.png`. Also `trackPoint(maps, u, width)` (where the
  track is at ride position u, for carts, sparks and cameras), `maps.glow` (the logo's light, blurred, for spill),
  `flicker(t, amount, seed)` and `rng(seed)`. Flat films: `const logo = await mountLogo(canvas); logo.set({ ... })`.
  Every film's last frames show the logo fully lit, steady, at rest. Do not build another logo.
- **Sound: `motion/shared/sound.js`.** `window.studio.wav = () => score(duration, (k) => { k.hum(t0, t1); k.spark(t);
  k.thunk(t); k.clack(t); k.whoosh(t, len, level, dir); k.riser(t0, t1); k.boom(t); k.kick(t); k.hat(t); k.bass(t, note);
  k.chord(t, notes, len); k.ping(t, note); k.tap(t); k.air(t0, t1); })` renders a WAV of the exact film length
  (`shoot.py page.html --wav out.wav`). Use the film's own hit list. It comes out near -22 LUFS: bring it to -14 LUFS
  with `-af loudnorm=I=-14:TP=-1:LRA=11` in the final ffmpeg command. Add your own voices with `k.bus()` and `k.Tone`.
- **Where film files go:** the page in `motion/<film>/` (index.html plus its js; `README.md` with the brief, the numbers
  and the weak spots). Finished files in `motion/out/`: `<film>-story.mp4` (1080x1920), `<film>-feed.mp4` (1080x1350),
  `<film>-wide.mp4` (1920x1080), and a poster frame `<film>-<size>.jpg` taken from the MP4 at the moment the logo and
  the call to action are both on screen. Frames and drafts stay in your scratchpad, never in the repo.
- **Words on screen:** the film's last beat is the logo, then "Sign up for presale" as the button-like line, with
  "Los Angeles" and, only when the page gets `?date=1`, "May 1, 2027". Default is no date. Fonts and colours from
  `brand/brand.css`. Story size keeps the bottom 16% and the top 12% free of words (app chrome and the link sticker).
- Film sizes: 1080x1920 (Reels, Stories), 1080x1350 (feed), 1920x1080 (site hero, screens). H.264, yuv420p, faststart.
  Keep each MP4 under about 8 MB where you can; the repo is served from GitHub Pages.

## Rules (the reviewer checks these; a miss means a redo)

1. No fade-ins. Things whip in from a side or rise from below with a snappy ease (power4-like), fast. Nothing swings.
2. Content never depends on a scroll animation firing: the static page is complete; JS only refines.
3. Words are never cut or clipped, on desktop or at 390 px. Titles sit on at most 2 balanced lines
   (`text-wrap: balance`), no lone word on a line. No horizontal scrolling at any width.
4. No AI-sounding contrast copy ("It's not X. It's Y.", "Not just X", rule-of-three slogans). Write plain, specific,
   slightly cheeky lines. No em dashes.
5. A big picture always carries a headline, a button or content on top of it.
6. Everything that looks clickable does something real, or is plainly labelled as a demo.
7. Flat surfaces: cards get a very subtle fill, no drop shadows, no gradient panels. Only clickable things get a stroke.
8. Phones: several cards fit one screen; no element is taller than the viewport except a full-screen hero;
   buttons and chips never bigger than the main call to action. No keyboard hints on touch screens.
9. Every page: `<meta name="robots" content="noindex, nofollow">`, a small visible "Internal preview" tag, and a
   footer link back to `../hub/`. Use relative links only (the site is served from a sub-folder on GitHub Pages).
10. No fabricated facts, quotes, reviews, numbers or people. No likeness of real artists. Forms do not send data
    anywhere: they show a success state and say "Demo: not connected yet".
11. No build step for pages on the site, and no npm installs beyond `motion/` (films only). Plain HTML, CSS and JS modules. three.js 0.170 is available through the import
    map used in `v2/index.html`; Lenis is in `vendor/lenis.min.js`. Other libraries only from a CDN with a pinned
    version, and only when they earn their place.
12. Stay inside the folder you were given. Do not edit `brand/`, `campaign/`, `v2/`, `v3/`, `index.html` or another
    builder's folder. Do not run git commands that change anything (no add, commit, push, checkout, stash).

## How to check your work (required before you report)

- A no-cache local server is already running: `http://localhost:8765/thrill-city/<your-folder>/`.
- Screenshots: write a jobs file and run `node tools/batch.mjs jobs.json` from `thrill-city/`.
  Each job: `{ "url", "w", "h", "out", "wait": ms, "full": true|false, "audit": true, "js": "optional JS to run first" }`.
  It waits for `document.documentElement.classList.contains('ready')` or `window.__noready = true`, so set one of them
  when your page has loaded. It prints console errors and, with `"audit": true`, scrollWidth vs innerWidth.
  WebGL works in it (software renderer, slow: allow a few seconds of `wait`).
- Check at 1440x900 and 390x844: take the screenshots, then LOOK at them with the Read tool and fix what is wrong.
  Scroll-revealed pages need shots at several scroll positions (use `"js": "scrollTo(0, 2000)"`).
- Required: no console errors, `scrollWidth <= innerWidth` at both sizes, no heading over 2 lines (3 at 390),
  nothing clipped, nothing overlapping. Put your screenshots in the scratchpad folder you were given, not in the repo.

## What to report back

A short list: files you created, what each page does, what you verified (sizes, console, overflow), and anything you
could not verify or left as a placeholder. Plain sentences.
