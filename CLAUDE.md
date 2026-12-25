# Working notes for agents (RASA Ecosystem)

## Map of the repository (2026-12-25)

- This repo is the RASA Ecosystem: `index.html` + `ecosystem/` is the front page, one card per project. `README.md` has the full table
  (folders here, other repos, live links), how to work from the cloud and the size limits. Keep both current when a project starts or moves.
- The repo keeps the name `rasa-world`: renaming it would break every link the client has. Same for `final/`, `final-v2/`, `studio/`,
  `studio-os/`, `onboarding/` and `thrill-city/`: never move them.
- `concepts/` holds the first website concepts (v1 to v10, site.html, their pages and assets). Frozen. The stubs at the root only redirect.
- Thrill City lives in its own repository, `n333k0/thrill-city` (owner's yes, 2026-12-25). The folder `thrill-city/` here is the old copy and its
  pages forward to https://n333k0.github.io/thrill-city/. Do not edit it.
- A new project (Pier Play, rasa.fyi) gets its own repo: this one is close to the 1 GB limit. It still gets a card on the front page and
  a row in `README.md`. Nothing published is deleted to make room (owner, 2026-12-25).
- On the owner's computer every RASA project hangs from `~/Developer/RASA/` (`./rasa` lists them; its `CLAUDE.md` has the shared rules).
- GitHub Pages stops at 1 GB. Check the total before adding films or images; compress first, never commit raw renders.
- This repo is public: no passwords, fees, invoices, private contacts or unlicensed fonts.

## Emails written for the owner (Neeko)

Write them like a normal email, not a document.

- One blank line between paragraphs, and that's all. The same single gap after a link,
  before and after a section label, and before the sign-off.
- No extra spacer lines (no `<p><br></p>`, no double or triple blank lines) to "divide" sections.
  A section label is just a short bold line followed by its paragraph, with the usual single gap.
- In HTML mail, use plain `<p>` paragraphs (or `<br><br>`), so Gmail shows the same even spacing
  as the plain-text version.
- Short and professional; sign off "Thanks,\nNeeko". Reply on the thread the feedback came from
  (reply-all there); don't move it to another thread.
- Concise and executive. Neeko is the expert: state what was done and the recommendation, no over-explaining.
- Not overly nice. Warmth only when it's earned; no gushing, no "hope this helps".
- In an ongoing chain, don't re-greet ("Hi Chloe") or sign off at length. A short opener and "Thanks" or
  "Best" is enough, like a person replying, not a template.
- Write for the moment: a same-day reply can be brief and casual-professional; a slower one can say so
  in a few words. Keep it human, never robotic.
- Never tell the client a link or file "doesn't open" or that we can't access something: it looks
  unprofessional. If a link is blocked for the agent, ask Neeko to open it on their computer (or attach their
  machine) instead.
- For now, EVERY email on this project goes to Neeko as a draft to review first. Never send without
  their explicit OK.
- If something is genuinely unclear on the client's side, ask in one plain line.

Example of the right shape:

    Thanks Tristan! Updates are live here:
    https://example.com/

    Hero film
    It now plays at full quality...

    Tabulah
    Expanded with...

    Thanks,
    Neeko

## Access to crucial sources (do this before moving on)

- When the work depends on something only the owner's machine can reach (Lovable projects, their Chrome
  sign-ins, private files), and this session can't reach it, stop and set up access FIRST: propose a session
  on their computer (or attaching their machine) with a ready-to-paste prompt. Don't carry on with a partial
  version or guess the missing content.
- After that session reports back, verify its output actually arrived (e.g. the branch exists on origin and has
  the files) before starting the work that depends on it.

## Images

- Product mockups (phones, laptops, dashboards) are ALWAYS transparent cutouts (PNG/WebP with alpha), never
  sitting on a solid black or coloured block. If a source only exists on a backdrop, cut it out first (keep any
  glow as soft alpha) and check it over a white background before shipping. Full-bleed scene images that fill
  their card edge to edge are the only exception.
- Never crop a dashboard or UI screenshot: use object-fit: contain for mockups.

## Sites

- Links for the client (owner, 2026-12-24, until they pick a headline): https://n333k0.github.io/rasa-world/final/ (V1) and
  https://n333k0.github.io/rasa-world/final-v2/ (V2). After they pick, one link only. Never send final-c/ (C), concepts/, site.html
  or branch links to the client.
  Source: n333k0/rasa-world-new-web (`npx vite build`, then copy dist/ into rasa-world/final/). Always the site's own fonts.
- One session owns the site at a time. Before starting a round, `git fetch` both repos and check no other session is
  mid-round (two sessions did the 12-15 round in parallel and collided).
- Log every client change in `docs/client-log.md` (rasa-world repo).

## Design rules learned from the owner's reviews (apply without being asked)

- Propagate every fix. When you change an element (a title, a band, a logo block, a CTA, a footer detail), find every
  page that has the same element and change it there too, in A, B and C. Never fix one instance.
- Titles: 2 balanced lines, never an orphan word or a lone arrow on its own line. Use `text-wrap: balance`, and a `<br>`
  with a space before it (`word <br>word`) for long titles; on phones the `<br>` is hidden and the line re-balances.
  Measure: no h1/h2 over 2 lines on desktop (long press headlines at most 3).
- Body copy and descriptions: no lone words or short leftover lines. Break at sentences (a second short sentence
  drops whole to the next line, e.g. "Join the world's most ambitious brands.<br>It starts with you.") and use
  `text-wrap: balance`. Check it on phones (390) every time.
- Centre blocks "like always": eyebrows, headings, short copy, chips and buttons centred. A narrow column
  (`.pg-narrow`, articles) is centred on the page, not stuck left.
- Proof/logo blocks: heading and copy centred, stats, then the logos LAST (finishing the block), smaller, with air.
- One closing CTA per page. Never two consecutive closing blocks or a duplicated "Start your brief". Keep the best
  copy in the final band with both buttons (primary + "See the work"). Audit CTA logic on every page you touch.
- Particles: a page's scene sits behind its title (not behind the cards below it); no page reuses a scene another page
  already uses when a fresh one is possible. The closing world sits below the buttons, never behind words or buttons.
  No particle wave in the footer.
- Chip groups: small chips, a label per group, clear space between groups, everything centred.
- Accent: the last phrase of a heading in `.acc` (e.g. "Insights <acc>& updates</acc>").
- Review like the owner before reporting: scroll-through screenshots (reveals need a scroll) of every touched page at
  1440 and 390, an automatic scan for 3+ line headings, and the page audit (no console errors). Look at the images;
  don't report until they're right.
- Deploy flow: bump `?r=` cache keys for changed CSS/JS, build A/B/C, copy into rasa-world, log in Spanish
  (`- NN. ...`), commit and push both repos to main and the claude branch, then confirm the live CSS key.
- Viewport fit (owner, 2026-12-15): no element taller than the viewport. Mockups (phones, dashboards, screenshots) are
  capped so the whole thing plus its caption fits on screen (`max-height: ~60vh`, `object-fit: contain`). Check at 1440×900
  and 390×844 on every page you touch; the full-screen hero film is the only exception.

## Studio demo apps (studio/ and studio-os/), learned from the owner's reviews

- Everything that looks clickable does something real, or says plainly that it's a demo or work in progress
  (the `.dtag` "Sample data" / "Work in progress" tag). No dead buttons, no toast-only stand-ins for things the owner
  will want to see.
- Every document the flow mentions can be opened: brief, plan and budget, contract (signed by typing a name), deposit
  and invoices, results. A step that says "signed" or "sent" links to the document.
- After any hand-off ("Send to your RASA team", "Play RASA's side") show what came back and where it lives
  (plan, budget, next step), not just a toast.
- Events can be renamed, edited and deleted from Events, from the event page and from the demo guide. Pages that show
  one event (guests, promote, files, budget, reports, guide) get an event picker; never get stuck on one event.
- Event tabs are all functional (approvals, creative, guests, budget, files, results, customize) with a real empty
  state that says what will land there and how.
- Text inputs never re-render on blur or open the tour while someone is typing; the buttons move with a growing box.
- Talk mode (shared `studio/js/talk.js`): asks for the mic on open and listens without a mute/unmute dance; shows
  "Getting the voice ready…" until sound actually plays, then "Speaking…"; one close control (End + Esc), no extra X;
  the whole conversation scrolls; mic, field and End are the same height; a short note says the demo voice is slower
  than the live product. Spoken replies never end on a dangling "Try one:". What you say appears live in the bar's text
  box (like typing in Claude), the box grows, Enter or a pause sends, typing pauses the mic until you send.
- Canvas (Studio OS Space): a press that travels is a drag, never a click; windows drag from any non-control part.
- Toasts adapt to their text (wider before they wrap) and carry the Tour-button gradient ring; popovers sit a few px
  clear of the navbar.
- Tour: corner controls aligned on one vertical axis; speeds 0.75 to 2x with 1.25x as the default.
- Studio OS: new windows take the first free spot left to right, then the next row, so the board stays a block.
  Keep parity with Founder OS / Remoto OS: Funnel (leak sentence, Push now / Save now, sources, going cold),
  Sponsors pipeline, Finance, Goals, Calendar. Staff-only windows stay hidden from clients.
- Studio OS Grid view is a bento board: blocks sized to their content (large, tall or compact by kind), wide windows
  span two columns when there's room, gaps fill (dense), and it reflows on open, close, content change and resize.
- Everything is built for both apps. A feature added to one gets its twin in the other, and a step in BOTH tours in the
  same round. New or changed tour lines get Bella clips before deploy (`tools/studio/lines.js`, then `gen-clips.mjs`).
- The story is an agentic workspace: tours open on the AI crew, who does what, the model for each job, smart routing and
  adding a model (Studio OS: Settings, Models; Studio 1: the AI crew page), then a job going from one sentence to done.
- Assets layer: every event has approved pieces with cuts per ratio and a week of posts (shared `studio/js/adapt.js`);
  Assets opens per event, asks RASA for another cut, posts it or runs it as an ad. Deliveries and Social link to it.
- Studio OS navigation: the rail lists every window, grouped and scrolling; Layouts (Today, Plan, Produce, Marketing,
  Show night, Wrap) open the windows that phase needs, at 100%; Space, Grid, Page, Focus, Chat; zoom steps pass
  through 100% and the readout returns to 100%; opening a window from the rail zooms to 100% and centres it.
- Notifications show the full range of types (deliveries, mentions, spend, sales, agents, news, deadlines, sponsors,
  reports) in both apps; the OS tray splits Needs you and Updates.
- Chats: the seeded chats are real conversations recorded from the Conductor (`tools/studio/show-os.js`, `show-s1.js`),
  with their side effects, so every chat matches the data. Never hand-write a transcript; re-record when answers change.
  Questions ("how is X going", "how are the ads", "what's ready") are answered from the data, never turned into a plan.
  Small talk ("okay", "thanks") gets a person's answer and a next step; "yes/okay" accepts the offer just made.
- Talk mode: the spoken greeting is short ("Hi, I'm listening.") with examples on screen, so the mic is open within ~2 s;
  replies show three dots until the voice starts, then the words appear as she speaks.
- The owner account is Ahmad Muhaisen (CEO and Co-founder) in both apps, never "Founder" or Neeko.
- A closed tour layer never catches taps (pointer-events off while it isn't open), and the auto tour offer is cancelled by any
  tap made while it waits. Tapping the folded Conductor must open the composer, never the tour.
- A question never creates anything (no event, no plan) unless it says create/plan; moving a date goes through approvals.
- The chat starts tours: “start tour”, “start the complete tour”, a tour by name, “which tours” (shared `tourAsk` in tourkit.js).
- Assets can always be seen: tap a piece or any cut to open the shared viewer (adapt.js `openViewer`), every size in the frame
  of the place it runs (story on a phone, feed post, player, browser, print), videos play; “show me the teaser” opens it.
- Phones and tablets never show keyboard hints (⌘K, ⌘J, Enter, Esc, 1 to 9): hide `kbd` on touch and word hints as taps.
- Test like the owner before reporting: the full flow script at 1440 and 390, the talk test in both apps, click audit,
  both tours stepped through, no console errors, and look at every screenshot.
- Client-facing views (portals, the close-out pack, anything "sent to the client") never show RASA's margin, costs on RASA's
  side or another client's work. One source of truth for event numbers: data.js helpers (`pnl`, `rsvpOf`, `vendorsOf`).
- The live model (Settings, Models) stays off by default; the API key lives only on the Worker (`tools/conductor-worker`),
  never in the browser. Scripted answers stay the instant path and the fallback.
