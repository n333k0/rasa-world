// "Countdown": five quick numbered cards, 5 to 1, each with its own picture and ride command, then the logo.
// For the last days before presale. The cards speed up: 3 beats, 3, 2, 2, 2.
import { play, Q, FPS, beatFrame, clamp, outP4, inP3, BEAT } from './kit.js';
import { setup, cover, punch, shade, flash, mono, serif, endCard, W, H, PINK, CREAM, TEAL, AMBER, VIOLET, SERIF } from './reel.js';

const CARDS = [
  { n: '5', words: ['Eyes', 'open'], pic: ['bear', 0.5, 0.42], beats: 3, color: TEAL },
  { n: '4', words: ['Hands', 'up'], pic: ['crowd-rainbow', 0.5, 0.5], beats: 3, color: AMBER },
  { n: '3', words: ['Let', 'go'], pic: ['fairy-swing', 0.55, 0.45], beats: 2, color: VIOLET },
  { n: '2', words: ['No', 'brakes'], pic: ['bumper-car', 0.45, 0.42], beats: 2, color: PINK },
  { n: '1', words: ['Double', 'drop'], pic: ['speaker-coaster', 0.4, 0.5], beats: 2, color: CREAM },
];
const END = 'poppy-la', TOTAL_B = 19;
let b = 0; CARDS.forEach((c) => { c.f0 = beatFrame(b); b += c.beats; c.f1 = beatFrame(b); });
const endF = beatFrame(b), FRAMES = beatFrame(TOTAL_B), DUR = FRAMES / FPS;
const K = await setup([...CARDS.map((c) => c.pic[0]), END]);
const { ctx, pics } = K;
const DATE = Q.get('date') === '1' ? 'Saturday · May 1, 2027' : '';

function draw(t) {
  const f = Math.min(FRAMES - 1, Math.floor(t * FPS + 1e-3));
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#07060d'; ctx.fillRect(0, 0, W, H);
  if (f < endF) {
    const i = CARDS.findIndex((c) => f >= c.f0 && f < c.f1), c = CARDS[i], tau = (f - c.f0) / FPS, len = (c.f1 - c.f0) / FPS;
    cover(ctx, pics[c.pic[0]], punch(tau, len, 0.2, 0.07), c.pic[1], c.pic[2], 0.12);
    shade(ctx, 0.7, 0.85);
    flash(ctx, f, c.f0, '255,244,226', 0.42);
    // the number: whips in from alternate sides, huge
    const a = clamp((f - c.f0 + 1) / 6), e = outP4(a), out = clamp((f - (c.f1 - 3) + 1) / 3), dir = i % 2 ? 1 : -1;
    ctx.save(); ctx.font = `400 960px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = c.color;
    ctx.fillText(c.n, W / 2 + dir * (1 - e) * W - dir * inP3(out) * W, 1110); ctx.restore();
    // the command rises under it a few frames later
    const k = [0, 1].map((j) => clamp((f - c.f0 - 3 - j * 2) / 6)), o = [0, 1].map(() => clamp((f - (c.f1 - 3) + 1) / 3));
    serif(ctx, [c.words.join(' ')], { y: 1330, size: 236, k, o });
    mono(ctx, 'Thrill City', 70, 300); mono(ctx, 'Los Angeles', W - 70, 300, { align: 'right' });
    mono(ctx, 'Presale countdown', W / 2, 1452, { align: 'center', color: PINK });
    // five ticks: one goes dark with every card
    for (let d = 0; d < 5; d++) { ctx.fillStyle = d < 5 - i ? c.color : 'rgba(255,244,226,.28)'; ctx.fillRect(W / 2 - 150 + d * 64, 1482, 44, 5); }
  } else {
    const tau = (f - endF) / FPS;
    cover(ctx, pics[END], 1.3 - 0.1 * (1 - Math.pow(1 - clamp(tau / 0.35), 5)) + 0.03 * tau / 4, 0.5, 0.5, 0.64);
    shade(ctx, 0.7, 0.92);
    flash(ctx, f, endF, '255,244,226', 0.5);
    endCard(ctx, K, tau, BEAT, { date: DATE });
  }
}
play({ dur: DUR, draw });
