# Power on

A 9 second film for Thrill City. A dead neon sign stands on a wet lot at night. A spark catches at one end of the
coaster track and rides the whole route, the script strikes on after two false starts, CITY follows letter by letter,
and then the words arrive: Los Angeles, Sign up for presale.

- Page: `index.html` and `film.js` in this folder. Open through the local server from the repo root, e.g.
  `/thrill-city/motion/power-on/index.html?fmt=story`.
- Sizes on the same page: `?fmt=story` 1080x1920 (main), `?fmt=feed` 1080x1350, `?fmt=wide` 1920x1080.
- `?date=1` adds the date to the place line ("Los Angeles · May 1, 2027"). The exported files have no date.
- `?block=1` is the grey block-out. `?po=x,y` and `?lv=` move and fill the puddles (default `60,3`, level 0.5).
- Finished files: `../out/power-on-story.mp4`, `power-on-feed.mp4`, `power-on-wide.mp4` and a poster JPG of each
  (frame 210, t = 7.0 s, logo and words both on screen).

## Shot brief

- Subject: the Thrill City sign, 6 m wide, on a plain dark steel frame of my own design (two posts, beams, back stays,
  thin rails behind the logo, a feed box, concrete feet). Nothing from a real park.
- Place: an empty wet car lot at night. Asphalt with shallow puddles, painted bay lines, black sky, a low dark ridge
  and a few far lights, thin haze near the sign.
- Light: none at the start except the sky's last trace and the far lights. Then the spark, then the sign itself. Its
  pink and gold are the only light on the ground, the steel and the haze.
- Camera: 35 mm, level, 1.6 m high at the end. It starts lower and a little to the left (story: 1.1 m left, 1.0 m
  high, 0.8 m further back), pushes in 0.8 m on one smooth curve and is still from 5.3 s, before the words.
  The frame is shifted up like a shift lens, so the sign stays square to the picture and the logo has no keystone.
- Timeline (one list in `film.js`, picture and sound both read it): spark catches 0.4 s, track complete 3.0 s,
  false starts 3.22 s and 3.4 s, script strikes 3.6 s, CITY letters 4.6, 4.77, 4.93, 5.1 s, words 5.6 s, hold to 9 s.
- Words: HTML over the canvas in the brand fonts from `brand/brand.css`. They whip in from below the frame in about
  0.3 s, no fades. In story they sit between 49% and 58% of the height, so the top 12% and bottom 16% stay free.

Choices I made that differ from a literal reading of the task:

- Height of the sign. The logo's bottom edge is 1.75 m above the ground and its centre 4.19 m, not a 3.5 m clearance.
  The gap between a sign and its mirror image depends only on that clearance, and at 3.5 m the reflection falls out
  of the story frame. At 1.75 m the reflection lands inside the picture and the words sit in the dark gap between.
- `three.quarks` is in the import map but not used. Its particles step forward frame by frame, so a frame would depend
  on the frames before it. The sparks are worked out directly from `t` instead (drag, gravity, up to three bounces,
  embers that split on the first landing), which also lets them appear in the mirror image at no extra cost.
- No smoke, for the same reason. The haze is the logo's own light, blurred and laid over the air around the sign.

## How the logo is kept exact

The logo is `logoMesh` from `motion/shared/logo.js`, driven with `setLogo`. It is never redrawn or recoloured. There
are three copies of the same mesh: one drawn last, after bloom and grain, with no tone mapping (this is the logo you
see); one in the world with its cores pushed above white, which feeds the bloom and the mirror image; one drawn small
and blurred, which lights the haze and the rails.

## Libraries

| Library | Version | Licence | Used for |
| --- | --- | --- | --- |
| three | 0.187.0 | MIT | scene, camera, shaders |
| postprocessing | 6.39.6 | Zlib | bloom, plus one small custom pass for vignette and grain |
| Tone.js (through `shared/sound.js`) | 15.1.22 | MIT | the sound, rendered offline |

Nothing was installed or downloaded. No textures, no stock footage, no music.

## Look rounds

Each round: render stills, look at them, write the three most fake things, fix the first one only, compare.

| Round | Three most fake things | Fixed | Result |
| --- | --- | --- | --- |
| 0, first light | 1. the ground was one giant mirror at almost full strength with a hard shoreline 2. the rails behind the logo read as pink window panes 3. the haze was an even grey box | | starting point |
| 1 | as above | ground: ragged shallow puddles with asphalt between them, a streaked wet-asphalt reflection, lower strength. Puddle layout picked from 8 seeds | clearly better |
| 2 | 1. the sign's light was grey-white in the halo and the streaks 2. the rails 3. the background was a void | light colour: rose and gold halo and streaks | better |
| 3 | 1. rails and frame evenly lit 2. zigzag ripples in the puddles 3. background void | rails: slimmer, fewer, lit only by the logo's blurred light. Darker steel and feet | better |
| 4 | 1. sparks were dashes of one size and speed 2. background 3. flat posts | sparks: a plume plus embers, drag, tapered streaks, splits on landing, flicker per frame | better |
| 5 | 1. the ground did not read as a lot 2. haze boxed in by the frame 3. flat posts | bay lines and far wet and dry patches | little change in story, helps wide |
| 6 | 1. haze boxed inside the frame 2. flat posts 3. glassy water | a wider air glow, haze moved in front of the steel. The first try was too foggy and lowered the logo's contrast, so it was pulled back | modest gain |
| 7 | 1. posts lit flat on their fronts 2. glassy water 3. plain feet | the lights for the steel moved into the plane of the tubes, so inner faces catch light and the fronts stay dark | better |

## The numbers

Measured with the motion-studio scripts (`shoot.py --probe --repeat 1.37`, `motion.py`) on all three sizes, and with a
small script on the final frames and the MP4s.

- Same `t` twice: identical pixels, in story, feed and wide.
- Camera: 0 sudden speed steps. It is still from 5.3 s to 9 s (slide 0.00% of the sign's width).
- Spark train: top speed 14.1 m/s, 0 sudden steps (it slows over crests and speeds up in the drops, with no jumps).
- Words: the button has 6 sudden speed steps and the place line 4, all of them on listed hits (5.6, 5.68, 5.76 s),
  none outside. The button is still from 6.4 s to 9 s.
- Result of `motion.py`: PASS for story, feed and wide.
- First frame is a picture, not black. From the MP4s: story mean 14.4/255 with 28.6% of pixels above 16, feed
  14.1/255 and 28.4%, wide 17.7/255 and 42.5%.
- Last 2 seconds (frames 210 to 269, from the PNG frames): the logo's pixels change by at most 3 levels out of 255 in
  story and 1 in feed and wide. The whole frame changes by at most 5.0 levels on average, which is grain and ripples.
- Logo against the file (`brand/logo/thrill-city.png` resampled to the same place, last frame, 2-pixel border left
  out): mean difference 5.1/255 in story and 4.9/255 in wide, 95% of pixels within 18 levels, about 64% within 6.
  The frame is on average 2.5 (red) to 4.6 (green) levels brighter than the file. The file is very slightly see-through
  almost everywhere (alpha about 250 of 255), so a little of the glowing copy behind it shows. No tone mapping touches it.
- Strike: frame strips show false start one at 3.23 to 3.27 s (half the word, dim), false start two at 3.40 to 3.47 s,
  dark, then the strike at 3.60 s. Each CITY letter and its reflection light in the same frame.
- Files: H.264 High, yuv420p, bt709, 30 fps, 270 frames, 9.000 s, AAC 48 kHz stereo 192k, faststart.
  story 7.31 MB, feed 7.85 MB, wide 7.81 MB.

## Sound

Built in `film.js` (`studio.wav`) with the shared kit: night air, a crackle that follows the spark along the track
and pans with it, a heavier burst at each rail joint, a riser from 3.0 to 3.6 s, two short buzzes for the false
starts, a thunk when the script strikes, the tube hum from then on, a ping for each CITY letter (D, F sharp, A, D),
and a warm D chord under the words.

- Raw: -23.1 LUFS, true peak -4.7 dBTP.
- In the MP4s after `loudnorm` to -14: integrated -14.0 LUFS, peak -1.3 dBFS, loudness range 3.5 LU.
- All of it is synthesised. No samples and no copyrighted music.
- I cannot hear it. I checked it by the waveform and the meters only. A person should listen before it is used.

Encode command (per size, frames and WAV from the shoot script):

    ffmpeg -framerate 30 -i frames/f_%05d.png -i sound.wav \
      -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p" \
      -c:v libx264 -preset slow -crf 18 -maxrate 7500k -bufsize 7500k -profile:v high \
      -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
      -af "loudnorm=I=-14:TP=-2.5:LRA=11:measured_I=-23.13:measured_TP=-4.70:measured_LRA=2.20:measured_thresh=-33.17:offset=-0.26,volume=0.4dB" \
      -c:a aac -b:a 192k -ar 48000 -t 9 -movflags +faststart power-on-story.mp4

(maxrate 7300k for feed, 7600k for wide.)

## Honest weak spots

- File size against quality. Plain crf 18 gave about 30 MB for story because of the film grain and the moving water.
  To stay under 8 MB the encodes are capped near 7.5 Mbit/s, so the grain is softer in the MP4 than in the frames and
  dark areas can show light blocking, most of all in the first 3 seconds.
- Puddle ripples give the mirrored script jagged zigzag edges. The water is otherwise too glassy.
- The far ground reads closer to a lake than to asphalt, most of all in wide.
- The concrete feet are plain dark boxes. The frame has no wear, bolts or cables.
- At the strike the haze flashes as a broad pink block for about 0.3 s.
- Wide: the logo is small (a third of the width) and most of its mirror image falls below the frame.
- The logo is within a few levels of the file, not bit-exact (see the numbers).
- The gold flow along the track shows one small hard-edged patch in the bright spot near the hook. It comes from the
  shared logo maps, which I did not touch.
- No smoke.
- The sound has not been heard by a person.
