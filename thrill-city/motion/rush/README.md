# Rush (film)

A 15.5 second hype cut of the campaign pictures on the beat of the house kit (124 beats a minute, `shared/house.js`).
Open `index.html?fmt=story|feed|wide` (add `&t=7.8` for one moment, `&strobe=0` for a cut without the strobe passage).

| Size | Query | Frame |
|---|---|---|
| Story 9:16 | `fmt=story` | 1080 x 1920 |
| Feed 4:5 | `fmt=feed` | 1080 x 1350 |
| Wide 16:9 | `fmt=wide` | 1920 x 1080 |

30 frames a second, 465 frames. No date in any cut.

## What happens when

Every cut sits on `Math.round(beat(n) * 30)` frames. The beats are the constants in `C` at the top of `film.js`.

| Beat | Second | Picture | Movement | Word |
|---|---|---|---|---|
| 0 | 0.00 | chrome-grip | fast push-in with zoom blur | HOLD (beat 1) |
| 2 | 0.97 | helmet | whip pan in from the right, pull back | TIGHT (beat 2), both off at beat 3 |
| 4 | 1.93 | speaker-coaster | zoom punch into the speaker | |
| 5 | 2.43 | dogs | whip up | |
| 6 | 2.90 | ferris-vinyl | spins in and keeps turning (turning blur) | |
| 7 | 3.40 | fairy-swing | whip from the left | |
| 8 | 3.87 | neon-loop-moon | push through the loop | AFTER, DARK (beat 9) |
| 10 | 4.83 | couple | four jump cuts, one every half beat, closer each time | |
| 12 | 5.80 | scream | THE BREAK: the kick stops, slow even push, riser and snare roll | LET (13), GO (14) |
| 15 | 7.27 | scream | strobe passage: one beat (14 frames), two frames lit and two dark, then every other frame inverted | |
| 16 | 7.73 | crowd-rainbow | THE DROP: white flash, shake, pull back; at beat 17 a jump closer on the hands | ALL, NIGHT (beat 17) |
| 18 | 8.70 | prism-rider | push | |
| 19 to 21.5 | 9.20 to 10.4 | bumper-car, snake, moth, cherries-red, headphones, red-boots | the fast run: a cut every half beat (7 frames), whips, a spin, punches | |
| 22 to 24 | 10.63 to 11.6 | details of eight pictures already seen | the flurry: a flash every quarter beat (3 or 4 frames) | |
| 24 | 11.60 | poppy-la | push, then closer on the city under the flower | LOS, ANGELES (beat 25) |
| 26 | 12.57 | w-galaxy at 24% | flash, the logo lands (3 frames after the flash), the picture keeps turning and takes the kick | Los Angeles (12.93), Sign up for presale (13.20) |

The end card is complete at 13.6 s and holds 1.9 s.

On every kick the picture takes a small zoom punch and a colour split; on every cut a bigger one. Words are Anton, fitted wall
to wall (two lines in story and feed, one line in wide); a word lands oversized over four frames (outline, pink, cream),
split in colour for three.
18 campaign pictures plus the dark one under the logo.

## Sound

`groove` from beat 0 to 32 with the break at beats 12 to 16, a held chord, `riser` and `roll` in the break, `drop` at beat 16,
a whoosh on every whip and spin, a second roll under the flurry, a riser into the logo, `drop` and a thunk at beat 26.

## How it is built

One WebGL2 shader (`film.js`) draws one picture per frame: zoom, pan, turn, with directional, turning and zoom blur in one
18 tap loop, each tap split in colour. `cam(t)` is a pure function of `t`; `seek(t)` only draws it. `kit.js` holds the stage,
the words (drawn on their own canvas, so the same `t` is the same frame to the pixel) and the end card (the same file sits in
`eclipse/` and `prism/`; change one, copy it to the other two). The logo is `shared/logo2d.js` with every part at 1.
`studio.hits` lists every cut, kick and word; `studio.cuts` and `studio.drops` list the hard cuts and the two drops.

## What is weak

- The strobe passage (beat 15, 0.47 s) flashes 7 to 15 times a second. That is over the 3 flashes a second that
  accessibility guidance (WCAG 2.3.1) and some ad reviews allow. `?strobe=0` renders the same cut without it; decide before
  paid use. The flurry (a cut every 3 or 4 frames for one second) and the two white flashes are part of every cut.
- The flurry reuses eight pictures already seen (tight on details) to stay inside 18 pictures. With more pictures it could be all new.
- The words sit on their own layer over the picture, so the blur and the colour split of the picture do not touch them (they get their own three frame split).
- Pictures are 1122 px wide; the closest jump cuts (couple at 1.9x, the flurry at 2.2 to 2.8x) are soft. They are on screen for 3 to 7 frames.
- The end card picture (galaxy) is the calmest part: it turns and takes the kick, nothing else happens for 1.9 s so the button can be read.
- Judged from stills only. Nobody has watched it at speed or heard the sound yet.
