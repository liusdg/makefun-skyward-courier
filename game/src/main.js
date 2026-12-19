// Boot and one loop: input is sampled every frame, the world advances in fixed 1/60 s steps,
// and the renderer paints what is there. ?shot=cover|gate|landing|result stages a real frame.

import { BEST_KEY, STEP } from './config.js';
import { createWorld, EVENT_CRASH, EVENT_GATE, EVENT_LAND, EVENT_MISS } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_LANDED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private browsing still plays; the best score only lasts this visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  // Paint immediately and keep painting for a while: headless capture samples a composited frame.
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 120) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  renderer.draw(world.state, scene.screen, scene.best);
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function launch() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Courier launched. Three gates, then the runway.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && screen !== SCREEN_PLAY) launch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Holding pattern.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Back on course.');
    }
  }

  function react(events) {
    if (events & EVENT_GATE) announce(world.state.message);
    else if (events & EVENT_MISS) announce(world.state.message);
    if (events & (EVENT_LAND | EVENT_CRASH)) {
      screen = events & EVENT_LAND ? SCREEN_LANDED : 'crashed';
      if (world.state.score > best) {
        best = world.state.score;
        saveBest(best);
      }
      announce(world.state.message + ' Score ' + world.state.score + '.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      const control = input.control();
      while (accumulator >= STEP) {
        react(world.step(STEP, control));
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) break;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Holding pattern.');
    }
  });

  announce('Skyward Courier. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
