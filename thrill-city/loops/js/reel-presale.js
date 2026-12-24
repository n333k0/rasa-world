// "Presale teaser": pictures cut on a 124 bpm beat with a zoom punch-in, three ride commands slamming in,
// then the logo, "Los Angeles" and "Sign up for presale". No venue, no artists. The date only with ?date=1.
import { play, Q, FPS, beatFrame, clamp, BEAT } from './kit.js';
import { setup, cover, punch, shade, flash, mono, serif, endCard, W, H, PINK, CREAM } from './reel.js';

// each command owns four beats: a picture on beats 1, 2 and 3, then two quick ones on the last beat
const SECTIONS = [
  { words: ['Hold', 'tight'], from: 'below', pics: [['chrome-grip', 0.42, 0.42], ['helmet', 0.55, 0.4], ['snake', 0.5, 0.45], ['moth', 0.5, 0.42], ['ferris-vinyl', 0.5, 0.5]] },
  { words: ['After', 'dark'], from: 'left', pics: [['eclipse-palms', 0.6, 0.5], ['bubble', 0.5, 0.45], ['dogs', 0.55, 0.4], ['carousel-horse', 0.42, 0.35], ['prism-rider', 0.58, 0.4]] },
  { words: ['One', 'more'], from: 'right', pics: [['cherries-red', 0.5, 0.45], ['red-boots', 0.6, 0.45], ['scream', 0.6, 0.38], ['couple', 0.45, 0.4], ['poppy-track', 0.55, 0.45]] },
];
const END = 'neon-loop-moon', END_B = 12, TOTAL_B = 20;
const FRAMES = beatFrame(TOTAL_B), DUR = FRAMES / FPS;
const K = await setup([...SECTIONS.flatMap((s) => s.pics.map((p) => p[0])), END]);
const { ctx, pics } = K;

// the cut list, in frames
const shots = [];
SECTIONS.forEach((s, i) => { const b = i * 4; [0, 1, 2, 3, 3.5].forEach((o, j) => shots.push({ f0: beatFrame(b + o), f1: beatFrame(b + (j < 3 ? o + 1 : o + 0.5)), pic: s.pics[j], sec: i })); });
const endF = beatFrame(END_B);
const DATE = Q.get('date') === '1' ? 'Saturday · May 1, 2027' : '';

function draw(t) {
  const f = Math.min(FRAMES - 1, Math.floor(t * FPS + 1e-3));
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#07060d'; ctx.fillRect(0, 0, W, H);
  if (f < endF) {
    const sh = shots.find((s) => f >= s.f0 && f < s.f1), tau = (f - sh.f0) / FPS, len = (sh.f1 - sh.f0) / FPS, sec = SECTIONS[sh.sec];
    cover(ctx, pics[sh.pic[0]], punch(tau, len), sh.pic[1], sh.pic[2]);
    shade(ctx, 0.62, 0.7);
    flash(ctx, f, sh.f0, sh.sec === 1 ? '181,107,255' : sh.sec === 2 ? '255,63,146' : '47,214,230', 0.3);
    // the command: one word a beat, held, then thrown out just before the next one
    const b0 = beatFrame(sh.sec * 4), out0 = beatFrame(sh.sec * 4 + 4) - 4;
    const k = [0, 1].map((i) => clamp((f - (b0 + beatFrame(i) ) + 1) / 7)), o = [0, 1].map((i) => clamp((f - out0 - i + 1) / 4));
    serif(ctx, sec.words, { y: 870, size: 372, lead: 0.8, k, o, from: sec.from });
    mono(ctx, 'Thrill City', 70, 300); mono(ctx, 'Los Angeles', W - 70, 300, { align: 'right' });
    mono(ctx, 'Presale', 70, 1452, { color: PINK }); mono(ctx, 'Sign-up open', 70, 1492);
    mono(ctx, String(shots.indexOf(sh) + 1).padStart(2, '0') + ' / ' + shots.length, W - 70, 1492, { align: 'right', alpha: 0.7 });
  } else {
    const tau = (f - endF) / FPS;
    cover(ctx, pics[END], 1.2 - 0.1 * (1 - Math.pow(1 - clamp(tau / 0.35), 5)) + 0.03 * tau / 4, 0.5, 0.5, 0.5);
    shade(ctx, 0.7, 0.9);
    flash(ctx, f, endF, '255,244,226', 0.5);
    endCard(ctx, K, tau, BEAT, { date: DATE });
  }
}
play({ dur: DUR, draw });
