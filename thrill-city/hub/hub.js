// Thrill City 2027 brand hub. One list of sections; pictures come from ../campaign/out, ../brand/img and the other pieces' own out folders.
const C = (n) => `../campaign/out/${n}.jpg`;
const I = (n) => `../brand/img/${n}.jpg`;
const fig = (src, name, note = '') => `<figure style="--a:${/story/i.test(note) ? .5625 : .8}"><img loading="lazy" src="${src}" alt="${name}"><figcaption><b>${name}</b><span>${note}</span></figcaption></figure>`;
const vid = (src, name, note = '', poster = '', ar = '1 / 1') => `<figure><video src="${src}"${poster ? ` poster="${poster}"` : ''} style="aspect-ratio:${ar}" muted loop playsinline autoplay preload="metadata"></video><figcaption><b>${name}</b><span>${note}</span></figcaption></figure>`;
const site = (href, shot, name, line, tag) => `<a class="site" href="${href}"><div class="shot"><img loading="lazy" src="shots/${shot}.jpg" alt="${name}"></div><h4>${name}</h4><p>${line}</p><p class="m">${tag} ↗</p></a>`;
const head = (n, id, title, intro) => `<div class="sh"><p class="m">${n}</p><h2>${title}</h2>${intro ? `<p>${intro}</p>` : ''}</div>`;

const PHOTOS = ['neon-loop-moon', 'eclipse-palms', 'chrome-grip', 'poppy-la', 'bubble', 'cherries-red', 'ferris-vinyl', 'bumper-car', 'moth', 'star-sky', 'helmet', 'fairy-swing', 'speaker-coaster', 'red-boots', 'snake', 'carousel-horse', 'headphones', 'crowd-rainbow', 'scream', 'couple', 'prism-rider', 'poppy-track', 'island-pink', 'cherries-pink'];
const WIDE = ['w-loop-stage', 'w-eclipse-red', 'w-lilac-clouds', 'w-crystal-moon', 'w-galaxy', 'w-jungle', 'w-ocean', 'w-saturn'];
const ASIDE = [['bear', 'Bear'], ['dogs', 'Dogs']];
const SALE = [['o-live', 'Presale is live'], ['o-24', '24 hours left'], ['o-tier', 'Tier moved'], ['o-sale', 'On sale now'], ['o-low', 'Last tickets'], ['o-out', 'Sold out']];
// one true line per 2025 artist, from brand/data/artists.json
const PAST = [
  ['Liquid PXL', 'LED sculpture · Los Angeles', 'Electric Dandelions: LED sculptures up to 28 feet tall, first shown at Burning Man in 2016 and touring since.'],
  ['Olivia Steele', 'Neon text · Mexico City and Berlin', 'Handwritten neon phrases such as “This Is Just The Beginning” and “Stay Present”.'],
  ['Maejor', 'Sound', 'Vibration Forest, the area where Rhye opened the night in 2025. Music tuned to 432 Hz and 528 Hz.'],
  ['Secular Sabbath', 'Ambient music · Los Angeles', 'A calm room inside the park: ambient sets, vibration therapy mattresses and silent-disco headphones.'],
  ['Punkmetender', 'Street art', '3D butterfly murals. Painted the gold Rivian R1S art car live before the festival.'],
];

const SECTIONS = [
  ['new', 'New', () => `${head('New · December 24', 'new', 'A second type system, <br>and a page with everything', 'This round adds a heavier, condensed type for sites, flyers and films, one-screen launch pages for each moment of the sale, a campaign page that opens with phrases, four live 3D scenes, seven more films, and one page that lists every piece with its link.')}
    <div class="g g4">
      ${site('../all/', 'all', 'Everything', 'Every site, page, film, scene and flyer, with all the links to copy.', 'Start here')}
      ${site('../v7/', 'v7', 'v7 · Poster', 'Giant condensed capitals with films inside the headline.', 'Version 7')}
      ${site('../v8/', 'v8', 'v8 · Countdown', 'Colour blocks, wide type and a presale countdown.', 'Version 8')}
      ${site('../launch/all.html', 'launch', 'Launch pages', 'One screen, one film, one giant word. Eight moments of the sale.', 'Promo pages')}
      ${site('../enter/?intro=1', 'enter', 'Enter', 'Opens with phrases, asks what you came for, ends on the presale form. Five offers.', 'Campaign')}
      ${site('../lab/', 'lab', '3D lab', 'Four campaign pictures rebuilt as live 3D scenes.', 'Interactive')}
      ${site('../campaign/?set=poster', 'poster', 'Poster type flyers', 'Eight flyers in the new capitals, feed and Story.', 'Working file')}
      ${site('../brand/type.html', 'type', 'Type system', 'The condensed and wide faces, with sizes and rules.', 'Brand')}
    </div>
    <p class="note">Flyer headlines now sit in the middle of the space between the logo and the button, on every set. The Figma frames of those layouts were imported before this change and still show the old position.</p>`],
  ['brief', 'The brief', () => `${head('01 · The brief', 'brief', 'What was asked, <br>and where it is', 'Three tasks came from the team. Each one is answered below with a pick and its alternatives, so the review can be a yes, a no, or “more like this one”. Tell us what lands and what does not.')}
    <div class="chk">
      <article><h4>Refresh the brand</h4><ul>
        <li>Keep the logo and build on the 2025 designs <a href="#system">The system</a></li>
        <li>New colour, type, texture and graphic elements <a href="#system">Colour and type</a></li>
        <li>A moodboard and sample layouts for approval <a href="#mood">Moodboard</a></li>
        <li>Works across three stages and one or two days <a href="#lineup">Stage colours</a></li></ul></article>
      <article><h4>Pre-lineup presale concept</h4><ul>
        <li>One 4:5 feed concept, Thrill City and Los Angeles first <a href="#presale">The two picks</a></li>
        <li>The date can be removed <a href="#presale">With and without</a></li>
        <li>9:16 Story with room for the link sticker <a href="#presale">Story</a></li>
        <li>Clean background and editable sign-up page <a href="../presale/">Sign-up page</a></li>
        <li class="wait">A tested sign-up link, before anything is posted</li></ul></article>
      <article><h4>Main lineup flyer</h4><ul>
        <li>One flexible layout for one or two days, three stages <a href="#lineup">A to Z</a></li>
        <li>Editable placeholders for names, venue and dates <a href="../campaign/?set=lineup">Flyer studio</a></li>
        <li>Feed 4:5 and Story 9:16 <a href="#lineup">Exports</a></li>
        <li>Editable working file <a href="../campaign/">Open the studio</a><a href="https://www.figma.com/design/nKhmYoGq9PgKm3fR1j5Nuc" target="_blank" rel="noopener">Figma file, 48 frames</a></li>
        <li class="wait">Lineup, venue and final dates from RASA</li></ul></article>
    </div>
    <p class="note">Also here, because they sell the night: six website versions, an interactive park map, a personal invitation, three emails, logo loops and videos, a social kit with a six-week plan, and a shortlist of installation artists.</p>`],

  ['mood', 'Moodboard', () => `${head('02 · Moodboard', 'mood', 'Chrome, neon <br>and red satin', 'The 2025 flyers were painted sci-fi. The refresh keeps the park at night and moves to surreal photographs: a ride and a piece of music in the same object. Light does the work: eclipse glow, prism flares, film grain.')}
    <div class="eqh">${fig('out/moodboard-wide.jpg', 'Moodboard', '1920 × 1080').replace('--a:0.8', '--a:1.778')}${fig('out/moodboard-tall.jpg', 'Moodboard, feed size', '1080 × 1350')}</div>`],

  ['system', 'The system', () => `${head('03 · The system', 'system', 'One logo, three colours, <br>short commands', 'The logo is the one logo, exactly as supplied: the script, the hat drawn as a coaster track, CITY underneath. Everything around it is new.')}
    <h3>Logo <small>one file, in its own colours, on dark</small></h3>
    <div class="logos">
      <div class="on-ink"><img src="../brand/logo/thrill-city-900.webp" alt="Thrill City logo on black"></div><div class="on-pic"><img src="../brand/logo/thrill-city-900.webp" alt="Thrill City logo on a night picture"></div>
      <div class="on-teal"><img src="../brand/logo/thrill-city-900.webp" alt="Thrill City logo on deep teal"></div><div class="on-wine"><img src="../brand/logo/thrill-city-900.webp" alt="Thrill City logo on deep red"></div>
    </div>
    <p class="note">There is one logo: the gold coaster-track hat, the rose neon script and CITY in cream. It is used as it is, never recoloured, flattened or redrawn, and only on black, deep colour or night pictures, because the cream CITY disappears on light backgrounds. In films it can switch on tube by tube, and it always lands on this exact image. <a href="../brand/logo/thrill-city.png" download>Download the PNG</a></p>
    <h3>Colour <small>night first, one accent per stage</small></h3>
    <div class="chips">
      <div class="chip dk" style="background:#07060d">Night<br>#07060D</div><div class="chip" style="background:#fff4e2">Cream<br>#FFF4E2</div>
      <div class="chip" style="background:#ff3f92">Logo pink<br>#FF3F92</div><div class="chip dk" style="background:#d8263c">Cherry<br>#D8263C</div>
      <div class="chip" style="background:#2fd6e6">Neon Jungle<br>#2FD6E6</div><div class="chip" style="background:#ffb24a">Gold Rush<br>#FFB24A</div>
      <div class="chip" style="background:#b56bff">Ultraviolet<br>#B56BFF</div><div class="chip" style="background:#cdb7ff">Lilac<br>#CDB7FF</div>
    </div>
    <h3>Type <small>three voices</small></h3>
    <div class="type">
      <article><p class="m dim">Headlines · Instrument Serif</p><p class="big" style="font-family:var(--serif);letter-spacing:-.02em">Hold tight</p><p class="note">Big, sentence case, one short line. The voice of the campaign.</p></article>
      <article><p class="m dim">Names · Montserrat</p><p class="big" style="font:800 clamp(30px,3.4vw,56px)/1 var(--caps);text-transform:uppercase">Headliner One</p><p class="note">Carried over from the 2025 flyers, so lineups still look like Thrill City.</p></article>
      <article><p class="m dim">Details · JetBrains Mono</p><p class="big" style="font:500 clamp(15px,1.5vw,22px)/1.5 var(--mono);letter-spacing:.14em;text-transform:uppercase">Saturday<br>May 1, 2027<br>Los Angeles</p><p class="note">Dates, places and counters, small, in the corners.</p></article>
    </div>
    <h3>Voice <small>what the ride operator and the DJ both say</small></h3>
    <div class="voice"><span>Hold tight</span><span>After dark</span><span>One more</span><span>Eyes open</span><span>Hands up</span><span>Let go</span><span>No brakes</span><span>Turn it up</span><span>Double drop</span></div>
    <h3>Three stages <small>names to come, colours ready</small></h3>
    <div class="stages">
      <article style="background:var(--teal)"><p class="m">Stage 01</p><h4>Neon Jungle</h4></article>
      <article style="background:var(--amber)"><p class="m">Stage 02</p><h4>Gold Rush</h4></article>
      <article style="background:var(--violet)"><p class="m">Stage 03</p><h4>Ultraviolet</h4></article>
    </div>
    <p class="note">The colour names are working titles taken from the night skies of the 3D park. In 2025 the stages were Aurora Loop, Wild Wild RASA and Thrill Seeker.</p>`],

  ['presale', 'Presale', () => `${head('04 · Presale concept', 'presale', 'Two picks, <br>Loop and Marquee', 'Before the lineup, the post has one job: get the sign-up. No venue, no artists, no stage count, no number of days. Thrill City and Los Angeles lead. Two directions were chosen from eight to take forward.')}
    <div class="pickwrap">
      <div class="trio">${fig(C('p-loop-feed'), 'Loop · pick', 'Feed 4:5')}${fig(C('p-loop-story'), 'Loop', 'Story 9:16')}</div>
      <div class="why"><h3>Loop</h3><ul>
        <li><b>It is the 2025 flyer, grown up.</b> Last year the logo sat inside a painted coaster arch. Here it sits inside a real neon loop.</li>
        <li><b>It says Los Angeles without a venue.</b> Palms, a low moon, hills.</li>
        <li><b>The date lifts out cleanly.</b> It lives in one corner, so the layout holds without it.</li>
        <li><b>It is the site's default night.</b> Teal and pink match the 3D park people land on after the tap.</li></ul>
        <div class="row" style="justify-content:flex-start"><a class="btn sm" href="../campaign/?set=presale">Edit in the studio</a><a class="btn sm ghost" href="../presale/">Open the sign-up page</a></div></div>
    </div>
    <div class="pickwrap">
      <div class="trio">${fig(C('p-marq-feed'), 'Marquee · pick', 'Feed 4:5')}${fig(C('p-marq-story'), 'Marquee', 'Story 9:16')}</div>
      <div class="why"><h3>Marquee</h3><ul>
        <li><b>Los Angeles is the headline.</b> The city reads first, at any size, with the logo signing off underneath.</li>
        <li><b>The picture is the ride.</b> A coaster crossing an eclipse, palms on both sides: the Gold Rush night, warm where Loop is teal.</li>
        <li><b>The date sits in one corner.</b> Switch it off and the credit line stays in its place.</li>
        <li><b>One call to action.</b> The boxed line carries the working CTA, and the Story keeps the bottom free for the link sticker.</li></ul>
        <div class="row" style="justify-content:flex-start"><a class="btn sm" href="../campaign/?only=p-marq">Edit in the studio</a></div></div>
    </div>
    <h3>Date off, and the clean backgrounds</h3>
    <div class="eqh">${fig(C('p-loop-feed-nodate'), 'Loop, no date', 'Feed')}${fig(C('p-loop-story-nodate'), 'Loop, no date', 'Story')}${fig(C('p-loop-feed-clean'), 'Loop, clean background', 'Feed')}${fig(C('p-loop-story-clean'), 'Loop, clean background', 'Story')}</div>
    <div class="eqh">${fig(C('p-marq-feed-nodate'), 'Marquee, no date', 'Feed')}${fig(C('p-marq-story-nodate'), 'Marquee, no date', 'Story')}${fig(C('p-marq-feed-clean'), 'Marquee, clean background', 'Feed')}${fig(C('p-marq-story-clean'), 'Marquee, clean background', 'Story')}</div>
    <h3>The other six <small>same copy, different pictures and layouts</small></h3>
    <div class="g g4">${[['p-hold', 'Command'], ['p-orig', 'Original'], ['p-day', 'Dusk'], ['p-more', 'Command, red'], ['p-poppy', 'Marquee, poppy'], ['p-frame', 'Frame'], ['p-hold-feed-nodate', 'Command, no date'], ['p-hold-feed-clean', 'Command, clean background']].map(([n, t]) => fig(C(n.includes('feed') ? n : n + '-feed'), t, 'Feed')).join('')}</div>
    <h3>As Stories <small>the bottom is left free for the link sticker</small></h3>
    <div class="g g4">${[['p-hold', 'Command'], ['p-orig', 'Original'], ['p-day', 'Dusk'], ['p-more', 'Command, red'], ['p-poppy', 'Marquee, poppy'], ['p-frame', 'Frame'], ['p-hold-story-nodate', 'Command, no date'], ['p-hold-story-clean', 'Command, clean background']].map(([n, t]) => fig(C(n.includes('story') ? n : n + '-story'), t, 'Story')).join('')}</div>`],

  ['lineup', 'Lineup', () => `${head('05 · Lineup flyer', 'lineup', 'One layout, <br>one day or two', 'Every name sits inside the loop, A to Z, as in 2025. Switch to two days and the same block splits in two. All names, the venue and the dates are placeholders until RASA confirms them.')}
    <div class="eqh">${fig(C('l-az-feed-1day'), 'A to Z · the pick', 'One day · Feed')}${fig(C('l-az-story-1day'), 'A to Z', 'One day · Story')}${fig(C('l-az-feed-2day'), 'A to Z', 'Two days · Feed')}${fig(C('l-az-story-2day'), 'A to Z', 'Two days · Story')}</div>
    <h3>By stage <small>when set times and stages matter more than the names</small></h3>
    <div class="eqh">${fig(C('l-stg-feed-1day'), 'By stage', 'One day · Feed')}${fig(C('l-stg-story-1day'), 'By stage', 'One day · Story')}${fig(C('l-stg-feed-2day'), 'By stage', 'Two days · Feed')}${fig(C('l-stg-story-2day'), 'By stage', 'Two days · Story')}</div>
    <h3>Marquee and a second picture</h3>
    <div class="g g4">${fig(C('l-marq-feed-1day'), 'Marquee', 'One day · Feed')}${fig(C('l-marq-feed-2day'), 'Marquee', 'Two days · Feed')}${fig(C('l-stg2-feed-1day'), 'By stage, jungle', 'One day · Feed')}${fig(C('l-stg2-feed-2day'), 'By stage, jungle', 'Two days · Feed')}</div>
    <div class="row" style="justify-content:flex-start"><a class="btn sm" href="../campaign/?set=lineup">Edit names, days and dates in the studio</a><a class="btn sm ghost" href="https://www.figma.com/design/nKhmYoGq9PgKm3fR1j5Nuc" target="_blank" rel="noopener">Open the Figma file</a></div>`],

  ['series', 'Posters', () => `${head('06 · Poster series', 'series', 'Eight commands for <br>the weeks before', 'The same layout, one command each. They fill the grid between the presale post and the lineup, and each one works as a Story.')}
    <div class="g g4">${[['s-hold', 'Hold tight'], ['s-dark', 'After dark'], ['s-drop', 'Double drop'], ['s-eyes', 'Eyes open'], ['s-hands', 'Hands up'], ['s-go', 'Let go'], ['s-brakes', 'No brakes'], ['s-loud', 'Turn it up']].map(([n, t]) => fig(C(n + '-feed'), t, 'Feed')).join('')}</div>
    <h3>On sale <small>for the days tickets are moving</small></h3>
    <p class="note">Six status posts in the same layout: presale live, the last 24 hours, a tier selling out, general sale, last tickets, sold out with a waitlist. Each one is a claim, so each is posted only when it is true. Tier names and deadlines are placeholders until ticketing is set up.</p>
    <div class="g g6">${SALE.map(([n, t]) => fig(C(n + '-feed'), t, 'Feed')).join('')}</div>
    <div class="g g6">${SALE.map(([n, t]) => fig(C(n + '-story'), t, 'Story')).join('')}</div>
    <div class="row" style="justify-content:flex-start"><a class="btn sm" href="../campaign/?set=sale">Edit the status posts in the studio</a></div>`],

  ['social', 'Social', () => `${head('07 · Social kit', 'social', 'Carousels, Stories <br>and a six-week plan', 'Pieces made to be posted: what the night is, the rides, the art, the stages, countdowns, sticker Stories, an artist template for lineup day, and the grid they add up to.')}
    <div class="g g4" id="social-grid"></div>
    <h3>Stories</h3>
    <div class="g g4" id="story-grid"></div>
    <div class="row" style="justify-content:flex-start"><a class="btn sm" href="../social/">Open the social kit</a><a class="btn sm ghost" href="../social/plan.html">Read the launch plan</a></div>`],

  ['motion', 'Motion', () => `${head('08 · Motion', 'motion', 'The logo switches on, <br>the pictures cut', 'Films with their own sound for the presale push, the two approved flyers in motion, logo loops for screens and Stories, and three short vertical videos. Every one uses the one logo and ends on the presale button.')}
    <h3>Films <small>with sound · 9:16, 4:5 and 16:9</small></h3>
    <div class="g g4" id="film-grid"></div>
    <div class="row" style="justify-content:flex-start"><a class="btn sm" href="../motion/">Open the films, with sound and downloads</a></div>
    <h3>Logo loops <small>silent · the last frame meets the first</small></h3>
    <div class="g g3" id="motion-grid"></div>
    <h3>Vertical videos <small>silent · cut to 124 bpm</small></h3>
    <div class="g g3 keep3" id="reel-grid"></div>
    <div class="row" style="justify-content:flex-start"><a class="btn sm" href="../loops/">Open every loop and video</a></div>`],

  ['sites', 'Websites', () => `${head('09 · Websites', 'sites', 'Six versions, a map <br>and an invitation', 'Each one ends in the same button. Open them on a phone as well: most people will arrive from Instagram.')}
    <div class="g g4">
      ${site('../v4/', 'v4', 'The Park', 'The full website: 3D park, stages, rides, art, tickets, sign-up.', 'Version 4')}
      ${site('../v5/', 'v5', 'The Poster Wall', 'Scrolling is the ride. Pictures and commands, then the form.', 'Version 5')}
      ${site('../v6/', 'v6', 'The Midway', 'A sideways walk through the park, gate to last ride.', 'Version 6')}
      ${site('../presale/', 'presale', 'Presale sign-up', 'The page the link sticker opens. One form, three test variants.', 'Conversion')}
      ${site('../bio/', 'bio', 'Link in bio', 'Every door from the Instagram profile, one thumb wide.', 'Conversion')}
      ${site('../map/', 'map', 'Park map', 'The whole park at night. Tap a ride, build your night, share it.', 'Interactive')}
      ${site('../invite/', 'invite', 'The invitation', 'A holographic ticket with your name on it. Tilt it, flip it, send it.', 'Interactive')}
      ${site('../email/', 'email', 'Emails', 'On the list, presale is open, the lineup is here.', 'Touchpoint')}
      ${site('../campaign/', 'studio', 'Flyer studio', 'Every flyer, editable: text, date, one or two days, pictures.', 'Working file')}
      ${site('../social/', 'social', 'Social kit', 'Carousels, Stories, templates, the grid, the plan.', 'Working file')}
      ${site('../loops/', 'loops', 'Loops and videos', 'Every logo loop and vertical video, with downloads.', 'Motion')}
      ${site('moodboard.html', 'moodboard', 'Moodboard', 'The board on its own page, wide and feed size.', 'Brand')}
      ${site('../v3/', 'v3', 'The Valley', 'The real park at full scale in its valley, chrome logo.', 'Version 3')}
      ${site('../v2/', 'v2', 'The Island', 'The real park as a floating island, neon logo. You ride Viper.', 'Version 2')}
      ${site('../', 'v1', 'The first ride', 'Where it started: a neon jungle island and one coaster.', 'Version 1')}
      ${site('../flyers/', 'flyers', 'Round-one flyers', 'The first 21 flyers, before the refresh.', 'Archive')}
    </div>`],

  ['artists', 'Artists', () => `${head('10 · Installation artists', 'artists', 'Who lit the park, <br>and who could next', 'RASA credited six installation artists in 2025. They should be featured on the site and in the feed. Below them, a shortlist of California studios whose work would hold its own between roller coasters.')}
    <h3>2025 <small>from RASA's own event page</small></h3><div class="art" id="art-past"></div>
    <h3>The Four Tet lights <small>the reference from the brief</small></h3><div class="art" id="art-ref"></div>
    <h3>California shortlist <small>a wishlist, nobody has been contacted</small></h3><div class="art wish" id="art-ca"></div>
    <p class="note" id="art-note"></p>`],

  ['archive', 'Archive', () => `${head('11 · Archive', 'archive', 'Every picture <br>from the exploration', 'The pictures made in the ChatGPT sessions, kept together. Pictures where the image model drew a logo of its own (a pendant, a jacket, a ticket, other wordmarks) are no longer shown: there is one logo.')}
    <h3>Photographs <small>the pool every flyer and page draws from</small></h3>
    <div class="g g4 t45">${PHOTOS.map((n) => fig(I(n), n.replace(/-/g, ' '))).join('')}</div>
    <h3>Wide scenes <small>site heroes and backdrops</small></h3>
    <div class="g g3 t21">${WIDE.map((n) => fig(I(n), n.replace(/^w-/, '').replace(/-/g, ' '))).join('')}</div>
    <h3>Set aside <small>teeth</small></h3>
    <div class="g g4 t45 fit">${ASIDE.map(([n, t]) => fig(I(n), t)).join('')}</div>
    <div class="row" style="justify-content:flex-start"><a class="btn sm ghost" href="../flyers/">The first 21 flyers, from round one</a></div>`],

  ['open', 'Open points', () => `${head('12 · Open points', 'open', 'What we need <br>to finish', 'Nothing here has been posted or sent. These are the decisions and files that turn the preview into the campaign.')}
    <ul class="ask">
      <li><b>Approve a direction.</b> Presale is down to two, Loop and Marquee: choose one, or run both. The lineup pick is A to Z, or point at another one.</li>
      <li><b>The date.</b> May 1, 2027 is tentative. One day or two?</li>
      <li><b>The sign-up link.</b> Which platform collects presale sign-ups? The form is ready to connect and has to be tested before posting.</li>
      <li><b>The venue.</b> The park pages model the 2025 site. Say when the 2027 venue can be named.</li>
      <li><b>The logo as vector.</b> Ours is traced from the 2025 flyer. The original file makes every use exact.</li>
      <li><b>AI pictures in public.</b> The photographs are generated. Approve them for the public campaign, or we reshoot the key ones.</li>
      <li><b>What presale gives.</b> We wrote “first access and the lowest price”. Confirm, or tell us the real offer.</li>
      <li><b>Lineup and stage names.</b> Every name on the lineup flyers is a placeholder.</li>
      <li><b>Artists.</b> Confirm the 2025 installation credits (one name could not be found) and whether to approach the shortlist.</li>
      <li><b>Music.</b> The videos are silent. Which track, and is it cleared for ads?</li>
      <li><b>Moving pictures.</b> Everything here is made from stills and code. With a budget for generated video, the key pictures become short clips.</li>
      <li><b>2025 footage.</b> One reel is in use. More recap footage would replace generated pictures on the sales pages.</li>
    </ul>`],
];

document.getElementById('main').innerHTML = SECTIONS.map(([id, , html]) => `<section id="${id}">${html()}</section>`).join('');
document.getElementById('idx').innerHTML = SECTIONS.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('');

// pictures that do not exist yet (a piece still being built) leave no hole
document.querySelectorAll('figure img, .site img').forEach((im) => im.addEventListener('error', () => { const f = im.closest('figure'); if (f) f.remove(); else im.remove(); }));

// social and motion previews are listed by their own folders, so the hub never shows a file that is not there
const tryList = async (url) => { try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? r.json() : null; } catch { return null; } };
tryList('previews.json').then((p) => {
  if (!p) return;
  if (p.social) document.getElementById('social-grid').innerHTML = p.social.map(([f, n, t]) => fig('../social/out/' + f, n, t)).join('');
  if (p.stories) document.getElementById('story-grid').innerHTML = p.stories.map(([f, n, t]) => fig('../social/out/' + f, n, t)).join('');
  if (p.motion) document.getElementById('motion-grid').innerHTML = p.motion.map(([f, n, t, po]) => vid('../loops/out/' + f, n, t, po ? '../loops/' + po : '')).join('');
  if (p.reels) document.getElementById('reel-grid').innerHTML = p.reels.map(([f, n, t, po]) => vid('../loops/out/' + f, n, t, po ? '../loops/' + po : '', '9 / 16')).join('');
});

// films: listed by motion/films.json, which is written from the files that exist. Posters only until someone presses play.
tryList('../motion/films.json').then((films) => {
  const g = document.getElementById('film-grid'); if (!g) return;
  if (!films || !films.length) { g.previousElementSibling.remove(); g.nextElementSibling.remove(); g.remove(); return; }
  g.innerHTML = films.filter((f) => f.files.length).slice(0, 12).map((f) => { const x = f.files.find((y) => y.fmt === 'story') || f.files[0];
    return `<figure><video src="../motion/${x.file}" poster="../motion/${x.poster}" style="aspect-ratio:${x.w} / ${x.h}" controls loop playsinline preload="none"></video><figcaption><b>${f.name}</b><span>${f.kind} · ${x.dur} s · ${f.files.map((y) => y.ratio).join(', ')}</span></figcaption></figure>`; }).join('');
});

// artists
tryList('../brand/data/artists.json').then((d) => {
  if (!d) return;
  const links = (a) => `${a.url ? `<a href="${a.url}" target="_blank" rel="noopener">Website</a>` : ''}${a.instagram ? `<a href="https://www.instagram.com/${String(a.instagram).replace('@', '')}/" target="_blank" rel="noopener">${a.instagram}</a>` : ''}`;
  const kf = (a) => { const k = Array.isArray(a.known_for) ? a.known_for[0] : a.known_for; return k || ''; };
  const short = (s, n = 150) => { s = String(s || ''); if (s.length <= n) return s; const cut = s.slice(0, n); return cut.slice(0, cut.lastIndexOf(' ')) + '…'; };
  const one = (a) => `<article><p class="m k">${short([String(a.kind || '').split(' / ')[0].split(' (')[0], String(a.city || '').split(' (')[0].split(' / ')[0]].filter(Boolean).join(' · '), 70)}</p><h4>${a.name}</h4><p>${a.what || short(kf(a), 170)}</p>${links(a)}</article>`;
  const by = Object.fromEntries(d.past_thrill_city.map((a) => [a.name.split(' (')[0], a]));
  document.getElementById('art-past').innerHTML = PAST.map(([n, k, w]) => `<article><p class="m k">${k}</p><h4>${n}</h4><p>${w}</p>${links(by[n] || {})}</article>`).join('')
    + `<article><p class="m k">To confirm</p><h4>Mr Dallars</h4><p>Credited by RASA in 2025. We could not find the artist under this spelling: please send the handle.</p></article>`;
  const r = d.four_tet_reference;
  document.getElementById('art-ref').innerHTML = `<article><p class="m k">LED volume · Cheltenham, UK</p><h4>${r.name}</h4><p>The hanging field of LED points from Four Tet's live shows, grown out of their installation Submergence. An art group founded by Anthony Rowe, not one person.</p>${links(r)}</article>
    <article><p class="m k">What it is</p><h4>A room made of lights</h4><p>Tens of thousands of LEDs on hanging strands that the crowd stands inside. At Alexandra Palace in 2019 it filled about 30 by 30 metres.</p></article>
    <article><p class="m k">Closest in California</p><h4>Symmetry Labs, Christopher Schardt, Liquid PXL</h4><p>LED volumes and canopies at festival scale. Liquid PXL already built for Thrill City in 2025.</p></article>`;
  const ca = d.california_shortlist.filter((a) => !a.unverified && !by[a.name]); const n = ca.length - (ca.length % 3);
  document.getElementById('art-ca').innerHTML = ca.slice(0, n).map((a) => one({ ...a, what: `${short(kf(a), 130)} <span class="dim">${short(a.why_fit, 150)}</span>` })).join('');
  document.getElementById('art-note').textContent = 'Checked against each studio\'s own pages in December 2026. Details that rested on a search result only are left out. Full notes and sources: brand/data/artists.json.';
});

// lightbox
const lb = document.getElementById('lb');
document.addEventListener('click', (e) => {
  const im = e.target.closest('figure img');
  if (im) { lb.querySelector('img').src = im.src; lb.querySelector('p').textContent = im.alt; lb.hidden = false; return; }
  if (e.target.closest('.lb')) lb.hidden = true;
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lb.hidden = true; });

// index highlight
const links = [...document.querySelectorAll('#idx a')];
const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) links.forEach((l) => l.classList.toggle('on', l.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-40% 0px -55% 0px' });
document.querySelectorAll('main section').forEach((s) => io.observe(s));
document.documentElement.classList.add('ready');
