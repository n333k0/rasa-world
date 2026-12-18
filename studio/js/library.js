// Assets: every piece RASA's team made for an event, approved or in review, in every size it comes in.
// The same layer as Studio OS's Assets window (shared cuts and sample pieces in adapt.js): post it, download it,
// ask for another cut, or ask RASA for a new piece. Approving still happens in Creative review.
import { S, save } from './store.js?v=27';
import { reg } from './routes.js?v=27';
import { kind, scoped, trail, me } from './accounts.js?v=27';
import { act, form, refresh } from './bus.js?v=27';
import { card } from './parts.js?v=27';
import { pickedEv, evPick, demoTag } from './docs.js?v=27';
import { esc, ic, head, chip, toast, day, num } from './ui.js?v=27';
import { piecesFor, postsFor, cutsOf, cutTiles, typeOf, TYPE_NAMES, moreCuts, viewHero, css as cutCss } from './adapt.js?v=27';

const ST = { waiting: 'review', changes: 'changes', approved: 'approved' }, BACK = { review: 'waiting', changes: 'changes', approved: 'approved' };
const CHN = { ig: 'Instagram', tt: 'TikTok', li: 'LinkedIn', x: 'X', yt: 'YouTube' };
// every event gets its pieces and a week of posts, once (older saved demos too)
function seed() {
  if ((S.libV || 0) >= 1) return; S.posts = S.posts || [];
  S.events.forEach((e, i) => {
    let mine = S.assets.filter(a => a.ev === e.id);
    if (mine.length < 3 || !mine.some(a => a.state === 'approved')) piecesFor(e, i).forEach((p, k) => S.assets.push({ id: `g${e.id}-${k}`, ev: e.id, name: p.title, kind: p.kind, img: p.img, v: p.v, state: BACK[p.state], due: p.due, by: p.by, comments: [] }));
    mine = S.assets.filter(a => a.ev === e.id);
    if (!S.posts.some(p => p.ev === e.id)) postsFor(e, i).forEach((p, k) => { const ok = mine.filter(a => a.state === 'approved'); S.posts.push({ id: `p${e.id}-${k}`, ev: e.id, ...p, asset: (mine[p.piece]?.state === 'approved' ? mine[p.piece] : ok[k % Math.max(1, ok.length)] || mine[0])?.id }); });
  });
  S.libV = 1; save();
}
const kindOf = a => a.kind || (/film|reel|video|sequence|teaser/i.test(a.name) ? 'Video' : /page|site|rsvp/i.test(a.name) ? 'Site page' : /deck/i.test(a.name) ? 'Deck' : 'Key art');
const stateChip = a => ({ waiting: chip('In review', 'warn'), changes: chip('Changes asked', 'warn'), approved: chip('Ready to use', 'good') })[a.state] || '';
const by = a => a.by || 'RASA creative team';

const library = {
  bg: 'img/bg-audience.webp', crumb: p => S.assets.find(a => a.id === p[1])?.name || 'Assets',
  render(p) {
    seed();
    const all = scoped(), list = all.filter(e => !e.org || kind() === 'organizer');
    const e = p[0] === 'all' ? null : pickedEv(list, p[0]);
    const a = p[1] && S.assets.find(x => x.id === p[1]);
    if (a) return detail(a);
    const ids = new Set((e ? [e] : list).map(x => x.id)), mine = S.assets.filter(x => ids.has(x.ev));
    S.ui = S.ui || {}; const tab = S.ui.aTab || 'ready', type = S.ui.aType || 'all';
    cutCss(); const byTab = mine.filter(x => tab === 'all' || (tab === 'ready' ? x.state === 'approved' : x.state !== 'approved')), types = [...new Set(mine.map(x => typeOf(kindOf(x))))];
    const shown = byTab.filter(x => type === 'all' || typeOf(kindOf(x)) === type), n = k => mine.filter(x => k === 'all' || (k === 'ready' ? x.state === 'approved' : x.state !== 'approved')).length;
    const posts = (S.posts || []).filter(x => ids.has(x.ev)).sort((x, y) => x.at.localeCompare(y.at));
    return `${head('Assets', 'Every piece,', 'in every size.', 'What RASA’s team made for your events: approved pieces ready to post, and every cut they come in. Approve new ones in Creative review.', `<a class="btn" href="#/review">${ic('eye')}Creative review</a><a class="btn pri" href="#/promote${e ? '/' + e.id : ''}">${ic('plus')}Ask for a new piece</a>`)}
    <div class="row wrap rv" style="--i:1;gap:10px">${evPick(list, e, 'assets')}<a class="btn sm${e ? '' : ' on'}" href="#/assets/all">All events</a><span class="fl"></span>
      <div class="tabs">${[['ready', `Ready to use · ${n('ready')}`], ['review', `In review · ${n('review')}`], ['all', `All · ${n('all')}`]].map(([k, l]) => `<button type="button" class="${tab === k ? 'on' : ''}" data-act="lib-tab" data-k="${k}">${l}</button>`).join('')}</div></div>
    ${types.length > 1 ? `<div class="row wrap rv" style="--i:2;gap:6px;margin-top:10px">${[['all', 'Every type'], ...types.map(t => [t, TYPE_NAMES[t]])].map(([k, l]) => `<button type="button" class="chip${type === k ? ' good' : ''}" data-act="lib-type" data-k="${k}">${esc(l)}</button>`).join('')}</div>` : ''}
    <div class="grid g3 libg" style="margin-top:14px">${shown.map((x, i) => `<a class="card pad0 rv libc" style="--i:${i + 2}" href="#/assets/${x.ev}/${x.id}"><div class="libi"><img src="${x.img}" alt="" loading="lazy">${stateChip(x)}${typeOf(kindOf(x)) === 'video' ? '<em class="cplay big"></em>' : ''}</div>
      <div style="padding:12px 14px 14px"><b>${esc(x.name)}</b><small>${esc(kindOf(x))} · v${x.v}${e ? '' : ' · ' + esc(S.events.find(v => v.id === x.ev)?.name.split(':')[0] || '')}</small><small>${ic('grid')}${cutsOf({ kind: kindOf(x), extra: x.extra }).length} cuts${(S.posts || []).filter(q => q.asset === x.id).length ? (n => ` · in ${n} post${n === 1 ? '' : 's'}`)((S.posts || []).filter(q => q.asset === x.id).length) : ''}</small></div></a>`).join('') || card('Assets', `<p class="muted" style="margin:0">${tab === 'ready' ? 'Nothing approved yet. Approve a piece in Creative review, or ask RASA for one.' : 'Nothing here.'}</p>`)}</div>
    <div style="margin-top:14px">${card(`This week on your channels ${demoTag()}`, posts.length ? posts.map(q => { const x = S.assets.find(y => y.id === q.asset); return `<div class="li"><img class="th" src="${x?.img || ''}" alt="" loading="lazy"><div class="tx"><b style="white-space:normal">${esc(q.caption)}</b><small>${q.ch.map(c => CHN[c] || c).join(', ')} · ${esc(day(q.at.slice(0, 10)))}${x ? ' · ' + esc(x.name) : ''}</small></div>${q.state === 'posted' ? chip(q.reach ? num(q.reach) + ' reach' : 'Posted', 'good') : chip('Scheduled')}</div>`; }).join('') : '<p class="muted" style="margin:0">No posts this week.</p>', '', 3)}</div>`;
  },
};
function detail(a) {
  const e = S.events.find(x => x.id === a.ev), k = kindOf(a), have = cutsOf({ kind: k, extra: a.extra }).map(x => x[1]), pend = a.pend || [], more = moreCuts({ kind: k, extra: a.extra, pend });
  const posts = (S.posts || []).filter(q => q.asset === a.id), slug = a.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), vid = typeOf(k) === 'video';
  // the viewer: every size, in the frame of the place it runs, with what you can do next
  const view = { title: a.name, sub: `${k} · v${a.v} · ${e?.name || ''}`, handle: e?.brand && e.brand !== 'rasa' ? e.brand : 'rasa.world', caption: posts[0]?.caption,
    actions: a.state === 'approved' ? `<button class="btn sm pri" type="button" data-act="lib-usepost" data-id="${a.id}">${ic('camera')}Use in a post</button>${more.length ? `<button class="btn sm" type="button" data-act="lib-askcut" data-id="${a.id}">${ic('plus')}Ask for another size</button>` : ''}` : `<a class="btn sm pri" href="#/review">${ic('eye')}Review it</a>` };
  return `${head(e?.name || 'Asset', a.name.replace(/\s+\S+$/, ''), a.name.split(' ').slice(-1)[0], `${k} · version ${a.v} · made by ${by(a)}.`, `<a class="btn" href="#/assets/${a.ev}">${ic('right')}All assets</a><a class="btn" href="${a.img}" download="${slug}-v${a.v}">${ic('down')}Download</a>`)}
  <div class="grid g3">${card('The piece', viewHero(a.img, { kind: k }, view), 'span2', 1, stateChip(a))}
    ${card('Details', [['Event', e?.name || ''], ['Version', `v${a.v}${a.state === 'approved' ? ', approved' : ''}`], ['Format', vid ? 'MP4, H.264' : typeOf(k) === 'deck' ? 'PDF and Keynote' : typeOf(k) === 'site' ? 'Live page' : 'PNG and WebP, 4K master'], ['Rights', `Paid and organic, until ${e ? day(e.date) : 'the event'}`], ['Due', a.due]].map(([l, v]) => `<div class="li"><div class="tx"><small>${esc(l)}</small><b style="white-space:normal">${esc(v)}</b></div></div>`).join(''), '', 2)}</div>
  <div style="margin-top:14px">${card('Cuts · every size it comes in', `${cutTiles(a.img, { kind: k, extra: a.extra }, { h: 120, pending: pend, view })}
    ${pend.length ? `<div class="row wrap" style="margin-top:8px"><small class="muted fl">${pend.join(', ')} being made by ${esc(by(a).split(',')[0])}, due in 2 working days.</small><button class="btn sm" type="button" data-act="lib-cutdone" data-id="${a.id}" title="Demo only: RASA’s team delivers the cut">${ic('play')}Play the delivery</button></div>` : ''}
    ${a.state === 'approved' && more.length ? `<form class="row wrap" data-form="lib-cut" data-id="${a.id}" style="margin-top:10px;gap:8px"><select class="inp" name="r" style="width:auto">${more.map(r => `<option>${r}</option>`).join('')}</select><button class="btn sm" type="submit">${ic('plus')}Ask for another cut</button></form>` : ''}`, '', 3)}</div>
  <div class="grid g2" style="margin-top:14px">${card('Versions', Array.from({ length: a.v }, (_, i) => a.v - i).map(v => `<div class="li"><div class="tx"><b>v${v}${v === a.v ? ' · latest' : ''}</b><small>${v === a.v ? ({ approved: 'Approved', changes: 'Changes asked', waiting: 'Waiting for review' })[a.state] : 'Replaced by v' + (v + 1)}</small></div></div>`).join('') + (a.comments || []).map(([w, t, v]) => `<div class="cm"><b>${esc(w)}</b><small>${esc(v)}</small><p>${esc(t)}</p></div>`).join('') + (a.state !== 'approved' ? `<a class="btn sm" href="#/review" style="margin-top:10px">${ic('eye')}Review it</a>` : ''), '', 4)}
    ${card('Where it runs', (posts.map(q => `<div class="li"><div class="tx"><b style="white-space:normal">${esc(q.caption)}</b><small>${q.ch.map(c => CHN[c] || c).join(', ')} · ${esc(day(q.at.slice(0, 10)))} · ${q.state === 'posted' ? (q.reach ? num(q.reach) + ' reach' : 'Posted') : 'Scheduled'}</small></div></div>`).join('') || '<p class="muted" style="margin:0 0 10px">Not in a post yet.</p>')
      + (a.state === 'approved' ? `<form data-form="lib-post" data-id="${a.id}" style="margin-top:10px;display:grid;gap:8px"><input class="inp" name="c" placeholder="Caption, e.g. ${esc(e ? e.name.split(':')[0] + '. ' + day(e.date) + ', ' + (e.city || '') + '.' : 'Save the date.')}" autocomplete="off"><div class="row wrap" style="gap:8px">${['ig', 'tt', 'li'].map(c => `<label class="chip"><input type="checkbox" name="ch" value="${c}" ${c === 'ig' ? 'checked' : ''}> ${CHN[c]}</label>`).join('')}<span class="fl"></span><select class="inp" name="w" style="width:auto"><option value="2026-12-17T18:00">Tomorrow 6 pm</option><option value="2026-12-18T17:00">Friday 5 pm</option><option value="2026-12-19T11:00">Saturday 11 am</option></select><button class="btn sm pri" type="submit">${ic('cal')}Schedule</button></div><small class="muted">Your RASA team checks it before it goes out.</small></form>` : ''), '', 5)}</div>`;
}
reg(['hq', 'brand', 'agency', 'organizer'], 'assets', library);
// from the viewer: jump to the post form or the cut request on this page
act('lib-usepost', () => setTimeout(() => { const f = document.querySelector('[data-form=lib-post] input[name=c]'); f?.scrollIntoView({ block: 'center', behavior: 'smooth' }); f?.focus({ preventScroll: true }); }, 60));
act('lib-askcut', () => setTimeout(() => { const f = document.querySelector('[data-form=lib-cut] select'); f?.scrollIntoView({ block: 'center', behavior: 'smooth' }); f?.focus({ preventScroll: true }); }, 60));
act('lib-tab', el => { S.ui = S.ui || {}; S.ui.aTab = el.dataset.k; save(); refresh(); });
act('lib-type', el => { S.ui = S.ui || {}; S.ui.aType = el.dataset.k; save(); refresh(); });
form('lib-cut', (d, f) => { const a = S.assets.find(x => x.id === f.dataset.id); if (!a || !d.r) return; (a.pend = a.pend || []).push(d.r); trail(`Asked for a ${d.r} cut of ${a.name}`); save(); toast(`Asked ${by(a).split(',')[0]} for a ${d.r} cut. It lands here in 2 working days.`); refresh(); });
act('lib-cutdone', el => { const a = S.assets.find(x => x.id === el.dataset.id); if (!a?.pend?.length) return; const n = a.pend.join(', '); a.extra = [...(a.extra || []), ...a.pend]; a.pend = []; trail(`RASA delivered the ${n} cut of ${a.name}`); save(); toast(`The ${n} cut is in, with the others.`); refresh(); });
form('lib-post', (d, f) => { const a = S.assets.find(x => x.id === f.dataset.id); if (!a) return; const ch = [...f.querySelectorAll('[name=ch]:checked')].map(x => x.value);
  if (!d.c) { toast('Add a caption first.'); return; } if (!ch.length) { toast('Pick at least one channel.'); return; }
  S.posts = S.posts || []; S.posts.push({ id: 'p' + Date.now().toString(36), ev: a.ev, ch, caption: d.c, at: d.w, state: 'scheduled', asset: a.id }); trail(`Scheduled a post with ${a.name}`); save(); toast('Scheduled. It’s on this week’s list.'); refresh(); });
// sample pieces are there from the start, so the crew can answer “what's ready?” before anyone opens Assets
seed();
