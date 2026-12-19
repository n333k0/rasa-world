// Screenshot the Thrill City page at given ride progress values with headless Chrome (CDP, no deps).
// node tools/shot.mjs "<url with ?shot=ui or ?shot=1>" W H outPrefix p1,p2,...  [extraQuery]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [url, W, H, out, ps] = process.argv.slice(2);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'tc-'))}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs; for (let i = 0; i < 150; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || m.error); pend.delete(m.id); } if (m.method === 'Runtime.consoleAPICalled' || m.method === 'Runtime.exceptionThrown') logs.push(JSON.stringify(m.params).slice(0, 400)); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable');
const PNG = url.includes('shot=logo');
if (PNG) await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: +(process.env.DPR || 1), mobile: +W < 600 });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;
for (const p of ps.split(',')) {
  const u = url + (url.includes('?') ? '&' : '?') + 'p=' + p;
  await send('Page.navigate', { url: u });
  for (let i = 0; i < 120; i++) { await sleep(500); if (await ev("document.documentElement.classList.contains('ready')")) break; }
  await sleep(3500);
  const shot = await send('Page.captureScreenshot', PNG ? { format: 'png' } : { format: 'jpeg', quality: 90 });
  writeFileSync(`${out}-${p}.${PNG ? 'png' : 'jpg'}`, Buffer.from(shot.data, 'base64'));
  console.log('shot', p);
}
if (logs.length) console.log(logs.join('\n'));
chrome.kill(); process.exit(0);
