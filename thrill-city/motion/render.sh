#!/bin/bash
# Render one film page to an MP4 with its own sound, plus a poster.
#   motion/render.sh <page.html> "<query>" <name> [poster time in s]
# Frames go to motion/out/frames-<name>/ (git-ignored, safe to delete; frames already there are kept, so a second run
# only re-encodes), the film to motion/out/<name>.mp4, the poster to motion/out/<name>.jpg.
# Sound: the page's own score, set to -14 LUFS with the peak held under -1.5 dB (measured, corrected once).
set -euo pipefail
cd "$(dirname "$0")/.."
PAGE="$1"; QUERY="$2"; NAME="$3"; POSTER="${4:-}"
SHOOT="$HOME/.claude/skills/motion-studio/scripts/shoot.py"
F="motion/out/frames-$NAME"; mkdir -p "$F"
python3 "$SHOOT" "$PAGE" --query "$QUERY" --frames --out "$F"
[ -f "$F/sound.wav" ] || python3 "$SHOOT" "$PAGE" --query "$QUERY" --wav "$F/sound.wav" --stills 1 --jpg --scale 0.25 --out "$F/wavshot"
FPS=30
# loudness: measure, set the gain for -14 LUFS, hold peaks under -1.5 dB, measure the result and correct once
lufs() { ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | awk '/^ +I:/ { v = $2 } END { print v }'; }
G=$(python3 -c "print(round(-14 - ($(lufs "$F/sound.wav")), 2))")
enc() { ffmpeg -y -loglevel error -framerate $FPS -i "$F/f_%05d.png" -i "$F/sound.wav" \
  -c:v libx264 -preset slow -crf ${CRF:-17} -pix_fmt yuv420p \
  -af "volume=${1}dB,alimiter=limit=0.84:level=false,aresample=48000" -c:a aac -b:a 192k \
  -shortest -movflags +faststart "$2"; }
enc "$G" "motion/out/$NAME.mp4"
D=$(python3 -c "print(round(-14 - ($(lufs "motion/out/$NAME.mp4")), 2))")
if python3 -c "import sys; sys.exit(0 if abs($D) > 0.3 else 1)"; then
  G=$(python3 -c "print(round($G + $D, 2))")
  ffmpeg -y -loglevel error -i "motion/out/$NAME.mp4" -i "$F/sound.wav" -map 0:v -map 1:a -c:v copy \
    -af "volume=${G}dB,alimiter=limit=0.84:level=false,aresample=48000" -c:a aac -b:a 192k -shortest -movflags +faststart "motion/out/$NAME.tmp.mp4"
  mv "motion/out/$NAME.tmp.mp4" "motion/out/$NAME.mp4"
fi
LAST=$(ls "$F"/f_*.png | tail -1)
if [ -n "$POSTER" ]; then LAST=$(printf "%s/f_%05d.png" "$F" "$(python3 -c "print(round($POSTER*$FPS))")"); fi
ffmpeg -y -loglevel error -i "$LAST" -q:v 3 "motion/out/$NAME.jpg"
ffprobe -v error -show_entries format=duration,size -of default=nw=1 "motion/out/$NAME.mp4"
ffmpeg -hide_banner -i "motion/out/$NAME.mp4" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
