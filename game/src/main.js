// Turkey Run — entry point. Owns the canvas, the fixed-step loop, the screen state
// machine (title / play / paused / over / escaped) and the screenshot scenes
// (?shot=start|play|kitchen|end&seed=N renders one staged frame, no loop).
import { FIELD, STEP, BEST_KEY } from './config.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
// A ?seed= pins the run (screenshots); live play rolls a fresh seed each visit.
const seedParam = params.get('seed');
const seed = seedParam ? Number(seedParam) || 1 : Math.floor(Math.random() * 2147483647);

const world = createWorld(seed);
const audio = createAudio();
const input = createInput(canvas);

try {
  world.state.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
} catch {
  world.state.best = 0;
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(Math.max(world.state.best, world.state.distance))));
  } catch { /* private mode: best score just does not persist */ }
}

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function playSound(event) {
  switch (event) {
    case 'pickup': audio.pickup(world.state.combo); break;
    case 'dash': audio.dash(); break;
    case 'hit': audio.hit(); break;
    case 'alarm': audio.alarm(); break;
    case 'hide': audio.hide(); break;
    case 'caught': audio.caught(); saveBest(); break;
    case 'escaped': audio.escaped(); saveBest(); break;
    case 'knife': audio.knife(); break;
    case 'nearMiss': audio.pickup(8); break;
    case 'shield': audio.pickup(4); break;
    default: break;
  }
}

function readInput() {
  const move = input.moveVector();
  return {
    mx: move.x,
    my: move.y,
    dash: input.dashHeld() || input.wasPressed(' '),
    hidePressed: input.wasPressed('e'),
    pointer: input.pointer(),
  };
}

function announce() {
  const s = world.state;
  const line = s.screen === 'play'
    ? `Score ${Math.floor(s.score)}, ${Math.floor(s.distance)} metres of 1200, ${s.lives} lives, farmer ${s.farmer.state}.`
    : s.screen === 'title'
      ? 'Turkey Run. Press Enter or click to run.'
      : s.screen === 'over'
        ? `Caught! Final score ${Math.floor(s.score)}, ${Math.floor(s.distance)} metres. Press R to run again.`
        : s.screen === 'escaped'
          ? `Escaped! Final score ${Math.floor(s.score)}. Press R to run again.`
          : 'Paused.';
  if (statusEl.textContent !== line) statusEl.textContent = line;
}

// --- Screenshot mode: stage one frame, draw it once, stop. ---
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, world);
  world.state.screen = staged.screen;
  if (shot === 'start') world.state.screen = 'title';
  render(ctx, world.state);
  window.__shotReady = true;
} else {
  // --- Live game loop ---
  let last = performance.now();
  let acc = 0;
  let announcedAt = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const s = world.state;

    if (input.wasPressed('m')) {
      const muted = audio.toggleMute();
      void muted;
    }

    if (s.screen === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed(' ') || input.pointer().down) {
        audio.unlock();
        audio.click();
        world.reset();
        audio.gobble();
      }
    } else if (s.screen === 'play') {
      if (input.wasPressed('p') || input.wasPressed('Escape')) {
        s.screen = 'paused';
        audio.click();
      } else {
        acc += dt;
        while (acc >= STEP) {
          const events = [];
          const gameInput = readInput();
          world.step(STEP, gameInput, events);
          for (const event of events) playSound(event);
          acc -= STEP;
          if (s.screen !== 'play') { acc = 0; break; }
        }
      }
    } else if (s.screen === 'paused') {
      if (input.wasPressed('p') || input.wasPressed('Escape') || input.pointer().down) {
        s.screen = 'play';
        audio.click();
      }
    } else if (s.screen === 'over' || s.screen === 'escaped') {
      if (input.wasPressed('r') || input.wasPressed('Enter') || input.pointer().down) {
        audio.click();
        world.reset();
        audio.gobble();
      }
    }

    render(ctx, s);
    if (now - announcedAt > 1000) { announcedAt = now; announce(); }
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
