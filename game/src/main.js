// Boot and the one loop: input is read every frame, the match advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), sounds queued by the
// match are played, and the renderer paints what is there. The game moves between
// title, character select, intro, fight, paused, round end and match end.
//
// ?shot=cover|special|ko (with &seed=N, ignored) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP, VIEW } from './config.js';
import { createMatch, stepMatch } from './game.js';
import { createInput } from './input.js';
import { drawMatch, getButtons } from './render.js';
import { ensureAudio, playSound } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const match = createMatch();

function runShot(name) {
  stageShot(name, match);
  let painted = 0;
  function paint() {
    drawMatch(ctx, match);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function playQueued() {
    for (const name of match.sounds) playSound(name);
    match.sounds.length = 0;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const click = input.takeClick();
    let clickId = null;
    if (click) {
      ensureAudio();
      for (const b of getButtons(match)) {
        if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
          clickId = b.id;
          break;
        }
      }
    }
    const mouse = input.mouse();
    let hover = null;
    for (const b of getButtons(match)) {
      if (mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) {
        hover = b.id;
        break;
      }
    }
    const ui = {
      confirm: input.confirmPressed(),
      pause: input.pausePressed(),
      clickId,
      hover,
    };
    const controls = [input.controls(0), input.controls(1)];

    while (accumulator >= STEP) {
      stepMatch(match, controls, ui, STEP);
      ui.confirm = false;
      ui.pause = false;
      ui.clickId = null;
      accumulator -= STEP;
    }
    playQueued();
    drawMatch(ctx, match);
    input.endFrame();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && match.screen === 'fight') {
      match.screen = 'paused';
      announce('Paused.');
    }
  });
  canvas.addEventListener('pointerdown', () => ensureAudio(), { once: true });
  window.addEventListener('keydown', () => ensureAudio(), { once: true });

  announce('Ember Clash. Two players, one rooftop. Press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
