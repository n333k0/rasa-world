// RASA World, the final site (2026-12-09): the small live parts that are new here.
//  - Tabula rasa: each photo drifts at its own pace with the scroll.
//  - Venues: the strip pauses while it is off screen.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const slate = document.querySelector('.slate'), sp = $$('.slate .sp');
if (slate && sp.length && !reduced) {
  const tick = () => {
    const r = slate.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) {
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;   // -1 above … 1 below
      sp.forEach(f => f.style.setProperty('--py', (p * +f.dataset.depth * -600).toFixed(1) + 'px'));
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
// owner (2026-12-10): the photos lean towards the mouse in 3D and follow it a little; all of them drift slightly with it
if (slate && sp.length && !reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const m = { x: -1e4, y: -1e4 }, st = sp.map(() => ({ mx: 0, my: 0, rx: 0, ry: 0, s: 1 }));
  addEventListener('pointermove', e => { m.x = e.clientX; m.y = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { m.x = m.y = -1e4; });
  let last = performance.now();
  const step = now => {
    requestAnimationFrame(step);
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const r = slate.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const e = 1 - Math.exp(-dt * 7), gx = m.x < -1e3 ? 0 : m.x / innerWidth - .5, gy = m.y < -1e3 ? 0 : m.y / innerHeight - .5;
    sp.forEach((f, i) => {
      const s = st[i], b = f.getBoundingClientRect(), cx = b.left + b.width / 2 - s.mx, cy = b.top + b.height / 2 - s.my;
      const nx = (m.x - cx) / (b.width / 2 + 60), ny = (m.y - cy) / (b.height / 2 + 60), hot = Math.abs(nx) < 1 && Math.abs(ny) < 1, d = +f.dataset.depth || .15;
      const t = hot ? { mx: (m.x - cx) * .14, my: (m.y - cy) * .14, rx: -ny * 14, ry: nx * 16, s: 1.06 } : { mx: gx * d * 90, my: gy * d * 70, rx: 0, ry: 0, s: 1 };
      for (const k in t) s[k] += (t[k] - s[k]) * e;
      f.style.setProperty('--mx', s.mx.toFixed(2) + 'px'); f.style.setProperty('--my', s.my.toFixed(2) + 'px');
      f.style.setProperty('--rx', s.rx.toFixed(2) + 'deg'); f.style.setProperty('--ry', s.ry.toFixed(2) + 'deg'); f.style.setProperty('--ms', s.s.toFixed(4));
      f.classList.toggle('hot', hot);
    });
  };
  requestAnimationFrame(step);
}
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  $$('.slate, .venues, .fp-points').forEach(el => io.observe(el));
} else $$('.slate, .venues, .fp-points').forEach(el => el.classList.add('in'));

// Venues (Tristan, 2026-12-09: "the scroll left and right is broken and the slideshow is very slow"): two real scrollers
// instead of a CSS loop. They drift on their own (the second line the other way) and give way to the visitor: drag with
// the mouse, swipe, scroll sideways, use the arrow keys or the arrows; the drift resumes a moment after.
const rows = $$('.vn-row');
if (rows.length) {
  const SPEED = innerWidth < 720 ? 70 : 130;                         // px per second (Chloe, 12-11: faster)
  const now = () => performance.now();
  const R = rows.map((el, i) => ({ el, dir: i % 2 ? -1 : 1, pos: 0, half: 0, hold: 0, tween: null, set: -1, hover: false }));
  const measure = r => { r.half = r.el.querySelector('.vn-track').scrollWidth / 2; };
  const go = (d, list = R) => list.forEach(r => {
    const card = r.el.querySelector('.vn'), step = card ? (card.getBoundingClientRect().width + 16) * (innerWidth < 720 ? 1 : 2) : 400;
    r.tween = { from: r.pos, to: r.pos + d * step, t0: now() }; r.hold = now() + 3500;
  });
  R.forEach(r => {
    measure(r);
    if (r.dir < 0) r.pos = r.half * .5;
    const el = r.el, wait = ms => { r.hold = now() + ms; r.tween = null; };
    el.addEventListener('scroll', () => { if (Math.abs(el.scrollLeft - r.set) > 1) { r.pos = el.scrollLeft; wait(2500); } }, { passive: true });
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') r.hover = true; });
    el.addEventListener('pointerleave', () => { r.hover = false; });
    el.addEventListener('touchstart', () => wait(3000), { passive: true });
    let drag = null;
    el.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button) return;
      drag = { x: e.clientX, p: r.pos }; el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 3) el.classList.add('drag');
      r.pos = drag.p - dx; wait(2500);
    });
    const up = () => { if (drag) { el.classList.remove('drag'); drag = null; } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1, [r]); } });
  });
  $$('[data-vn]').forEach(b => b.addEventListener('click', () => go(+b.dataset.vn)));
  addEventListener('resize', () => R.forEach(measure));
  const venues = document.querySelector('.venues');
  let last = now();
  const run = t => {
    const dt = Math.min(64, t - last) / 1000; last = t;
    const live = venues && venues.classList.contains('in');
    R.forEach(r => {
      if (!r.half) measure(r);
      if (r.tween) {
        const k = Math.min(1, (t - r.tween.t0) / 650), e = 1 - Math.pow(1 - k, 3);
        r.pos = r.tween.from + (r.tween.to - r.tween.from) * e; if (k >= 1) r.tween = null;
      } else if (live && !reduced && !r.hover && t > r.hold) r.pos += r.dir * SPEED * dt;
      if (r.half > 0) {
        const wrap = d => { r.pos += d; if (r.tween) { r.tween.from += d; r.tween.to += d; } };
        while (r.pos >= r.half) wrap(-r.half);
        while (r.pos < 0) wrap(r.half);
      }
      r.el.scrollLeft = r.pos; r.set = r.el.scrollLeft;
    });
    requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}
