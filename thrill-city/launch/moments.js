// Every word on the launch pages, in one place, in the order the moments happen.
// index.html (one page per moment, ?p=) and all.html (the whole sale as a path) both read this file.
// Facts: Los Angeles, 21+, RASA presents, the 2025 edition was at a theme park at night and sold out.
// Date, venue, lineup and prices are not confirmed, so the copy says "to be announced". <br> is a line break wide screens use.
(() => {
  const DATE = new URLSearchParams(location.search).get('date') === '1' ? 'May 1, 2027 · tentative' : 'Date to be announced';
  const WHAT = 'A night of coasters, house, techno and art in Los\u00a0Angeles.';
  const Q = {
    what: ['What is this?', 'A night with the coasters running, house and techno playing and art all over the place. RASA puts it on. The last edition sold out.'],
    when: ['When and where?', 'Los Angeles. The date and the venue are to be announced. The list gets an email once they are set.'],
    age: ['Is it 21+?', 'Yes. Everyone through the gate is 21 or over.'],
    price: ['How much are tickets?', 'Prices are to be announced. The first tier is the lowest, and each tier after it costs more.'],
    who: ['Who is playing?', 'House and techno. The names are to be announced, and the list gets them first.'],
    data: ['What do you do with my email?', 'Presale, tickets and lineup news. In this preview the form is a demo and saves nothing.'],
  };

  // now: which stop of the path is lit (0 sign up, 1 presale, 2 general sale, 3 last tickets, 4 show night)
  // stops: words that change on a stop for this moment. panel: the block only this moment needs.
  // c in the first screen: text, or { clock: 1 }, or { ladder: 1 }. pics: rides, music, art. close: picture and headline.
  const M = {
    lineup: { name: 'Lineup soon', h: ['Lineup', 'soon'], giant: 'WHO PLAYS', cta: 'Tell me first', small: 'Sign up', acc: '--teal', cur: ['Who', 'plays'], film: 'moon',
      why: 'The list gets the names before anyone else.',
      l: 'RASA presents', r: '21+ · After dark', a: DATE, c: 'Names to be announced', b: 'Los Angeles',
      sheet: ['Hear it first', 'Leave your email and you get the lineup the moment it drops.', 'Tell me first', 'You hear it first', 'The lineup lands in your inbox the moment it drops. The same list gets presale, so you are sorted for tickets too.'],
      how: { t: 'How to hear it first', steps: [
        ['Leave your email', 'One address. It is the same list that gets presale.'],
        ['The names, early', 'The full lineup in your inbox before we post it anywhere.'],
        ['Lineup day', 'To be announced. The email finds you, so stop refreshing.']] },
      panel: { t: 'What the list <br>hears first', p: 'Four things we have not told anyone yet.', rows: [
        ['The names', 'Before they go up anywhere else'], ['The place', 'When the venue is confirmed'], ['The date', 'When it is locked'], ['Presale', 'One email, the moment it opens']] },
      now: 0, here: 'You are here', stops: { 0: ['Sign up', 'The lineup comes next'] }, pics: ['fairy-swing', 'ferris-vinyl', 'poppy-track'],
      faq: [['When does the lineup drop?', 'To be announced. We email the list first and post it after.'], Q.what, Q.when, Q.age],
      close: ['w-jungle', 'Ears first'], also: ['Came for tickets? Sign up for presale', '?p=presale'] },

    presale: { name: 'Presale sign-up open', h: ['Presale', 'sign-up open'], giant: 'PRESALE', cta: 'Sign up for presale', small: 'Sign up', acc: '--pink', cur: ['Sign', 'up'], film: 'lift',
      why: 'The list buys first, at the lowest price.',
      l: 'RASA presents', r: '21+ · After dark', a: DATE, c: 'Last edition sold out', b: 'Los Angeles',
      sheet: ['Sign up for presale', 'Leave your email and you hear first when presale opens.', 'Sign me up', 'You are on the list', 'One email the moment presale opens, with your link in it. Nothing to do until then.'],
      how: { t: 'How presale works', steps: [
        ['Leave your email', 'That is the whole form.'],
        ['First go at tickets', 'A link to buy before general sale, at the lowest price tier.'],
        ['The day it opens', 'To be announced. You get one email the moment it does.']] },
      now: 0, here: 'You are here', pics: ['scream', 'speaker-coaster', 'moth'],
      faq: [Q.what, ['What is presale?', 'A head start. People on the list buy before tickets go on sale to everyone else.'], Q.when, Q.age],
      close: ['w-saturn', 'First in line'], also: ['Want to know who is playing?', '?p=lineup'] },

    live: { name: 'Presale is live', h: ['Presale', 'is live'], giant: 'LIVE NOW', cta: 'Get presale access', small: 'Get access', acc: '--teal', cur: ['Go', 'now'], film: 'rings',
      why: 'The list is buying now, at the lowest price.',
      l: 'Presale is open', r: 'Los Angeles', a: '21+ · After dark', c: 'Prices to be announced', b: DATE,
      sheet: ['Get presale access', 'Leave your email and we send your presale link. The ticket link is to be announced.', 'Send my link', 'Check your inbox', 'Your presale link is in the email. Open it, pick your tickets, tell the group chat.'],
      how: { t: 'How to get in now', steps: [
        ['Ask for your link', 'Use the email you signed up with. New here? Any email works.'],
        ['The lowest tier', 'Presale tickets are the first ones out and the cheapest.'],
        ['While it is open', 'Presale ends before general sale starts. Both dates to be announced.']] },
      now: 1, here: 'You are here', pics: ['chrome-grip', 'headphones', 'snake'],
      faq: [['I never signed up. Can I still buy?', 'Yes. Leave your email now and the link comes to you.'], ['How many tickets can I buy?', 'The limit per person is to be announced. It will be in your presale email.'], Q.price, Q.age],
      close: ['w-ocean', 'The gate is open'], also: ['Want to know who is playing?', '?p=lineup'] },

    '24h': { name: '24 hours left', h: ['24 hours', 'left'], giant: '24 HOURS', cta: 'Sign up before it closes', small: 'Sign up', acc: '--amber', cur: ['Last', 'day'], film: 'ride',
      why: 'When the clock stops, so does the presale price.',
      l: 'Presale closes in', r: 'Los Angeles', a: '21+ · After dark', c: { clock: 1 }, b: 'Sample clock',
      sheet: ['Sign up before it closes', 'Leave your email to get in before presale closes. The closing time is to be announced.', 'Sign me up', 'You made it', 'Your presale link is in the email. Use it before the clock stops.'],
      how: { t: 'What to do today', steps: [
        ['Beat the clock', 'Leave your email while it is still running.'],
        ['The presale price', 'The lowest tier, before general sale opens.'],
        ['Until zero', 'Closing time to be announced. The clock on this page is a sample.']] },
      panel: { clock: 1, p: 'What changes when it hits zero.', rows: [
        ['Presale price', 'Closes'], ['Buying before everyone', 'Closes'], ['General sale', 'Opens next, date to be announced'], ['Lineup news', 'Keeps coming to the list']] },
      now: 1, here: 'You are here', stops: { 1: ['Presale', 'Closing in 24 hours'] }, pics: ['helmet', 'crowd-rainbow', 'poppy-la'],
      faq: [['What if I miss it?', 'Tickets go on general sale to everyone, at a higher tier. The day is to be announced.'], ['I am on the list already. Now what?', 'Use the link in your presale email. It stops with the clock.'], Q.price, Q.age],
      close: ['w-eclipse-red', 'Do it today'], also: ['New here? See what presale gets you', '../presale/'] },

    tier: { name: 'Tier 1 is gone', h: ['Tier 1', 'is gone'], giant: 'TIER TWO', cta: 'Get tier 2', small: 'Get tier 2', acc: '--violet', cur: ['Tier', 'two'], film: 'streaks',
      why: 'Tier 2 is open, and it is the lowest price left.',
      l: 'Tier 2 is open', r: 'Los Angeles', a: '21+ · After dark', c: { ladder: 1 }, b: 'Prices to be announced',
      sheet: ['Get tier 2', 'Leave your email and we send the tier 2 link. Prices are to be announced.', 'Send my link', 'Check your inbox', 'Your tier 2 link is in the email. The price holds until the tier runs out.'],
      how: { t: 'How to get tier 2', steps: [
        ['Ask for the link', 'Leave your email and we send it over.'],
        ['The lowest price left', 'Tier 1 went to the people who moved first. This is the next one up.'],
        ['Until it runs out', 'Then tier 3 opens and the price goes up again.']] },
      panel: { ladder: 1, t: 'Every tier <br>costs more', p: 'One tier is open at a time. When it sells out, the next one opens. Prices to be announced.' },
      now: 1, here: 'You are here', stops: { 1: ['Presale', 'Tier 1 gone, tier 2 open'] }, pics: ['bumper-car', 'speaker-coaster', 'bubble'],
      faq: [['What is a tier?', 'A batch of tickets at one price. When the batch is gone, the next one costs a bit more.'], ['Does tier 2 get me less?', 'No. The tier only sets the price you pay.'], Q.when, Q.age],
      close: ['w-galaxy', 'Two beats three'], also: ['Want to know who is playing?', '?p=lineup'] },

    sale: { name: 'On sale now', h: ['On sale', 'now'], giant: 'ON SALE', cta: 'Get tickets', small: 'Tickets', acc: '--lilac', cur: ['Get', 'in'], film: 'station',
      why: 'Tickets are open to everyone. No list needed.',
      l: 'Tickets are out', r: 'Los Angeles', a: '21+ · After dark', c: 'Ticket link to be announced', b: DATE,
      sheet: ['Get tickets', 'The ticket link is to be announced. Leave your email and we send it when it is ready.', 'Send my link', 'Check your inbox', 'Your ticket link comes by email as soon as it is ready.'],
      how: { t: 'How to get tickets', steps: [
        ['Get the link', 'Leave your email and we send it when it is ready.'],
        ['A ticket each', 'General sale is open to everyone. Bring the group chat.'],
        ['Until they are gone', 'The last edition sold out, so the back of the line is a gamble.']] },
      now: 2, here: 'You are here', pics: ['red-boots', 'headphones', 'carousel-horse'],
      faq: [Q.what, Q.price, Q.when, Q.age],
      close: ['w-lilac-clouds', 'See you after dark'], also: ['Want to know who is playing?', '?p=lineup'] },

    last: { name: 'Last tickets', h: ['Last', 'tickets'], giant: 'LAST CALL', cta: 'Get the last tickets', small: 'Tickets', acc: '--cherry', cur: ['Last', 'call'], film: 'eclipse',
      why: 'This is the final release. After it comes the waitlist.',
      l: 'Almost gone', r: 'Los Angeles', a: '21+ · After dark', c: 'Final release', b: 'Sample status',
      sheet: ['Get the last tickets', 'The ticket link is to be announced. Leave your email and we send it when it is ready.', 'Send my link', 'Check your inbox', 'Your ticket link comes by email. Use it the minute you see it.'],
      how: { t: 'How to get one', steps: [
        ['Move now', 'Leave your email and we send the ticket link.'],
        ['One of the last', 'The final release. There is no tier after this one.'],
        ['Until they are gone', 'Then this page turns into the waitlist.']] },
      now: 3, here: 'You are here', pics: ['couple', 'crowd-rainbow', 'cherries-red'],
      faq: [['How many are left?', 'The count is to be announced. This is the final batch.'], ['Will there be more?', 'Only if someone returns one, and those go to the waitlist first.'], Q.when, Q.age],
      close: ['w-loop-stage', 'Last ones in'], also: ['Too late? See how the waitlist works', '?p=out'] },

    out: { name: 'Sold out', h: ['We are', 'sold out'], giant: 'SOLD OUT', cta: 'Join the waitlist', small: 'Waitlist', acc: '--cream', hover: '--pink', cur: ['Wait', 'list'], film: 'dark',
      why: 'Returned tickets go to the waitlist first.',
      l: 'Every ticket is gone', r: 'Los Angeles', a: '21+ · After dark', c: 'The waitlist is open', b: 'Sample status',
      sheet: ['Join the waitlist', 'Leave your email and we write to you if tickets come back.', 'Join the waitlist', 'You are on the waitlist', 'If a ticket comes back, you get an email with a link to buy it. Keep an eye on your inbox up to show night.'],
      how: { t: 'How the waitlist works', steps: [
        ['Join the waitlist', 'One email address is all we need.'],
        ['First call on returns', 'When a ticket comes back, the waitlist hears before anyone else.'],
        ['Any day until the show', 'Returns are luck. There may be a few, there may be none.']] },
      panel: { t: 'How returns <br>come back', p: 'What happens when somebody cannot make it.', rows: [
        ['A ticket is returned', 'It goes to the waitlist first'], ['You get an email', 'With a link to buy it'], ['Your time to decide', 'To be announced'], ['The price', 'To be announced']] },
      now: 3, here: 'You are here', stops: { 3: ['Last tickets', 'All gone'] }, pics: ['prism-rider', 'ferris-vinyl', 'moth'],
      faq: [['Does the waitlist cost anything?', 'No. You only pay if a ticket comes back and you want it.'], ['Can I buy from someone else?', 'The resale rules are to be announced. Until then, wait for our email.'], Q.when, Q.age],
      close: ['w-crystal-moon', 'Stay close'], also: ['Next time, be early: how presale works', '../presale/'] },
  };

  const STOPS = [['Sign up', 'All it takes is your email'], ['Presale', 'The list buys first'], ['General sale', 'Open to everyone'], ['Last tickets', 'The final release'], ['Show night', 'Los Angeles, after dark']];
  const NIGHT = { t: 'What happens <br>after dark', p: 'The last edition took over a theme park at night and sold out. The next venue is to be announced.',
    items: [['Rides', 'Coasters running in the dark, lit up and loud.'], ['House and techno', 'Dance floors between the drops.'], ['Art', 'Strange things in the corners. Go looking.']] };
  const TIERS = [['Tier 1', 'Gone', 'gone'], ['Tier 2', 'Open now', 'now'], ['Tier 3', 'Next', ''], ['Final', 'Last', '']];
  window.TC_SALE = { ORDER: ['lineup', 'presale', 'live', '24h', 'tier', 'sale', 'last', 'out'], M, STOPS, NIGHT, TIERS, DATE, WHAT };
})();
