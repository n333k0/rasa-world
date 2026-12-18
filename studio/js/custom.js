// Making Studio your own: personal settings, admin-only platform configuration, the event creator,
// Drops, and the first-run tour. People configure the app here; the AI never does.
import { S, save, log, ev, nextId } from './store.js?v=25';
import { reg } from './routes.js?v=25';
import { ACCOUNTS, KINDS, NAV, viewer, acct, acctId, kind, isHQ, previewing, trail, nameOf, prefs } from './accounts.js?v=25';
import { MODULES, WIDGETS } from './world.js?v=25';
import { act, form, refresh, hooks } from './bus.js?v=25';
import { card, stat, feed } from './parts.js?v=25';
import { esc, ic, money, num, day, head, chip, toast, sents, $, $$ } from './ui.js?v=25';
import { THEMES, BACKS, look, setLook } from './look.js?v=25';

const tg = (label, on, actName, attrs, small = '') => `<label class="row tg"><span><b>${label}</b>${small ? `<small>${small}</small>` : ''}</span><button type="button" class="sw ${on ? 'on' : ''}" data-act="${actName}" ${attrs} aria-label="${label}"></button></label>`;
const ACCENTS = [['', 'Lavender', '#c3b2ff'], ['#8fd3ff', 'Sky', '#8fd3ff'], ['#c9f7e4', 'Mint', '#c9f7e4'], ['#ffd6a8', 'Peach', '#ffd6a8'], ['#ff9fd8', 'Pink', '#ff9fd8']];
const NOTIFS = [['digest', 'Daily digest by email'], ['approvals', 'Approvals by email, one tap'], ['sms', 'Texts on show day'], ['push', 'Phone notifications']];
const adminOnly = () => { if (!isHQ()) { toast('Only RASA admins can change this.'); return false; } return true; };

/* ------------------------------------------------------------------ Settings */
const ALL = ['hq', 'brand', 'agency', 'organizer', 'venue', 'supplier'];
reg(ALL, 'settings', {
  bg: 'img/bg-crew.webp', crumb: () => 'Settings',
  render() {
    const p = prefs(), k = kind(), W = WIDGETS[k] || [];
    return `${head('Settings', 'Make Studio', 'your own.', 'Choose what your home shows, add your own shortcuts and decide how we reach you. These choices are yours alone.', `<button class="btn" data-act="spot-play">${ic('play')}Play the tour</button>`)}
    <div class="grid g3">
      ${card('Your home', W.map(([id, l]) => tg(l, !p.hide.includes(id), 'w-toggle', `data-id="${id}"`)).join(''), '', 1)}
      ${card('Your shortcuts', (p.links.length ? p.links.map((l, i) => `<div class="li"><span class="rb" style="width:32px;height:32px">${ic('globe')}</span><div class="tx"><b>${esc(l.label)}</b><small>${esc(l.url)}</small></div><button class="btn sm" data-act="link-del" data-i="${i}" aria-label="Remove">${ic('x')}</button></div>`).join('') : '<p class="muted" style="margin:0 0 4px">Add any link you open often: a drive folder, a brand site, a doc. It appears on your home.</p>') + `<form data-form="link" class="stack" style="margin-top:12px"><input class="inp" name="label" placeholder="Name, e.g. Brand guidelines" required><input class="inp" name="url" placeholder="Link" required><button class="btn" type="submit">${ic('plus')}Add shortcut</button></form>`, '', 2)}
      ${card('Look and alerts', `<span class="mono muted">Accent</span><div class="swatches">${ACCENTS.map(([v, n, c]) => `<button type="button" class="${(p.accent || '') === v ? 'on' : ''}" style="--c:${c}" data-act="accent" data-v="${v}" aria-label="${n}"></button>`).join('')}</div>${NOTIFS.map(([id, l]) => tg(l, p.notif[id], 'notif', `data-id="${id}"`)).join('')}`, '', 3)}
    </div>
    <div data-look style="margin-top:14px">${card('Look and feel', lookCard(), '', 4)}</div>
    ${k === 'hq' ? platform() : `<div style="margin-top:14px">${card(`<span class="row">${ic('lock')}Managed by RASA</span>`, `<p class="muted" style="margin:0">${sents('Event types, the features your account has, approval limits and roles are set by your RASA team. Ask them in Messages to change any of these.')}</p>`, '', 4)}</div>`}
    <div style="margin-top:14px">${card('Studio on your phone', `<p class="muted" style="margin:0">${sents('On iPhone, open this page in Safari, tap Share, then Add to Home Screen. On Android, tap the menu, then Install app. Studio opens full screen like any other app.')}</p>`, '', 6)}</div>`;
  },
});
function lookCard() {
  const l = look();
  return `<p class="muted" style="margin:0 0 12px">${sents('Three themes and a background of your own. Saved in this browser; Studio OS offers the same.')}</p>
  <div class="looks">${THEMES.map(([k, n, d]) => `<button type="button" class="lkc ${l.theme === k ? 'on' : ''}" data-act="look-theme" data-k="${k}"><span class="swt swt-${k}"><i></i><i></i><i></i></span><b>${n}</b><small>${d}</small></button>`).join('')}</div>
  <div class="bks">${BACKS.map(([k, n]) => `<button type="button" class="bk ${l.bg === k ? 'on' : ''}" data-act="look-bg" data-k="${k}">${/^bg-/.test(k) ? `<img src="img/${k}.webp" alt="" loading="lazy">` : `<i class="bk-${k}"></i>`}<small>${n}</small></button>`).join('')}</div>`;
}
act('look-theme', el => { const t = el.dataset.k, l = look(); setLook({ theme: t, ...(t === 'glass' && l.bg === 'none' ? { bg: 'aurora' } : {}) }); refresh(); toast(`Theme: ${THEMES.find(x => x[0] === t)[1]}.`); });
act('look-bg', el => { setLook({ bg: el.dataset.k }); refresh(); });
function platform() {
  const L = S.cfg.limits, off = S.cfg.off || {};
  const kinds = ['brand', 'agency', 'organizer', 'venue', 'supplier'];
  return `<p class="mono adm">${ic('lock')}Platform configuration · admin only</p>
  <div class="grid g3">
    ${card('Event types', S.cfg.types.map(t => `<div class="li"><img class="th" src="${t.img}" alt="" loading="lazy"><div class="tx"><b>${esc(t.name)}</b><small>${t.mods.length} modules · about ${num(t.guests)} guests</small></div><button class="btn sm" data-act="type-del" data-id="${t.id}" aria-label="Remove">${ic('x')}</button></div>`).join('') + `<form data-form="type" class="row" style="margin-top:12px"><input class="inp fl" name="name" placeholder="New type, e.g. Brand dinner series" required><button class="btn sm" type="submit">${ic('plus')}Add</button></form>`, '', 4)}
    ${card('What each account can use', kinds.map(kd => `<p class="mono muted" style="margin:12px 0 8px">${esc(KINDS[kd].label)}</p><div class="row" style="flex-wrap:wrap;gap:6px">${NAV[kd].flatMap(([, it]) => it).filter(x => !['home', 'settings'].includes(x[0])).map(([id, nm]) => `<button type="button" class="chip ${(off[kd] || []).includes(id) ? 'off' : 'good'}" data-act="mod-toggle" data-k="${kd}" data-id="${id}"><i></i>${nm}</button>`).join('')}</div>`).join('') + '<p class="muted" style="font-size:12.5px;margin:14px 0 0">Tap to switch a feature off for every account of that kind. It disappears from their menu at once.</p>', '', 5)}
    ${card('Limits, and what the AI may do', `<label class="fld"><span>Spend above this needs an approver ($)</span><input class="inp" type="number" data-set="approve" data-on="limits" value="${L.approve}"></label><label class="fld"><span>Spend above this needs an admin ($)</span><input class="inp" type="number" data-set="admin" data-on="limits" value="${L.admin}"></label>
      <p class="mono muted" style="margin:16px 0 8px">The AI can</p>${['Answer from the data an account can see', 'Add and update events, guests, briefs and campaigns', 'Draft plans, messages and reports'].map(t => `<div class="yn y">${ic('check')}${t}</div>`).join('')}
      <p class="mono muted" style="margin:14px 0 8px">The AI cannot</p>${['Change menus, pages, roles or settings', 'Approve, pay, sign or send without a person'].map(t => `<div class="yn">${ic('x')}${t}</div>`).join('')}`, '', 6)}
  </div>`;
}
act('w-toggle', el => { const p = prefs(), id = el.dataset.id; p.hide = p.hide.includes(id) ? p.hide.filter(x => x !== id) : [...p.hide, id]; save(); refresh(); });
act('notif', el => { const p = prefs(); p.notif[el.dataset.id] = !p.notif[el.dataset.id]; save(); refresh(); });
act('accent', el => { prefs().accent = el.dataset.v; save(); refresh(); });
act('link-del', el => { prefs().links.splice(+el.dataset.i, 1); save(); refresh(); });
form('link', d => { let u = d.url.trim(); if (!/^(https?:\/\/|#\/)/i.test(u)) u = 'https://' + u.replace(/^[a-z]+:/i, ''); prefs().links.push({ label: d.label.trim().slice(0, 40), url: u }); save(); toast('Added to your home.'); refresh(); });
form('type', d => { if (!adminOnly()) return; S.cfg.types.push({ id: 'ty' + nextId(''), name: d.name.trim(), note: 'Custom type', img: 'img/m-purple.webp', guests: 200, mods: ['guests', 'creative', 'report'], outcome: 'You decide' }); trail(`Added the event type ${d.name.trim()}`); save(); toast('Added. Everyone sees it in the event creator now.'); refresh(); });
act('type-del', el => { if (!adminOnly()) return; if (S.cfg.types.length < 2) return toast('Keep at least one event type.'); const t = S.cfg.types.find(x => x.id === el.dataset.id); S.cfg.types = S.cfg.types.filter(x => x !== t); trail(`Removed the event type ${t.name}`); save(); refresh(); });
act('mod-toggle', el => { if (!adminOnly()) return; const o = S.cfg.off = S.cfg.off || {}, k = el.dataset.k, id = el.dataset.id; o[k] = (o[k] || []).includes(id) ? o[k].filter(x => x !== id) : [...(o[k] || []), id]; trail(`${o[k].includes(id) ? 'Switched off' : 'Switched on'} ${id} for ${KINDS[k].label} accounts`); save(); refresh(); });

// the home follows each person's choices: hidden sections go, shortcuts appear under the Ask box
hooks.home = view => {
  const p = prefs();
  p.hide.forEach(id => $$(`[data-w="${id}"]`, view).forEach(n => n.remove()));
  if (p.links.length) { const at = $('.sugs', view) || $('.comp', view) || $('.sh', view); if (at) at.insertAdjacentHTML('afterend', `<div class="quick rv" style="--i:2">${p.links.map(l => `<a class="chip" href="${esc(l.url)}" ${l.url.startsWith('#') ? '' : 'target="_blank" rel="noopener"'}>${ic('globe')}${esc(l.label)}</a>`).join('')}<a class="chip" href="#/settings">${ic('plus')}</a></div>`); }
};

/* ------------------------------------------------------------------ Event creator */
const fromType = (t, keep = {}) => ({ type: t.id, name: '', date: '2027-05-15', city: 'Los Angeles', budget: '', client: '', ...keep, guests: t.guests, mods: [...t.mods], outcome: t.outcome });
// a new event starts with no type picked: you choose, and the page walks you down to the next step each time
const blank = () => ({ type: null, at: 1, name: '', date: '2027-05-15', city: 'Los Angeles', budget: '', client: '', guests: '', mods: [], outcome: '' });
const draft = () => (S.draftEv && (S.draftEv.type === null || S.cfg.types.some(t => t.id === S.draftEv.type))) ? S.draftEv : (S.draftEv = blank());
const toStep = n => setTimeout(() => { const el = document.getElementById('ev-s' + n); if (!el) return; el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: innerWidth < 760 ? 'start' : 'center' }); if (n === 2 && innerWidth >= 760) el.querySelector('input')?.focus({ preventScroll: true }); }, 80);
const fld = (label, key, val, type = 'text', ph = '') => `<label class="fld"><span>${label}</span><input class="inp" type="${type}" data-set="${key}" data-on="draftEv" value="${esc(val)}" placeholder="${esc(ph)}"></label>`;
reg(['hq', 'brand', 'agency', 'organizer'], 'create', {
  bg: 'img/bg-events.webp', crumb: () => 'Create an event',
  render() {
    const d = draft(), k = kind(), t = S.cfg.types.find(x => x.id === d.type), at = d.at || (t ? 2 : 1);
    const clients = k === 'agency' ? acct().clients : k === 'hq' ? ['hq', ...Object.keys(ACCOUNTS).filter(id => ACCOUNTS[id].kind === 'brand')] : null;
    const lede = k === 'organizer' ? 'Pick a type and switch on what it needs. When it’s ready to sell, publish it to Tabulah.' : k === 'hq' ? 'Pick a type, set the basics and switch on what it needs. The crew drafts the rest for you to check.' : 'Pick a type, shape it and send it. Your RASA team replies with a plan and a budget, and you keep customizing from there.';
    const cta = k === 'organizer' ? 'Create the event' : k === 'hq' ? 'Create the event' : 'Send to your RASA team';
    return `${head('Event creator', 'Build your event,', 'your way.', lede)}
    <p class="mono muted evstep ${at === 1 ? 'now' : ''}" id="ev-s1">1 · What kind of event${t ? '' : ' · pick one to start'}</p>
    <div class="types rv" style="--i:1">${S.cfg.types.map(x => `<button type="button" class="ty ${x.id === d.type ? 'on' : ''}" data-act="ev-type" data-id="${x.id}"><img src="${x.img}" alt="" loading="lazy"><span><b>${esc(x.name)}</b><small>${esc(x.note || '')}</small></span></button>`).join('')}</div>
    ${!t ? `<div class="evwait rv" style="--i:2">${ic('arrow')}<span>Pick the kind of event above. The basics, what it needs and the summary open right here.</span></div>` : `<div class="grid g3 evgrid" style="margin-top:14px">
      ${card('2 · The basics', fld('Name', 'name', d.name, 'text', `${k === 'hq' ? 'RASA' : acct().name} ${t.name}`) + fld('Date', 'date', d.date, 'date') + fld('City', 'city', d.city) + fld('Guests', 'guests', d.guests, 'number') + fld('What should it achieve', 'outcome', d.outcome) + (k !== 'organizer' ? fld('Budget, if you have one ($)', 'budget', d.budget, 'number', 'Leave empty for a proposal') : '') + (clients ? `<label class="fld"><span>For</span><select class="inp" data-set="client" data-on="draftEv">${clients.map(c => `<option value="${c}" ${d.client === c ? 'selected' : ''}>${esc(c === 'hq' ? 'A RASA original' : ACCOUNTS[c].name)}</option>`).join('')}</select></label>` : '') + `<button class="btn sm evnext" type="button" data-act="ev-next" data-to="3">Next: what it needs${ic('arrow')}</button>`, `evstep ${at === 2 ? 'now' : ''}" id="ev-s2`, 2)}
      ${card('3 · What it needs', MODULES.map(([id, l, s]) => tg(l, d.mods.includes(id), 'ev-mod', `data-id="${id}"`, s)).join('') + `<button class="btn sm evnext" type="button" data-act="ev-next" data-to="4">Next: check and ${k === 'brand' || k === 'agency' ? 'send' : 'create'}${ic('arrow')}</button>`, `evstep ${at === 3 ? 'now' : ''}" id="ev-s3`, 3)}
      <section class="card pad0 rv evstep ${at === 4 ? 'now' : ''}" id="ev-s4" style="--i:4"><div class="hero" style="min-height:210px;border-radius:0"><img src="${t.img}" alt=""><div class="in" style="padding:18px"><span class="st"><i></i>${esc(t.name)}</span><h2 style="font-size:28px">${esc(d.name || 'Your event')}</h2><div class="meta">${chip(day(d.date, true))}${chip(d.city)}${chip(num(d.guests) + ' guests')}</div></div></div>
        <div style="padding:16px"><span class="mono muted">Outcome</span><p style="margin:6px 0 12px">${esc(d.outcome)}</p><div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:16px">${MODULES.filter(m => d.mods.includes(m[0])).map(m => chip(m[1], 'sky')).join('')}</div>
        <button class="btn pri" style="width:100%;justify-content:center" data-act="ev-create">${ic('check')}${cta}</button><p class="muted" style="font-size:12.5px;margin:12px 0 0">${k === 'organizer' || k === 'hq' ? 'Everything stays editable in the event’s Customize tab.' : 'Nothing is booked or billed until you approve a plan.'}</p></div></section>
    </div>`}`;
  },
});
act('ev-type', el => { const t = S.cfg.types.find(x => x.id === el.dataset.id), d = draft(); S.draftEv = { ...fromType(t, { name: d.name, date: d.date, city: d.city, budget: d.budget, client: d.client }), at: 2 }; save(); refresh(); toStep(2); });
act('ev-next', el => { const n = +el.dataset.to; draft().at = n; save(); refresh(); toStep(n); });
act('ev-mod', el => { const d = draft(), m = el.dataset.id; d.mods = d.mods.includes(m) ? d.mods.filter(x => x !== m) : [...d.mods, m]; save(); refresh(); });
act('ev-create', () => {
  const d = draft(), k = kind(), t = S.cfg.types.find(x => x.id === d.type); if (!t) { toStep(1); return toast('Pick the kind of event first.'); }
  const id = nextId('e'), me = acctId();
  const client = k === 'agency' ? (d.client || acct().clients[0]) : k === 'hq' ? (d.client || 'hq') : me;
  const name = (d.name || '').trim() || `${k === 'hq' ? (client === 'hq' ? 'RASA' : ACCOUNTS[client].name) : k === 'agency' ? ACCOUNTS[client].name : acct().name} ${t.name}`;
  const e = { id, name, type: t.id, brand: client, stage: k === 'organizer' ? 'plan' : k === 'hq' ? 'plan' : 'brief', date: d.date || '2027-05-15', city: d.city || 'Los Angeles', venue: null, format: t.name, guests: +d.guests || t.guests, budget: +d.budget || 0, spent: 0, img: t.img, hero: t.img, mods: [...d.mods],
    outcome: { label: d.outcome || t.outcome, target: Math.round((+d.guests || t.guests) * .6), now: 0, unit: '' }, health: 'good', next: k === 'organizer' ? 'Publish to Tabulah' : k === 'hq' ? 'Draft the plan' : 'RASA replies with a plan and budget' };
  if (k === 'organizer') Object.assign(e, { org: me, model: 'Tabulah', sold: 0, tab: false });
  else Object.assign(e, { client, model: client === 'hq' ? 'RASA original' : k === 'agency' ? 'White-label' : 'Elevate', flow: k === 'hq' ? (client === 'hq' ? undefined : 0) : 0 }, k === 'agency' ? { agency: me } : {});
  S.events.unshift(e);
  if (k === 'brand' || k === 'agency') S.deals.unshift({ id: nextId('d'), name, acct: client, model: e.model, stage: 'lead', value: e.budget, prob: .4, owner: 'u2', next: 'Send plan and budget', due: 'Tomorrow' });
  feed(id, k === 'brand' || k === 'agency' ? `Created ${name} and sent the brief to RASA` : `Created ${name}`);
  trail(`Created the event ${name}`); log('conductor', `${nameOf(me)} created ${name}`, id);
  S.draftEv = null; save();
  toast(k === 'brand' || k === 'agency' ? 'Sent. Your RASA team replies with a plan and a budget, usually within a day.' : k === 'organizer' ? 'Created. Publish it to Tabulah when it’s ready to sell.' : 'Created. Shape it in the Customize tab.');
  location.hash = '#/event/' + id + (k === 'organizer' ? '' : '/overview');
});

/* ------------------------------------------------------------------ Drops: presales that sell out, built into Tabulah */
const TOOLS = [['almost', 'Almost-bought follow-up', 'A reminder to people who started checkout and stopped'], ['refer', 'Refer a friend', 'A reward when a guest brings someone new'], ['group', 'Group tickets', 'One buyer, friends pay their own share'], ['waves', 'Wave pricing', 'The next tier opens when the waitlist fills, price shown all-in']];
reg(['hq', 'organizer'], 'drops', {
  bg: 'img/bg-audience.webp', crumb: () => 'Drops',
  render() {
    const o = acctId(), list = S.drops.filter(d => d.org === o), cfg = (S.dropCfg[o] = S.dropCfg[o] || { almost: true, refer: true, group: false, waves: false });
    const sum = f => list.reduce((a, d) => a + (d[f] || 0), 0);
    return `${head('Tabulah · marketing', 'Drops that', 'sell out.', 'Guests join a waitlist or tap Notify me before tickets exist. When you drop, they hear first. Nothing sends until a person presses send.', `<button class="btn pri" data-act="drop-new">${ic('plus')}New drop</button>`)}
    <div class="grid g4 keep2 rv" data-w="stats" style="--i:1;margin-bottom:14px">${stat(num(sum('wait')), 'On waitlists')}${stat(num(sum('notify')), 'Tapped Notify me')}${stat(o === 'hq' ? '412' : '38', 'Almost bought this week')}${stat(o === 'hq' ? '1,260' : '187', 'Guests brought by a friend')}</div>
    <div class="grid g3">
      ${card('Your drops', list.map(d => `<div class="li ap"><img class="th" src="${ev(d.ev)?.img || 'img/m-purple.webp'}" alt="" loading="lazy"><div class="tx"><b>${esc(d.name)}</b><small style="white-space:normal">${esc(d.when)} · ${num(d.wait)} waiting · ${num(d.notify)} to notify · ${num(d.left)} tickets</small></div><span class="ac">${d.state === 'draft' ? `<button class="btn sm go" data-act="drop-go" data-id="${d.id}">Schedule</button>` : chip(d.state === 'sent' ? 'Sent' : 'Scheduled', d.state === 'sent' ? 'good' : 'sky')}</span></div>`).join('') || '<p class="muted" style="margin:0">No drops yet.</p>', 'span2', 2)}
      ${card('Always on', TOOLS.map(([id, l, s]) => tg(l, cfg[id], 'drop-tool', `data-id="${id}"`, s)).join(''), '', 3)}
    </div>
    <div style="margin-top:14px">${card('How a drop runs', `<div class="flow">${['Announce with Notify me', 'Waitlist gets it first', 'Everyone who asked', 'Almost-bought reminder', 'Friends invited'].map((s, i) => `<div class="fs done"><i>${i + 1}</i><span>${s}</span></div>`).join('')}</div>`, '', 4)}</div>`;
  },
});
act('drop-new', () => { const o = acctId(), e = S.events.find(x => o === 'hq' ? !x.org && x.stage !== 'done' : x.org === o); S.drops.unshift({ id: nextId('dr'), org: o, ev: e?.id, name: `${e?.name || 'New event'}: new drop`, when: 'Not scheduled', wait: 0, notify: 0, left: e?.guests || 0, state: 'draft' }); trail('Drafted a new drop'); save(); toast('Draft created. Schedule it when the copy and tiers are ready.'); refresh(); });
act('drop-go', el => { const d = S.drops.find(x => x.id === el.dataset.id); d.state = 'scheduled'; d.when = 'Tomorrow · 10:00 am'; trail(`Scheduled the drop ${d.name}`); save(); toast('Scheduled for tomorrow at 10:00 am. The waitlist hears first.'); refresh(); });
act('drop-tool', el => { const c = S.dropCfg[acctId()]; c[el.dataset.id] = !c[el.dataset.id]; save(); refresh(); });

/* ------------------------------------------------------------------ First-run tour */
let step = 0;
function tourSteps() {
  const k = kind(), p = prefs(), W = WIDGETS[k] || [], first = (viewer().name || '').split(' ')[0];
  const s = [`<h2>Welcome, <span class="acc">${esc(first)}.</span></h2><p>${sents(`This is ${acct().name} on ${k === 'guest' ? 'RASA Pass' : 'RASA Studio'}. ${KINDS[k].note}. A few quick choices and it’s yours.`)}</p>`];
  if (W.length) s.push(`<h2>What should your <span class="acc">home show?</span></h2><p>Switch off anything you don’t need. You can change this any time in Settings.</p><div class="tlist">${W.map(([id, l]) => tg(l, !p.hide.includes(id), 'tour-w', `data-id="${id}"`)).join('')}</div>`);
  if (k !== 'guest') s.push(`<h2>How should we <span class="acc">reach you?</span></h2><p>Approvals can be answered straight from the email.</p><div class="tlist">${NOTIFS.map(([id, l]) => tg(l, p.notif[id], 'tour-n', `data-id="${id}"`)).join('')}</div>`);
  s.push(`<h2>Ask, <span class="acc">don’t dig.</span></h2><p>${sents(`The glowing button answers from your data and can add to it. It can’t change the app itself. ${k === 'hq' ? 'You do that in Settings, where platform configuration is admin only.' : 'You do that in Settings.'}`)}</p>`);
  return s;
}
function drawTour() {
  const s = tourSteps(); step = Math.min(step, s.length - 1); const last = step === s.length - 1, canCreate = ['hq', 'brand', 'agency', 'organizer'].includes(kind());
  $('#tour').innerHTML = `<div class="tour"><div class="tcard"><span class="beam"></span><div class="tdots">${s.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div>${s[step]}
    <div class="row" style="margin-top:22px;flex-wrap:wrap"><button class="btn sm" data-act="tour-skip">${last ? 'Go to home' : 'Skip'}</button><span class="fl"></span>${step ? `<button class="btn sm" data-act="tour-back">Back</button>` : ''}${last ? (canCreate ? `<a class="btn pri" href="#/create" data-act="tour-skip">${ic('plus')}Create an event</a>` : `<button class="btn pri" data-act="tour-skip">Done</button>`) : `<button class="btn pri" data-act="tour-next">Next${ic('arrow')}</button>`}</div></div></div>`;
}
hooks.tour = () => { const box = $('#tour'); if (!S.session || previewing() || /tour=0/.test(location.search) || S.onboarded[S.session.user]) { if (box.innerHTML) box.innerHTML = ''; return; } drawTour(); };
act('tour-next', () => { step++; drawTour(); });
act('tour-back', () => { step = Math.max(0, step - 1); drawTour(); });
act('tour-skip', el => { S.onboarded[S.session.user] = true; step = 0; save(); $('#tour').innerHTML = ''; if (el.tagName === 'A') location.hash = el.getAttribute('href'); else refresh(); });
act('tour-w', el => { const p = prefs(), id = el.dataset.id; p.hide = p.hide.includes(id) ? p.hide.filter(x => x !== id) : [...p.hide, id]; save(); refresh(); });
act('tour-n', el => { const p = prefs(); p.notif[el.dataset.id] = !p.notif[el.dataset.id]; save(); drawTour(); });
act('tour', () => { S.onboarded[S.session.user] = false; step = 0; save(); drawTour(); });
