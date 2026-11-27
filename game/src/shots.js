// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (chase the lowest corn, slip through fence gaps, dash when the farmer
// closes in, keep clear of knives and ovens), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { FIELD, STEP, GOAL_DISTANCE } from './config.js';
import { EVENT_OVER, EVENT_ESCAPED } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const KITCHEN_TARGET = 860;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer the turkey: toward corn and fence gaps, away from the farmer and knives. */
function autopilot(state, horizon) {
  const p = state.player;
  const f = state.farmer;
  let mx = 0.6;
  let my = 0;
  let dash = false;

  // Nearest corn pulls the turkey.
  let corn = null;
  for (const c of state.corns) {
    if (c.x > p.x - 40 && (corn === null || c.x < corn.x)) corn = c;
  }
  if (corn) {
    mx = corn.x > p.x + 12 ? 1 : corn.x < p.x - 12 ? -0.4 : 0.3;
    my = corn.y > p.y + 10 ? 0.8 : corn.y < p.y - 10 ? -0.8 : 0;
  }
  // Slip through the next fence's gap.
  for (const fence of state.fences) {
    if (fence.x > p.x && fence.x - p.x < 190) {
      const centre = fence.gapY + fence.gapH / 2;
      if (p.y < fence.gapY - 6) my = 1;
      else if (p.y > fence.gapY + fence.gapH + 6) my = -1;
      else my = centre > p.y ? 0.4 : -0.4;
      mx = 0.6;
    }
  }
  // Keep clear of falling and rolling knives.
  for (const k of state.knives) {
    if (k.state === 'gone') continue;
    const closing = k.state === 'roll' ? k.x - p.x : Math.abs(k.x - p.x);
    if (k.state === 'fall' && Math.abs(k.x - p.x) < 90 && k.y < p.y) mx = k.x > p.x ? -1 : 1;
    if (k.state === 'roll' && closing > 0 && closing < 170 && Math.abs(k.y - p.y) < 80) { my = p.y > 320 ? -1 : 1; mx = 0.2; }
  }
  // Do not run into an oven.
  for (const oven of state.ovens) {
    if (oven.x > p.x && oven.x - p.x < 150 && p.y > oven.y - 30) my = -1;
  }
  // The farmer is close: run right and dash.
  const farmerGap = p.x - f.x;
  if (farmerGap < 280) { mx = 1; if (farmerGap < 200) dash = true; }
  if (farmerGap < 110) my = p.y > 360 ? -0.8 : 0.8;
  // A careless pilot for the end scene: it only looks a moment ahead.
  if (horizon < 0.4) { mx = 0.2; my = 0; dash = false; }
  return { mx, my, dash, hidePressed: false, pointer: { active: false, down: false, x: 0, y: 0 } };
}

/**
 * Set `world` to the named scene (start, play, kitchen or end) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    const events = [];
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, autopilot(state, 0.7), events);
    state.screen = 'title';
    return { screen: 'title' };
  }
  if (name === 'kitchen') {
    const events = [];
    let guard = 0;
    while (state.distance < KITCHEN_TARGET && guard < 600 / STEP) {
      world.step(STEP, autopilot(state, 0.7), events);
      guard += 1;
      if (state.screen === 'over' || state.screen === 'escaped') break;
    }
    for (let i = 0; i < 4 / STEP; i += 1) {
      world.step(STEP, autopilot(state, 0.7), events);
      if (state.screen !== 'play') break;
    }
    return { screen: state.screen };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? 0.25 : 0.7;
  const events = [];
  for (let i = 0; i < limit / STEP; i += 1) {
    const ev = world.step(STEP, autopilot(state, horizon), events);
    if (state.screen === 'over' || state.screen === 'escaped') break;
  }
  if (name === 'end' && state.screen === 'play') {
    // The careless pilot survived: force the caught ending it was heading for.
    state.lives = 0;
    state.screen = 'over';
  }
  return { screen: state.screen };
}

/** Best distance reached by the autopilot in a full run (a smoke-test helper). */
export function autopilotDistance(world, seconds = 150) {
  world.reset();
  const events = [];
  for (let i = 0; i < seconds / STEP; i += 1) {
    world.step(STEP, autopilot(world.state, 0.7), events);
    if (world.state.screen !== 'play') break;
  }
  return { distance: world.state.distance, score: world.state.score, screen: world.state.screen };
}
