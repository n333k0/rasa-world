// Everything made for Thrill City 2027, in one list. The entry page (../index.html), the menu on every page (brand/nav.js)
// and the thumbnail job (shots.mjs) all read it: add a piece here and it shows up in the three places.
// h: link from the thrill-city folder. t: picture from the thrill-city folder (left out: home/shots/<id>.jpg, a screenshot of the page).
// v: a film to play on hover. s: 'p' portrait card (films, flyers), default wide card (pages). n: 1 marks what is new in this round.
// sub: the doors inside one piece, shown as chips on its card and as a second level in the menu. big: 1 takes two columns.
export const LIVE = 'https://n333k0.github.io/rasa-world/thrill-city/';
export const GROUPS = [
  { id: 'start', name: 'Start here', line: 'Four doors that show the whole idea.', items: [
    { id: 'v7', name: 'The website', line: 'Films inside giant headlines. The version we would build on.', h: 'v7/' },
    { id: 'hand', n: 1, name: 'Take my hand', line: 'A full campaign: site, twelve posts, three films.', h: 'hand/' },
    { id: 'l-all', n: 1, name: 'The sale, moment by moment', line: 'From the first tease to sold out: page, post, film and email.', h: 'launch/all.html' },
    { id: 'pictures', n: 1, name: 'New pictures', line: 'Eight new poster ideas in the look you approved.', h: 'pictures/', t: 'home/shots/pictures.jpg' },
  ] },
  { id: 'sites', name: 'Websites', line: 'Every version of the event site, the strongest first.', items: [
    { id: 'v4', name: 'The Park', line: 'The full website: 3D park, stages, rides, art, tickets.', h: 'v4/' },
    { id: 'park', n: 1, name: 'The park after dark', line: 'A calm visitor site: rides, music, plan a visit.', h: 'park/' },
    { id: 'v5', name: 'The poster wall', line: 'Scrolling is the ride. Pictures and commands, then the form.', h: 'v5/' },
    { id: 'v6', name: 'The walk', line: 'Sideways through the park, gate to last ride.', h: 'v6/' },
    { id: 'v8', name: 'Countdown', line: 'Colour blocks, wide type and a presale countdown.', h: 'v8/' },
    { id: 'v3', name: 'The valley', line: 'The real park at full scale in its valley.', h: 'v3/' },
    { id: 'v2', name: 'The island', line: 'The park as a floating island. You ride Viper.', h: 'v2/' },
    { id: 'v1', name: 'The first ride', line: 'Where it started: one coaster, one scroll.', h: 'v1/' },
  ] },
  { id: 'sale', name: 'Selling tickets', line: 'The pages a post, a Story sticker or an email opens.', items: [
    { id: 'presale', n: 1, name: 'Presale sign-up', line: 'The page the link sticker opens.', h: 'presale/' },
    { id: 'l-presale', n: 1, name: 'Launch pages', line: 'One page for each moment of the sale.', h: 'launch/?p=presale', sub: [['Lineup soon', 'launch/?p=lineup'], ['Presale live', 'launch/?p=live'], ['24 hours', 'launch/?p=24h'], ['Tier gone', 'launch/?p=tier'], ['On sale', 'launch/?p=sale'], ['Last tickets', 'launch/?p=last'], ['Sold out', 'launch/?p=out']] },
    { id: 'enter', name: 'Enter', line: 'Opens with phrases, asks what you came for, ends on the form.', h: 'enter/?intro=1', sub: [['Tickets', 'enter/?offer=ticket'], ['Skip the line', 'enter/?offer=upgrade'], ['First round', 'enter/?offer=drink'], ['Plus one', 'enter/?offer=plusone'], ['Compare', 'enter/all.html']] },
    { id: 'midway', n: 1, name: 'The ticket', line: 'A yellow stub, a wheel you can spin and a souvenir to keep.', h: 'midway/' },
    { id: 'front-row', n: 1, name: 'Front row', line: 'Scroll and you are in the first car.', h: 'front-row/' },
    { id: 'invite', name: 'The invitation', line: 'A holographic ticket with your name on it.', h: 'invite/' },
    { id: 'map', name: 'Park map', line: 'The park at night. Tap a ride, build your night, share it.', h: 'map/' },
    { id: 'bio', name: 'Link in bio and emails', line: 'Every door from the profile, and the three emails.', h: 'bio/', sub: [['Emails', 'email/']] },
  ] },
  { id: 'social', name: 'Social and flyers', line: 'What to post and when. Every flyer opens in the studio: text, date, picture, format.', items: [
    { id: 'plan', n: 1, s: 'p', name: 'Six-week plan', line: 'What to post, in what order.', h: 'social/plan.html', t: 'social/out/m-01-grid-plan.jpg' },
    { id: 'social', s: 'p', name: 'Social kit', line: 'Carousels, Stories, countdowns, templates.', h: 'social/', t: 'social/out/c1-what-01.jpg' },
    { id: 'feed', n: 1, s: 'p', name: 'Take my hand posts', line: 'Twelve posts, eighteen frames, with captions.', h: 'hand/feed.html', t: 'hand/feed/01a.jpg' },
    { id: 'f-presale', s: 'p', name: 'Presale flyers', line: 'Loop and Marquee are the two picks.', h: 'campaign/?set=presale', t: 'campaign/out/p-loop-feed.jpg' },
    { id: 'f-poster', s: 'p', name: 'Poster type flyers', line: 'Twelve flyers in the heavy condensed capitals.', h: 'campaign/?set=poster', t: 'campaign/out/x-hold-feed.jpg' },
    { id: 'f-sale', s: 'p', name: 'On sale posts', line: 'Six posts for the days tickets move.', h: 'campaign/?set=sale', t: 'campaign/out/o-live-feed.jpg' },
    { id: 'f-lineup', s: 'p', name: 'Lineup flyers', line: 'One or two days, three stages, placeholder names.', h: 'campaign/?set=lineup', t: 'campaign/out/l-az-feed-1day.jpg' },
    { id: 'f-series', s: 'p', name: 'Poster series', line: 'Eight commands for the weeks before.', h: 'campaign/?set=series', t: 'campaign/out/s-go-feed.jpg' },
  ] },
  { id: 'films', name: 'Films', line: 'Vertical films with their own sound, 9:16 and 4:5. Hover to play.', more: ['motion/', 'Films with downloads'], items: [
    { id: 'hand-film', n: 1, s: 'p', name: 'Take my hand', line: 'Sixteen seconds: she pulls you in, then the drop.', h: 'hand/films/take-my-hand.mp4', t: 'hand/films/take-my-hand.jpg', v: 'hand/films/take-my-hand.mp4' },
    { id: 'rush', s: 'p', name: 'Rush', line: 'Fifteen seconds, cut on the beat.', h: 'motion/out/rush-story.mp4', t: 'home/shots/f-rush.jpg', v: 'motion/out/rush-story.mp4' },
    { id: 'eclipse', s: 'p', name: 'Eclipse', line: 'The eclipse opens into the logo.', h: 'motion/out/eclipse-story.mp4', t: 'home/shots/f-eclipse.jpg', v: 'motion/out/eclipse-story.mp4' },
    { id: 'prism', s: 'p', name: 'Prism', line: 'Light splits behind the rider.', h: 'motion/out/prism-story.mp4', t: 'home/shots/f-prism.jpg', v: 'motion/out/prism-story.mp4' },
    { id: 'bubble', s: 'p', name: 'Bubble', line: 'The 3D bubble bursts into the logo.', h: 'motion/out/bubble-story.mp4', t: 'home/shots/f-bubble.jpg', v: 'motion/out/bubble-story.mp4' },
    { id: 'speaker', s: 'p', name: 'Speaker', line: 'Up the spiral on the kick.', h: 'motion/out/speaker-story.mp4', t: 'home/shots/f-speaker.jpg', v: 'motion/out/speaker-story.mp4' },
    { id: 'wheel', s: 'p', name: 'Record wheel', line: 'The record spins up to speed.', h: 'motion/out/wheel-story.mp4', t: 'home/shots/f-wheel.jpg', v: 'motion/out/wheel-story.mp4' },
    { id: 'snake', s: 'p', name: 'Infinity snake', line: 'A train rides the eight.', h: 'motion/out/snake-story.mp4', t: 'home/shots/f-snake.jpg', v: 'motion/out/snake-story.mp4' },
    { id: 'presale-ad', s: 'p', name: 'Presale ad', line: 'Thirteen seconds for paid social.', h: 'motion/out/presale-ad-story.mp4', t: 'motion/out/presale-ad-story.jpg', v: 'motion/out/presale-ad-story.mp4' },
    { id: 'power-on', s: 'p', name: 'Power on', line: 'A dead neon sign strikes on.', h: 'motion/out/power-on-story.mp4', t: 'motion/out/power-on-story.jpg', v: 'motion/out/power-on-story.mp4' },
    { id: 'the-drop', s: 'p', name: 'The drop', line: 'Up the lift hill, then let go.', h: 'motion/out/the-drop-story.mp4', t: 'motion/out/the-drop-story.jpg', v: 'motion/out/the-drop-story.mp4' },
    { id: 'ticket-drop', s: 'p', name: 'Ticket drop', line: 'Tickets land, the sign lights.', h: 'motion/out/ticket-drop-story.mp4', t: 'motion/out/ticket-drop-story.jpg', v: 'motion/out/ticket-drop-story.mp4' },
    { id: 'after-hours', s: 'p', name: 'After hours', line: 'The gate at night, made in Blender.', h: 'motion/out/after-hours-story.mp4', t: 'motion/out/after-hours-story.jpg', v: 'motion/out/after-hours-story.mp4' },
    { id: 'pick-loop', s: 'p', name: 'Loop in motion', line: 'The approved Loop flyer, moving.', h: 'motion/out/pick-loop-story.mp4', t: 'motion/out/pick-loop-story.jpg', v: 'motion/out/pick-loop-story.mp4' },
    { id: 'pick-marq', s: 'p', name: 'Marquee in motion', line: 'The approved Marquee flyer, moving.', h: 'motion/out/pick-marq-story.mp4', t: 'motion/out/pick-marq-story.jpg', v: 'motion/out/pick-marq-story.mp4' },
    { id: 'loops', s: 'p', name: 'Logo loops', line: 'The sign lighting, the heartbeat, more reels.', h: 'loops/', t: 'home/shots/loops.jpg', v: 'loops/out/neon-on-9x16.mp4' },
  ] },
  { id: 'lab', name: '3D scenes', line: 'Four campaign pictures rebuilt as live 3D. Drag them, and switch the light and materials on and off.', more: ['lab/', 'How they are made'], items: [
    { id: 'lab-speaker', n: 1, name: 'Speaker', line: 'A speaker tower with a track spiralling up it.', h: 'lab/speaker/', t: 'lab/speaker/still.jpg' },
    { id: 'lab-bubble', n: 1, name: 'Bubble', line: 'The park inside a soap bubble over the ocean.', h: 'lab/bubble/', t: 'lab/bubble/still.jpg' },
    { id: 'lab-wheel', n: 1, name: 'Record wheel', line: 'A ferris wheel around a spinning record.', h: 'lab/wheel/', t: 'lab/wheel/still.jpg' },
    { id: 'lab-snake', n: 1, name: 'Infinity snake', line: 'A figure-eight track with emerald scales.', h: 'lab/snake/', t: 'lab/snake/still.jpg' },
  ] },
  { id: 'brand', name: 'The thinking', line: 'Where the decisions are written down.', items: [
    { id: 'hub', name: 'Direction', line: 'Why it looks like this, and what is still to approve.', h: 'hub/' },
    { id: 'moodboard', name: 'Moodboard', line: 'The references on one board.', h: 'hub/moodboard.html' },
    { id: 'type', name: 'Type system', line: 'The condensed and wide faces, with sizes.', h: 'brand/type.html' },
    { id: 'flyers1', name: 'Round one', line: 'The first 21 flyers, before the refresh.', h: 'flyers/', t: 'flyers/out/thrill-city-flyer-01.jpg' },
  ] },
];
