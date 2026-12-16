// Tooltips: any element with data-tip (or a title, which is moved to data-tip so the browser's own
// tooltip doesn't double up) shows a small label on hover or keyboard focus. Mouse and keyboard only.
let tip, at, timer;
const box = () => tip || (tip = Object.assign(document.createElement('div'), { id: 'tip', role: 'tooltip' }), document.body.appendChild(tip), tip);
const target = n => { const el = n?.closest?.('[data-tip],[title],button[aria-label],a[aria-label]'); if (!el || el.closest('#tip')) return null;
  if (!el.dataset.tip && !el.hasAttribute('title') && el.getAttribute('aria-label') && !el.textContent.trim()) el.dataset.tip = el.getAttribute('aria-label'); if (el.hasAttribute('title')) { const t = el.getAttribute('title'); el.removeAttribute('title'); if (t && !el.dataset.tip) el.dataset.tip = t; if (!el.getAttribute('aria-label') && !el.textContent.trim()) el.setAttribute('aria-label', t); } return el.dataset.tip ? el : null; };
function show(el) {
  at = el; const b = box(); b.textContent = el.dataset.tip; b.className = 'on';
  const r = el.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, below = r.top < h + 16;
  b.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  b.style.top = (below ? r.bottom + 8 : r.top - h - 8) + 'px'; b.classList.toggle('below', below);
}
export function hide() { clearTimeout(timer); at = null; tip && (tip.className = ''); }
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = target(e.target); if (el === at) return; hide(); if (el) timer = setTimeout(() => el.isConnected && show(el), 380); });
document.addEventListener('focusin', e => { const el = target(e.target); hide(); if (el && e.target.matches(':focus-visible')) show(el); });
['pointerdown', 'scroll', 'keydown', 'focusout'].forEach(t => addEventListener(t, hide, { capture: true, passive: true }));
