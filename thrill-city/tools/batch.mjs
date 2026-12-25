// Batch screenshots with one headless Chrome. node tools/batch.mjs jobs.json
// jobs.json: [{ "url": "...", "w": 1080, "h": 1350, "out": "path.jpg|png", "wait": 600, "dpr": 1, "full": false, "js": "optional script to run before the shot", "eval": "optional expression whose value is printed after the shot" }]
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const jobs = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync) || 'google-chrome';
const PORT = 9400 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', ...(process.platform === 'linux' ? ['--no-sandbox'] : []), `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'tc-'))}`, '--window-size=1440,900', '--hide-scrollbars', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs; for (let i = 0; i < 150; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || m.error); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 500));
  if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) logs.push(m.params.type + ' ' + JSON.stringify(m.params.args.map((a) => a.value || a.description)).slice(0, 300)); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable'); await send('Page.enable');
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;
for (const j of jobs) {
  const png = j.out.endsWith('.png');
  await send('Emulation.setDefaultBackgroundColorOverride', png && j.alpha ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
  await send('Emulation.setDeviceMetricsOverride', { width: j.w, height: j.h, deviceScaleFactor: j.dpr || 1, mobile: j.w < 600 });
  logs.length = 0;
  await send('Page.navigate', { url: j.url });
  for (let i = 0; i < 80; i++) { await sleep(250); if (await ev("document.readyState==='complete' && (document.documentElement.classList.contains('ready') || !!window.__noready)")) break; }
  if (j.js) await ev(j.js);
  await sleep(j.wait ?? 500);
  let clip;
  if (j.full) { const h = await ev('Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)'); await send('Emulation.setDeviceMetricsOverride', { width: j.w, height: Math.min(h, 16000), deviceScaleFactor: j.dpr || 1, mobile: j.w < 600 }); await sleep(700); }
  const shot = await send('Page.captureScreenshot', png ? { format: 'png' } : { format: 'jpeg', quality: j.q || 90 });
  writeFileSync(j.out, Buffer.from(shot.data, 'base64'));
  const info = j.audit ? await ev(`JSON.stringify({sw:document.documentElement.scrollWidth,iw:innerWidth,h:document.documentElement.scrollHeight})`) : '';
  const extra = j.eval ? ' ' + await ev(j.eval) : '';
  console.log('ok', j.out.split('/').slice(-1)[0], info + extra, logs.length ? '\n  ' + logs.join('\n  ') : '');
}
chrome.kill(); process.exit(0);
