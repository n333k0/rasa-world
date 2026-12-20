#!/bin/bash
# Exports every flyer in flyers/index.html at 1080x1350 to flyers/out/NN.jpg
cd "$(dirname "$0")/.."; mkdir -p flyers/out
for i in $(seq 0 20); do
  node tools/shot.mjs "http://localhost:8765/thrill-city/flyers/?only=$i" 1080 1350 "flyers/out/tmp" 0 >/dev/null
  mv flyers/out/tmp-0.jpg "flyers/out/thrill-city-flyer-$(printf %02d $((i+1))).jpg"
done
echo done
