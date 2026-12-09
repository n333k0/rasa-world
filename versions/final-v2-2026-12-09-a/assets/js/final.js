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
