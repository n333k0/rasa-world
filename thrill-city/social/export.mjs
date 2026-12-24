// Writes export.json for tools/batch.mjs:  node social/export.mjs && node tools/batch.mjs social/export.json   (run from thrill-city/)
import { writeFileSync } from 'node:fs';
import { PIECES } from './pieces.js';
const base = 'http://localhost:8765/thrill-city/social/';
const out = 'social/out/';   // relative to thrill-city/, where batch.mjs is run from
const size = { feed: [1080, 1350, 1], story: [1080, 1920, 1], board: [1080, 1350, 2] };
const only = process.argv[2];
const jobs = [];
for (const p of PIECES) {
  if (only && !p.id.startsWith(only)) continue;
  const [w, h, dpr] = size[p.fmt];
  const job = (q, suffix) => jobs.push({ url: `${base}?only=${p.id}${q}`, w, h, dpr, out: `${out}${p.id}${suffix}.jpg`, q: 88, wait: p.fmt === 'board' ? 1500 : 700 });
  job('', '');
  if (p.id === 'c1-what-07') job('&date=0', '-nodate');
  if (p.set === 'en') job('&guide=1', '-guide');
}
writeFileSync(new URL('./export.json', import.meta.url), JSON.stringify(jobs, null, 1));
console.log(jobs.length, 'jobs');
