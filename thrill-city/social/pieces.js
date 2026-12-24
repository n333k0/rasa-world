// Thrill City 2027 social kit: the facts and the list of pieces. Plain data, no DOM, so export.mjs can read it too.
// Facts come from brand/BRIEF.md. Everything about 2027 is tentative; everything marked 2025 happened.

export const F = {
  day: 'Saturday', date: 'May 1, 2027', city: 'Los Angeles', venue: 'Venue TBA',
  cta: 'Sign up for presale', link: 'Link in bio',
  last: { date: 'Saturday, March 22, 2025', hours: '8 PM to 3 AM', venue: 'Six Flags Magic Mountain', town: 'Valencia, CA', tag: 'When the world sleeps, the park awakens.' },
};

export const SETS = [
  { k: 'c1', n: 'Carousel 01', name: 'What is Thrill City', note: 'Eight slides, 4:5. One neon track runs through all of them, so swiping feels like riding one strip. The venue is named on the “last time” slide only.' },
  { k: 'c2', n: 'Carousel 02', name: 'The rides after dark', note: 'Six rides that ran in 2025, one true number each (from the park data in v2/js/parkmap.js). Every ride slide is tagged “Ran in 2025”; the 2027 ride list is not promised.' },
  { k: 'c3', n: 'Carousel 03', name: 'The art', note: 'The five verified installation artists of 2025, one per slide. Type over campaign skies: the pictures are ours and do not show the artists or their work. Mr Dallars is left out until RASA confirms the name.' },
  { k: 'c4', n: 'Carousel 04', name: 'Three stages', note: 'A cover and one slide per stage in its colour. For the weeks between presale and the lineup: the names stay under the bars.' },
  { k: 'an', n: 'Templates', name: 'Artist announcement', note: 'For lineup day. Four layouts in feed and story. The hatched block is where the artist photo goes; the stage tag takes the stage colour (switch it above).' },
  { k: 'cd', n: 'Stories', name: 'Presale countdown', note: 'A week of stories, each on its own picture. The dashed box is where Instagram’s countdown or link sticker sits; it is not exported.' },
  { k: 'en', n: 'Stories', name: 'Sticker stories', note: 'Built around Instagram’s own poll, question, quiz and slider stickers. The dashed box shows the sticker’s size and what to type into it.' },
  { k: 'mk', n: 'In place', name: 'Grid plan and phones', note: 'How the launch weeks read on the profile, and three pieces inside a phone. The phones and the post chrome are drawn in CSS and generic; counts are left as a dash.' },
];

const C1 = { set: 'c1', fmt: 'feed', n: 8, a: 'Thrill City', b: 'Los Angeles' };
const C2 = { set: 'c2', fmt: 'feed', n: 8, a: 'The rides', b: 'after dark' };
const C3 = { set: 'c3', fmt: 'feed', n: 8, a: 'The art', b: 'Thrill City 2025' };
const C4 = { set: 'c4', fmt: 'feed', n: 4, a: 'Three stages', b: 'Los Angeles' };
const DARK = 'linear-gradient(rgba(7,6,13,.72), rgba(7,6,13,.38) 30%, rgba(7,6,13,.5) 55%, rgba(7,6,13,.86))';

export const PIECES = [
  // ---------- carousel 1: what is Thrill City ----------
  { ...C1, i: 1, t: 'cover', name: 'Cover', img: 'eclipse-palms', head: 'After dark', k: 'What is Thrill City?', line: 'A theme park after closing time · Swipe', v: { '--pos': '50% 60%' } },
  { ...C1, i: 2, t: 'word', name: 'Ride', img: 'helmet', head: 'Ride', lede: 'The coasters keep running after the gates close to everyone else.', v: { '--pos': '50% 30%' } },
  { ...C1, i: 3, t: 'word', name: 'Dance', img: 'w-loop-stage', head: 'Dance', lede: 'House and techno on stages built between the rides.' },
  { ...C1, i: 4, t: 'word', name: 'Wander', img: 'poppy-track', head: 'Wander', lede: 'Art installations, hidden corners and side quests. Go looking.' },
  { ...C1, i: 5, t: 'word', name: 'One more', img: 'cherries-red', head: 'One more', tag: 'As in 2025', lede: 'A full bar, cocktails, mocktails and food trucks.', v: { '--pos': '50% 20%' } },
  { ...C1, i: 6, t: 'last', name: 'Last time', head: 'Sold out' },
  { ...C1, i: 7, t: 'back', name: 'We’re back', img: 'poppy-la', head: 'We’re back', k: 'Thrill seekers', lede: 'Next stop: Los Angeles.' },
  { ...C1, i: 8, t: 'close', name: 'Sign up', head: 'Hold tight' },
  // ---------- carousel 2: the rides after dark ----------
  { ...C2, i: 1, t: 'cover', name: 'Cover', img: 'scream', head: 'No brakes', k: 'The rides after dark', line: 'Six that ran in 2025 · Swipe', v: { '--pos': '50% 30%' } },
  { ...C2, i: 2, t: 'ride', name: 'Viper', img: 'snake', head: 'Viper', stat: '188 ft · seven inversions', lede: 'Seven times upside down before you get your breath back.', v: { '--bgt': 'translateY(7%) scale(1.14)' } },
  { ...C2, i: 3, t: 'ride', name: 'Full Throttle', img: 'neon-loop-moon', head: 'Full Throttle', stat: 'A 160 ft loop', lede: 'No lift hill. It launches you straight in.', v: { '--hs': '15cqw' } },
  { ...C2, i: 4, t: 'ride', name: 'Tatsu', img: 'fairy-swing', head: 'Tatsu', stat: '124 ft pretzel loop', lede: 'A flying coaster over the summit. You ride it face down.' },
  { ...C2, i: 5, t: 'ride', name: 'The New Revolution', img: 'ferris-vinyl', head: 'The New <br>Revolution', stat: 'The first modern vertical loop', lede: 'Every loop since owes it one.', v: { '--hs': '14cqw' } },
  { ...C2, i: 6, t: 'ride', name: 'Ninja', img: 'red-boots', head: 'Ninja', stat: 'Suspended on the hillside', lede: 'The train hangs under the track and swings out on every turn.' },
  { ...C2, i: 7, t: 'ride', name: 'The Grand Carousel', img: 'carousel-horse', head: 'The Grand <br>Carousel', stat: '0 inversions', lede: 'For when your stomach calls a time-out.', v: { '--hs': '14cqw', '--pos': '50% 20%' } },
  { ...C2, i: 8, t: 'close', name: 'Sign up', head: 'Hands up', fine: '2027 ride list to be announced' },
  // ---------- carousel 3: the art ----------
  { ...C3, i: 1, t: 'cover', name: 'Cover', img: 'w-lilac-clouds', head: 'Eyes open', k: 'The art of Thrill City', line: 'Five installation artists from 2025 · Swipe', b: 'of Thrill City' },
  { ...C3, i: 2, t: 'art', name: 'Olivia Steele', img: 'w-crystal-moon', who: 'Olivia <br>Steele', kind: 'Neon text art', lede: 'Handwritten phrases, bent into neon.', hd: '@steeleism' },
  { ...C3, i: 3, t: 'art', name: 'Liquid PXL', img: 'w-galaxy', who: 'Liquid <br>PXL', kind: 'LED sculpture · Los Angeles', lede: 'Light installations you can walk through.', hd: '@liquidpxl' },
  { ...C3, i: 4, t: 'art', name: 'Maejor', img: 'w-ocean', who: 'Maejor', kind: 'Sound', lede: 'The Vibration Forest of 2025: sound tuned to healing frequencies.', v: { '--ns': '17cqw', '--pos': '8% 50%' } },
  { ...C3, i: 5, t: 'art', name: 'Secular Sabbath', img: 'star-sky', cls: 'pale', logo: 'ink', who: 'Secular <br>Sabbath', kind: 'Ambient music · Los Angeles', lede: 'The calm corner. Ambient sound for when the park gets loud.', hd: '@secularsabbath', v: { '--pos': '50% 40%' } },
  { ...C3, i: 6, t: 'art', name: 'Punkmetender', img: 'w-saturn', who: 'Punkmetender', kind: 'Street art', lede: 'Street art and butterfly murals in 3D.', v: { '--ns': '9.4cqw', '--pos': '86% 50%' } },
  { ...C3, i: 7, t: 'quest', name: 'Side quests', head: 'Go looking', tag: 'As in 2025', lede: 'Hidden art and side quests, scattered between the rides. Finding them is your job.' },
  { ...C3, i: 8, t: 'close', name: 'Sign up', head: 'Let go', fine: '2027 artists to be announced' },
  // ---------- carousel 4: three stages ----------
  { ...C4, i: 1, t: 'stagec', name: 'Cover', head: 'Triple drop', k: 'Three stages', line: 'Lineup drops soon · Swipe' },
  { ...C4, i: 2, t: 'stage', name: 'Stage 01', img: 'w-jungle', sc: 1, head: 'Stage 01', world: 'Neon Jungle', v: { '--pos': '22% 50%' } },
  { ...C4, i: 3, t: 'stage', name: 'Stage 02', img: 'w-eclipse-red', sc: 2, head: 'Stage 02', world: 'Gold Rush', v: { '--pos': '70% 50%' } },
  { ...C4, i: 4, t: 'stage', name: 'Stage 03', img: 'bumper-car', sc: 3, head: 'Stage 03', world: 'Ultraviolet', v: { '--pos': '50% 30%' } },
  // ---------- artist announcement templates (feed row, then story row) ----------
  ...['feed', 'story'].flatMap((fmt) => [
    { id: `a-artist-01-classic-${fmt}`, set: 'an', fmt, t: 'ana', name: `Classic · ${fmt}`, sc: 1 },
    { id: `a-artist-02-marquee-${fmt}`, set: 'an', fmt, t: 'anb', name: `Marquee · ${fmt}`, sc: 2 },
    { id: `a-artist-03-split-${fmt}`, set: 'an', fmt, t: 'anc', name: `Split · ${fmt}`, sc: 3 },
    { id: `a-artist-04-frame-${fmt}`, set: 'an', fmt, t: 'and', name: `Frame · ${fmt}`, sc: 1 },
  ]),
  // ---------- countdown stories ----------
  { id: 's1-count-01-7days', set: 'cd', fmt: 'story', t: 'count', name: '7 days', num: 7, img: 'moth', v: { '--pos': '50% 30%' } },
  { id: 's1-count-02-6days', set: 'cd', fmt: 'story', t: 'count', name: '6 days', num: 6, img: 'headphones' },
  { id: 's1-count-03-5days', set: 'cd', fmt: 'story', t: 'count', name: '5 days', num: 5, img: 'bear', v: { '--pos': '50% 50%' } },
  { id: 's1-count-04-4days', set: 'cd', fmt: 'story', t: 'count', name: '4 days', num: 4, img: 'cherries-pink', cls: 'pale', logo: 'ink', v: { '--pos': '50% 60%' } },
  { id: 's1-count-05-3days', set: 'cd', fmt: 'story', t: 'count', name: '3 days', num: 3, img: 'prism-rider', v: { '--pos': '60% 50%' } },
  { id: 's1-count-06-2days', set: 'cd', fmt: 'story', t: 'count', name: '2 days', num: 2, img: 'couple', v: { '--pos': '45% 50%' } },
  { id: 's1-count-07-1day', set: 'cd', fmt: 'story', t: 'count', name: '1 day', num: 1, img: 'chrome-grip', v: { '--pos': '45% 50%' } },
  { id: 's1-count-08-open', set: 'cd', fmt: 'story', t: 'open', name: 'Presale is open', img: 'bubble', head: 'Presale <br>is open', v: { '--pos': '50% 40%', '--shade': 'linear-gradient(rgba(7,6,13,.5), rgba(7,6,13,0) 22%, rgba(7,6,13,.05) 46%, rgba(7,6,13,.62) 60%, rgba(7,6,13,.8))' } },
  // ---------- sticker stories ----------
  { id: 's2-ask-01-poll', set: 'en', fmt: 'story', t: 'ask', name: 'Poll', img: 'crowd-rainbow', q: 'Front row <br>or back row?', zone: ['Poll sticker goes here', 'Options: Front row / Back row'], z: [72, 24, 62], line: 'Thrill City · vote, then defend it' },
  { id: 's2-ask-02-question', set: 'en', fmt: 'story', t: 'ask', name: 'Question box', img: 'island-pink', q: 'Which ride <br>first?', zone: ['Question sticker goes here', 'Prompt: Name your first ride'], z: [74, 34, 55], line: 'Thrill City · best answers get shared' },
  { id: 's2-ask-03-quiz', set: 'en', fmt: 'story', t: 'ask', name: 'Quiz', img: 'speaker-coaster', q: 'How tall is the <br>tallest drop?', zone: ['Quiz sticker goes here', 'A 124 ft · B 188 ft · C 255 ft (correct)'], z: [76, 40, 53], line: 'Thrill City · no looking it up', v: { '--hs': '14.5cqw' } },
  { id: 's2-ask-04-slider', set: 'en', fmt: 'story', t: 'ask', name: 'Emoji slider', img: 'dogs', q: 'How loud do <br>you scream?', zone: ['Emoji slider goes here', 'Emoji: the screaming face'], z: [74, 17, 68], line: 'Thrill City · slide it all the way', v: { '--hs': '16cqw' } },
  // ---------- in place ----------
  { id: 'm-01-grid-plan', set: 'mk', fmt: 'board', t: 'mgrid', name: 'Profile grid plan' },
  { id: 'm-02-phone-feed', set: 'mk', fmt: 'board', t: 'mfeed', name: 'Feed post' },
  { id: 'm-03-phone-story', set: 'mk', fmt: 'board', t: 'mstory', name: 'Story + link sticker' },
  { id: 'm-04-phone-swipe', set: 'mk', fmt: 'board', t: 'mswipe', name: 'Carousel mid-swipe' },
];

const SLUG = { c1: 'what', c2: 'rides', c3: 'art', c4: 'stages' };
PIECES.forEach((p) => { if (!p.id) p.id = `${p.set}-${SLUG[p.set]}-${String(p.i).padStart(2, '0')}`; });

// The profile grid for the launch weeks, newest first (top left), as Instagram shows it.
// `flyer` = a finished flyer from campaign/out, `id` = a piece from this kit.
export const GRID = [
  { id: 'a-artist-01-classic-feed', what: 'Artist card · Stage 01', dc: 'var(--teal)' },
  { id: 'a-artist-02-marquee-feed', what: 'Artist card · Stage 02', dc: 'var(--amber)' },
  { id: 'a-artist-03-split-feed', what: 'Artist card · Stage 03', dc: 'var(--violet)' },
  { flyer: 'l-stg-feed-1day', what: 'Lineup by stage', dc: 'var(--cherry)' },
  { id: 'c4-stages-01', what: 'Three stages', dc: 'var(--cream)', badge: 'stack' },
  { id: 'c3-art-01', what: 'The art', dc: 'var(--violet)', badge: 'stack' },
  { flyer: 'p-loop-feed', what: 'Presale is open (the pick)', dc: '#5fe08a' },
  { flyer: 's-drop-feed', what: 'Reel: a lap of the 3D park', dc: 'var(--pink)', badge: 'reel' },
  { flyer: 'p-hold-feed', what: 'Hold tight', dc: 'var(--teal)' },
  { id: 'c2-rides-01', what: 'The rides after dark', dc: 'var(--amber)', badge: 'stack' },
  { id: 'c1-what-01', what: 'What is Thrill City', dc: 'var(--cherry)', badge: 'stack' },
  { flyer: 's-go-feed', what: 'Reel: the 2025 recap', dc: 'var(--amber)', badge: 'reel' },
];
export const GRID_ROWS = [
  ['Lineup day', 'Week 6 · the three stage colours'],
  ['Stages and art', 'Weeks 5 and 6 · dusk, one type tile'],
  ['Presale', 'Weeks 3 and 4 · green, pink, teal'],
  ['Tease', 'Weeks 1 and 2 · warm, after dark'],
];
