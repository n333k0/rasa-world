// Keeps a live scene fluid. It watches the time between frames and changes how many pixels are drawn, never what the scene looks like.
// Every lab scene uses it: const p = pace({ min, apply(k, lite) }); then p.tick(ms since the last frame) on every frame.
//   too slow    fewer pixels, by as much as the frame is late, so one or two steps are enough
//   at the floor and still late: the lighter tier (smaller mirrors, fewer samples), if the scene has one
//   smooth for a while: a small step back up. A step that turns out too much is not tried again for a while
//   still under about 35 a second: one last step down
//   and if fewer pixels changed nothing, the scene is held back by something else: it goes back to full sharpness, and stays if that is no slower
// What it settles on is remembered for the next visit, so the page does not open with a stutter.
const N = 24, GOOD = 17.5, LATE = 18.3, AIM = 15.6;      // frames looked at together; milliseconds per frame

// never below about three quarters of a pixel per point, or edges look jagged
const floor = () => Math.max(0.5, Math.min(0.75, 0.75 / Math.min(globalThis.devicePixelRatio || 1, 1.5)));
const shelf = () => { try { return localStorage; } catch { return null; } };      // a private window may refuse it

export function pace({ id = location.pathname, min = floor(), canLite = false, apply, store = shelf(), now = () => performance.now() }) {
  const KEY = 'tc-pace:' + id; let was = null; try { was = JSON.parse(store.getItem(KEY)); } catch {}
  const low = min * 0.8, p = { k: 1, lite: false }; let n = -10, sum = 0, calm = 0, top = 1, topAt = -1e9, wait = 45000, rose = false, first = 0, quiet = -1e9, back = 0;      // first: how late it was before anything was changed
  if (was && was.k >= low && was.k <= 1) { p.k = was.k; p.lite = canLite && !!was.lite; }
  const set = (k, lite) => { p.k = Math.round(Math.min(1, Math.max(low, k)) * 100) / 100; p.lite = lite; n = -6; sum = 0; calm = 0; try { store.setItem(KEY, JSON.stringify({ k: p.k, lite: p.lite })); } catch {} apply(p.k, p.lite); };
  p.reset = () => { n = -10; sum = 0; calm = 0; };       // after a change of size or look: judge again from here
  p.tick = (ms) => {
    if (!(ms > 0) || ms > 400) return p.reset();         // back from another tab
    if (++n <= 0) return; sum += ms; if (n < N) return;
    const avg = sum / n; n = 0; sum = 0;
    if (back) { const b = back; back = 0; quiet = now() + 3e5; if (avg > b * 1.08) set(low, canLite); return; }
    if (now() < quiet) return;
    if (avg > LATE) {
      if (p.k > 0.95 && !p.lite) first = avg;
      if (rose) { top = p.k * 0.95; topAt = now(); wait = Math.min(wait * 2, 18e4); } rose = false; calm = 0;
      if (p.k > min) set(Math.max(min, p.k * Math.max(0.7, Math.min(0.93, Math.sqrt(AIM / avg)))), p.lite); else if (canLite && !p.lite) set(p.k, true);
      else if (p.k > low && avg > 28) set(low, p.lite);
      else if (first && avg > first * 0.92) { back = avg; first = 0; set(1, false); }
    } else if (avg < GOOD && ++calm >= 12) {             // about five seconds without a late frame
      if (now() - topAt > wait) top = 1; if (p.lite && p.k > 0.9) { set(p.k * 0.9, false); rose = true; return; } const k = Math.min(p.k * 1.08, top);
      if (k > p.k + 0.005) { set(k, p.lite); rose = true; } else calm = 0;
    } else if (avg >= GOOD) calm = 0;
    if (calm > 3) rose = false;
  };
  return p;
}
