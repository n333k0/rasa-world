---
name: rasa-page-review
description: Review and fix RASA World site pages the way the owner does before reporting a round as done. Use after any design change on the RASA site (home or inner pages, A/B/C) and before telling Neeko it's finished.
---

# RASA page review

Run this before reporting any round of site changes.

1. **Propagate.** For each element you changed, search every page (`public/pages/*.html`, `src/sections`) for the
   same element and apply the change there too. Check A, B and C.
2. **Titles.** Every h1/h2 is at most 2 balanced lines on desktop, with no orphan word and no lone arrow. Fix long
   ones with `word <br>word` (space before the `<br>`) or wider/smaller type. Scan with Playwright: line count =
   element height / line-height.
3. **Centring.** Eyebrows, headings, short copy, chips, buttons and narrow article columns are centred.
4. **Blocks.** Logo blocks end with the logos (smaller, airy). One closing CTA band per page with both buttons. No
   duplicated block or repeated "Start your brief". Read each page top to bottom and ask whether the order makes sense.
5. **Particles.** The scene sits behind the title, and no scene is reused where a fresh one fits. The world in the
   closing band is under the buttons. No wave in the footer.
6. **Mockups.** Mockups are transparent cutouts, never on a block and never cropped (`object-fit: contain`).
7. **Look.** Take scroll-through screenshots at 1440 and 390 of every touched page and view them. Run the page audit
   for console errors. Fix whatever looks off before reporting.
8. **Ship.** Bump `?r=` keys, build A/B/C, deploy, log in Spanish in `docs/client-log.md`, push both repos to both
   branches, and check that the live CSS key is the new one.
