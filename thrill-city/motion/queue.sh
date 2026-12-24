#!/bin/bash
# Run film renders ONE AFTER ANOTHER. Never start two at once: this machine cannot render two films in parallel
# (three builders rendering together took the load past 300 and broke every render).
#   motion/queue.sh jobs.txt [log]      jobs.txt: one render per line:   page.html|query|name[|poster time in s]
# A film whose mp4 already exists is skipped (delete the mp4 to render it again). Frames are deleted after each film.
# CRF (default 23 here) sets the picture quality and file size.
cd "$(dirname "$0")/.."
JOBS="$1"; LOG="${2:-/dev/stdout}"; export CRF="${CRF:-23}"
while IFS='|' read -r PAGE QUERY NAME POSTER; do
  [ -z "$PAGE" ] && continue; case "$PAGE" in \#*) continue;; esac
  if [ -f "motion/out/$NAME.mp4" ]; then echo "skip $NAME (exists)" >> "$LOG"; continue; fi
  echo "start $NAME $(date +%H:%M:%S)" >> "$LOG"
  if bash motion/render.sh "$PAGE" "$QUERY" "$NAME" $POSTER >> "$LOG" 2>&1 < /dev/null; then echo "done $NAME $(date +%H:%M:%S)" >> "$LOG"; else echo "FAILED $NAME $(date +%H:%M:%S)" >> "$LOG"; fi
  rm -rf "motion/out/frames-$NAME"
done < "$JOBS"
echo "queue finished $(date +%H:%M:%S)" >> "$LOG"
