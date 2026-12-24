# v7 · Poster: design notes

Long-scroll event site for Thrill City 2027 in the second type system (`brand/type2.css`): Anton capitals set wall to wall,
Archivo for labels, body and buttons. Type reference: figmaformotion.com (scale and layout ideas only). Internal preview, noindex.

## Files
- `index.html` the page. `css/site.css` all styles. `js/site.js` all behaviour (no build step, no dependencies besides `../vendor/lenis.min.js`).
- `img/` four poster stills taken from the films (the-drop at 4.0 s, ticket-drop at 4.2 s, presale-ad at 2.8 s, after-hours at 3.0 s),
  so the cards do not all open on the same logo frame. Everything else comes from `../brand/`, `../motion/out/` and `../loops/`.

## Sections, in order
1. Marquee bar (pink, ink type). Runs only with JS and motion allowed; otherwise a still, centred line.
2. Floating nav: the real logo, anchors (the current section is marked), pink pill "Sign up for presale". The bar is opaque so the logo
   never sits on the pink field.
3. Hero: "THE PARK / AFTER / DARK". The font size is the container width / 5.32, so the stack always runs wall to wall. Three film cards
   sit in the rows (The drop, Ticket drop, Power on, wide cuts) and a cream "pass" card carries the copy and both buttons.
4. Watch it move: six more pieces (Presale ad, After hours, Loop, Marquee, Neon on, Heartbeat). No film appears twice on the page.
   The card, and every format chip, opens the player in that format.
5. The night 01 to 04: four cards that stack while you scroll (`position: sticky`). Each word is as big as its column allows (`--em` is the
   word's width in em, measured in Anton).
6. The idea: the one flat colour field (pink, ink type, no logo). Words light up with scroll. First sentence is RASA's 2025 line.
7. The tickets: placeholder tiers, "TBA", presale card highlighted in cream.
8. Quick answers: accordion. All answers are open without JS.
9. First in line: the one closing call to action, with the logo and the demo form (sends nothing, says so).
10. Footer: RASA mark, internal note, links to the hub and the films.

## Rules built in
- Every giant headline is fitted with `font-size: calc(100cqw / var(--em))`; `--em` is the measured width of that line in em. Change the words,
  change `--em` (measure with `canvas.measureText` at 100px Anton, divide by 100).
- Reveals are masks per word (`.w` > `.wi`), never opacity. `html.anim` is set in the head only when motion is allowed; if `site.js` never runs
  the class is removed after 2.5 s, and the reveal check also runs on load, on resize and at the end of the page, so nothing stays hidden.
- Videos have a poster, play only while on screen, and the grid videos do not load until then. With reduced motion nothing autoplays.
- Date: every "May 1, 2027 (tentative)" carries `data-date`. `?date=0` removes all of them. `?still` shows the page as reduced motion sees it.
- No venue, artists, prices or stage count anywhere. Tiers are marked as placeholders.

## Known limits
- The films carry their own older serif titles ("Hold tight") and their logo end frames; that is the film, not the page.
- The player starts muted with the browser's own controls; the sound in the files is a draft and should be listened to before use.
