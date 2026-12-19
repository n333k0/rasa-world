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

## Logo in 3D (js/logo.js, tools/seg.py, tools/inflate.py)
- "Thrill" and "CITY" are cut from the flyer's own lettering (colour mask), outlines smoothed, then inflated into rounded
  tubes (signed distance → circular profile). Output: assets/logo.bin + logo.json.
- The hat is re-drawn as three 3D curves traced on the flyer (crown, brim, hook) and built as a gold coaster track
  (two rails, spine, ties), like the flyer's ladder-textured rope. A small glowing cart rides the brim.
- Materials: magenta chrome with a white neon core (shader), cream CITY, gold rails, pink hook.
- Ask RASA for the vector logo: the current trace is from the flyer image, so the lettering is close but not the master.

## Facts used (confirm with RASA)
March 22, 8PM–3AM, 21+, Six Flags Magic Mountain (26101 Magic Mountain Pkwy, Valencia, CA), three stages,
GA and VIP (priority entry, heated lounges, private bars, VIP bathrooms), all sales final. Year, ticket link, prices and
lineup are not confirmed, so the page says "On sale soon" / "Lineup drops soon" and carries noindex.

## Flyers (flyers/index.html, exported to flyers/out/)
Four named layouts: Original, Comet, In Colour, Depth. Backgrounds: 3 GPT Image scenes (prism silhouette, POV loop,
crowd) + renders of the live park (?shot=1&night=…&nologo&p=…). Logo is the 3D render (?shot=logo); type in code.
The other 7 GPT Image prompts did not run (ElevenLabs free-tier daily limit; Higgsfield out of credits).

## Tools
- tools/shot.mjs: headless Chrome screenshots at any ride progress (`?shot=ui` keeps the UI, `?shot=1` hides it,
  `?shot=logo` transparent PNG of the logo).
- tools/renders.sh: renders flyer backgrounds and the ticket card images.
