// Renders every loop and reel to video. node, no npm packages: headless Chrome over the DevTools protocol, then ffmpeg.
//
//   node loops/tools/render.mjs                    everything
//   node loops/tools/render.mjs neon-on drop       only these jobs (names from JOBS below)
//   options: --reload   ask for every frame with a fresh page load (page.html?t=…) instead of window.__seek(t)
//            --keep     keep the PNG frames afterwards      --verify   only check the files already in loops/out/
//            --encode   skip the capture and encode the PNG frames that are already there
//            --gif      only remake the small GIF previews from the mp4 files in loops/out/
//            --mov      also write the transparent loop as HEVC with alpha (.mov)
//            --max=<n>  only the first n frames (a quick sample, e.g. to see how big a file will be)
//            --query=<a=b&c=d>  extra page parameters, --suffix=<text> added to the file names:
//                       node loops/tools/render.mjs reel-presale --query=date=1 --suffix=-dated   (the teaser with the date)
//            --frames=<dir>  where the PNG frames go (default: $TMPDIR/thrill-loops)   --base=<url of loops/>
//
// Each page draws the exact frame for a time: page.html?t=2.4 (see js/kit.js). The page is loaded once with ?t=0 and
// then asked for each frame through window.__seek(t), which is the same code path as ?t= without the reload.
// Out, in loops/out/: <name>.mp4 (H.264, yuv420p, crf 18, faststart), <name>.gif for the loops,
// <name>.webm (VP9 with alpha) for the transparent loop, plus <name>.mov (HEVC with alpha, for Safari and Apple editors) with --mov. Posters for the gallery go to loops/assets/poster/.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, statSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, dirname, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url)), LOOPS = resolve(HERE, '..'), OUT = join(LOOPS, 'out'), POSTER = join(LOOPS, 'assets', 'poster');
const FFMPEG = existsSync('/usr/local/bin/ffmpeg') ? '/usr/local/bin/ffmpeg' : 'ffmpeg', FFPROBE = existsSync('/usr/local/bin/ffprobe') ? '/usr/local/bin/ffprobe' : 'ffprobe';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FPS = 30, INK = '0x07060d';
const SQ = [1080, 1080], TALL = [1080, 1920];
// poster: the second shown as the still in the gallery. loop: the last frame must flow into the first.
// gl: a WebGL page, captured as a screenshot with the GPU on. The others are 2D canvases: Chrome runs them on the CPU
// (--disable-gpu) and the frame is read straight from the canvas, which is several times faster than a screenshot.
export const JOBS = [
  { name: 'neon-on', page: 'neon-on.html', size: SQ, loop: true, gif: true, poster: 3.2 },
  { name: 'neon-on-9x16', page: 'neon-on.html', size: TALL, loop: true },
  { name: 'the-ride', gl: true, page: 'the-ride.html', size: SQ, loop: true, gif: true, poster: 0.62 },
  { name: 'the-ride-9x16', gl: true, page: 'the-ride.html', size: TALL, loop: true },
  { name: 'chrome-spin', gl: true, page: 'chrome-spin.html', size: SQ, loop: true, gif: true, poster: 0.5 },
  { name: 'chrome-spin-9x16', gl: true, page: 'chrome-spin.html', size: TALL, loop: true },
  { name: 'drop', gl: true, page: 'drop.html', size: SQ, loop: true, gif: true, poster: 1.05 },
  { name: 'heartbeat', page: 'heartbeat.html', size: SQ, loop: true, gif: true, poster: 0.07 },
  { name: 'chrome-spin-alpha', gl: true, page: 'chrome-spin-alpha.html', size: SQ, loop: true, gif: true, alpha: true, poster: 0.5 },
  { name: 'reel-presale', page: 'reel-presale.html', size: TALL, poster: 0.95 },
  { name: 'reel-countdown', page: 'reel-countdown.html', size: TALL, poster: 0.6 },
  { name: 'reel-lineup', page: 'reel-lineup.html', size: TALL, poster: 6.9 },
];

const args = process.argv.slice(2), flag = (k) => args.includes('--' + k), opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const only = args.filter((a) => !a.startsWith('--'));
const jobs = JOBS.filter((j) => !only.length || only.includes(j.name));
const BASE = opt('base', 'http://localhost:8765/thrill-city/loops/'), FRAMES = opt('frames', join(tmpdir(), 'thrill-loops'));
const QUERY = opt('query') ? '&' + opt('query') : '', SUFFIX = opt('suffix', '');
if (SUFFIX) for (const j of jobs) j.name += SUFFIX;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (bin, a) => { const r = spawnSync(bin, a, { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(`${bin} failed\n${(r.stderr || '').split('\n').slice(-12).join('\n')}`); return r; };
const ff = (a) => run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const mb = (p) => (statSync(p).size / 1048576).toFixed(2) + ' MB';
const pat = (dir) => join(dir, 'f_%05d.png'), png = (dir, i) => join(dir, `f_${String(i).padStart(5, '0')}.png`);
const BT709 = 'scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=lanczos,format=yuv420p', TAGS = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];

// ---------- capture ----------
async function capture(list, gl) {
  if (!list.length) return;
  const port = 9400 + Math.floor(Math.random() * 500);
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'tc-'))}`, '--window-size=1080,1080', '--hide-scrollbars', ...(gl ? ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu']), '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 150; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.length) break; } catch {} await sleep(200); }
  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map(), logs = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || m.error); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('error ' + JSON.stringify(m.params.args.map((a) => a.value || a.description)).slice(0, 300)); };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;
  const load = async (url) => { await send('Page.navigate', { url }); for (let i = 0; i < 240; i++) { await sleep(125); if (await ev("document.readyState==='complete' && (document.documentElement.classList.contains('ready') || !!window.__noready)")) return; } throw new Error('page never became ready: ' + url); };
  await send('Runtime.enable'); await send('Page.enable');
  try {
    for (const j of list) {
      const [w, h] = j.size, dir = join(FRAMES, j.name), t0 = Date.now(); logs.length = 0;
      rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
      await send('Emulation.setDefaultBackgroundColorOverride', j.alpha ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await load(`${BASE}${j.page}?t=0${QUERY}`);
      j.frames = Math.round((await ev('window.__dur')) * FPS);
      if (opt('max')) j.frames = Math.min(j.frames, +opt('max'));
      const grab = !gl && (await ev(`(() => { const c = document.getElementById('c'); return !!c && c.width === ${w} && c.height === ${h}; })()`));
      for (let i = 0; i < j.frames; i++) {
        // the time goes in as the fraction i/30, so the page gets exactly the frame asked for. A frame that does not come
        // back in 40 s (a stalled tab) is asked for again on a fresh load of the page.
        let data = null;
        for (let tries = 0; !data && tries < 4; tries++) {
          const one = (async () => {
            if (flag('reload') || tries) await load(`${BASE}${j.page}?t=${(i / FPS).toFixed(6)}${QUERY}`); else await ev(`window.__seek(${i}/${FPS})`);
            return grab ? (await ev("document.getElementById('c').toDataURL('image/png')")).split(',')[1] : (await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data;
          })();
          data = await Promise.race([one.catch(() => null), sleep(40000).then(() => null)]);
          if (!data) console.log(`  ${j.name} frame ${i}: no answer, trying again`);
        }
        if (!data) throw new Error(`${j.name}: frame ${i} could not be captured`);
        writeFileSync(png(dir, i), Buffer.from(data, 'base64'));
        if (i % 60 === 59) process.stdout.write(`  ${j.name} ${i + 1}/${j.frames}\r`);
      }
      console.log(`frames ${j.name}: ${j.frames} at ${w}x${h} in ${((Date.now() - t0) / 1000).toFixed(0)} s${logs.length ? '\n  ' + logs.join('\n  ') : ''}`);
      if (logs.length) j.errors = logs.slice();
    }
  } finally { chrome.kill(); }
}

// ---------- encode ----------
// the small preview: a 200 px GIF at 8 fps, made from the finished mp4 (so --gif can remake it without the frames)
function preview(j) {
  ff(['-i', join(OUT, j.name + '.mp4'), '-filter_complex', 'fps=8,scale=200:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=48:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', '-loop', '0', join(OUT, j.name + '.gif')]);
}
function encode(j) {
  const dir = join(FRAMES, j.name), [w, h] = j.size, src = ['-framerate', String(FPS), '-i', pat(dir)];
  mkdirSync(OUT, { recursive: true }); mkdirSync(POSTER, { recursive: true });
  const x264 = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', ...TAGS, '-movflags', '+faststart', '-an'];
  // the transparent loop is laid over the page black for its mp4, gif and poster
  const onInk = j.alpha ? ['-f', 'lavfi', '-i', `color=c=${INK}:s=${w}x${h}:r=${FPS}`] : [];
  const pre = j.alpha ? '[0:v][1:v]overlay=shortest=1:format=auto,' : '';
  if (j.alpha) {
    ff([...onInk, ...src, '-filter_complex', `${pre}${BT709}`, ...x264, join(OUT, j.name + '.mp4')]);
    ff([...src, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '38', '-row-mt', '1', '-auto-alt-ref', '0', '-metadata:s:v:0', 'alpha_mode=1', '-an', join(OUT, j.name + '.webm')]);
    // Safari, iPhones and Apple's editors cannot read a see-through WebM. --mov also writes HEVC with alpha for them
    // (macOS only, about 3 MB; left out by default to keep loops/out/ under its size limit)
    if (flag('mov')) try { ff([...src, '-c:v', 'hevc_videotoolbox', '-alpha_quality', '0.4', '-b:v', '1500k', '-tag:v', 'hvc1', '-pix_fmt', 'bgra', '-movflags', '+faststart', '-an', join(OUT, j.name + '.mov')]); } catch (e) { console.log('  no HEVC alpha .mov on this machine'); }
  } else ff([...src, '-vf', BT709, ...x264, join(OUT, j.name + '.mp4')]);
  if (j.gif) preview(j);
  const pf = Math.min(j.frames - 1, Math.round((j.poster || 0) * FPS));
  if (j.alpha) ff(['-i', png(dir, pf), '-vf', 'scale=720:-1', '-frames:v', '1', '-update', '1', join(POSTER, j.name + '.png')]);   // a see-through still
  ff([...(j.alpha ? ['-f', 'lavfi', '-i', `color=c=${INK}:s=${w}x${h}`] : []), '-i', png(dir, pf), ...(j.alpha ? ['-filter_complex', '[0:v][1:v]overlay=format=auto,scale=720:-1'] : ['-vf', 'scale=720:-1']), '-frames:v', '1', '-q:v', '4', '-update', '1', join(POSTER, j.name + '.jpg')]);
}

// ---------- verify: what ffprobe says, whether frames differ, whether a loop closes, and a contact sheet to look at ----------
function probe(file) {
  const r = JSON.parse(run(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=codec_name,pix_fmt,width,height,nb_read_frames,r_frame_rate:stream_tags=alpha_mode:format=duration,size', '-of', 'json', file]).stdout);
  const s = r.streams[0]; return { codec: s.codec_name, pix: s.pix_fmt, w: s.width, h: s.height, frames: +s.nb_read_frames, fps: s.r_frame_rate, dur: +r.format.duration, bytes: +r.format.size, alpha: s.tags?.alpha_mode };
}
const diffY = (a, b) => +(/YAVG=([\d.]+)/.exec(run(FFMPEG, ['-hide_banner', '-i', a, '-i', b, '-filter_complex', '[0:v]format=gbrp[x];[1:v]format=gbrp[y];[x][y]blend=all_mode=difference,format=gray,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-frames:v', '1', '-f', 'null', '-']).stdout) || [0, 'NaN'])[1];
const lumaY = (a) => +(/YAVG=([\d.]+)/.exec(run(FFMPEG, ['-hide_banner', '-i', a, '-filter_complex', 'format=gray,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-frames:v', '1', '-f', 'null', '-']).stdout) || [0, 'NaN'])[1];
function verify(j, sheets) {
  const mp4 = join(OUT, j.name + '.mp4'), p = probe(mp4), n = p.frames, pick = j.loop ? [n - 1, 0, Math.round(n / 3), Math.round(2 * n / 3)] : [0, Math.round(n / 3), Math.round(2 * n / 3), n - 1];
  const tmp = join(sheets, '_' + j.name); mkdirSync(tmp, { recursive: true });
  // frames come out of the finished mp4, not from the PNGs, so this checks the file people will get
  pick.forEach((f, i) => ff(['-i', mp4, '-vf', `select=eq(n\\,${f})`, '-frames:v', '1', '-update', '1', join(tmp, `${i}.png`)]));
  ff(['-i', mp4, '-vf', `select=eq(n\\,1)`, '-frames:v', '1', '-update', '1', join(tmp, 'second.png')]);
  const th = j.size[1] > j.size[0] ? 640 : 480;
  ff(['-i', join(tmp, '%d.png'), '-vf', `scale=-1:${th},tile=4x1:padding=6:color=0x444444`, '-frames:v', '1', '-q:v', '3', '-update', '1', join(sheets, j.name + '.jpg')]);
  const luma = pick.map((_, i) => lumaY(join(tmp, `${i}.png`)).toFixed(1));
  const distinct = new Set(pick.map((_, i) => createHash('md5').update(readFileSync(join(tmp, `${i}.png`))).digest('hex'))).size;
  const firstI = pick.indexOf(0), lastI = pick.indexOf(n - 1);
  const seam = diffY(join(tmp, `${lastI}.png`), join(tmp, `${firstI}.png`)), step = diffY(join(tmp, `${firstI}.png`), join(tmp, 'second.png'));
  const files = [mp4, ...(j.alpha ? [join(OUT, j.name + '.webm'), join(OUT, j.name + '.mov')].filter(existsSync) : []), ...(j.gif ? [join(OUT, j.name + '.gif')] : [])];
  console.log(`${j.name}: ${p.codec} ${p.pix} ${p.w}x${p.h} ${p.fps} fps, ${n} frames, ${p.dur.toFixed(3)} s, ${mb(mp4)}`);
  console.log(`   ${j.loop ? 'frames last|first|1/3|2/3' : 'frames first|1/3|2/3|last'} luma ${luma.join(' ')} (0 = black), ${distinct}/4 different` + (j.loop ? `, seam last>first ${seam.toFixed(2)} vs one normal step ${step.toFixed(2)}` : ''));
  for (const f of files.slice(1)) { const q = probe(f); console.log(`   ${f.split('/').pop()}: ${q.codec} ${q.pix}${q.alpha ? ' alpha_mode=' + q.alpha : ''} ${q.w}x${q.h}, ${q.frames} frames, ${q.dur.toFixed(3)} s, ${mb(f)}`); }
  if (j.alpha) {   // decode the webm with libvpx and make sure the corner really is transparent
    const a = join(tmp, 'alpha.png'); ff(['-c:v', 'libvpx-vp9', '-i', join(OUT, j.name + '.webm'), '-vf', 'select=eq(n\\,15),alphaextract', '-frames:v', '1', '-update', '1', a]);
    const c = join(tmp, 'corner.png'); ff(['-i', a, '-vf', 'crop=40:40:0:0', '-frames:v', '1', '-update', '1', c]);
    console.log(`   webm alpha: whole frame average ${lumaY(a).toFixed(1)} of 255, top-left corner ${lumaY(c).toFixed(1)} (0 = see-through)`);
    ff(['-i', a, '-vf', 'scale=-1:480', '-frames:v', '1', '-q:v', '3', '-update', '1', join(sheets, j.name + '-alpha-matte.jpg')]);
  }
  rmSync(tmp, { recursive: true, force: true });
  const ok = p.w === j.size[0] && p.h === j.size[1] && distinct > 1 && (!j.loop || seam < Math.max(6, step * 6));
  if (!ok) console.log('   CHECK THIS ONE');
  return ok;
}

const sheets = join(FRAMES, 'sheets'); mkdirSync(sheets, { recursive: true });
if (flag('encode')) for (const j of jobs) j.frames = readdirSync(join(FRAMES, j.name)).filter((f) => f.endsWith('.png')).length;
if (flag('gif')) { for (const j of jobs) if (j.gif && existsSync(join(OUT, j.name + '.mp4'))) { preview(j); console.log(`${j.name}.gif ${mb(join(OUT, j.name + '.gif'))}`); } process.exit(0); }
if (!flag('verify')) { if (!flag('encode')) { await capture(jobs.filter((j) => j.gl), true); await capture(jobs.filter((j) => !j.gl), false); } for (const j of jobs) { const t0 = Date.now(); encode(j); console.log(`encoded ${j.name} in ${((Date.now() - t0) / 1000).toFixed(0)} s`); } }
let bad = 0; for (const j of jobs) if (existsSync(join(OUT, j.name + '.mp4'))) { if (!verify(j, sheets)) bad++; } else console.log(j.name + ': not rendered yet');
if (!flag('verify') && !flag('keep')) for (const j of jobs) rmSync(join(FRAMES, j.name), { recursive: true, force: true });
console.log(`contact sheets: ${sheets}`); console.log(bad ? `${bad} file(s) need a look` : 'all files pass the automatic checks');
process.exit(bad ? 1 : 0);
