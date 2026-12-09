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
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { threshold: .15 });
  $$('.slate, .venues, .fp-points').forEach(el => io.observe(el));
} else $$('.slate, .venues, .fp-points').forEach(el => el.classList.add('in'));

// Venues (Tristan, 2026-12-09: "the scroll left and right is broken and the slideshow is very slow"): two real scrollers
// instead of a CSS loop. They drift on their own (the second line the other way) and give way to the visitor: drag with
// the mouse, swipe, scroll sideways, use the arrow keys or the arrows; the drift resumes a moment after.
const rows = $$('.vn-row');
if (rows.length) {
  const SPEED = innerWidth < 720 ? 40 : 72;                          // px per second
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
