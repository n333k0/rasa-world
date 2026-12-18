// records Studio 1's showcase chats with the real crew (HQ and a brand client), then writes studio/js/showcase.js
const { chromium } = require('playwright'); const fs = require('fs');
const OUT = '/home/user/rasa-world/studio/js/showcase.js';
fs.writeFileSync(OUT, 'export const SHOW = { chats: {}, chatCur: {}, add: {}, pre: {}, keys: {} };\n');
const RUNS = [['u1', [
  ['How did Thrill City do?'],
  ['Who should we invite to Pier Play?'],
  ['Plan a rooftop dinner for 120 founders in Miami in March', 'Call it Founders on the Roof', 'create it'],
  ['How are the ads doing?'],
  ['How is the Rivian launch tracking?', "What's waiting for approval?"],
]], ['u5', [
  ['Which assets are ready?'],
  ['How is my launch going?'],
]]];
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/studio/?tour=0'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('rasa-tour-voice', '0'); }); await p.reload(); await p.waitForTimeout(1500);
  const before = await p.evaluate(async () => { const st = await import('./js/store.js?v=25'); window.__S = st.S; st.S.seq = 9100; /* showcase ids stay below the 9200 floor in store.js */ st.S.chats = {}; return JSON.parse(JSON.stringify(st.S)); });
  for (const [who, convs] of RUNS) {
    await p.evaluate(async w => { const a = await import('./js/accounts.js?v=25'); a.signIn(w); window.__S.onboarded = { ...(window.__S.onboarded || {}), [w]: true }; location.hash = '#/home'; }, who); await p.waitForTimeout(2000);
    await p.evaluate(() => { const t = document.querySelector('#tour'); if (t) t.innerHTML = ''; document.querySelector('#gtour [data-t=x]')?.click(); });
    for (const c of convs) {
      if (!(await p.evaluate(() => document.querySelector('#dock')?.classList.contains('on')))) await p.click('.top .askbtn');
      await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('#dock [data-act=dk-new]')?.click()); await p.waitForTimeout(300);
      for (const q of c) { await p.fill('#cmdIn', q); await p.click('#cmdForm .rb.send[type=submit]');
        for (let k = 0; k < 80; k++) { await p.waitForTimeout(250); if (!(await p.evaluate(() => document.querySelector('#dock')?.classList.contains('busy')))) break; } await p.waitForTimeout(900); }
      console.log(who, c[0], '->', (await p.evaluate(() => document.querySelector('#thread')?.innerText.replace(/\s+/g, ' ').slice(-200))));
    }
    if (await p.evaluate(() => document.querySelector('#dock')?.classList.contains('on'))) await p.evaluate(() => document.querySelector('#dock [data-act=dk-close]')?.click());
  }
  const out = await p.evaluate(B => { const S = JSON.parse(JSON.stringify(window.__S)), add = {}, pre = {}, keys = {};
    for (const [k, v] of Object.entries(S)) { if (['chats', 'chatCur', 'session', 'onboarded', 'seq', 'ui', 'mig', 'libV'].includes(k)) continue; const o = B[k];
      if (Array.isArray(v) && v.length && v[0] && typeof v[0] === 'object' && 'id' in v[0]) { const ids = new Set((o || []).map(x => x.id)); const n = v.filter(x => !ids.has(x.id)); if (n.length) add[k] = n; }
      else if (Array.isArray(v)) { const n = v.length - (o || []).length; if (n > 0) pre[k] = v.slice(0, n); }
      else if (v && typeof v === 'object') { const ch = {}; for (const [kk, vv] of Object.entries(v)) if (!o || JSON.stringify(o[kk]) !== JSON.stringify(vv)) ch[kk] = vv; if (Object.keys(ch).length) keys[k] = ch; } }
    return { chats: S.chats, chatCur: S.chatCur, add, pre, keys }; }, before);
  console.log('chats', Object.entries(out.chats).map(([k, v]) => k + ':' + v.length), 'add', Object.entries(out.add).map(([k, v]) => k + ':' + v.length), 'pre', Object.keys(out.pre), 'keys', Object.entries(out.keys).map(([k, v]) => k + ':' + Object.keys(v)));
  fs.writeFileSync(OUT, `// Showcase chats: real conversations with the crew, recorded from this build (tools/studio/show-s1.js),
// with what they changed (the event they created, its approvals and log), so every chat matches the data.
export const SHOW = ${JSON.stringify(out)};\n`);
  console.log(errs.join('\n') || 'no errors'); await b.close(); })();
