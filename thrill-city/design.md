# Thrill City: design notes

## Site (index.html)
Structure copied from depth.fyi: black grid hero with a floating "island" object and a chrome script wordmark, floating
header pill (brand, progress ticks, white CTA), chapter rail on the left ("00 / Entry"), music toggle on the right,
"Every thrill begins in the dark / Scroll to ride", chapter overlays, a picker panel (depth's material/environment list
becomes "Pick your night"), and a light store section at the end (depth's "Created by you" grid becomes tickets/info).

The world is one live three.js scene (js/main.js): a floating neon-jungle island with cypress trees, rock spires, glowing
lotus flowers, fireflies, a crescent moon and a coaster. Scrolling rides the coaster:
00 Entry (hero, pointer turns the island) · 01 The climb · 02 The drop · 03 The loop · 04 The night (palette picker:
Neon Jungle, Moonrise, Ultraviolet, Gold Rush) · 05 The park (overview with three stage beams) · Tickets.

## Logo (changed 2026-12-24)
- Round one rebuilt the logo in 3D from the flyer. That version is retired: the owner supplied the logo and it is now
  shown as the real image everywhere (see "One logo and the motion studio" at the end of this file).

## Facts used (confirm with RASA)
March 22, 8PM–3AM, 21+, Six Flags Magic Mountain (26101 Magic Mountain Pkwy, Valencia, CA), three stages,
GA and VIP (priority entry, heated lounges, private bars, VIP bathrooms), all sales final. Year, ticket link, prices and
lineup are not confirmed, so the page says "On sale soon" / "Lineup drops soon" and carries noindex.

## Flyers (flyers/index.html, exported to flyers/out/)
Four named layouts: Original, Comet, In Colour, Depth. Backgrounds: 3 GPT Image scenes (prism silhouette, POV loop,
crowd) + renders of the live park (?shot=1&night=…&nologo&p=…). Logo is the 3D render (?shot=logo); type in code.
Seven more backgrounds were generated on 2026-12-19 with Figma's image tool (gpt-image-2.5-flare, Neeko team, file "Thrill City flyer backgrounds"):
double-exposure rider, galaxy rider, two friends, cowboy on the crest, aerial park, lotus on the track, prism scream (flyers/bg/gen-*.jpg).
That model drew some of them as illustration rather than photo (friends, double, scream, galaxy); ChatGPT's own images are more photographic.

## Tools
- tools/shot.mjs: headless Chrome screenshots at any ride progress (`?shot=ui` keeps the UI, `?shot=1` hides it,
  `?shot=logo` transparent PNG of the logo).
- tools/renders.sh: renders flyer backgrounds and the ticket card images.

## v2 and v3 (2026-12-19)
- v2/ (floating island, warm neon logo) and v3/ (full scale in the valley, chrome logo) share one engine: v2/js/park.js,
  configured by window.TC = { mode, night, logo } in each index.html. Gold Rush is the default night, with more glow.
- The park is the real Six Flags Magic Mountain: outline, footpaths and every coaster footprint come from OpenStreetMap
  (v2/js/osm.js, ODbL), placed by v2/js/parkmap.js. The entrance is at the north; hills rise to Samurai Summit in the south.
  Heights follow each ride's stats (Goliath 235 ft, Tatsu 170 ft, Riddler 156 ft...), loops are spliced in where the rides
  have them; the Superman/Lex Luthor tower, the red Sky Tower on the summit, the gate and the Grand Carousel are modelled.
- You ride Viper (Arrow looper, 188 ft, loops and corkscrews) on its real site along the south edge.
- Colours marked (?) in parkmap.js could not be verified (Viper, Full Throttle, Wonder Woman, Revolution).
- The look: sky shader with an eclipse ring and lit cloud banks, far ridges (v3), multisampled render, bloom, and a film pass
  (halation, chromatic fringe, grain, vignette) in v2/js/look.js.

## 2027 campaign (December 2026)

Brief from ClickUp: keep the logo and the designs Ahmad liked, refresh colour, type, texture and graphics; one pre-lineup
presale concept (4:5 first, then 9:16 with room for the link sticker, date removable, no venue, artists, stage count or
number of days); one main lineup flyer that works for one or two days and three stages; nothing published until approved.
Tentative date May 1, 2027.

- `brand/` is the shared source: `brand.css` (tokens and fonts), `img/` (the picture pool), `logo/` (one logo: `thrill-city.png` and its smaller copies),
  `video/reel-2025.mp4`, `data/artists.json` (2025 installation artists, the Squidsoup reference, a California shortlist),
  and `BRIEF.md`, the rules every page follows.
- `campaign/` is the flyer studio, the editable working file: artboards drawn in `cqw` units so the small previews and the
  1080-wide exports are the same drawing. Sets: presale, lineup, series, on sale (status posts: presale live, 24 hours left, a tier selling out, on sale, last tickets, sold out). Switches: feed or story, date on or off, one or two
  days, sticker guide. Text is edited in place. Exports in `campaign/out/` come from `node tools/batch.mjs tools/campaign-export.json`.
  Sizes inside artboards are never in `em`: the browser's minimum font size would enlarge them in the previews.
- `hub/` holds the thinking (brief, direction, logo, colour, type, picks). Since 2026-12-25 the page to open is the Everything page at the
  root. `hub/moodboard.html` renders the moodboard.
- Sites: `v4/` (The Park), `v5/` (The Poster Wall), `v6/` (The Midway), `presale/`, `bio/`, `map/`, `invite/`.
- `loops/` logo loops and vertical videos with their renderer, `social/` the social kit and launch plan, `email/` three
  emails built by `tools/email-build.py`.
- Every new page carries `noindex`, an "Internal preview" tag and a link back to the hub. Park pages say they model the 2025
  edition. Forms do not send data yet.
- Figma: "Thrill City 2027 · flyers (editable)" (file key `nKhmYoGq9PgKm3fR1j5Nuc`) holds 60 flyers as editable frames with
  live text, in eight rows (presale, lineup in one and two days, poster series, on sale; feed and story), all re-imported on
  2026-12-24 with the one logo. The 48 frames with the old logo sit on a second page named "Old logo · retired". It is filled by
  `node tools/figma-pack.mjs "<studio query>" out.html`, which turns a studio view into one self-contained page, and then
  the Figma connector's HTML import (selector `.ab`, one frame per flyer). Figma ignores CSS filters, so the pack bakes a
  picture's grade (the dusk darkening) into its pixels and leaves the logo's shadow out.
- `hub/shots/` are 960x600 thumbnails of each page's first screen. `hub/previews.json` lists the social pieces, Stories,
  loops and videos the hub shows; it is written from the files that exist, in whole rows.
- `tools/batch.mjs` takes `eval` (an expression printed after the shot), used for the heading and broken-picture scan.

## One logo and the motion studio (2026-12-24)
The owner sent the logo and the rule: use only that one, in those colours. Everything was moved to it.

- `brand/logo/thrill-city.png` (1322x1076, transparent) is the only logo: gold coaster-track hat, rose neon "Thrill", cream
  "CITY". Smaller copies: `-900`, `-480`, `.webp`. It is never recoloured, flattened, redrawn or tinted, and it only sits on
  dark, because "CITY" is cream. The neon, flat and chrome files are deleted. The rule and the colours are in `brand/BRIEF.md`.
- v1, v2 and v3 show the real image on a plane in its own scene, drawn after the bloom pass, so the post effects never change
  its colours (`buildLogoImage` in `js/logo.js`). The 3D logo rebuilt in round one, its data files and its tracing tools are deleted.
- Flyers and social pieces that sat on light pictures (`p-day`, now "Dusk", and the `pale` pieces) grade the picture darker
  instead of switching the logo.
- `loops/` keeps Neon on, Heartbeat and the three vertical videos, all with the real logo. The Neon on tube masks come from
  `loops/tools/neon-masks.py`, which reads the motion studio's logo maps. The ride, Chrome spin, Chrome spin cut out and Drop
  used the rebuilt 3D or chrome logo and are removed.
- `motion/` is the film studio (skill: `~/.claude/skills/motion-studio/`). `shared/logo2d.js` and `shared/logo.js` light the
  real logo part by part (track, script, CITY) from maps in `shared/logo/`, so a film can switch the sign on and still end on
  the exact image. `shared/sound.js` scores a film in code (Tone.js, offline) and `render.sh` shoots every frame, sets the
  sound to -14 LUFS and writes `motion/out/<film>-<size>.mp4` with a poster. `build-index.py` writes `films.json` from the
  files that exist; `motion/index.html` and the hub read it.
- `motion/picks/` is the two approved flyers in motion: the page loads the flyer studio's own markup and CSS, so the last
  frame is the flyer.
- npm packages live only in `motion/` (`node_modules` is git-ignored): three, postprocessing, three.quarks, Rapier, GSAP,
  Tone.js, lottie-web, three-gpu-pathtracer, gltfpack. Blender 4.5 runs headless for 3D scenes.
- Films as of 2026-12-24 (all drafts, each ends on the logo and "Sign up for presale"): `power-on/` (the sign strikes on over a
  wet lot), `the-drop/` (front-seat ride through three rings to the sign), `ticket-drop/` (presale tickets land, Rapier
  physics baked at load), `after-hours/` (Blender: station, car, sign; Cycles stills and an Eevee story film), `picks/`
  (Loop and Marquee in motion). `ad/build.sh` cuts the 13 s presale ad from four of them on the beat of its own score
  (`ad/sound.html`, 124 bpm); change the cut list there and run it again.
- 3D sites: the glow plane behind the logo is the same size as the logo (a larger one reads as a second, faint logo). v1's
  sky is light, so v1 passes `{ shade }` to `buildLogoImage` for a soft dark shadow behind the logo.
- `loops/tools/render.mjs`: run one job per call (`node loops/tools/render.mjs heartbeat`). Several jobs in one run stall
  on the page load after the tall loop.

## Round of 2026-12-24 (second type system, launch pages, lab)

- **Flyer headline position.** On every flyer with a logo on top and a button below, the headline sits in the middle of the space
  between them (owner: "texts centred vertically, now they're too close to the button"). `campaign/studio.css`: `--ha` is where the
  space starts (from the top safe edge), `--hz` where it ends (from the bottom safe edge), `--hy` nudges one flyer. Measure the two
  gaps on the render after any change (`tools/poster-export.json` prints them). Social closing slides: `.body .head + .cta` margin.
- **Second type system** `brand/type2.css` (specimen: `brand/type.html`): Anton for wall-to-wall capitals (`.t-poster`), Archivo 900
  at 125% width for wide headlines (`.t-wide`), Archivo for text. Free stand-ins for the faces on the reference the owner likes
  (figmaformotion.com). The words "Thrill City" are never set in these faces: the logo is the only way the name is drawn.
- **Poster type flyers**: `campaign/?set=poster` (ids `x-*`), exports in `campaign/out/x-*-feed|story.jpg`.
- **House kit** `motion/shared/house.js`: 124 bpm (the tempo measured on the 2025 reel), `groove()`, `clap`, `stab`, `roll`, `drop`.
  All sound is made in code; the reel's own track is not used anywhere.
- **Film renders run one at a time**: `motion/queue.sh jobs.txt log` (page|query|name|poster time). Never render two films at once
  on this machine. Builders check stills only.
- **New folders**: `all/` (everything, with every link; data in `all/items.js`, thumbnails via `all/shots.mjs` + `all/shrink.py`),
  `v7/`, `v8/`, `launch/` (`?p=` per promo, `all.html`), `enter/` (`?offer=`, `?intro=`, `all.html`), `lab/` (live 3D scenes that are
  also films with `?film=1&fmt=`), `motion/rush|eclipse|prism/`.
- **Figma**: the frames in "Thrill City 2027 · flyers (editable)" were imported before the headline move and before the poster set.

## Round of 2026-12-25 (one entry, one way around, Codex work, finished 3D)

- **The entry is the Everything page** (`index.html`, owner's call). Its data is `home/items.js`: seven groups (start, sites, sale, social, films,
  lab, brand). A new piece is one line there and it shows up on the page, in the menu of every page and in "All links". `all/` only redirects.
- **The way back**: every page loads `brand/nav.js` (pill bottom left, bottom right on phones): All, the menu, previous, next. Where a page has its
  own button in that corner, use `data-lift`, `data-lift-m` or `data-side` on the script tag. `?bare=1` hides it for screenshots.
- **Inner pages share one look**: `hub/page.css` and `hub/page.js` (heavy type, pink band, numbered sections).
- **Social kit**: two tabs, the plan (`social/plan.html`) and the pieces (`social/`). Pieces are drawn in the heavy type by default; the "Headlines"
  switch (`?ty=0`) brings the serif back. `fit()` in `kit.js` brings a headline down until its longest line fits.
- **Selling tickets**: `launch/all.html` tells the sale moment by moment; each launch page has the sale track, three steps, the night and Q&A.
- **From the Codex folder** (`~/Developer/thrill-city`, 3 GB, local only): `hand/` with its posts and films, `park/`, `midway/`, `front-row/`. All use the one
  logo. Only what the pages need was brought in.
- **New pictures**: `pictures/` (8 poster ideas, feed and Story). `pictures/ideas.md` has the prompts of the nine still to generate.
- **3D finish**: the four scenes in `lab/` use the 12 techniques from the owner's reference reel where they fit. `?look=flat` shows the scene
  without them; `lab/<id>/still.jpg` and `still-flat.jpg` feed the before and after on `lab/`. The logo is still drawn last, after all effects.

