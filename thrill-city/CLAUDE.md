> OLD COPY (2026-12-25). Thrill City now lives in `n333k0/thrill-city`. Work there, not here. These pages only forward.

# Thrill City: working rules

Read `design.md` for the history and `brand/BRIEF.md` for the brand. These are the rules that hold for every piece.

## Shape of the project
- `index.html` is the front page ("Everything so far"). It is built from one list, `home/items.js`. A new piece = one line there: it appears on the front page and in the menu of every page.
- Every page loads `brand/nav.js` (the pill at the bottom left: back to everything, menu, previous, next). No page is a dead end, and nothing is listed twice.
- One folder per piece. `v1` to `v8`, `park`, `hand`, `midway`, `front-row` are websites; `launch`, `presale`, `enter`, `invite`, `map`, `bio`, `email` sell; `social`, `campaign`, `flyers`, `pictures` are posts; `motion`, `loops` are films; `lab` is 3D; `hub` is the thinking.
- `hand`, `park`, `midway`, `front-row` came from the owner's Codex work (originals in `~/Developer/thrill-city` on the owner's computer).

## Look
- One logo only: `brand/logo/thrill-city.png`, in its own colours, always on dark. Never recoloured, redrawn, flattened or set as text. If the picture is light, darken the picture.
- Type: the second system, `brand/type2.css`. Anton for headlines, Archivo wide for section names, Archivo for text. The owner prefers these heavy faces everywhere, including the plan and the social kit.
- Flyers: the headline sits centred between the logo and the button.
- Words are set in code, never drawn by an image model.

## Facts
- Nothing is announced. Date, venue, lineup, tiers and prices are placeholders until marketing approves, and pages say so.
- Every page keeps `noindex` and an "Internal preview" line. Presale button: "Sign up for presale". Forms send nothing.
- No real artists' names or faces, no copyrighted music.

## Before saying it is done
- `node tools/batch.mjs jobs.json` at 1440 and 390, and look at every picture.
- `node home/shots.mjs` when a page changed, so its card on the front page is current.
