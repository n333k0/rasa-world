#!/bin/bash
# Cuts the presale ad from the finished films, on the beat of its own score (sound.html, 124 bpm).
#   motion/ad/build.sh            builds motion/out/presale-ad-story.mp4 and presale-ad-feed.mp4 (+ posters)
# The cut list is in frames at 30 fps: source film, first frame, number of frames.
#   The drop      from frame 99   102 frames   the hang, the release on beat 1, three rings, the brake
#   Ticket drop   from frame 22    58 frames   tickets land at your feet
#   Power on      from frame 50   116 frames   the spark rides the hat, the sign strikes on beat 15, CITY follows
#   Loop flyer    from frame 124  116 frames   the approved flyer completes and holds with the presale button
set -euo pipefail
cd "$(dirname "$0")/../.."
O=motion/out; W=motion/ad/work; mkdir -p $W
SHOOT="$HOME/.claude/skills/motion-studio/scripts/shoot.py"
[ -f $W/sound.wav ] || python3 "$SHOOT" motion/ad/sound.html --wav $W/sound.wav --stills 1 --jpg --scale 1 --out $W/wavshot
lufs() { ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | awk '/^ +I:/ { v = $2 } END { print v }'; }
for F in story feed; do
  [ $F = story ] && H=1920 || H=1350
  seg() { echo "[$1:v]trim=start_frame=$2:end_frame=$(($2 + $3)),setpts=PTS-STARTPTS,fps=30,scale=1080:$H,setsar=1[v$1]"; }
  FC="$(seg 0 99 102);$(seg 1 22 58);$(seg 2 50 116);$(seg 3 124 116);[v0][v1][v2][v3]concat=n=4:v=1:a=0[v]"
  G=$(python3 -c "print(round(-14 - ($(lufs $W/sound.wav)), 2))")
  enc() { ffmpeg -y -loglevel error -i $O/the-drop-$F.mp4 -i $O/ticket-drop-$F.mp4 -i $O/power-on-$F.mp4 -i $O/pick-loop-$F.mp4 -i $W/sound.wav \
    -filter_complex "$FC" -map "[v]" -map 4:a -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p \
    -af "volume=${1}dB,alimiter=limit=0.84:level=false,aresample=48000" -c:a aac -b:a 192k -shortest -movflags +faststart $O/presale-ad-$F.mp4; }
  enc $G
  G2=$(python3 -c "print(round($G + (-14 - ($(lufs $O/presale-ad-$F.mp4))), 2))"); enc $G2
  ffmpeg -y -loglevel error -sseof -0.5 -i $O/presale-ad-$F.mp4 -frames:v 1 -q:v 3 $O/presale-ad-$F.jpg
  echo "presale-ad-$F: $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 $O/presale-ad-$F.mp4) $(lufs $O/presale-ad-$F.mp4) LUFS"
done
