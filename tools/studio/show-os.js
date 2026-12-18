// records the showcase chats with the real Studio OS Conductor, then writes studio-os/js/showcase.js
const { chromium } = require('playwright'); const fs = require('fs');
const CONVS = [
  ['What time is the curfew at the pier?', 'What happens to R2 Launch Night if the pier sound limit moves to 10 pm?', 'run it'],
  ['Make a teaser video for the launch', 'run it', 'deliver the draft'],
  ['How are the ads doing?', 'Raise the best ad by $3K', 'run it'],
  ['Any news I should know?', 'Make a rain plan for Nights of Wonder on Dec 19–21', 'run it'],
  ['Catch me up on the Rivian launch', 'okay'],
];
// start from an empty showcase, so the recording doesn't include the previous one
fs.writeFileSync('/home/user/rasa-world/studio-os/js/showcase.js', 'export const SHOW = { chats: [], needs: [], briefs: [], deliveries: [], posts: [], receipts: [] };\n');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/studio-os/?tour=0'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('rasa-tour-voice', '0'); }); await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => { document.querySelector('#gtour [data-t=x]')?.click(); });
  const core = await p.evaluate(async () => { const c = await import('./js/core.js?v=15'); window.__S = c.S; return true; });
  const before = await p.evaluate(() => { const S = window.__S; S.n = Math.max(S.n, 90000); S.chats.neeko = []; return JSON.parse(JSON.stringify({ needs: S.needs.map(x => x.id), briefs: S.briefs.map(x => x.id), deliveries: S.deliveries.map(x => x.id), posts: S.posts.map(x => x.id), receipts: S.receipts.length })); });
  for (const c of CONVS) {
    await p.evaluate(() => document.querySelector('#views [data-view=chat]')?.click()); await p.waitForTimeout(300);
    await p.evaluate(async () => { const c = await import('./js/core.js?v=15'); c.newChat(); }); await p.waitForTimeout(200);
    for (const q of c) { await p.fill('#cin', q); await p.click('#cform .send'); await p.waitForTimeout(1800); }
  }
  const out = await p.evaluate(b => { const S = window.__S, nw = k => S[k].filter(x => !b[k].includes(x.id));
    return { chats: S.chats.neeko.filter(c => c.msgs.length), needs: nw('needs'), briefs: nw('briefs'), deliveries: nw('deliveries'), posts: nw('posts'), receipts: S.receipts.slice(0, S.receipts.length - b.receipts) }; }, before);
  out.chats.forEach(c => c.msgs.forEach(m => console.log(c.id, m.who, m.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160))));
  console.log('needs', out.needs.map(x => x.title), 'briefs', out.briefs.length, 'deliveries', out.deliveries.map(x => x.title + ' ' + x.state), 'receipts', out.receipts.length);
  fs.writeFileSync('/home/user/rasa-world/studio-os/js/showcase.js', `// Showcase chats: real conversations with the Conductor, recorded from this build (tools/studio/show-os.js), with what they changed (the needs, briefs and deliveries they made), so every chat matches the data.
export const SHOW = ${JSON.stringify(out)};\n`);
  console.log(errs.join('\n') || 'no errors'); await b.close(); })();
