// Writes the screenshot jobs for the Everything page: one 1440x900 shot per page that has no picture of its own in items.js.
//   node home/shots.mjs > /tmp/jobs.json && node tools/batch.mjs /tmp/jobs.json   (from thrill-city/, with the local server on 8765)
// Shots are saved at 1440x900 and then reduced to 960x600 by home/shrink.py.
import { GROUPS } from './items.js';
const only = process.argv.slice(2);
// what to add to a page's address so the shot shows its best moment (the intro at its second phrase, a 3D scene at a fixed time)
const N = 'intro=0&step=night&yes=coasters,techno,installations';
const EXTRA = { enter: 'at=2.6', 'e-ticket': N, 'e-upgrade': N, 'e-drink': N, 'e-plusone': N, 'lab-bubble': 't=1.6', 'lab-speaker': 't=0.9', 'lab-wheel': 't=5.2', 'lab-snake': 't=4.9' };
const jobs = GROUPS.flatMap((g) => g.items).filter((it) => !it.t && !/^https?:/.test(it.h) && (!only.length || only.includes(it.id)))
  .map((it) => ({ url: 'http://localhost:8765/thrill-city/' + it.h + (it.h.includes('?') ? '&' : '?') + ('bare=1&' + (EXTRA[it.id] ?? 'intro=0')), w: 1440, h: 900, out: `home/shots/${it.id}.jpg`, q: 86,
    wait: it.id.startsWith('lab') || /^v[1-3]$/.test(it.id) ? 6000 : /^(l-|midway|front)/.test(it.id) ? 4500 : 3200 }));
console.log(JSON.stringify(jobs));
