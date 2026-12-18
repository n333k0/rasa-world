// Where Studio ends and Tabulah begins.
// Tabulah sells the event: listing, tickets, tables, guest profiles, segments, email and text, loyalty, the door.
// Studio makes the event: the production, and everything that promotes it (the event site, the ads, the content).
// The creative itself is made by RASA's team, not generated here: Studio takes the brief, then publishes, runs and tracks.
// So Studio reads the few Tabulah numbers a producer plans around, links out for the rest, and hands work over:
// an event made here is published to Tabulah as a listing, and an event started in Tabulah arrives here to be produced.
import { rsvpOf, pnl } from './data.js?v=27';
import { S, save, ev, nextId, log } from './store.js?v=27';
import { ROUTES, reg } from './routes.js?v=27';
import { kind, acctId, scoped, trail, canWrite } from './accounts.js?v=27';
import { esc, ic, money, num, pct, day, daysTo, sents, head, chip, bar, toast } from './ui.js?v=27';
import { card, stat, setupPanel } from './parts.js?v=27';
import { act, form, refresh, wait, hooks } from './bus.js?v=27';
import { sheet, closeSheet, demoTag, evPick, pickedEv } from './docs.js?v=27';

export const TAB = 'https://n333k0.github.io/rasa-world/final/pages/tabulah.html';
const out = (label, cls = 'btn sm') => `<a class="${cls}" href="${TAB}" target="_blank" rel="noopener">${label}</a>`;

/* ------------------------------------------------------------------ the listing: one event, two halves */
export const listed = e => e.tab ?? (!!e.org || e.src === 'tabulah' || !['brief', 'plan'].includes(e.stage));
const pub = e => !!e.org || e.sold != null || /festival|ticket|series|party|night|takeover/i.test(e.format || '');
const rev = e => pnl(e).rev;
const upcoming = () => scoped().filter(e => e.stage !== 'done');

// the card every event room carries: is it on Tabulah yet, and what came back
export function tabCard(e, i = 4) {
  const on = listed(e), sold = e.sold || 0;
  const body = on
    ? `<div class="li"><span class="rb">${ic('ticket')}</span><div class="tx"><b>${pub(e) ? `${num(sold)} of ${num(e.guests)} sold` : `${num(Math.min(e.guests, rsvpOf(e)))} of ${num(e.guests)} said yes`}</b><small>${pub(e) ? 'Tiers, tables and payouts' : 'Invitations and RSVPs'} are managed in Tabulah</small></div>${out('Open')}</div>`
    : `<p class="muted" style="margin:0 0 12px">${sents('Not on Tabulah yet. Publishing creates the listing there as a draft, with this name, date, city and capacity. Tickets and the guest list are set up in Tabulah.')}</p><button class="btn pri" data-act="tab-publish" data-id="${e.id}">${ic('plug')}Publish to Tabulah</button>`;
  return `<section class="card rv" data-w="tab" style="--i:${i}"><div class="ch"><h3>On Tabulah</h3><span class="fl"></span>${chip(on ? (e.tab === true && !sold ? 'Listed, draft' : 'Listed') : 'Not listed', on ? 'good' : '')}</div>${body}</section>`;
}
act('tab-publish', el => {
  const e = ev(el.dataset.id); if (!e) return;
  e.tab = true; e.next = pub(e) ? 'Set ticket tiers in Tabulah' : 'Build the guest list in Tabulah';
  log('conductor', `Published ${e.name} to Tabulah as a draft listing`, e.id); trail(`Published ${e.name} to Tabulah`); save();
  toast('Listed on Tabulah as a draft. Tickets and the guest list are set up there.'); refresh();
});
// an event that was started in Tabulah and has no production yet
const arrived = e => e.src === 'tabulah' && !e.produced;
const arriveNote = e => arrived(e) ? `<div class="pvbar rv tabnote">${ic('plug')}<span><b>Created in Tabulah.</b> Studio picked up the name, date and capacity. The listing is live; the production starts here.</span><button class="btn sm" data-act="tab-produce" data-id="${e.id}">Start the production</button></div>` : '';
act('tab-produce', el => {
  const e = ev(el.dataset.id); if (!e) return;
  e.produced = true; e.next = 'Budget it and hold a venue';
  log('producer', `Picked up ${e.name} from Tabulah and opened its production`, e.id); trail(`Started the production of ${e.name}`); save();
  toast('Production opened. Budget it, hold a venue and promote it from here.'); location.hash = '#/production';
});

/* ------------------------------------------------------------------ Promote: what Tabulah does not make */
const PARTS = [['site', 'Event site', 'globe'], ['ads', 'Ads', 'spark'], ['content', 'Content', 'camera']];
const ST = { brief: ['With the RASA team', 'warn'], review: ['In review', 'sky'], approved: ['Approved', 'good'], live: ['Live', 'good'] };
const seed = () => ({ e2: { site: 'live', ads: 'review', content: 'brief' }, e1: { site: 'review', ads: 'live', content: 'approved' }, o1: { site: 'live', ads: 'approved', content: 'review' }, e3: { site: 'brief' } });
const promo = id => { S.promo = S.promo || seed(); return (S.promo[id] = S.promo[id] || {}); };
const spend = e => Math.max(1500, Math.round((e.budget || e.guests * 60) * .06 / 500) * 500);
const state = (e, k) => { const p = promo(e.id); if (p[k] === 'review') { const a = S.assets.find(x => x.pm === e.id + ':' + k); if (a && a.state === 'approved') p[k] = 'approved'; } return p[k]; };
const stChip = s => s ? chip(ST[s][0], ST[s][1]) : chip('Not briefed');
const cta = e => pub(e) ? 'Get tickets' : 'Request an invite';
const where = e => `${day(e.date, true)} · ${e.city}`;

const sitePreview = e => `<div class="pm-site"><img src="${e.hero || e.img}" alt="" loading="lazy"><div class="pm-in"><b>${esc(e.name)}</b><small>${esc(where(e))}</small><button type="button" class="pm-cta" data-act="rsvp" data-id="${e.id}" data-t="${pub(e) ? 1 : 0}" data-tip="Try it: opens the guest’s page">${cta(e)}</button></div></div>
  <div class="pm-nav">${['Story', 'Line-up', 'Venue', 'Partners', 'Gallery', 'FAQ'].map(x => `<span>${x}</span>`).join('')}</div>
  <p class="muted pm-note">${ic('plug')}<span>Preview. Tap “${cta(e)}” to see the guest’s ${pub(e) ? 'checkout' : 'RSVP'} page; in the live product it runs on Tabulah.</span></p>`;
const adsPreview = e => `<div class="pm-ads"><div class="pm-ad story"><img src="${e.img}" alt="" loading="lazy"><span>One night.<br>${esc(e.city)}.</span><em>Story 9:16</em></div>
  <div class="pm-ad feed"><img src="${e.hero || e.img}" alt="" loading="lazy"><span>${esc(e.name)}</span><em>Feed 1:1</em></div>
  <div class="pm-ad text"><b>${esc(e.name)} | ${esc(e.city)}</b><small>${esc(day(e.date, true))}. ${pub(e) ? 'Official tickets, all-in prices.' : 'By invitation. Request yours.'}</small><em>Search</em></div></div>
  <p class="muted pm-note">${ic('cash')}<span>Suggested spend <b>${money(spend(e))}</b> over 14 days. Tracking links come from Tabulah, so sales land in its reports.</span></p>`;
const POSTS = e => { const d = Math.max(0, daysTo(e.date)); return [[28, 'Announce', 'Instagram · TikTok'], [21, 'Line-up reveal', 'Instagram'], [14, 'Behind the build', 'TikTok'], [10, 'Press kit', 'Press'], [7, pub(e) ? 'Last tickets' : 'Final invitations', 'Email · Tabulah sends'], [1, 'Tomorrow', 'Stories']].map(([b, t, c]) => [d >= b ? `${b} day${b === 1 ? "" : "s"} before` : 'Ready now', t, c]); };
const contentPreview = e => `<div class="pm-posts">${POSTS(e).map(([w, t, c]) => `<div class="li"><div class="tx"><b>${t}</b><small>${w}</small></div>${chip(c, /Tabulah/.test(c) ? 'sky' : '')}</div>`).join('')}</div>`;

function actions(e, k, s) {
  const d = `data-id="${e.id}" data-k="${k}"`, w = canWrite(), hq = kind() === 'hq';
  if (!s) return `<button class="btn pri" data-act="pm-guide" ${d}>${ic('spark')}${hq ? 'Brief the creative team' : 'Brief your RASA team'}</button><span class="muted pm-wait">Opens a short guide</span>`;
  if (s === 'brief') return `<span class="muted pm-wait">${hq ? 'With your creative team' : 'RASA’s creative team is on it'} · draft in 2 working days</span>${hq && w ? `<button class="btn sm go" data-act="pm-deliver" ${d}>Deliver the draft</button>` : `<button class="btn sm playb" data-act="pm-deliver" ${d} data-tip="Demo only. In the live product RASA’s creative team delivers the draft. Play it to review it now.">${ic('play')}Play RASA’s delivery</button>`}`;
  if (s === 'review') return `<span class="muted pm-wait">Draft delivered${k === 'ads' ? `, with ${money(spend(e))} of spend` : ''}</span>${w ? `<button class="btn sm" data-act="pm-guide" data-again="1" ${d}>Ask for changes</button><button class="btn sm go" data-act="pm-approve" ${d}>Approve</button>` : ''}`;
  if (s === 'approved') return k === 'site' ? `<button class="btn sm go" data-act="pm-live" ${d}>Publish the site</button>` : k === 'ads' ? (S.conn.ads === 'on' ? `<button class="btn sm go" data-act="pm-live" ${d}>Launch on Meta</button>` : `<a class="btn sm" href="#/connections">Connect Meta Ads</a><button class="btn sm go" data-act="pm-export" ${d}>Export the ad pack</button>`) : `<button class="btn sm go" data-act="pm-hand" ${d}>${promo(e.id).handed ? 'Handed to Tabulah' : 'Hand email copy to Tabulah'}</button>`;
  return k === 'site' ? `<span class="muted pm-wait">rasa.events/${esc(e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))}</span>` : `<span class="muted pm-wait">Running</span>`;
}
const part = (e, [k, label, icon], i) => { const s = state(e, k);
  return `<section class="card rv pm" data-w="pm-${k}" style="--i:${i}"><div class="ch"><h3 class="row">${ic(icon)}${label}</h3><span class="fl"></span>${stChip(s)}</div>
    ${s === 'brief' || s === 'review' ? `<button class="chip pm-see" data-act="pm-guide" data-view="1" data-id="${e.id}" data-k="${k}">${ic('file')}Your brief</button>` : ''}<div class="pm-body ${s && s !== 'brief' ? '' : 'off'}">${k === 'site' ? sitePreview(e) : k === 'ads' ? adsPreview(e) : contentPreview(e)}</div><div class="pm-acts">${actions(e, k, s)}</div></section>`; };

const promote = {
  bg: 'img/bg-briefs.webp', crumb: p => 'Promote' + (ev(p[0]) ? ' · ' + ev(p[0]).name : ''),
  render(p) {
    const evs = upcoming(), all = scoped(), e = pickedEv(evs.length ? evs : all, p[0]);
    if (!e) return head('Promote', 'Site, ads', 'and content.', 'Create an event first, then brief everything that promotes it.', `<a class="btn pri" href="#/create">${ic('plus')}Create an event</a>`);
    const none = PARTS.every(([k]) => !state(e, k));
    const hq = kind() === 'hq';
    return `${head(hq ? 'Promote · made by your creative team' : 'Promote · made with your RASA team', 'Site, ads', 'and content.', hq ? 'Clients brief them here in one tap. Your creative team makes them, the client approves, and Studio publishes, runs and tracks. Tabulah keeps selling the tickets.' : 'Brief them in one tap. RASA’s creative team makes them, you approve, and Studio publishes, runs and tracks. Tabulah keeps selling the tickets and messaging your guests.', none ? `<button class="btn pri" data-act="pm-all" data-id="${e.id}">${ic('spark')}Brief all three</button>` : '')}
    <div class="row wrap rv" style="--i:1;gap:10px">${evPick(evs.length ? evs : all, e, 'promote')}</div>
    <div class="grid g3" style="margin-top:14px">${PARTS.map((x, i) => part(e, x, i + 2)).join('')}</div>
    ${toolsCard(e)}
    <div style="margin-top:14px">${card('Who does what', `<div class="flow">${[['You brief it', 'One tap, from the event'], ['RASA makes it', 'Design, film, edit'], ['You approve', 'Creative and spend'], ['Studio publishes', 'Site, socials, ads'], ['Tabulah sells', 'Checkout, email, text']].map(([s, d], i) => `<div class="fs done"><i>${i + 1}</i><span>${s}<small>${d}</small></span></div>`).join('')}</div>`, '', 5)}</div>`;
  },
};
reg(['hq', 'brand', 'agency', 'organizer'], 'promote', promote);

/* ------------------------------------------------------------------ the brief guide: how to brief, then the brief itself */
const GUIDE = {
  site: { tip: 'The event site is where every ad, post and invitation points. One page, one action.', q: [['goal', 'What should a visitor do?', 'Request an invite, buy a ticket, join the waitlist'], ['who', 'Who is it for?', 'e.g. creators and press in LA who follow design and tech'], ['msg', 'The one thing they should feel or know', 'e.g. the first time anyone hears R2 out loud'], ['must', 'Must include', 'Line-up, venue, dress code, partner logos, FAQ'], ['refs', 'References and tone', 'Links, past events, brands you love; what to avoid']] },
  ads: { tip: 'Ads bring the right people to the site. Say who, where and how much.', q: [['goal', 'What counts as success?', 'e.g. 4,000 site visits, 600 invite requests'], ['who', 'Who should see them?', 'Cities, ages, interests, lookalikes of past guests'], ['msg', 'The hook', 'One line someone would stop scrolling for'], ['must', 'Spend and dates', 'e.g. up to $6K, 14 days before the event'], ['refs', 'References and no-gos', 'Ads you liked; words or images to avoid']] },
  content: { tip: 'Content builds the story before, during and after the night.', q: [['goal', 'What should the content do?', 'Build hype, sell the last tickets, prove the night happened'], ['who', 'Where will it live?', 'Your Instagram, TikTok, creators, press, email'], ['msg', 'The story in one line', 'e.g. how a pier became a concert hall for one night'], ['must', 'Must capture', 'The reveal, guests’ reactions, partner moments'], ['refs', 'References and tone', 'Accounts or films you love']] },
};
const BRIEF_TIPS = [['Start with the goal', 'What should happen because of it: requests, tickets, sign-ups, press.'], ['Name the audience', 'Who, where, and what they already care about.'], ['One message', 'If they remember one thing, what is it?'], ['List the must-haves', 'Logos, legal lines, dates, partners, dress code.'], ['Show, don’t describe', 'Links and references beat adjectives.'], ['Say what’s off-limits', 'Words, colours or ideas to avoid.']];
act('pm-guide', el => { const e = ev(el.dataset.id), k = el.dataset.k, g = GUIDE[k] || GUIDE.site, b = (promo(e.id).briefs || {})[k] || {}, view = !!el.dataset.view, again = !!el.dataset.again;
  const body = `<div class="grid g2 bguide"><div><p class="mono muted" style="margin:0 0 8px">How to write a good brief</p><p class="muted" style="margin:0 0 12px">${esc(g.tip)}</p><ol class="dcl">${BRIEF_TIPS.map(([t, d]) => `<li><b>${t}.</b> ${d}</li>`).join('')}</ol><p class="muted small">RASA’s creative team replies with a first draft in about 2 working days. Nothing is published or spent until you approve it.</p></div>
    <form class="stack" data-form="pm-send" data-id="${e.id}" data-k="${k}"${view ? ' data-view="1"' : ''}>${again ? `<label><small class="muted">What should change?</small><textarea class="inp" name="chg" rows="3" placeholder="Be specific: what to keep, what to change, what to drop" required autofocus></textarea></label>` : ''}${g.q.map(([id, l, ph], i) => `<label><small class="muted">${esc(l)}</small><textarea class="inp" name="${id}" rows="2" placeholder="${esc(ph)}"${!again && !i ? ' autofocus' : ''}${view ? ' readonly' : ''}>${esc(b[id] || '')}</textarea></label>`).join('')}
    ${view ? '' : `<div class="row wrap"><button class="btn" type="button" data-act="pm-fill" data-k="${k}" data-id="${e.id}">${ic('spark')}Fill it in for me</button><span class="fl"></span><button class="btn pri" type="submit">${ic('up')}${again ? 'Send the changes' : 'Send the brief'}</button></div>`}</form></div>`;
  sheet({ eyebrow: (again ? 'Changes to the ' : view ? 'Your brief for the ' : 'Brief the ') + NAMES[k].toLowerCase(), title: esc(e.name), body, wide: true, tag: demoTag('Demo: the brief goes to RASA’s creative team') }); });
// a first draft of the brief, from the event itself
act('pm-fill', el => { const e = ev(el.dataset.id), k = el.dataset.k, f = document.querySelector('#docx form[data-form=pm-send]'); if (!f) return;
  const who = `${num(e.guests)} guests in ${e.city}: ${(e.outcome?.label || 'the right people').toLowerCase()}`;
  const v = { site: { goal: `${cta(e)}. Collect name, email and an opt-in.`, who, msg: `${e.name}: one night in ${e.city}, ${day(e.date, true)}.`, must: 'Date, venue reveal closer to the day, partners, FAQ, dress code.', refs: 'Dark, cinematic, lots of air. No stock photos.' },
    ads: { goal: `${num(Math.round(e.guests * 8))} site visits and ${num(Math.round(e.guests * 1.5))} requests.`, who: `${e.city} and 50 miles around; lookalikes of past RASA guests.`, msg: `You weren’t supposed to see this yet: ${e.name}.`, must: `Up to ${money(spend(e))}, the 14 days before the event.`, refs: 'Story-first video, 9:16. No countdown clichés.' },
    content: { goal: 'Hype before, proof after.', who: 'Instagram, TikTok, 6 creators, press list.', msg: `The night ${e.city} talked about the next morning.`, must: 'Arrivals, the reveal, partner moments, guest reactions.', refs: 'Handheld, real, warm grain.' } }[k];
  Object.entries(v).forEach(([n, t]) => { if (f[n] && !f[n].value) f[n].value = t; }); });
form('pm-send', async (d, f) => { const e = ev(f.dataset.id), k = f.dataset.k, p = promo(e.id), again = p[k] === 'review';
  p.briefs = p.briefs || {}; p.briefs[k] = { ...d }; closeSheet();
  p[k] = 'brief'; S.assets.forEach(a => { if (a.pm === e.id + ':' + k) a.state = 'changes'; });
  log('promoter', `${again ? 'Sent changes on' : 'Briefed'} the ${NAMES[k].toLowerCase()} for ${e.name}`, e.id); trail(`${again ? 'Asked for changes on' : 'Briefed'} the ${NAMES[k].toLowerCase()} of ${e.name}`); save();
  toast(again ? 'Sent back to the creative team with your changes.' : 'Briefed. The creative team delivers a draft in about 2 working days.'); refresh(); });

/* ------------------------------------------------------------------ more ways to promote: add the tools an event needs */
const TOOLS = [['press', 'Press kit and PR', 'camera', 'Releases, a press list and interviews'], ['creators', 'Creators and influencers', 'star', 'Invite, brief and track creators'], ['email', 'Email and text', 'msg', 'Sent by Tabulah to opted-in guests'], ['partners', 'Partner co-marketing', 'hand', 'Sponsors post and send to their lists'], ['ooh', 'Posters and out of home', 'grid', 'Wild posting, billboards, screens'], ['deck', 'Presentation deck', 'file', 'A pitch or sponsor deck for this event'], ['referral', 'Referral links', 'users', 'Guests bring guests, tracked to the ticket'], ['radio', 'Podcast and radio', 'wave', 'Reads and interviews'], ['site2', 'Landing page variants', 'globe', 'Test two versions of the event site']];
const toolsCard = e => { const p = promo(e.id), on = p.tools || [];
  return `<section class="card rv" style="--i:5;margin-top:14px"><div class="ch"><h3>More ways to promote</h3><span class="fl"></span>${demoTag('Work in progress · coming to Studio')}</div><p class="muted" style="margin:0 0 14px">${sents('Add what this event needs. Each one gets a brief to RASA’s team and shows up here with its status.')}</p>
    ${on.length ? `<div class="grid g3" style="margin-bottom:12px">${on.map(id => { const t = TOOLS.find(x => x[0] === id); return t ? `<div class="pmt on"><span class="rb">${ic(t[2])}</span><div class="tx"><b>${t[1]}</b><small>${p['t-' + id] ? 'Briefed · with RASA' : 'Added · not briefed yet'}</small></div>${p['t-' + id] ? chip('With RASA', 'warn') : `<button class="btn sm" data-act="pm-tool-brief" data-id="${e.id}" data-t="${id}">Brief it</button>`}<button class="rb gx" data-act="pm-tool" data-id="${e.id}" data-t="${id}" aria-label="Remove ${t[1]}">${ic('x')}</button></div>` : ''; }).join('')}</div>` : ''}
    <div class="pmtools">${TOOLS.filter(t => !on.includes(t[0])).map(([id, l, i, d]) => `<button class="pmt" data-act="pm-tool" data-id="${e.id}" data-t="${id}"><span class="rb">${ic(i)}</span><span class="tx"><b>${l}</b><small>${d}</small></span>${ic('plus')}</button>`).join('')}</div></section>`; };
act('pm-tool', el => { const p = promo(el.dataset.id), t = el.dataset.t; p.tools = p.tools || []; const i = p.tools.indexOf(t); i < 0 ? p.tools.push(t) : p.tools.splice(i, 1); save(); if (i < 0) toast(`Added ${TOOLS.find(x => x[0] === t)[1]}. Brief it when you’re ready.`); refresh(); });
act('pm-tool-brief', el => { const e = ev(el.dataset.id), t = TOOLS.find(x => x[0] === el.dataset.t);
  sheet({ eyebrow: 'Brief: ' + t[1], title: esc(e.name), tag: demoTag('Demo: goes to RASA’s team'), body: `<p class="muted">${sents(`Tell RASA what ${t[1].toLowerCase()} should do for this event. Start with the goal, then who it’s for and the must-haves.`)}</p><form class="stack" data-form="pm-tool-send" data-id="${e.id}" data-t="${t[0]}"><textarea class="inp" name="b" rows="6" required autofocus placeholder="Goal, audience, must-haves, dates, references"></textarea><button class="btn pri" type="submit">${ic('up')}Send the brief</button></form>` }); });
form('pm-tool-send', (d, f) => { const e = ev(f.dataset.id), p = promo(e.id); p['t-' + f.dataset.t] = d.b; trail(`Briefed ${f.dataset.t} for ${e.name}`); save(); closeSheet(); toast('Briefed. RASA’s team replies with a plan and a price.'); refresh(); });

const NAMES = { site: 'Event site', ads: 'Ad set: 3 formats', content: 'Content plan' };
export function briefPromo(e, ks = ['site', 'ads', 'content']) { const p = promo(e.id); ks = ks.filter(k => !p[k]); ks.forEach(k => { p[k] = 'brief'; }); if (ks.length) { log('promoter', `Briefed the ${ks.map(k => NAMES[k].toLowerCase()).join(', ')} for ${e.name} to the creative team`, e.id); trail(`Briefed the promotion of ${e.name}`); } save(); return ks; }
export const promoState = e => PARTS.map(([k, l]) => [l, state(e, k)]);
const busy = async (el, text) => { const c = el.closest('.pm') || el; c.classList.add('working'); el.disabled = true; el.textContent = text; await wait(900); };
act('pm-brief', async el => { const e = ev(el.dataset.id), k = el.dataset.k, again = promo(e.id)[k] === 'review'; await busy(el, 'Sending the brief…'); promo(e.id)[k] = 'brief'; S.assets.forEach(a => { if (a.pm === e.id + ':' + k) a.state = 'changes'; }); log('promoter', `${again ? 'Sent changes on' : 'Briefed'} the ${NAMES[k].toLowerCase()} for ${e.name}`, e.id); trail(`${again ? 'Asked for changes on' : 'Briefed'} the ${NAMES[k].toLowerCase()} of ${e.name}`); save(); toast(again ? 'Sent back to the creative team with your changes.' : 'Briefed. The creative team delivers a draft in about 2 working days.'); refresh(); });
act('pm-all', async el => { const e = ev(el.dataset.id); await busy(el, 'Sending the briefs…'); briefPromo(e); toast('Briefed: site, ads and content. Nothing is published or spent until you approve.'); refresh(); });
act('pm-deliver', el => {
  const e = ev(el.dataset.id), k = el.dataset.k, tag = e.id + ':' + k, own = e.org || (kind() === 'hq' ? 'hq' : e.client || acctId());
  promo(e.id)[k] = 'review';
  const had = S.assets.find(a => a.pm === tag);
  if (had) { had.v++; had.state = 'waiting'; } else S.assets.unshift({ id: nextId('r'), ev: e.id, pm: tag, name: NAMES[k], img: e.hero || e.img, v: 1, state: 'waiting', due: 'This week', comments: [] });
  if (k === 'ads' && !e.org && !S.approvals.some(a => a.pm === tag)) S.approvals.unshift({ id: nextId('a'), for: own, ev: e.id, pm: tag, title: `Ad spend: ${money(spend(e))}`, detail: 'Meta and TikTok · 14 days · starts when the creative is approved', who: 'Promoter agent', state: 'waiting', kind: 'budget' });
  log('creative', `Delivered the ${NAMES[k].toLowerCase()} for ${e.name}`, e.id); trail(`Delivered the ${NAMES[k].toLowerCase()} of ${e.name} for review`); save(); toast(k === 'ads' ? 'Delivered. The client approves the creative and the spend.' : 'Delivered for the client to approve.'); refresh();
});
act('pm-approve', el => { const e = ev(el.dataset.id), k = el.dataset.k, tag = e.id + ':' + k; promo(e.id)[k] = 'approved'; [...S.assets, ...S.approvals].forEach(a => { if (a.pm === tag) a.state = 'approved'; }); trail(`Approved the ${NAMES[k].toLowerCase()} of ${e.name}`); save(); refresh(); });
act('pm-live', el => { const e = ev(el.dataset.id), k = el.dataset.k; promo(e.id)[k] = 'live'; log('promoter', k === 'site' ? `Published the event site for ${e.name}` : `Launched the ads for ${e.name}`, e.id); save(); toast(k === 'site' ? `The site is live. “${cta(e)}” goes to Tabulah.` : 'The ads are running.'); refresh(); });
act('pm-export', el => { const e = ev(el.dataset.id); S.files.unshift({ id: nextId('f'), ev: e.id, name: `${e.name} ad pack.zip`, kind: 'Ad pack', size: '18 MB', when: 'Just now', acct: acctId(), internal: false }); save(); toast('Ad pack saved to the event’s files: 3 formats, copy and tracking links.'); });
act('pm-hand', el => { const e = ev(el.dataset.id), p = promo(e.id); if (p.handed) return toast('Already in Tabulah as a draft.'); p.handed = true; log('promoter', `Handed the email copy for ${e.name} to Tabulah`, e.id); save(); toast('In Tabulah as a draft campaign. Ophelia picks the audience and it sends from there.'); refresh(); });

// the small version, for a home page and the agent
export const promoCard = (e, i = 5) => card('Promote ' + esc(e.name.split(':')[0]), `${promoState(e).map(([l, s]) => `<div class="li"><div class="tx"><b>${l}</b></div>${stChip(s)}</div>`).join('')}<a class="btn pri" style="margin-top:12px;width:100%;justify-content:center" href="#/promote/${e.id}">${ic('spark')}Open Promote</a>`, '" data-w="drop', i);
hooks.promoCard = promoCard;
hooks.tabCard = tabCard;

/* ------------------------------------------------------------------ the one Tabulah page */
const RUNS = hq => [
  ['ticket', 'Tickets, tables and payouts', hq ? '3 events on sale · payouts weekly' : '409 of 450 sold for Solstice · next payout Friday'],
  ['users', 'Guest profiles and segments', hq ? '214K profiles · 38% come back' : '1,210 guests · 44% came back'],
  ['msg', 'Email, text and automations', hq ? '4 automations scheduled' : '1 draft, 1 scheduled, 1 sent'],
  ['star', 'Loyalty, upsells and memberships', hq ? 'RASA Pass · 3 tiers' : 'Friend, Regular, Family'],
  ['bell', 'Presales and waitlists', hq ? '9,060 on waitlists' : '212 waiting for the final release'],
  ['scan', 'Check-in at the door', hq ? 'Nights of Wonder: live tonight' : 'Door app ready for Dec 21'],
];
const tabulah = {
  bg: 'img/bg-audience.webp', crumb: () => 'On Tabulah',
  render() {
    const hq = kind() === 'hq', evs = scoped(), s = evs.find(e => e.sold) || evs[0], sold = evs.filter(e => e.sold && e.spent && pnl(e).margin != null);
    const stats = hq ? `${stat('214K', 'Guest profiles')}${stat('38%', 'Come back to another edition', '+4 pts year on year', true)}${stat('$94', 'Average order')}${stat(num(evs.filter(listed).length), 'Events listed')}`
      : `${stat(num(s?.sold || 0), 'Tickets sold', '+46 today', true)}${stat(money(rev(s || {})), 'Gross sales')}${stat(pct(s?.returning || 0), 'Returning guests')}${stat(num(212), 'On the waitlist')}`;
    return `${head('Sold on Tabulah', 'Tickets and guests', 'live in Tabulah.', 'Studio reads the numbers a producer plans around and links out for the rest. It never sells a ticket, messages a guest or scans a door.', out(`${ic('plug')}Open Tabulah`, 'btn pri'))}
    <div class="grid g4 keep2 rv" data-w="stats" style="--i:1">${stats}</div>
    <div class="grid g3" style="margin-top:14px">
      ${card('What Tabulah runs', RUNS(hq).map(([i, t, n]) => `<a class="li er" href="${TAB}" target="_blank" rel="noopener"><span class="rb">${ic(i)}</span><div class="tx"><b>${t}</b><small>${n}</small></div>${ic('right')}</a>`).join(''), 'span2', 2)}
      ${card('Ask Ophelia', `<p class="muted" style="margin:0 0 12px">${sents('Sales forecasts, segments and who to message are Ophelia’s job, inside Tabulah. Ask Studio’s crew about those and it sends you to her.')}</p>${out(`${ic('spark')}Open Ophelia`, 'btn')}<p class="mono muted" style="margin:18px 0 8px">Studio adds</p>${[['Production', '#/production'], ['Budget and costs', '#/budget'], ['Site, ads and content', '#/promote']].map(([t, h]) => `<a class="li er" href="${h}"><div class="tx"><b>${t}</b></div>${ic('right')}</a>`).join('')}`, '', 3)}
    </div>
    <div class="grid g3" style="margin-top:14px">
      ${card('Profit per event', sold.length ? sold.slice(0, 4).map(e => { const p = pnl(e), pr = p.profit; return `<div class="pk"><div class="fl"><b>${esc(e.name)}</b><small>${money(p.tickets)} in on Tabulah${p.sponsors ? ` · ${money(p.sponsors)} from sponsors` : ''} · ${money(e.spent)} spent in Studio${p.share ? ` · ${money(p.share)} venue share` : ''}</small></div><span class="n" style="color:${pr < 0 ? '#ffb3c1' : 'var(--good)'}">${pr < 0 ? '−' : '+'}${money(Math.abs(pr))}<small style="display:block;font-size:11px;opacity:.7;text-align:right">${pct(p.margin)} margin</small></span></div>`; }).join('') + `<p class="muted" style="font-size:12.5px;margin:12px 0 0">${sents('Tabulah knows what came in. Studio knows what it cost. Only together do you see the profit.')}</p>` : '<p class="muted" style="margin:0">Appears once an event has sales and costs.</p>', 'span2', 4)}
      ${card('Your listings', evs.filter(e => e.stage !== 'done').slice(0, 5).map(e => `<a class="li er" href="#/event/${e.id}${hq ? '/overview' : ''}"><div class="tx"><b>${esc(e.name)}</b><small>${esc(where(e))}</small></div>${chip(listed(e) ? 'Listed' : 'Not listed', listed(e) ? 'good' : '')}</a>`).join(''), '', 5)}
    </div>`;
  },
};
reg(['hq', 'organizer'], 'tabulah', tabulah);
// the pages that used to repeat Tabulah now all land on the one summary
['sales', 'audience', 'campaigns', 'loyalty', 'drops', 'live'].forEach(id => { ROUTES.organizer[id] = tabulah; });
['audience', 'drops'].forEach(id => { ROUTES.hq[id] = tabulah; });

/* ------------------------------------------------------------------ event creators: the event page is the production */
ROUTES.organizer.event = { bg: null, crumb: p => ev(p[0])?.name || 'Event',
  render(p) { const e = ev(p[0]), d = Math.max(0, daysTo(e.date)), est = e.budget || Math.round(e.guests * 62 / 500) * 500, sp = e.spent || 0;
    return `${arriveNote(e)}<section class="hero rv"><img src="${e.hero || e.img}" alt=""><div class="in"><span class="st"><i></i>${listed(e) ? (e.sold ? 'On sale on Tabulah' : 'Listed on Tabulah') : 'In production'}</span><h2>${esc(e.name)}</h2><div class="meta">${chip(day(e.date, true))}${chip(e.city)}${chip(num(e.guests) + ' capacity')}${chip(d + ' days to go')}</div></div></section>
    <div class="grid g3" style="margin-top:14px">
      ${card('Production', `<div class="row" style="margin-bottom:8px"><span class="fl muted">Committed ${money(sp)} of ${money(est)}</span><b>${pct(sp / est)}</b></div>${bar(sp / est, 'holo')}${[['Budget builder', '#/budget', 'cash'], ['Production map', '#/production', 'grid'], ['Venues', '#/venues', 'pin'], ['Talent', '#/talent', 'star']].map(([t, h, i]) => `<a class="li er" href="${h}"><span class="rb">${ic(i)}</span><div class="tx"><b>${t}</b></div>${ic('right')}</a>`).join('')}`, '', 2)}
      ${promoCard(e, 3)}
      ${tabCard(e, 4)}
    </div><p class="mono muted" style="margin:26px 4px 10px">Customize</p>${setupPanel(e)}`; } };
