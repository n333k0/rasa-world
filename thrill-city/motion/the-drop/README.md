# The drop

A 10 second film for the Thrill City presale. You ride the front of a coaster at night: the chain lift clacks up, the
train tips over the top and hangs, drops through three neon rings (teal, amber, violet), levels out and brakes hard in
front of the Thrill City sign. Then the words. The goal is presale sign-ups; nothing else is promised.

Open `index.html` over http from the repo root (the import map points at `/thrill-city/motion/node_modules/...`).

- `?fmt=story` 1080x1920 (the main one), `?fmt=feed` 1080x1350, `?fmt=wide` 1920x1080
- `?date=1` adds "May 1, 2027" to the small line. Default is no date.
- `?grey=1` is the grey block-out.

Files: `index.html` (stage and words), `film.js` (scene, camera, render), `track.js` (the track and the speed profile),
`sound.js` (the score). Finished files are in `../out/the-drop-*.mp4` and `.jpg`.

## Shot brief

- Subject: the Thrill City sign, reached by riding to it. Hero frame: the last two seconds, the logo exactly as the
  file, 80% of the frame wide in story, the button line under it.
- Camera: on the train, 28 mm equivalent (measured on the diagonal, so the three sizes share one lens), eye 1.12 m above
  the rails. It looks at the mean of three track points 5.5 to 10.5 m ahead, rolls half of the track's bank, and shakes
  with speed (a sum of sines scaled by speed, plus a small jolt on each clack and a nod on the brake).
- Frame 0 is already a picture: rails rising to a red beacon, city lights below.
- Timing (30 fps): clacks every 0.28 s from 0 to 3.08 s, hang 3.2 to 3.8 s, release at 3.8 s, rings at 4.7, 5.25 and
  5.8 s, brake 6.6 to 7.4 s, words in at 7.8 s, hold to 10 s. The first two rings were asked for at "about" 4.6 and
  5.2 s; they sit 0.1 and 0.05 s later so the first ring is far enough below the hang point to be seen whole.
- Words, in code, brand fonts from `brand/brand.css`, no fades: "Hold tight" whips in from the left at 0.42 s and out to
  the right by 2.1 s; "Let go" stands in the hang (3.28 to 3.94 s) and leaves upward with the release; at the end
  "Sign up for presale" as the button line and "Los Angeles" in small mono caps slide up from below.
  In story the top 12% and bottom 16% carry no words.
- World: invented. A steel track on tubular supports with small red beacons, a field of warm city lights with a few
  dark hills and a haze line, a small park under the drop (string lights along paths, lamp pools). No real park, ride,
  skyline, brand or person.

## How it is built

Everything is a pure function of `t`. `studio.seek(t)` draws frame `t`; the same `t` twice gives the same pixels.

- Track: pitch, heading and bank are smooth functions of arc length, integrated to a table. Position 0 is the hang point.
- Speed: prescribed on the lift (chain speed 8 m/s, easing to 0 at 3.2 s), 0 through the hang, then energy based
  (`s'' = -g sin(pitch) - drag v^2`, integrated once with RK4 into a table at 1/1200 s), then a brake curve from 6.6
  to 7.4 s. Ring positions, the brake start and the stop are read from that table at the listed times, so the hits
  land on their frames by construction.
- Motion blur and anti-aliasing: 6 to 18 sub-frames per frame inside a 180 degree shutter, each with a sub-pixel jitter.
- The logo is `logoMesh(maps, 9)` from `../shared/logo.js`, never redrawn. It is rendered in its own pass and laid over
  the graded picture, so bloom, tone mapping, grain and chromatic aberration never touch it. It flickers lightly on the
  approach (`flicker`), and is steady from 7.0 s.
- The sign leans towards the riders so that it is parallel to the picture plane of the camera at the stop. That is what
  makes the end frame show the logo as the file (no keystone, no squash). The gantry is sized to frame it from there.

## Libraries

| Library | Version | Licence | Used for |
| --- | --- | --- | --- |
| three | 0.187.0 | MIT | the scene |
| postprocessing | 6.39.6 | Zlib | bloom, tone mapping, grain, vignette, a little chromatic aberration in the drop only |
| tone | 15.1.22 | MIT | loaded by `../shared/sound.js` for the offline sound render |

No three.quarks (no sparks), nothing downloaded or installed, no generated images or video.

## Look rounds

Each round: shoot stills, write down the three most fake things, fix number one, compare with the round before.

Block-out (grey): the idea read from the sheet. The car nose filled a third of the frame and the lap bar was a band
across the bottom, so the nose was shrunk and the lap bar removed. The lift was made longer.

1. Light. Most fake: rails, ties and car blown out near the rings and the sign; the city a faint dot texture; a flat
   gantry. Fixed: light levels (ring lights 260 to 60, sign 420 to 150, bloom threshold up).
2. City. Most fake: the city read as an even dot texture with a hard edge; the lower half of the end frame was black;
   surfaces too perfect. Fixed: the city rebuilt (boulevards, clusters, masts, moving traffic) and brought closer.
3. Under the drop. Most fake: the dive fell into black; flat milky pools under the rings; rainbow copies of far lights.
   Fixed: an invented park under the drop; the ring decals removed; a softer lens effect.
4. Gantry. Most fake: the gantry was a flat picture frame; "Los Angeles" touched the vanishing point of the rails; a
   sawtooth ridge. Fixed: a lattice gantry; the sign raised so the rails end lower; a smoother ridge.
5. Lift. Most fake: the catwalk was a beige slab; the chain was a printed ladder; the beacons were flat orange discs.
   Fixed: stairs with treads and stringers, a chain of links in a trough.
6. Beacons. Fixed: small deep red lights on stalks, none right at the stop point.
7. Crest. Most fake: at the top the camera stared into the nose of the car, red over half the frame; "Hold tight" was
   still up at the crest; a gold lip on the nose looked like a toy. Fixed: the camera never looks more than about 11
   degrees below the track ahead; the lip removed; "Hold tight" leaves by 2.1 s.
8. Surfaces. Most fake: steel and paint perfectly clean; an empty sky; one lamp unlit. Fixed: wear maps (a polished band
   where the wheels run, dull and stained steel beside it, dust and chips in the paint). The car stays clean: the map
   read as spots on it.
9. Sky. Most fake: a flat empty sky. Fixed: thin high cloud lit from the city and a few stars. The first pass had too
   many stars; cut to a third and half as bright.
10. End frame, found by measuring: the logo was seen from about 25 degrees below, about 10% squashed in height and
    keystoned. Fixed: the sign leans to face the lens at the stop and the gantry frames it.

After round 10 two small things were fixed from the frames: in wide the lit sign sat cut in half at the edge of
frame 0 (it is now dark until 2.4 s), and the lens effect was limited to the drop.

## Numbers

Measured with `shoot.py --probe ... --repeat 5.37` and `motion.py`, once per size (2026-12-24).

| Check | Result |
| --- | --- |
| `motion.py` verdict | PASS in story, feed and wide |
| Sudden speed steps (train, camera, look target) | 0 in all three sizes |
| Train still in the hang (3.2 to 3.8 s) and after the stop (7.4 to 10 s) | slide 0.00% of the sign's width |
| Camera and look target still from 7.9 s | slide 0.00% |
| Same `t` twice (5.37 s) | identical pixels in all three sizes |
| Top speed | 22.5 m/s, at about 5.9 s |
| Largest speed change, brake | 1.41 m/s per frame at 6.63 s (the listed hit) |
| Largest speed change, elsewhere | 0.59 m/s per frame at 2.77 s (the chain easing off over the top) |
| Fastest camera turn | 3.6 degrees per frame at 2.47 s (tipping over the top); its change is at most 0.32 degrees per frame |
| Drop | 16.5 m, from the hang point to the lowest point |
| Logo in the end frame, story | 864.00 px wide top and bottom, 703.23 px high left and right, aspect 1.2286 (file 1.2286), centre at 50.00% / 40.50%, same at 7.9, 9 and 10 s |
| Logo in the end frame, feed | 756.00 x 615.32 px, centre 50.00% / 37.00% |
| Logo in the end frame, wide | 691.20 x 562.58 px, centre 50.00% / 38.50% |
| Logo steady in the hold | from 7.9 s its opaque pixels differ from the last frame by 0.04 of 255 on average (largest 2 in story, 3 in feed, 6 in wide) |
| Logo colours, rendered frame against the file | cream of "CITY" 250/238/218 against 251/238/218; cream core of the script 251/243/225 against 252/244/225 (story; feed and wide within 2) |
| Fonts | Instrument Serif 400, Montserrat 700, JetBrains Mono 500 loaded; no console errors |
| Words in story | "Hold tight" starts 16% from the top, "Let go" 14%; the button sits at 65.6 to 70.1%, the small line at about 72 to 74% |

Finished files (H.264 High, yuv420p, bt709, 30 fps, 300 frames, 10.000 s, AAC 48 kHz stereo, faststart, crf 21):

| File | Size |
| --- | --- |
| `../out/the-drop-story.mp4` 1080x1920 | 7.10 MB |
| `../out/the-drop-feed.mp4` 1080x1350 | 5.71 MB |
| `../out/the-drop-wide.mp4` 1920x1080 | 6.99 MB |
| `../out/the-drop-story.jpg`, `-feed.jpg`, `-wide.jpg` | posters, the frame at 9 s of each MP4 |

At crf 16 the story file was 43 MB (the grain), so crf 21 it is. First, middle and last frame of each MP4 were opened and looked at.

Export, per size (frames from `shoot.py --frames`, sound from `shoot.py --wav`):

    ffmpeg -framerate 30 -i frames/f_%05d.png -i sound.wav \
      -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
      -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
      -af "volume=6.8dB,alimiter=limit=0.66:level=disabled:attack=1:release=40" -ar 48000 -c:a aac -b:a 192k \
      -t 10 -movflags +faststart the-drop-story.mp4

## Sound

Made with `../shared/sound.js` (offline Tone.js render, seed 31, so it is the same every time) plus the film's own
buses: night air all the way; a `clack` every 0.28 s on the lift, left and right in turn, over a chain motor; a `riser`
into the crest; almost nothing in the hang; one long `whoosh` for the drop with wheel roar and wind that follow the
train's speed; a short `whoosh` and a `ping` per ring; a brake screech made here (three falling tones through a band
pass, grit, then the air valve); a `thunk` when the brakes grab; a `boom` at the stop; `hum` and a warm `chord` under
the words.

Measured on the finished MP4s: **-14.0 LUFS integrated**, loudness range 8.5 LU, true peak -2.8 dBTP, the same in all
three. The raw mix is -19.3 LUFS with clack peaks at -2 dBTP, so `loudnorm` could only reach -14 by riding the level,
which lifted the hang (range fell to about 4 LU). The export uses a fixed gain and a peak limiter instead, so the
hang stays quiet. Levels in the finished file: lift -19.7 dBFS RMS, hang -36.3, drop -14.7, brake -13.6, stop -11.2,
words -15.5. All twelve clacks sit on their frames.

No copyrighted music, no samples. Nobody has listened to it: it was checked with numbers and a waveform only.
A person should listen before it is used.

## Honest weak spots

- It is film physics. Gravity is 1.6 g, the chain runs at 8 m/s, the brake peaks near 4 g. The drop is only 16.5 m.
- The car is a red nose at the bottom edge on the lift and in the hang. No lap bar, no hands. After the release it is
  out of frame.
- City lights are points. When the train tips over the top (2.3 to 2.7 s) they smear into vertical dashes that can read
  as rain.
- The park under the drop is string lights and lamp pools on dark ground. No rides, trees or people, so it is abstract.
- The ridge is a black shape. The cloud is a noise pattern. The lower third of the story end frame is nearly black, and
  the feed end frame shows almost no track.
- The sign leans 20 to 26 degrees towards the riders so the end frame is true to the logo file. On the approach it reads
  as a tilted sign, and nothing visibly holds it. It is dark until 2.4 s (out of frame then): in wide the empty gantry
  is at the right edge of the first second.
- "Let go" in wide sits over string lights inside the teal ring. Readable, but busier than in story and feed.
- The first two rings pass 0.1 and 0.05 s later than the times in the brief.
- Motion blur is a 180 degree shutter on every frame, so there is a little on the lift too. Chromatic aberration is
  only in the drop.
- The wear on steel and paint is subtle, and at speed the rails still look clean.
- H.264 at crf 21 drops most of the grain and may band in the dark sky. In the MP4 the rose of the script is about 12
  of 255 lower in red than the file (4:2:0 colour); the creams are within 2.
- Not done: brake sparks, a render with `?date=1` (looked at as stills in all three sizes only), a check on a phone.
