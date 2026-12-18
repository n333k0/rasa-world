// collects every line the tour narrator says, in both apps -> lines.json
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const all = new Set();
  for (const app of ['studio-os', 'studio']) { const s = await b.newPage();
    await s.goto(`http://localhost:8765/${app}/?tour=0`); await s.waitForTimeout(1200);
    if (app === 'studio') { await s.evaluate(async () => { const a = await import('./js/accounts.js?v=26'); a.signIn('u1'); location.hash = '#/home'; }); await s.waitForTimeout(1500); }
    const L = await s.evaluate(() => { const c = window.__tour.cfg, out = [];
      const clean = x => String(x || '').replace(/\s+/g, ' ').trim();
      for (const st of Object.values(c.steps)) { if (!st.t) continue; out.push(clean(`${st.t}. ${st.d}`)); if (st.ph) out.push(clean(`${st.t}. ${st.ph}`)); }
      for (const p of [...Object.values(c.tours), ...Object.values(c.how)]) { out.push(clean(`${p.name}. ${p.intro}`)); for (const [id, v] of Object.entries(p.say || {})) out.push(clean(`${c.steps[id].t}. ${v}`)); }
      return out; });
    L.forEach(x => all.add(x)); console.log(app, L.length); await s.close(); }
  all.add('Hi, I’m Bella. Pick a look and a speed, then press Play everything, and I’ll walk you through all of it.');
  require('fs').writeFileSync('tools/studio/lines.json', JSON.stringify([...all], null, 1)); console.log('unique', all.size); await b.close(); })();
