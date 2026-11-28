// Boot and the frame loop for Lullock. The canvas is a fixed 1280x720 logical space
// scaled to the window; the world steps at a fixed 60 Hz whatever the display's rate.
// A `?shot=start|play|end` query stages a deterministic screenshot scene instead of
// the title screen, and sets `window.__shotReady` once the frame is drawn, so a
// headless browser can capture exactly what a real session looks like.

import { FIELD, STEP } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { makeWorld } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;
const shot = params.get('shot');

const audio = makeAudio();
const world = makeWorld(audio, seed);
makeInput(canvas, world, audio);

// A read-only handle for playtests and screenshots (no secrets, just the world).
window.__lullock = { world };

let shotScreen = null;
if (shot !== null) {
  shotScreen = stageShot(shot, world);
}

/** Keep the screen-reader status line in step with the session. */
function announce() {
  const settled = world.settledCount();
  if (world.screen === 'title') {
    status.textContent = 'Lullock, a bedtime puzzle. Press Enter or click to begin.';
  } else if (world.screen === 'play') {
    status.textContent = `Lullock: ${settled} of 8 tiles settled. The room dims as you settle tiles.`;
  } else if (world.screen === 'breathing') {
    status.textContent = 'The puzzle is done. Breathe in, breathe out, slowly.';
  } else {
    status.textContent = 'Goodnight. Lullock keeps the moon safe.';
  }
}

let last = performance.now();
let accumulator = 0;
let announcedScreen = '';

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    world.step(STEP);
    accumulator -= STEP;
  }
  drawWorld(ctx, world);
  if (world.screen !== announcedScreen) {
    announcedScreen = world.screen;
    announce();
  }
  if (shot !== null && !window.__shotReady) {
    window.__shotReady = true;
    window.__shot = { shot, screen: world.screen, settled: world.settledCount(), dim: world.dim };
  }
  requestAnimationFrame(frame);
}

announce();
requestAnimationFrame(frame);
