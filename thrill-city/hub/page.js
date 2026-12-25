// Thrill City 2027: the small shared script of the inner pages. Fills the pink ticker, marks the section you are in,
// and opens any [data-view] picture or film over the page. The page is complete without it.
// data-view: file to show · data-video: a film instead · data-w, data-t, data-l: small line, title, text · data-a: [["label","href"], ...] buttons
document.querySelectorAll('.p-bar').forEach((b) => { const w = b.dataset.t.split('|').map((t) => `<span>${t}</span><span>✦</span>`).join(''); b.innerHTML = `<div>${Array(10).fill(w).join('')}</div>`; });

const idx = [...document.querySelectorAll('.p-idx a[href^="#"]')];
if (idx.length) {
  const secs = idx.map((a) => document.querySelector(a.hash)); let wait = 0;
  const mark = () => { wait = 0; let k = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < Math.min(innerHeight, 1100) * .4) k = i; }); idx.forEach((a, i) => a.classList.toggle('on', i === k)); };
  addEventListener('scroll', () => { wait = wait || requestAnimationFrame(mark); }, { passive: true }); addEventListener('resize', mark); mark();
}

if (document.querySelector('[data-view]')) {
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const d = document.createElement('dialog'); d.className = 'p-view'; d.setAttribute('aria-label', 'Piece'); document.body.append(d);
  const all = () => [...document.querySelectorAll('[data-view]')]; let at = 0;
  const show = (i) => {
    const l = all(); at = (i + l.length) % l.length; const { view, video, w, t, l: line, a } = l[at].dataset;
    d.innerHTML = `<div class="p-v${line ? '' : ' solo'}"><div class="p-vm">${video ? `<video src="${esc(video)}" poster="${esc(view)}" controls playsinline autoplay></video>` : `<img src="${esc(view)}" alt="${esc(t)}">`}</div>
      <div class="p-vt">${w ? `<p class="w">${esc(w)}</p>` : ''}${t ? `<h2 class="t-poster">${esc(t)}</h2>` : ''}${line ? `<p class="l">${esc(line)}</p>` : ''}
      <div class="p-row"><button class="p-btn solid" type="button" data-do="close">Close</button><button class="p-btn" type="button" data-do="prev">Previous</button><button class="p-btn" type="button" data-do="next">Next</button></div>
      ${a ? `<div class="p-row">${JSON.parse(a).map(([n, h]) => `<a class="p-btn" href="${esc(h)}">${esc(n)}</a>`).join('')}</div>` : ''}</div></div>`;
  };
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-view]');
    if (o) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(all().indexOf(o)); d.showModal(); history.pushState({ view: 1 }, ''); return; }
    const b = e.target.closest('.p-view [data-do]'); if (!b) return;
    if (b.dataset.do === 'close') d.close(); else { show(at + (b.dataset.do === 'next' ? 1 : -1)); d.querySelector(`[data-do=${b.dataset.do}]`).focus(); }
  });
  d.addEventListener('close', () => { d.innerHTML = ''; if (history.state && history.state.view) history.back(); });
  addEventListener('popstate', () => { if (d.open) d.close(); });
}
