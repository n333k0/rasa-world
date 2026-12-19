#!/bin/bash
# Renders flyer backgrounds (1080x1350) and ticket card images (800x600) from the live 3D park.
cd "$(dirname "$0")/.."
U="http://localhost:8765/thrill-city/?shot=1"
S=/private/tmp/claude-501/s/995416793067/scratchpad/sh
f() { node tools/shot.mjs "$U&night=$1$3" $4 $5 "$S/r-$1$2" "$6" >/dev/null; }
# flyer backgrounds
f jungle -fly "&nologo" 1080 1350 0,0.45,0.62,0.9
f moon -fly "&nologo" 1080 1350 0,0.31
f uv -fly "&nologo" 1080 1350 0,0.55
f gold -fly "&nologo" 1080 1350 0,0.7
# cards
f jungle -card "" 800 600 0,0.45
f moon -card "" 800 600 0.31,0.88
f uv -card "" 800 600 0.55,0.93
f gold -card "" 800 600 0.03,0.7
echo done
