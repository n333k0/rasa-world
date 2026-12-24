// Packs one view of the flyer studio into a single self-contained HTML file (CSS, fonts and pictures inlined, cqw turned into px at 1080 wide)
// so it can be imported into Figma as editable layers. node tools/figma-pack.mjs "<studio query>" out.html
// e.g. node tools/figma-pack.mjs "set=presale&fmt=feed" /tmp/presale-feed.html
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [query, out] = process.argv.slice(2);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'tc-'))}`, '--window-size=1440,900', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs; for (let i = 0; i < 150; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || m.error); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable'); await send('Page.enable');
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800)); return r.result?.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://localhost:8765/thrill-city/campaign/?${query}` });
for (let i = 0; i < 80; i++) { await sleep(250); if (await ev("document.readyState==='complete' && document.documentElement.classList.contains('ready')")) break; }
await sleep(600);
const PACK = async () => {
  const W = 1080, K = W / 100;
  const px = (s) => s.replace(/(-?\d*\.?\d+)cqw/g, (m, n) => (+n * K).toFixed(2).replace(/\.?0+$/, '') + 'px');
  const cache = new Map();
  const toData = (url) => { if (!cache.has(url)) cache.set(url, fetch(url).then((r) => r.blob()).then((b) => new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }))); return cache.get(url); };
  const inlineUrls = async (css, base) => { const urls = [...new Set([...css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)].map((m) => m[2]).filter((u) => !u.startsWith('data:')))];
    for (const u of urls) { const d = await toData(new URL(u, base).href); css = css.split(u).join(d); } return css; };
  // layout: every artboard at 1080 wide, in one row, nothing else on the page
  document.querySelectorAll('.bar, .how, figcaption, .swap, .gr, .sticker').forEach((e) => e.remove());
  const st = document.createElement('style'); st.textContent = `body{margin:0;padding:120px;background:#1b1a22} .grid{display:flex;flex-wrap:nowrap;gap:120px;width:max-content} .card{width:${W}px;flex:none;margin:0} .ab{width:${W}px} .ab .lg{filter:none!important}`; document.head.append(st);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.dispatchEvent(new Event('resize')); await new Promise((r) => setTimeout(r, 300));
  document.querySelectorAll('.ab *').forEach((el) => { if (getComputedStyle(el).display === 'none') el.remove(); });
  document.querySelectorAll('.ab [contenteditable]').forEach((el) => { el.removeAttribute('contenteditable'); el.removeAttribute('spellcheck'); });
  // the RASA mark is a CSS mask in the studio: make it a real vector
  const svg = await (await fetch('../brand/logo/rasa-logo.svg')).text();
  document.querySelectorAll('.ab .rasa').forEach((el) => { const c = getComputedStyle(el); const w = el.getBoundingClientRect().width, h = el.getBoundingClientRect().height;
    el.innerHTML = svg; const s = el.querySelector('svg'); s.setAttribute('width', w); s.setAttribute('height', h); s.style.display = 'block'; s.style.color = c.backgroundColor;
    el.style.cssText += `;background:none;-webkit-mask:none;mask:none;display:inline-block;width:${w}px;height:${h}px;`; });
  // the arrow is a glyph in the studio: make it a vector so it keeps its size without the font
  document.querySelectorAll('.ab .cta i').forEach((el) => { const z = Math.round(parseFloat(getComputedStyle(el).fontSize) * .82);
    el.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" style="display:block"><path d="M5 19 19 5M8 5h11v11" stroke="currentColor" stroke-width="2.4"/></svg>`; el.style.lineHeight = '0'; });
  // pictures
  // Figma ignores CSS filters, so a picture graded in CSS (brightness, saturate) is baked into its pixels here. The logo is never touched.
  for (const im of document.querySelectorAll('.ab img')) { im.removeAttribute('loading'); const f = im.classList.contains('bg') ? getComputedStyle(im).filter : 'none';
    im.src = await toData(im.src);
    if (f && f !== 'none') { await im.decode(); const k = Math.min(1, 1600 / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const x = c.getContext('2d'); x.filter = f; x.drawImage(im, 0, 0, c.width, c.height); im.src = c.toDataURL('image/jpeg', 0.9); im.style.filter = 'none'; } }
  // styles
  let css = '';
  for (const link of document.querySelectorAll('link[rel=stylesheet]')) {
    let t = await (await fetch(link.href)).text();
    for (const m of [...t.matchAll(/@import\s+url\((['"]?)([^'")]+)\1\)[^;]*;/g)]) {
      let g = await (await fetch(m[2])).text();
      const latin = [...g.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face\s*{[^}]*})/g)].filter((x) => x[1] === 'latin').map((x) => x[2]).join('\n');
      t = t.replace(m[0], await inlineUrls(latin || g, m[2]));
    }
    css += await inlineUrls(t, link.href) + '\n';
  }
  css = px(css) + '\n' + st.textContent;
  document.querySelectorAll('.ab, .ab [style]').forEach((el) => { if (el.getAttribute('style')) el.setAttribute('style', px(el.getAttribute('style'))); });
  const names = [...document.querySelectorAll('.card')].map((c) => c.dataset.id);
  return JSON.stringify({ names, html: `<!DOCTYPE html><html lang="en" class="ready"><head><meta charset="utf-8"><title>Thrill City flyers</title><style>${css}</style></head><body><main class="grid">${document.getElementById('grid').innerHTML}</main></body></html>` });
};
const res = JSON.parse(await ev(`(${PACK.toString()})()`));
writeFileSync(out, res.html);
console.log('packed', res.names.join(' '), (res.html.length / 1e6).toFixed(1) + ' MB', '->', out);
chrome.kill(); process.exit(0);
