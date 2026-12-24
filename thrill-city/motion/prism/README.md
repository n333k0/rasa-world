# Prism (film)

8.7 seconds from one picture, `brand/img/prism-rider.jpg`: the light behind the silhouette, split into its colours.
Open `index.html?fmt=story|feed|wide` (add `&t=4.6` for one moment).

| Size | Query | Frame |
|---|---|---|
| Story 9:16 | `fmt=story` | 1080 x 1920 |
| Feed 4:5 | `fmt=feed` | 1080 x 1350 |
| Wide 16:9 | `fmt=wide` | 1920 x 1080 |

30 frames a second, 261 frames, 18 beats at 124 a minute. No date in any cut.

## What happens when

The beats are the constants in `T` at the top of `film.js`.

| Beat | Second | What happens | Word |
|---|---|---|---|
| 0 | 0.00 | Close on the coaster in the hair, drifting to the face. The light comes up, the coaster lights catch it one after another (a star on each, running along the track). Three stabs (beats 2, 3, 3.5) split the picture into its colours and it closes again. | |
| 4 | 1.94 | The groove arrives: cut back to the whole silhouette, rays sweeping out from behind the neck, two rainbow arcs around the light. A slow push drifts across the face. Every stab of the groove (5.5, 6.75, 8, 9.5, 10.75) splits the colours and widens the arcs; every kick is a small punch. | ONE (5), MORE (6), off at 8 |
| 8 | 3.87 | The push starts to accelerate towards the light. | NO (9), BRAKES (10) |
| 11.25 | 5.44 | Three fast stabs, the rays take the frame, the words come at the lens. | |
| 12 | 5.80 | THE FLASH: white for two frames, gone in five. Cut to the same picture, soft and dark, the rays still turning. The logo lands from 5.93 s. | |
| 12.75 | 6.17 | | Los Angeles rises |
| 13.25 | 6.40 | | Sign up for presale rises |

The end card is complete at 6.82 s and holds 1.9 s.

## Sound

Air, a chord opening and six pings for the coaster lights, three stabs and a riser, the groove from beat 4 with its stabs,
a riser and three fast stabs into the flash, `drop` on the flash (beat 12), then the groove under the end card.

## How it is built

One WebGL2 shader over the picture (`film.js`):

- Dispersion: the picture is read sixteen times from red to violet, each colour pushed a little further along the line from
  the light (`uDisp`) and sideways on a hit (`uGhost`). At rest the colours sit almost on top of each other; a hit pulls them apart.
- Rays: for every point, what is bright between it and the light reaches it; the dark silhouette holds it back. Turning
  wedges make the rays sweep.
- The coaster lights: a second picture made at load, holding only what is much brighter than the air around it. Each of
  those points gets a four point star, and a wave runs along them.
- `cam(t)` is a pure function of `t`; `seek(t)` only draws it. `kit.js` holds the stage, the words and the end card.
  The logo is `shared/logo2d.js` with every part at 1; the picture is held down behind it.
- `studio.hits` lists the stabs, kicks, words and the flash; `studio.drops` lists the flash; `studio.probe(t)` returns
  the lens and the size of the colour split.

## What is weak

- It is one photograph. Nothing in it moves by itself (hair, coaster cars); all the movement is light, colour and camera.
- The picture is 1122 px wide. The opening close-up (1.8x) and the last half second of the push (up to 3.4x) are soft; the
  whiteout covers most of the second.
- The words fade into the white for the last 8 frames before the flash (by design, but BRAKES is fully readable for only 0.6 s).
- The two rainbow arcs are drawn, not found in the picture. They sit close to the ones the lens made, not exactly on them.
- Wide is a crop of a 4:5 picture: it holds the face and the light and loses the top of the hair and the shoulder.
- Judged from stills only. Nobody has watched it at speed or heard the sound yet.
