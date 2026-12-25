const startRide = document.querySelector('#ride-start');
const stage = document.querySelector('#ride-view');
const controls = document.querySelector('#ride-controls');
const play = document.querySelector('#ride-play');
const slider = document.querySelector('#ride-position');
const status = document.querySelector('#ride-status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let engine;
let frame = 0;

function draw() {
  const position = Number(slider.value) / 1000;
  const distance = position < 0.28
    ? -24 * (1 - position / 0.28) ** 1.95 + 0.12
    : 0.12 + 147 * ((position - 0.28) / 0.72) ** 1.53;
  engine.seek(distance, 'ride', 0);
}

function pause() {
  cancelAnimationFrame(frame);
  frame = 0;
  play.textContent = 'Play ride';
}

function fallback() {
  pause();
  stage.querySelector('canvas')?.remove();
  controls.hidden = true;
  status.textContent = 'The 3D view is unavailable here. Use the link below for more views and the ride film.';
}

startRide.hidden = false;
startRide.addEventListener('click', async () => {
  startRide.disabled = true;
  status.textContent = 'Loading the 3D ride…';
  try {
    const canvas = document.createElement('canvas');
    if (!canvas.getContext('webgl2')) throw new Error('WebGL2 unavailable');
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '../hand/render.js';
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    const width = Math.min(960, Math.max(360, Math.round(stage.clientWidth)));
    const height = Math.round(width * stage.clientHeight / stage.clientWidth);
    engine = window.makePark(canvas, width, height);
    draw();
    stage.append(canvas);
    canvas.addEventListener('webglcontextlost', fallback, { once:true });
    status.textContent = '';
    controls.hidden = false;
    (reducedMotion.matches ? slider : play).focus();
  } catch {
    fallback();
  } finally {
    startRide.hidden = true;
  }
});

slider.addEventListener('input', () => {
  pause();
  draw();
});

play.addEventListener('click', () => {
  if (frame) return pause();
  if (slider.value === slider.max) slider.value = 0;
  const start = performance.now() - Number(slider.value) * 11;
  let last = 0;
  play.textContent = 'Pause ride';

  function tick(time) {
    if (time - last >= 32) {
      slider.value = Math.min(1000, Math.round((time - start) / 11));
      last = time;
      draw();
    }
    if (slider.value === slider.max) pause();
    else frame = requestAnimationFrame(tick);
  }

  frame = requestAnimationFrame(tick);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && frame) pause();
});
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting && frame) pause();
}).observe(stage);
