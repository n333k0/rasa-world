# Eclipse (film)

9.7 seconds from one picture, `brand/img/eclipse-palms.jpg`, opened into a 2.5D shot. The eclipse opens into the logo.
Open `index.html?fmt=story|feed|wide` (add `&t=3.4` for one moment; `&view=mask` or `&view=far` shows the two layers the picture is cut into).

| Size | Query | Frame |
|---|---|---|
| Story 9:16 | `fmt=story` | 1080 x 1920 |
| Feed 4:5 | `fmt=feed` | 1080 x 1350 |
| Wide 16:9 | `fmt=wide` | 1920 x 1080 |

30 frames a second, 291 frames, 20 beats at 124 a minute. No date in any cut.

## What happens when

The beats are the constants in `E` at the top of `film.js`.

| Beat | Second | What happens | Word |
|---|---|---|---|
| 0 | 0.00 | Dark and close. The camera drifts in and slides sideways, so the palms and the track move over the sky. The ring breathes on five sub pulses (beats 0, 2, 4, 5, 5.5), closer together each time. Embers drift up. | EYES (beat 2), OPEN (beat 4) |
| 6 | 2.90 | THE FLARE: the groove arrives, the bead on the ring bursts into rays, the frame goes white-hot for a few frames and the lens shakes. | words off |
| 6 to 12 | 2.90 to 5.81 | The ring and the rays pulse on every kick, two light streaks cross, the camera keeps travelling. A train (five dark cars, a light on each) runs the near track from beat 7 to beat 10. | TURN (8), IT (8.5), UP (9), off at 11.5 |
| 12 | 5.81 | The kick stops. The camera falls into the eclipse with zoom blur and the ring of fire closes around the moon (riser and snare roll). | |
| 14 | 6.77 | Totality: a warm flash, the closed ring fills the frame, everything inside it goes dark. The logo strikes on inside the ring from 6.87 s (track, then the script, then CITY), complete at 7.87 s. | |
| 15 | 7.27 | | Los Angeles rises |
| 15.5 | 7.50 | | Sign up for presale rises |

The end card is complete at 7.92 s and holds 1.8 s. The ring keeps taking the kick while it holds.

## Sound

Air and a low chord, sub booms on the five pulses, hats from beat 3, a riser into the flare, `drop` at beat 6 and the groove
from there, clacks for the train, the kick out for beats 12 and 13 (riser, roll, whoosh, a held chord), `drop` at beat 14,
then the groove under the end card.

## How it is built

- The picture is cut in code at load (`layers()`): the near layer is everything dark against the sky (palms, track,
  supports, ground), found from brightness, local contrast and position; the far layer is the sky with those holes filled by
  blurring it in from four distances. Near things get a depth from where they stand in the frame.
- One WebGL2 shader slides the two layers against each other as the camera moves, and draws on top: the ring and its bead
  (fitted to the pictured moon: centre 0.4805, 0.4408, radius 0.2206 of the width), rays, streaks, embers and the train
  (capsules along the near track, measured by hand as 15 points).
- `cam(t)` is a pure function of `t`; `seek(t)` only draws it. `kit.js` holds the stage, the words and the end card.
  The logo is `shared/logo2d.js`; it ends with every part at 1.
- `studio.hits` lists the pulses, kicks, words, the flare (and the third of a second of lens shake after it) and totality;
  `studio.drops` lists the flare and totality; `studio.probe(t)` returns the lens and the slide between the layers.

## What is weak

- The layer cut is a rule of thumb, not a real depth map. Thin things (palm fronds, cross braces) can show a soft edge where
  the sky was filled in behind them. The travel is kept small enough that the stills show no tearing; watch the palms at speed.
- The train is a row of dark capsules with lights. It reads as a train at size, not in close-up.
- Beats 6 to 12 are one continuous shot: the movement is the camera, the pulse, the streaks and the train. There is no cut in it.
- At totality the far track still crosses the dark disc behind the logo as a faint darker band.
- Wide is a crop of a 4:5 picture: it shows about half its height (the ring and the track; the ground is out of frame).
- Judged from stills only. Nobody has watched it at speed or heard the sound yet.
