#!/bin/sh
# bump the module version so browsers and the CDN never mix files from two deploys
cd "$(dirname "$0")/../studio" && V=$1 && sed -i -E "s/\.js\?v=[0-9]+/.js?v=$V/g" js/*.js index.html sw.js && sed -i -E "s/studio\.css\?r=[0-9]+/studio.css?r=$V/g" index.html sw.js && sed -i -E "s/studio-r[0-9]+/studio-r$V/" sw.js
