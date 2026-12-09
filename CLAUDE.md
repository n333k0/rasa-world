# Working notes for agents (RASA World)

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

## Images

- Product mockups (phones, laptops, dashboards) are ALWAYS transparent cutouts (PNG/WebP with alpha), never
  sitting on a solid black or coloured block. If a source only exists on a backdrop, cut it out first (keep any
  glow as soft alpha) and check it over a white background before shipping. Full-bleed scene images that fill
  their card edge to edge are the only exception.
- Never crop a dashboard or UI screenshot: use object-fit: contain for mockups.

## Sites

- Always share the live links: https://n333k0.github.io/rasa-world/final/ (A, the client's pick)
  and https://n333k0.github.io/rasa-world/final-v2/ (B). Version C (A + Tristan's Ophelia graphic for
  Tabulah): https://n333k0.github.io/rasa-world/final-c/ (build with VITE_VARIANT=c). Always the site's own fonts.
- Log every client change in `docs/client-log.md` (rasa-world repo).
