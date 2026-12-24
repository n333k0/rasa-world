# v7 · Poster: the brief (2026-12-24)

Build a new long-scroll event website for Thrill City 2027 in `thrill-city/v7/`. It is the version closest in spirit to the owner's type
reference (figmaformotion.com): a near-black page, a thin scrolling marquee bar on top, a rounded floating nav with a pill button, a hero
made of giant heavy condensed capitals stacked wall to wall with rounded video cards inside the word stack, then a centred giant headline
over a 3-column grid of media cards with small labels and outline pill buttons, numbered blocks 01 to 04, a pricing-style card row, a FAQ
list with plus signs, and one section on a flat colour field carrying one giant centred uppercase paragraph where the words light up as you
scroll. Take the type scale and the layout ideas; write everything for Thrill City in the brand colours (pink accent on ink, cream type,
one flat colour field in a brand colour with ink text, without the logo on it).

Content, in order: marquee bar ("Presale sign-up open, Los Angeles, 21+"); nav with the real logo (small), anchors, pill "Sign up for
presale"; hero of stacked Anton words such as "THE PARK / AFTER / DARK" (never the words "Thrill City" as display type) with two or three
rounded cards playing the finished films from `motion/out/`, plus two buttons; "WATCH IT MOVE", a grid of the films (video, name, a line,
format chips); "THE NIGHT" numbered 01 to 04 (Ride, Dance, Wander, Stay late), each with a different campaign picture and two lines of copy;
a colour-field statement paragraph ("When the world sleeps, the park awakens." is RASA's own 2025 line); tickets as a card row of
placeholder tiers (Presale, General, VIP, "price to be announced", presale highlighted); FAQ accordion (21+, what presale is, date
tentative, venue to be announced, how sign-up works); one closing band with the presale sign-up form (demo: sends nothing, says so) and the
real logo; footer with the RASA mark and the internal note.

Motion: marquee, masked word-by-word reveal of the big headlines with a catch-up so nothing stays hidden (no opacity-only fades), cards that
scale a little with scroll, videos that play only while on screen, a small cursor pill on desktop over the film cards ("Play"),
reduced-motion safe. Smooth scrolling may use `../vendor/lenis.min.js`.

Shared rules: `thrill-city/brand/BRIEF.md` (one logo, facts, noindex, internal preview tag, demo forms) and the new type system in
`thrill-city/brand/type2.css`.
