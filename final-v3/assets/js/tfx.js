// RASA World, Tabulah feature scenes (owner, 2026-12-09: the six feature images were cropped and flat; "make them better and
// better fit", keep the real screens, "write your message could be an animation of someone writing", "the phones could move").
// Each <… data-tfx="rsvp|passes|profiles|engage|message|upsell|checkin|platform"> becomes a small live mockup built from the platform's real
// screens and copy, drawn in the site's fonts and colours. Everything sits inside the frame (nothing is cropped), it animates
// only while on screen, and reduced motion gets a still, finished frame. Styles: assets/css/tfx.css (loaded from here).
(() => {
  const me = document.querySelector('script[src*="assets/js/tfx.js"]');
  const ROOT = me ? me.getAttribute('src').split('assets/js/tfx.js')[0] : '';
  const IMG = ROOT + '../final/assets/img/final/';
  if (!document.querySelector('link[href*="assets/css/tfx.css"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ROOT + 'assets/css/tfx.css?r=8'; document.head.appendChild(l);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const check = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.6 11.5 12.5 4.8"/></svg>';
  const grad = id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9e1ff"/><stop offset=".5" stop-color="#b49cff"/><stop offset="1" stop-color="#ffc9a8"/></linearGradient></defs>`;
  let gid = 0;

  const TIERS = [['General admission', '$45', ['Entry to the main floor', 'Access to every bar', 'Free coat check', 'Your pass in the app'], 'Standard'],
    ['VIP upgrade', '$120', ['Skip the lines with priority entry', 'Relax in premium heated lounges', 'Enjoy exclusive private bars', 'Access VIP-only restrooms'], '&#9733; Most popular'],
    ['Backstage upgrade', '$350', ['Meet the artists after the show', 'A private backstage lounge', 'A dedicated host all night', 'Bottle service included'], 'Limited · 12 left']];
  const GUESTS = [['YO', 'Yasmin Obando Osorio', 'yasmin.o@icloud.com', '#e8d96a'], ['LD', 'Lucero Diaz', 'luna@lucerod.co', '#9b6bff'], ['DF', 'Dominque Faubert', 'dominque@fau.com', '#7fd6a0'], ['MY', 'Mia Yanez', 'my.57yan@gmail.com', '#c86bff'], ['PD', 'Phoebe Davis', 'phoebe.davis@me.com', '#5fd3c4'], ['SC', 'Stevie Corso', 'stevie@corso.studio', '#53c27c'], ['SL', 'Silvana Luque', 'silvana@luque.mx', '#d06bd9'], ['EM', 'Elnaz Moghaddam', 'elnaz@berkle.io', '#8f7bff'], ['AN', 'Abbie Winn Neumayer', 'abbie@winn.co', '#6bd19a'], ['GP', 'Greta Post', 'greta@post.agency', '#c8a2ff'], ['DJ', 'Danica Johnson', 'danica.j@gmail.com', '#ff7a6b'], ['JS', 'Julie Sootman', 'julie@sootman.com', '#58c9b8']];
  const row = ([i, n, e, c]) => `<li><b style="--c:${c}">${i}</b><span>${n}</span><i>${e}</i></li>`;

  // one phone for the whole site (owner, 2026-12-09: "the same cell phone mock-ups across the whole site", like the check-in one):
  // the same bezel, island and status bar, here showing the guest app (dark) with a real event poster.
  const appPhone = (cls, poster, t, d, btn, alt) => `
      <div class="x-phone x-app ${cls}"><span class="x-island"></span><p class="x-status">9:41</p>
        <p class="x-apph"><i class="x-burg"></i><span class="logo"></span><i class="x-shr"></i></p>
        <img class="x-poster" src="${IMG}tabulah/fx/poster-${poster}.webp" alt="" loading="lazy" decoding="async">
        <p class="x-et">${t}</p><p class="x-ed">${d}</p>
        <p class="x-inv"><b>A</b>Antonella has invited you to join</p>
        <p class="x-btn${alt ? ' x-alt' : ''}"><span class="x-p1">${btn}</span>${alt ? `<span class="x-p2">${check}Pass added</span>` : ''}</p></div>`;
  const phones3 = () => `
      <div class="x-floor"></div>
      ${appPhone('a1', 'rave', '100 Thieves LAN Rave', 'October 4 · Los Angeles', 'Event has ended')}
      ${appPhone('a3', 'miss', 'Miss Sixty x Mowalola', 'December 12 · Los Angeles', 'Request access')}
      ${appPhone('a2', 'aston', 'Galpin Aston Martin', 'October 17 · Los Angeles', 'Buy pass', 1)}`;

  const S = {
    rsvp: () => `${phones3()}
      <p class="x-chip x-pop"><span class="x-ok">${check}</span><span><b>RSVP confirmed</b><i>Galpin Aston Martin · Oct 17</i></span></p>`,

    passes: () => phones3(),

    profiles: () => `
      <div class="x-panel x-crm">
        <p class="x-bar"><span class="x-dot"></span>RASA x Seaspice<em>Approved invites</em><span class="x-pill">1,061 contacts</span></p>
        <p class="x-th"><span>Name</span><span>Email</span></p>
        <div class="x-list"><ul>${GUESTS.map(row).join('')}</ul><ul aria-hidden="true">${GUESTS.map(row).join('')}</ul></div>
      </div>
      <div class="x-prof"><img src="${IMG}tabulah/fx/av-jennifer.webp" alt="" loading="lazy"><b>Jennifer Guzman</b><i>12 events · Miami, LA</i></div>
      <div class="x-tiers x-tags4"><span class="x-tier">VIP</span><span class="x-tier">Press</span><span class="x-tier">PR</span><span class="x-tier">Influencer</span></div>`,

    engage: () => {
      const node = (cls, t, sub, a, b, c) => `<div class="x-node ${cls}"><p class="x-nt">${t}<span>Edit</span></p><p class="x-ns">${sub}</p><p class="x-prog"><i></i></p><p class="x-stats"><span><b>${a}</b>Sent</span><span><b>${b}</b>Opened</span><span><b>${c}</b>Converted</span></p></div>`;
      return `
      <div class="x-panel x-flow">
        <aside class="x-side"><p class="x-ws"><span class="x-dot"></span>F1 Miami</p><p class="x-nav">Dashboard</p><p class="x-nav">Patrons</p><p class="x-nav">Touchpoints</p><p class="x-nav on">Marketing campaigns</p>
          <p class="x-tk">Tags</p><p class="x-tg"><i style="--c:#8f7bff"></i>GA ticket holder<b>210</b></p><p class="x-tg"><i style="--c:#5fd3c4"></i>VIP ticket holder<b>83</b></p><p class="x-tg"><i style="--c:#ffc9a8"></i>Table package<b>12</b></p><p class="x-tg"><i style="--c:#c86bff"></i>Noted interest<b>23</b></p></aside>
        <p class="x-ft">Marketing campaigns <span>Add node</span></p>
        <svg class="x-wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M60 25 H66"/><path d="M60 67 H66"/><path d="M44.5 36 V56"/><path class="x-run" d="M60 25 H66"/><path class="x-run" d="M44.5 36 V56"/><path class="x-run" d="M60 67 H66"/></svg>
        ${node('n1', 'Influencers', 'SMS outreach · Sep 1', 100, 20, 35)}
        ${node('n2', 'Influencers', 'Retargeting · Sep 5', 100, 20, 35)}
        ${node('n3', 'VIPs', 'SMS outreach · Sep 1', 100, 20, 35)}
        ${node('n4', 'VIPs', 'Retargeting · Sep 5', 100, 20, 35)}
      </div>`;
    },

    message: () => {
      const a = 'g' + (++gid), b = 'g' + (++gid);
      return `
      <svg class="x-ico x-bub" viewBox="0 0 64 64" aria-hidden="true">${grad(a)}<path fill="url(#${a})" d="M32 8c14.4 0 26 9.6 26 21.5S46.4 51 32 51c-2.6 0-5.1-.3-7.5-.9L13 56l2.6-10.2C9.7 41.9 6 36 6 29.5 6 17.6 17.6 8 32 8z"/><circle cx="21" cy="30" r="3.6" fill="#141218"/><circle cx="32" cy="30" r="3.6" fill="#141218"/><circle cx="43" cy="30" r="3.6" fill="#141218"/></svg>
      <svg class="x-ico x-env" viewBox="0 0 64 64" aria-hidden="true">${grad(b)}<rect x="6" y="14" width="52" height="36" rx="5" fill="url(#${b})"/><path d="M8 17l24 18 24-18" fill="none" stroke="#141218" stroke-width="3" stroke-linejoin="round"/></svg>
      <img class="x-av" src="${IMG}tabulah/fx/av-javier.webp" alt="" loading="lazy">
      <div class="x-compose"><p class="x-to">To <b>Javier Fraire</b><span>SMS</span></p><p class="x-type"><span class="x-txt"></span><i class="x-caret"></i></p><p class="x-send">Send message</p></div>
      <p class="x-chip x-sent"><span class="x-ok">${check}</span><span><b>Delivered</b><i>Read 2 min later</i></span></p>`;
    },

    upsell: () => {
      const a = 'g' + (++gid), [t, p, l, bd] = TIERS[1];
      return `
      <div class="x-tiers"><span class="x-tier">General</span><span class="x-tier on">VIP</span><span class="x-tier">Backstage</span></div>
      <div class="x-up">
        <p class="x-uh">Upgrade experience</p>
        <div class="x-offer"><p class="x-badge">${bd}</p><div class="x-oc"><p class="x-ot"><span>${t}</span><b>${p}</b></p>
          <ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>
          <p class="x-buy"><span class="x-b1">Purchase</span><span class="x-b2">${check}Upgraded</span></p></div>
      </div>
      <svg class="x-ico x-arrow" viewBox="0 0 64 64" aria-hidden="true">${grad(a)}<path fill="url(#${a})" d="M40 6l16 20H46v32H34V26H24z"/><path fill="url(#${a})" opacity=".6" d="M18 26l11 13h-7v19h-8V39H7z"/></svg>`;
    },

    checkin: () => `
      <div class="x-modal"><p class="x-pass">Pass #102384900<span>&times;</span></p><p class="x-mt">Ready to check in?</p>
        <p class="x-f"><i>Access type</i>Early Bird Access</p><p class="x-f"><i>Name</i>Javier Fraire</p><p class="x-f"><i>Email</i>javier@rasa.world</p>
        <p class="x-ci"><span class="x-c1">Check in</span><span class="x-c2">${check}Checked in</span></p><p class="x-cancel">Cancel</p></div>
      <div class="x-phone"><span class="x-island"></span><p class="x-status">8:30</p>
        <div class="x-card" style="--bg:url('${new URL(IMG + 'venues/pier-play-la-9.webp', location.href).href}')"><p class="x-ch"><span class="logo"></span><span><i>Member code</i>23JDS21D</span></p>
          <p class="x-ev"><i>Next event</i>Pier Play<em>March 16th</em></p><p class="x-nm"><i>Name</i>Tristan Petit</p></div>
        <div class="x-nfc"><span class="x-ring r1"></span><span class="x-ring r2"></span><span class="x-ring r3"></span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3.5" width="10" height="17" rx="2.2"/><path d="M10.5 6h3"/></svg></div>
        <p class="x-hold">Hold near reader</p></div>
      <p class="x-chip x-ver"><span class="x-ok">${check}</span><span><b>Pass verified</b><i>Smart check-in · 0.4s</i></span></p>`,
  };

  // the platform (owner, 2026-12-09: "redo and animate the mock-up of the platform... full screen... with all the information"):
  // the real LA Fashion Week dashboard, rebuilt live. Numbers count up, charts grow, an automation runs, guests check in.
  S.platform = () => {
    const bars = (rows, max) => rows.map(([k, v]) => `<li><span>${k}</span><i><b style="--w:${(v / max * 100).toFixed(1)}%"></b></i><em>${v.toLocaleString('en-US')}</em></li>`).join('');
    const sales = [38, 52, 46, 70, 64, 88, 76, 94, 82, 100, 90, 72];
    const spend = [['Clara Mendoza', '$4,820'], ['Sophia Reynolds', '$3,960'], ['Lucas Turner', '$3,410'], ['Mia Johnson', '$2,880'], ['Ethan Caldwell', '$2,640']];
    return `
      <div class="p-win">
        <aside class="p-side">
          <div class="p-ev"><span class="logo"></span><b>LA Fashion Week</b><i>Returning Fall 2026</i></div>
          <p class="p-nav on">Dashboard</p><p class="p-nav">Approved invites</p><p class="p-nav">Pending invites</p><p class="p-nav">Tracking links</p><p class="p-nav">Guest lists</p><p class="p-nav">Campaigns</p>
          <div class="p-oph"><p class="p-ok"><span class="x-dot"></span>Ophelia</p><p class="p-sug">38 VIPs from last season haven't bought yet. Send them early access?</p><p class="p-ap"><span>Approve</span><i>Later</i></p></div>
        </aside>
        <div class="p-main">
          <p class="p-top"><span class="p-h">Dashboard</span><span class="p-live"><i></i>Live · NeueHouse, Hollywood</span></p>
          <p class="p-acts"><span>Identify VIPs</span><span>Create segment</span><span>Analyze engagement</span><span>Message by interest</span><span>Export audience</span></p>
          <div class="p-kpis">
            <div><i>Revenue</i><b data-n="43400" data-p="$">$0</b><em>+8% since yesterday</em></div>
            <div><i>Tickets sold</i><b data-n="1350">0</b><em class="p-pr"><s></s></em><small>of 1,500</small></div>
            <div><i>Checked in</i><b data-n="812" data-live="1">0</b><em>live at the door</em></div>
            <div><i>Returning guests</i><b data-n="60" data-s="%">0%</b><em>40% new</em></div>
          </div>
          <div class="p-grid">
            <section class="p-card p-sales"><p class="p-ct">Sales performance<span>Apr 20 - Apr 25</span></p><div class="p-cols">${sales.map((v, i) => `<i style="--h:${v}%;--d:${i * 60}ms"></i>`).join('')}</div><p class="p-legend"><span>GA <b>1,350</b></span><span>VIP <b>505</b></span><span>VVIP <b>120</b></span><span>Tables <b>24</b></span></p></section>
            <section class="p-card"><p class="p-ct">Location distribution</p><ul class="p-bars">${bars([['Los Angeles', 980], ['Miami', 759], ['New York', 605], ['San Francisco', 380], ['Other', 320]], 980)}</ul></section>
            <section class="p-card p-auto"><p class="p-ct">Automations</p><ul>
              <li><span class="p-tag">Tier 1</span>VIP early access<em class="p-run">Running</em></li>
              <li><span class="p-tag">Email</span>Campaign · Apr 29<em>Scheduled</em></li>
              <li><span class="p-tag">SMS</span>Day-of reminder · May 1<em>Scheduled</em></li>
              <li><span class="p-tag">Presale</span>Friends list · Apr 25<em class="p-sent">Sent</em></li>
              <li><span class="p-tag">SMS</span>Lineup drop · Apr 20<em class="p-sent">Sent</em></li></ul></section>
            <section class="p-card"><p class="p-ct">Top spenders</p><ol class="p-list">${spend.map(([n, v], i) => `<li><b>${i + 1}</b>${n}<em>${v}</em></li>`).join('')}</ol></section>
            <section class="p-card"><p class="p-ct">Top occupations</p><ul class="p-bars">${bars([['Fashion', 1054], ['Tech', 850], ['Marketing', 540], ['Finance', 300], ['Other', 250]], 1054)}</ul></section>
            <section class="p-card p-feed"><p class="p-ct">Check-ins<span class="p-live"><i></i>now</span></p><ul class="p-in"></ul></section>
          </div>
        </div>
      </div>
      ${appPhone('p-phone', 'lafw', 'LAFW', 'Saturday, May 3 · NeueHouse', 'Buy pass')}
      <div class="p-gc p-gc1"><img src="${IMG}tabulah/fx/av-jennifer.webp" alt="" loading="lazy"><b>Clara Mendoza</b><p><span>VIP</span><span>Press</span></p></div>
      <div class="p-gc p-gc2"><b>8</b><span><i>Events attended</i><em>Miami · New York</em></span></div>
      <div class="p-gc p-gc3"><i>Invited by</i><b>Sophia Reynolds</b><em>24 guests</em></div>`;
  };
  const GUEST_IN = [['Clara Mendoza', 'VIP'], ['Jennifer Guzman', 'Press'], ['Javier Fraire', 'Early bird'], ['Sophia Reynolds', 'VVIP'], ['Lucas Turner', 'GA'], ['Mia Yanez', 'Influencer'], ['Phoebe Davis', 'Table 12'], ['Ethan Caldwell', 'VIP']];
  const platform = el => {
    const nums = [...el.querySelectorAll('[data-n]')], feed = el.querySelector('.p-in');
    let raf = 0, tk = null, gi = 0, live = false;
    const fmt = (v, b) => (b.dataset.p || '') + Math.round(v).toLocaleString('en-US') + (b.dataset.s || '');
    const count = () => { const t0 = performance.now(); const go = now => { const q = Math.min(1, (now - t0) / 1600), e = 1 - Math.pow(1 - q, 3);
      nums.forEach(b => { b.textContent = fmt(+b.dataset.n * e, b); }); if (q < 1 && live) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); };
    const add = () => { const [n, tag] = GUEST_IN[gi++ % GUEST_IN.length]; const li = document.createElement('li');
      li.innerHTML = `<b>${n.split(' ').map(w => w[0]).join('')}</b><span>${n}</span><em>${tag}</em>`; feed.prepend(li);
      while (feed.children.length > 5) feed.lastElementChild.remove();
      const c = nums.find(b => b.dataset.live); if (c) { c.dataset.n = +c.dataset.n + 1; c.textContent = fmt(+c.dataset.n, c); } };
    for (let i = 0; i < 4; i++) add();
    // the guest's phone goes through the events on the site (owner: "que vaya cambiando")
    const ph = el.querySelector('.p-phone'), EV = [['lafw', 'LAFW', 'Saturday, May 3 · NeueHouse', 'Buy pass'], ['aston', 'Galpin Aston Martin', 'October 17 · Los Angeles', 'Buy pass'],
      ['miss', 'Miss Sixty x Mowalola', 'December 12 · Los Angeles', 'Request access'], ['rave', '100 Thieves LAN Rave', 'October 4 · Los Angeles', 'Join waitlist']];
    let ei = 0, pk = null;
    EV.forEach(([k]) => { const im = new Image(); im.src = IMG + 'tabulah/fx/poster-' + k + '.webp'; });
    // the guest cards change with the event (owner, 2026-12-10)
    const GC = [['Clara Mendoza', 'jennifer', ['VIP', 'Press'], 8, 'Miami · New York', 'Sophia Reynolds', 24], ['Javier Fraire', 'javier', ['VIP', 'Early bird'], 5, 'Los Angeles · Monaco', 'Lucas Turner', 12],
      ['Jennifer Guzman', 'jennifer', ['Press', 'Influencer'], 11, 'Paris · Milan', 'Mia Yanez', 31], ['Ethan Caldwell', 'javier', ['GA', 'Creator'], 3, 'Los Angeles · San Diego', 'Phoebe Davis', 9]];
    ['jennifer', 'javier'].forEach(a => { const im = new Image(); im.src = IMG + 'tabulah/fx/av-' + a + '.webp'; });
    const swap = () => { if (!ph) return; ph.classList.add('swap'); el.querySelectorAll('.p-gc').forEach(g => g.classList.add('swap')); setTimeout(() => { const [k, t, d, b] = EV[++ei % EV.length];
      const [gn, av, tg, ne, nc, inv, ng] = GC[ei % GC.length], q = c => el.querySelector(c);
      q('.p-gc1 img').src = IMG + 'tabulah/fx/av-' + av + '.webp'; q('.p-gc1 b').textContent = gn; q('.p-gc1 p').innerHTML = tg.map(t => `<span>${t}</span>`).join('');
      q('.p-gc2 b').textContent = ne; q('.p-gc2 em').textContent = nc; q('.p-gc3 b').textContent = inv; q('.p-gc3 em').textContent = ng + ' guests';
      el.querySelectorAll('.p-gc').forEach(g => g.classList.remove('swap'));
      ph.querySelector('.x-poster').src = IMG + 'tabulah/fx/poster-' + k + '.webp'; ph.querySelector('.x-et').textContent = t; ph.querySelector('.x-ed').textContent = d; ph.querySelector('.x-p1').textContent = b;
      ph.classList.remove('swap'); }, 380); };
    return { on() { if (live) return; live = true; count(); tk = setInterval(add, 2300); pk = setInterval(swap, 4200); }, off() { live = false; cancelAnimationFrame(raf); clearInterval(tk); clearInterval(pk); }, still() { nums.forEach(b => b.textContent = fmt(+b.dataset.n, b)); } };
  };

  const MSG = ['Hey Javier, your table at Pier Play is ready.', 'Doors open at 9. Want to add a bottle on us?', 'Your VIP pass is in the app. See you tonight.'];
  const typer = el => {
    const out = el.querySelector('.x-txt'); let k = 0, i = 0, t = null, live = false;
    const step = () => {
      if (!live) return;
      const m = MSG[k % MSG.length];
      if (i <= m.length) { out.textContent = m.slice(0, i++); t = setTimeout(step, 38 + Math.random() * 60); return; }
      el.classList.add('sent');
      t = setTimeout(() => { el.classList.remove('sent'); out.textContent = ''; i = 0; k++; t = setTimeout(step, 500); }, 2600);
    };
    return { on() { if (live) return; live = true; step(); }, off() { live = false; clearTimeout(t); } };
  };

  // upsells: the guest moves General > VIP > Backstage, and the offer, its price and the button follow each step
  const upsell = el => {
    const tiers = [...el.querySelectorAll('.x-tier')], oc = el.querySelector('.x-oc'), bd = el.querySelector('.x-badge'), up = el.querySelector('.x-up');
    let i = 1, t1 = null, t2 = null, t3 = null, live = false;
    const show = () => { const [t, p, l, b] = TIERS[i]; tiers.forEach((x, k) => x.classList.toggle('on', k === i));
      oc.innerHTML = `<p class="x-ot"><span>${t}</span><b>${p}</b></p><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`; bd.innerHTML = b; el.querySelector('.x-b2').innerHTML = check + (i ? 'Upgraded' : 'Purchased'); };
    const step = () => { if (!live) return;
      up.classList.add('swap'); el.classList.remove('bought', 'lift');
      t1 = setTimeout(() => { i = (i + 1) % 3; show(); up.classList.remove('swap'); void el.offsetWidth; el.classList.add('lift'); }, 260);
      t2 = setTimeout(() => el.classList.add('bought'), 2000);
      t3 = setTimeout(step, 3600); };
    return { on() { if (live) return; live = true; t3 = setTimeout(step, 1600); t2 = setTimeout(() => el.classList.add('bought'), 900); },
      off() { live = false; [t1, t2, t3].forEach(clearTimeout); el.classList.remove('bought'); }, still() { i = 1; show(); } };
  };

  const build = el => {
    const kind = el.dataset.tfx; if (!S[kind] || el.dataset.tfxOn) return;
    el.dataset.tfxOn = '1';
    el.classList.add('tfx', 'tfx-' + kind);
    el.innerHTML = `<div class="tfx-in">${S[kind]()}</div>`;
    const ty = kind === 'message' ? typer(el) : kind === 'platform' ? platform(el) : kind === 'upsell' ? upsell(el) : null;
    if (reduced) { el.classList.add('still'); if (kind === 'message') el.querySelector('.x-txt').textContent = MSG[0]; if (ty && ty.still) ty.still(); return; }
    new IntersectionObserver(es => es.forEach(e => {
      el.classList.toggle('on', e.isIntersecting);
      if (ty) e.isIntersecting ? ty.on() : ty.off();
    }), { rootMargin: '80px' }).observe(el);
  };
  const go = () => document.querySelectorAll('[data-tfx]').forEach(build);
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', go) : go();
  if ('MutationObserver' in window) { const mo = new MutationObserver(go); mo.observe(document.documentElement, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 15000); }
})();
