# After hours

One photoreal shot for Thrill City presale: a coaster station after closing, just after rain. A red coaster car waits at the
platform, the Thrill City sign above it is dark, then it strikes on and its pink and gold light lands on the wet car and the
wet concrete. Built in Blender 4.5.6 from one script, headless. Words and sound are added afterwards in code.

Internal preview. Nothing here is published. A person should watch the film and listen to the sound before it is used.

## Shot brief

- Idea: a dark station after rain; the sign catches twice, then it is alight and everything wet shows it.
- Hero: the sign (the real logo file, 3.6 m wide, centre 4.7 m up) and one coaster car below it (2.3 m long, 1.2 m wide).
- Frame: 1080x1920, 24 fps, 6 s. The dark band between the sign and the car carries the words. Top 12% and bottom 16% carry none.
- Camera: 35 mm, 1.1 m high, three-quarter front view of the car. A 0.5 m push with a 4 cm rise, because the viewer leans in when it lights. Focus on the car's nose.
- Light: before the strike, one cold floodlight far behind left and a small red beacon. After it, the sign is the key: rose, gold and cream. The sky stays dark.
- Material: deep red paint with water beads and grime low on the body, chrome lap bars and badge, steel track polished on top and dirty near the wheels, soaked concrete with puddles and a worn yellow line.
- Motion: electricity drives it. Two false starts at 1.000 s and 1.208 s, the strike at 1.417 s, steady from 1.625 s. After that only the camera moves.
- Sound: night air and drips (bed), two sparks, the thunk of the transformer at the strike, the hum after it, one soft chord.
- First and last frame: frame 0 already shows the car against the cold glow with the dead sign above; the last 4 s are fully lit.
- Done when: the light on the car and the ground changes on the same frame as the sign; the same call gives the same frames; no bright object sits under the words.

## Files

| File | What it is |
| --- | --- |
| `scene.py` | Rebuilds the whole scene and renders it. Arguments for size, frames, engine, samples, camera and output folder are listed at the top of the file. Seeds are fixed. |
| `sound.html` | The sound, built with `../shared/sound.js` from the same frame numbers as the picture. |
| `words.html` | The words as a transparent page in the brand fonts (`../../brand/brand.css`). `?size=` story, feed or wide; `?part=` cta, place or all; `?date=1` adds "May 1, 2027". |
| `words.jobs.json` | Jobs for `tools/batch.mjs` that write the word PNGs into `words/`. |
| `words/*.png` | The rendered word layers (transparent). Story layers are used in the film; feed and wide layers are ready for the stills. |
| `../out/after-hours-story.mp4` | The film with words, 1080x1920. |
| `../out/after-hours-story-clean.mp4` | The same film without words. |
| `../out/after-hours-story-date.mp4` | The film with words and the date line ("Los Angeles · May 1, 2027"). Use only if the date is confirmed. |
| `../out/after-hours-story.jpg`, `-feed.jpg`, `-wide.jpg` | The three stills, lit state, no words. Each one is its own camera, not a crop. |

No `.blend` and no frames are in the repo. They were written to a scratch folder.

## How to rebuild

Run from `thrill-city/`. `$S` is any scratch folder outside the repo.

    # film frames (Eevee)
    blender -b -P motion/after-hours/scene.py -- --size 720x1280 --frames 0-143 --engine eevee --samples 16 --out $S/film
    # stills (Cycles, frame 96 = 4.0 s). They are written as $S/stills/story.png and so on.
    blender -b -P motion/after-hours/scene.py -- --size 1080x1920 --engine cycles --samples 112 --cam story --out $S/stills
    blender -b -P motion/after-hours/scene.py -- --size 1080x1350 --engine cycles --samples 80  --cam feed  --out $S/stills
    blender -b -P motion/after-hours/scene.py -- --size 1920x1080 --engine cycles --samples 80  --cam wide  --out $S/stills
    # words (the local server on port 8765 must be running)
    node tools/batch.mjs motion/after-hours/words.jobs.json
    # sound
    python3 ~/.claude/skills/motion-studio/scripts/shoot.py motion/after-hours/sound.html --wav $S/sound.wav

The films are then encoded with ffmpeg. `$AF` is `loudnorm=I=-14:TP=-1:LRA=11` with the measured values of a first pass filled in
(two passes, because one pass stopped at about -15.6 LUFS on this short sound).

    # clean
    ffmpeg -framerate 24 -i $S/film/f_%05d.png -i $S/sound.wav -vf "scale=1080:1920:flags=lanczos,format=yuv420p" -af "$AF" \
      -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 17 -preset slow -g 48 -movflags +faststart -c:a aac -b:a 192k -ar 48000 -t 6 \
      motion/out/after-hours-story-clean.mp4
    # with words: both lines rise from below the frame with a power4 ease, no fade. Button from 3.50 s, place line from 3.62 s, 0.55 s each.
    ffmpeg -framerate 24 -i $S/film/f_%05d.png -loop 1 -framerate 24 -i motion/after-hours/words/story-cta.png \
      -loop 1 -framerate 24 -i motion/after-hours/words/story-place.png -i $S/sound.wav -filter_complex \
      "[0:v]scale=1080:1920:flags=lanczos[b];[b][1:v]overlay=x=0:y='H*pow(1-clip((t-3.50)/0.55\,0\,1)\,4)':eval=frame[c];[c][2:v]overlay=x=0:y='H*pow(1-clip((t-3.62)/0.55\,0\,1)\,4)':eval=frame,format=yuv420p[v]" \
      -map "[v]" -map 3:a -af "$AF" (same video and audio settings) -t 6 motion/out/after-hours-story.mp4

For the version with the date, use `words/story-place-date.png` in place of `words/story-place.png`.

## The sign

The sign is a flat plane that carries `brand/logo/thrill-city.png` as its own light, with the file's alpha as its shape. Nothing of
the logo is modelled, redrawn or recoloured. It hangs in a steel truss frame of our own design. `motion/shared/logo/parts.png` tells
the shader which pixels are the gold track, the rose script and CITY, so the three parts can catch at different frames. Three hidden
area lights at the sign (rose `#e14e63`, gold `#d6954c`, cream `#fdfbea`) follow the same switch and light the scene. A card just in
front of the sign adds the logo's own blurred light (`motion/shared/logo/glow.jpg`) as lit air; it is cut out where the logo is, so
the tubes themselves stay the file. The picture uses the Standard view transform so the colours are not tone mapped.

Strike table, 24 fps (frame: script, CITY, track):
24: 0.45, 0, 0 · 25: 0.22, 0, 0 · 29: 0.80, 0.55, 0 · 30: 0.50, 0.70, 0.15 · 31: 0.10, 0, 0 · 34: 1, 1, 0.35 (30% over) ·
35: 1, 1, 0.80 · 36: 0.82, 0.90, 1 · 37 and 38: all on, settling · from 39: steady.

## Engines and timings measured on this machine

The machine was shared with other builders the whole time (load average between 80 and 340), so the same frame took between 3 s and
12 s depending on the minute. Every render used 9 of 12 CPU threads and ran alone.

- Cycles cannot use the graphics card here: Metal lists only the CPU as a device. Cycles is CPU only.
- Eevee, 540x960, 16 samples: first frame 6 to 48 s (shaders compile), then 2 to 6 s a frame.
- Eevee, 720x1280, 16 to 20 samples: 3 to 12 s a frame. One run stalled at 136 s and 346 s a frame while another job held the machine.
- Eevee, 1080x1920, 16 samples: 15 to 20 s a frame, about 40 minutes for 144 frames. Too much for the budget.
- Cycles, 540x960, 48 samples, no haze: 53 s. Cycles 360x640, 24 samples: 20 to 26 s without haze, 44 s with a haze volume round the sign.
- Cycles, 1080x1920, 112 samples with denoising, no haze volume: 467 s (the story still).

What was chosen and why:

- Film: Eevee at 720x1280, 16 samples, 144 frames, 9.2 s a frame on average, 22 minutes in all. Upscaled to 1080x1920 with ffmpeg (lanczos). Full size in Eevee
  or any length in Cycles did not fit the 75 minute budget.
- Stills: Cycles on the CPU at full size, with denoising: story 1080x1920 at 112 samples (467 s), feed 1080x1350 at 80 samples
  (287 s, then 206 s for a second version), wide 1920x1080 at 80 samples (231 s). Fewer samples for feed and wide because the budget was nearly used. No haze volume in Cycles (it doubles
  the time); the air round the sign is the glow card.
- Feed and wide films were not rendered. Those shapes exist as stills only.
- Render time used in total, drafts included: about 72 minutes of the 75. In order: engine probes 6.5, block-out 0.7, look rounds and
  speed tests in Eevee about 17 (one stalled run alone was 8), Cycles drafts 3, still framing 2, story still 8, film 22,
  feed still 4.8 and 3.4, wide still 3.9.

## Look rounds

Each round: look at the frames, write down the three most fake things, fix number one only, compare.

- Block-out (grey, Eevee 540x960, six stills). The idea reads without colour and frame 0 reads as a picture. After it: the car got
  a wedge nose and seat humps, the sign frame lost its bottom beam so the band under the sign is free for words, the beacon moved.
- Round 1. Fake: (1) water beads look like glitter, (2) cartoon yellow line and flat grey concrete with white blob puddles,
  (3) the beacon paints a red curtain on the far hill. Fixed 1: fewer, smaller, clustered beads. Kept.
- Round 2. Fake: (1) the ground reads dry and flat, nothing mirrors, (2) wheel carriers are slabs on a box chassis, (3) paint is
  matte and the badge is a black hole. Fixed 1 in part: darker soaked concrete and a worn line. The mirror did not come yet.
- Round 3. Same number one, continued: sign lights given a specular share, smoother water film, the reflection plane removed
  (it removed reflections), puddles moved to where the camera sees them. The ground now reads wet. Kept.
- Round 4. Fake: (1) slab wheel carriers and a black block for a bumper, (2) badge still a hole, paint blotchy, (3) white sparkle
  on the truss top and a blown cold band at the car's rear. Fixed 1: slender yokes, tube chassis, hub bolts, chrome nudge bar,
  badge rim, amber tyres. Kept.
- Round 5. Fake: (1) no air, the sign's light is not visible round the tubes, (2) the blown cold band and truss sparkle,
  (3) grime blotches on the lower body. Fixed 1 with a haze pocket round the sign. The change was barely visible. Not counted as a fix.
- Round 6. Same number one, another way: the glow card in front of the sign. Air is visible now, but the cream cores bloomed and
  the letters grew thicker than the file.
- Round 7. Fake: (1) the sign no longer matches the logo file (bloom thickens the script, lens blur softens the gold track),
  (2) blown cold band at the car's rear, (3) the far platform reads a little like sea. Fixed 1: glare threshold up and strength
  halved, the glow card cut out over the logo, f/4.5 instead of f/3.2. Checked by eye against the PNG side by side: letter shapes
  and colours match, with a soft pink edge round the script. Kept.
- Still check. The first feed still had a blown white patch at the lower left: the floodlight mirrored in the wet deck. For feed
  and wide the lamp now stands further to the side, so the glint falls outside the frame. Feed was rendered again.

Checks on the finished film: brightness per frame follows the strike table (27 dark, 33 and 37 on the false starts, 44 at the
strike, 43 steady, on a 0 to 255 scale). In the steady part the change from frame to frame stays between 1.2 and 1.6 of 255 with
no spike, so no frame pops. Frame 60 rendered a second time is 99.68% identical pixel for pixel (largest difference 5 of 255).

## Sound

`sound.html` makes 6 s of sound from the frame numbers above: air and seeded drips, sparks at 1.000 s and 1.208 s, the thunk and
the hum from 1.417 s, a D major chord from 1.5 s. Raw output is -28.3 LUFS. In the films it measures -14.2 LUFS integrated,
with a true peak of -0.3 dB after AAC encoding (the target was -1; the thunk is the peak).
Nobody has listened to it. It was checked by waveform and by level per section only.

## Weak spots, said plainly

- The film is Eevee at 720x1280, upscaled. It is softer than the stills, its reflections only show what is inside the frame,
  and fine parts of the sign (the ties of the gold track) lose detail. The stills are Cycles, so film and stills do not match
  exactly in light and sharpness.
- Nobody has watched the film in motion. It was checked frame by frame and by numbers. The bright dots on the truss lacing may
  shimmer during the push.
- The far side of the station reads like open water. The wet deck runs flat to the horizon with no far edge, fence or building.
  This shows most in the wide still.
- The car is a simple shape. The paint looks a little like plastic, the seats are plain, and the badge reflects the dark sky so
  it reads as a dark oval, not as chrome. The side toward the camera stays in shadow when the sign is on, because the sign is
  behind the car.
- Water: the beads read as bright speckle on the nose in the stills. Streaks running down the body are barely visible.
- There is no real light in the air. The film has a thin haze; the glow round the sign is a card with the logo's blurred light.
  No shafts, no falling drops.
- The sign against the file: shapes and colours match by eye, with a soft pink edge round the script from the lens glow. It was
  not measured pixel for pixel.
- A power cable crosses the top right corner of the sky in the story and feed stills. A headline placed there would touch it.
- The stills carry no words. Word layers for feed and wide are in `words/` but were only checked over the stills, not saved as
  finished pieces. The story word layers are placed for the film, not for the story still (there they would sit on the sign).
- Sound: nobody has listened. The drips may be hidden under the hum after the strike. True peak is -0.3 dB, not -1.
- Feed and wide films do not exist. The film's last frame holds the words for about 2 s only.
- `motion/films.json` and the motion index were not touched (outside this film's folder), so this film is not listed there yet.
- During the engine tests one command (`pkill -f probe.py`) stopped a background probe by name, not by process number. If another
  builder had a script of that name running at about 13:48, it was stopped too. No other Blender job was listed afterwards.
