// Shared by the invitation (index.html) and the internal maker (make.html).

export const TYPES = {
  presale: { label: 'Presale', rsvp: false },
  guest: { label: 'Guest', rsvp: true },
  artist: { label: 'Artist', rsvp: true },
  press: { label: 'Press', rsvp: true },
  vip: { label: 'VIP', rsvp: true },
};

export const cleanType = (v) => { const t = String(v || '').toLowerCase(); return t !== 'presale' && TYPES[t] ? t : 'presale'; };

// A name from a link is text only: no markup, no symbols, one line, 28 characters at most.
export function cleanName(v) {
  if (typeof v !== 'string') return '';
  const s = v.normalize('NFC').replace(/<[^>]*>/g, ' ').replace(/[^\p{L}\p{M}\p{N} .'’&-]/gu, ' ').replace(/\s+/g, ' ').trim();
  const chars = Array.from(s);
  if (chars.length <= 28) return s;
  const cut = chars.slice(0, 28).join(''), sp = cut.lastIndexOf(' ');   // too long: stop at the last whole word, never mid-word
  return (chars[28] !== ' ' && sp > 0 ? cut.slice(0, sp) : cut).trim();
}

// The link to an invitation. Works wherever the folder is served from.
export const cleanFoil = (v) => { const f = String(v || '').toLowerCase(); return f === 'night' || f === 'pearl' ? f : 'foil'; };
export function inviteLink({ to = '', from = '', type = 'presale', foil = 'foil', nodate = false } = {}, base = new URL('./', location.href)) {
  const u = new URL(base.href); u.search = ''; u.hash = '';
  const t = cleanName(to), f = cleanName(from), k = cleanType(type), fin = cleanFoil(foil);
  if (t) u.searchParams.set('to', t);
  if (f) u.searchParams.set('from', f);
  if (k !== 'presale') u.searchParams.set('type', k);
  if (fin !== 'foil') u.searchParams.set('foil', fin);
  if (nodate) u.searchParams.set('nodate', '1');
  return u.href;
}

// A barcode that looks real and means nothing: bar widths from a hash of the name.
export function barcodeRects(seedText = '') {
  let s = 20270501; for (const ch of seedText) s = (Math.imul(s, 31) + ch.codePointAt(0)) >>> 0;
  const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const out = [[0, 1], [2, 1]]; let x = 4, bar = true;
  while (x < 95) { const w = 1 + Math.floor(r() * r() * 4); if (bar) out.push([x, Math.min(w, 95 - x)]); x += w; bar = !bar; }
  out.push([97, 1], [99, 1]);
  return out;
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0';
  document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; } ta.remove(); return ok;
}
