// node pictures/export.mjs > jobs.json && node tools/batch.mjs jobs.json   (from thrill-city/, local server on 8765): writes pictures/out/<id>-feed.jpg and -story.jpg
import { PICS } from './pics.js';
console.log(JSON.stringify(PICS.flatMap((p) => ['feed', 'story'].map((f) => ({ url: `http://localhost:8765/thrill-city/pictures/poster.html?i=${p.id}&f=${f}`, w: 1080, h: f === 'feed' ? 1350 : 1920, out: `pictures/out/${p.id}-${f}.jpg`, wait: 1500, q: 88 })))));
