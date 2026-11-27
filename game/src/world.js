// The whole game state and its rules: the turkey, the farmer's chase AI, the three
// stages, hazards, pickups, combos and scoring. No drawing and no sound here —
// step() returns event names and main.js turns them into sound and screens.
import { FIELD, STEP, GOAL_DISTANCE, PX_PER_METRE, PLAYER, FARMER, LIVES, STAGES, PICKUP, KNIFE } from './config.js';
import { createRandom, range, clamp } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_ESCAPED = 2;

export function stageFor(distance) {
  for (const stage of STAGES) if (distance < stage.to) return stage;
  return STAGES[STAGES.length - 1];
}

export function createWorld(seed = 1) {
  let random = createRandom(seed);
  const state = {
    seed,
    time: 0,
    screen: 'title',
    distance: 0,
    score: 0,
    lives: LIVES,
    combo: 0,
    comboTimer: 0,
    corn: 0,
    nearMiss: 0,
    best: 0,
    // Lead over the farmer, 0..100: the catch mechanic. Running right and dashing
    // open it; stalling, fences and hits let him close in. At 0 he catches you.
    lead: 100,
    shake: 0,
    flash: 0,
    stageIndex: 0,
    player: {
      x: 320, y: 420, vx: 0, vy: 0, dashT: 0, stamina: PLAYER.staminaMax,
      invuln: 0, hidden: false, hideT: 0, shield: false, face: 1, moving: false,
    },
    farmer: {
      x: 40, y: 420, state: 'patrol', alert: 0, lastSeenX: 320, lastSeenY: 420,
      searchT: 0, speedMul: 1, shoutT: 0,
    },
    fences: [], haystacks: [], ovens: [], puddles: [],
    corns: [], pies: [], feathers: [], knives: [],
    particles: [], popups: [], decor: [],
    spawn: { fence: 1.6, hay: 4.0, corn: 0.7, pie: 9, feather: 14, knife: 2.0, oven: 3.0, puddle: 5.0 },
  };

  // Decorative scenery that scrolls by: trees, barns, corn rows, kitchen counters.
  for (let i = 0; i < 26; i += 1) {
    state.decor.push({
      x: random() * FIELD.width, kind: ['tree', 'bush', 'rock', 'flower'][Math.floor(random() * 4)],
      s: 0.7 + random() * 0.7, y: FIELD.groundY + 12 + random() * 52,
    });
  }

  function addPopup(x, y, text, color = '#fff6e6') {
    // Stack popups that land on the same spot instead of printing over each other.
    let oy = 0;
    for (const pp of state.popups) {
      if (Math.abs(pp.x - x) < 80 && Math.abs(pp.y - (y + oy)) < 26) oy -= 24;
    }
    state.popups.push({ x: x + (random() - 0.5) * 36, y: y + oy, text, color, life: 1.1 });
  }

  function burst(x, y, color, n = 14, speed = 180) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.6 + random() * 0.5, color, size: 2 + random() * 4 });
    }
  }

  function damage(source, events) {
    const p = state.player;
    if (p.invuln > 0 || state.screen !== 'play') return;
    if (p.shield) {
      p.shield = false;
      p.invuln = 1.2;
      addPopup(p.x, p.y - 44, 'SHIELD SAVED YOU!', '#7ee081');
      burst(p.x, p.y, '#7ee081', 18, 220);
      events.push('shield');
      return;
    }
    state.lives -= 1;
    p.invuln = PLAYER.invulnerable;
    state.shake = 10;
    state.flash = 0.35;
    // A hit knocks the farmer back and drops his alert: a narrow escape stays fair.
    state.lead = clamp(state.lead + 30, 0, 100);
    state.farmer.alert = 30;
    burst(p.x, p.y, '#e8a33c', 22, 260);
    burst(p.x, p.y, '#fff6e6', 10, 180);
    events.push('hit');
    addPopup(p.x, p.y - 44, source, '#ff5346');
    if (state.lives <= 0) {
      state.screen = 'over';
      events.push('caught');
    }
  }

  function reset() {
    const keepBest = state.best;
    // Re-seed the RNG too, or a staged scene (or a restart) would continue the old
    // random stream and the same seed would give a different game.
    random = createRandom(state.seed);
    const freshState = createWorld(state.seed).state;
    Object.assign(state, freshState, { best: keepBest, screen: 'play' });
    state.player.x = 320;
    state.player.y = 420;
  }

  function step(dt, input, events) {
    state.time += dt;
    const p = state.player;
    const f = state.farmer;
    const stage = stageFor(state.distance);
    state.stageIndex = STAGES.indexOf(stage);

    // --- combo timer ---
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // --- scroll: the world runs past; running ahead (right half) runs faster ---
    const hurry = 0.85 + 0.3 * (p.x / FIELD.width);
    const scroll = stage.scroll * hurry * (p.hidden ? 0.25 : 1);
    state.distance += (scroll * dt) / PX_PER_METRE;
    state.score += scroll * dt * 0.1;

    // --- player movement ---
    const inPuddle = state.puddles.some((u) => Math.abs(p.x - u.x) < u.w / 2 + 20 && p.y > FIELD.groundY - 90);
    let speed = PLAYER.speed * (inPuddle ? 0.55 : 1);
    let mx = input.mx;
    let my = input.my;
    if (input.pointer.active && input.pointer.down) {
      const dx = input.pointer.x - p.x;
      const dy = input.pointer.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 24) { mx = dx / d; my = dy / d; }
      else { mx = 0; my = 0; }
    }
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    p.moving = mag > 0.05;
    if (p.moving) p.face = mx < -0.2 ? -1 : mx > 0.2 ? 1 : p.face;

    // Dash: burst speed + brief invulnerability, costs stamina.
    if (input.dash && p.dashT <= 0 && p.stamina >= PLAYER.dashCost && !p.hidden) {
      p.dashT = PLAYER.dashTime;
      p.stamina -= PLAYER.dashCost;
      p.invuln = Math.max(p.invuln, 0.6);
      events.push('dash');
      burst(p.x - p.face * 20, p.y + 10, '#d9c9a8', 10, 120);
    }
    if (p.dashT > 0) {
      p.dashT -= dt;
      speed = PLAYER.dashSpeed;
    } else if (p.stamina < PLAYER.staminaMax) {
      p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
    }
    if (p.invuln > 0) p.invuln -= dt;

    if (!p.hidden) {
      p.x = clamp(p.x + mx * speed * dt, PLAYER.minX, PLAYER.maxX);
      p.y = clamp(p.y + my * speed * dt, FIELD.topY, FIELD.groundY - 24);
    }

    // --- hiding in a haystack ---
    const nearHay = state.haystacks.find((h) => Math.abs(p.x - h.x) < h.w / 2 + 46 && Math.abs(p.y - h.y) < 70);
    if (input.hidePressed && nearHay && !p.hidden) {
      p.hidden = true;
      p.hideT = 4;
      f.state = 'search';
      f.searchT = 3;
      f.lastSeenX = p.x;
      f.lastSeenY = p.y;
      events.push('hide');
      addPopup(p.x, p.y - 50, 'HIDDEN!', '#7ee081');
    }
    if (p.hidden) {
      p.hideT -= dt;
      if (p.hideT <= 0 || p.moving) {
        p.hidden = false;
        if (p.moving) addPopup(p.x, p.y - 50, 'SPOTTED?!', '#ff5346');
      }
    }

    // --- lead over the farmer: the catch mechanic ---
    // Running right and dashing open the gap; stalling, fences and hits let him in.
    let dLead = -9 * stage.farmer;
    if (mx > 0.3 && !p.hidden) dLead += 16;
    if (p.dashT > 0) dLead += 34;
    if (p.hidden) dLead += 26;
    state.lead = clamp(state.lead + dLead * dt, 0, 100);
    // The farmer's screen position IS the lead: far behind when you run, on your
    // tail feathers when you stall. He drifts toward your lane with a lag.
    f.x = p.x - (50 + state.lead * 3.6);
    if (f.x < -70) f.x = -70;
    const targetY = f.state === 'search' ? f.lastSeenY : p.y;
    const dy = targetY - f.y;
    f.y += Math.sign(dy) * Math.min(Math.abs(dy), (f.state === 'chase' ? 190 : 130) * dt);
    f.y = clamp(f.y, FIELD.topY, FIELD.groundY - 24);
    if (state.lead <= 0) {
      state.lives = 0;
      state.screen = 'over';
      events.push('caught');
      burst(p.x, p.y, '#e8a33c', 26, 280);
      return events;
    }

    // --- farmer chase AI: patrol / suspicious / chase / search ---
    // His alert is the mirror of your lead: the closer he gets, the hotter he is.
    f.alert = 100 - state.lead;
    if (f.state !== 'search') {
      if (f.alert >= FARMER.chaseAt) f.state = 'chase';
      else if (f.alert >= FARMER.suspiciousAt) f.state = 'suspicious';
      else f.state = 'patrol';
    } else {
      f.searchT -= dt;
      if (f.searchT <= 0) { f.state = 'patrol'; f.alert = Math.max(0, f.alert - 25); }
    }
    if (f.state === 'chase' && f.shoutT <= 0) {
      f.shoutT = 2.4;
      events.push('alarm');
      addPopup(f.x, f.y - 52, 'HEY! COME BACK HERE!', '#ff5346');
    }
    if (f.shoutT > 0) f.shoutT -= dt;

    // --- scroll everything left ---
    const move = (list) => { for (const e of list) e.x -= scroll * dt; };
    move(state.fences); move(state.haystacks); move(state.ovens); move(state.puddles);
    move(state.corns); move(state.pies); move(state.feathers); move(state.decor);
    for (const k of state.knives) { k.x -= scroll * dt; if (k.state === 'roll') k.x -= KNIFE.rollSpeed * dt; }
    const drop = (list) => { while (list.length && list[0].x < -160) list.shift(); };
    drop(state.fences); drop(state.haystacks); drop(state.ovens); drop(state.puddles);
    drop(state.corns); drop(state.pies); drop(state.feathers);
    state.knives = state.knives.filter((k) => k.x > -80 && k.y < FIELD.groundY + 40);
    for (const d of state.decor) if (d.x < -80) { d.x = FIELD.width + range(random, 0, 200); d.kind = ['tree', 'bush', 'rock', 'flower'][Math.floor(random() * 4)]; }

    // --- spawns ---
    const s = state.spawn;
    s.fence -= dt; s.hay -= dt; s.corn -= dt; s.pie -= dt; s.feather -= dt; s.puddle -= dt;
    if (s.fence <= 0) { s.fence = range(random, 2.4, 4.2); const gy = range(random, 200, 520); state.fences.push({ x: FIELD.width + 60, gapY: gy, gapH: 150 }); }
    if (s.hay <= 0) { s.hay = range(random, 6, 10); state.haystacks.push({ x: FIELD.width + 80, y: FIELD.groundY - 46, w: 96, h: 76 }); }
    if (s.corn <= 0) {
      s.corn = range(random, 0.5, 1.1);
      const n = 1 + Math.floor(random() * 3);
      const cy = range(random, 170, 580);
      for (let i = 0; i < n; i += 1) state.corns.push({ x: FIELD.width + 60 + i * 46, y: cy + (random() - 0.5) * 40, bob: random() * 6 });
    }
    if (s.pie <= 0) { s.pie = range(random, 10, 16); state.pies.push({ x: FIELD.width + 60, y: range(random, 180, 560) }); }
    if (s.feather <= 0) { s.feather = range(random, 15, 22); state.feathers.push({ x: FIELD.width + 60, y: range(random, 180, 560) }); }
    if (s.puddle <= 0 && stage.name !== 'KITCHEN') { s.puddle = range(random, 6, 11); state.puddles.push({ x: FIELD.width + 80, y: FIELD.groundY - 14, w: range(random, 90, 170) }); }
    if (stage.name === 'KITCHEN') {
      s.knife -= dt; s.oven -= dt;
      if (s.knife <= 0) {
        s.knife = range(random, 1.4, 2.6);
        if (random() < 0.55) state.knives.push({ x: range(random, 300, 1200), y: -60, vy: KNIFE.fallSpeed * range(random, 0.9, 1.25), state: 'fall', stuck: 0, scored: false });
        else state.knives.push({ x: FIELD.width + 40, y: FIELD.groundY - 30, vy: 0, state: 'roll', stuck: 0, scored: false });
        events.push('knife');
      }
      if (s.oven <= 0) { s.oven = range(random, 4.5, 7); state.ovens.push({ x: FIELD.width + 80, y: FIELD.groundY - 66, w: 124, h: 66 }); }
    }

    // --- fences block: pass through the gap or get shoved back ---
    for (const fence of state.fences) {
      if (Math.abs(p.x - fence.x) < 26 && (p.y < fence.gapY - 10 || p.y > fence.gapY + fence.gapH + 10)) {
        p.x = fence.x - 26;
        // Stuck at a fence, the farmer closes in fast.
        state.lead = clamp(state.lead - 30 * dt, 0, 100);
        if (f.x > p.x - 200) f.x = Math.min(f.x, p.x - 200);
      }
    }

    // --- knives fall, stick, roll ---
    for (const k of state.knives) {
      if (k.state === 'fall') {
        k.y += k.vy * dt;
        if (k.y >= FIELD.groundY - 26) { k.y = FIELD.groundY - 26; k.state = 'stick'; k.stuck = 0.5; }
      } else if (k.state === 'stick') {
        k.stuck -= dt;
        if (k.stuck <= 0) k.state = 'gone';
      }
      if (!k.scored && k.state !== 'gone' && Math.abs(k.x - p.x) < 60 && Math.abs(k.y - p.y) < 70) {
        k.scored = true;
        state.nearMiss += 1;
        state.score += 15;
        addPopup(p.x, p.y - 46, 'CLOSE CALL +15', '#f2c94c');
        events.push('nearMiss');
      }
      if (k.state !== 'gone' && Math.abs(k.x - p.x) < 26 && Math.abs(k.y - p.y) < 52 && !p.hidden) damage('CARVING KNIFE!', events);
    }
    state.knives = state.knives.filter((k) => k.state !== 'gone');

    // --- ovens burn ---
    for (const oven of state.ovens) {
      if (!p.hidden && p.x > oven.x - oven.w / 2 - 8 && p.x < oven.x + oven.w / 2 + 8 && p.y > oven.y - 20) {
        damage('TOO HOT! THE OVEN!', events);
      }
      if (random() < dt * 6) state.particles.push({ x: oven.x + range(random, -30, 30), y: oven.y - 6, vx: range(random, -8, 8), vy: -46, life: 0.9, color: 'rgba(255,150,80,0.7)', size: 3 + random() * 4 });
    }

    // --- pickups ---
    for (let i = state.corns.length - 1; i >= 0; i -= 1) {
      const c = state.corns[i];
      if (!p.hidden && Math.hypot(c.x - p.x, c.y - p.y) < 46) {
        state.corns.splice(i, 1);
        state.corn += 1;
        state.combo = Math.min(state.combo + 1, 8);
        state.comboTimer = PICKUP.comboWindow;
        const mult = Math.min(state.combo, 5);
        const pts = PICKUP.cornPoints * mult;
        state.score += pts;
        addPopup(c.x, c.y - 20, `CORN +${pts}${mult > 1 ? ` x${mult}` : ''}`, '#f2c94c');
        burst(c.x, c.y, '#f2c94c', 8, 120);
        events.push('pickup');
      }
    }
    for (let i = state.pies.length - 1; i >= 0; i -= 1) {
      const pie = state.pies[i];
      if (!p.hidden && Math.hypot(pie.x - p.x, pie.y - p.y) < 48) {
        state.pies.splice(i, 1);
        state.score += PICKUP.piePoints;
        p.stamina = PLAYER.staminaMax;
        addPopup(pie.x, pie.y - 20, 'PIE +25 · STAMINA FULL', '#ff9d5c');
        burst(pie.x, pie.y, '#ff9d5c', 10, 140);
        events.push('pickup');
      }
    }
    for (let i = state.feathers.length - 1; i >= 0; i -= 1) {
      const ft = state.feathers[i];
      if (!p.hidden && Math.hypot(ft.x - p.x, ft.y - p.y) < 48) {
        state.feathers.splice(i, 1);
        p.shield = true;
        addPopup(ft.x, ft.y - 20, 'GOLDEN FEATHER — SHIELD!', '#7ee081');
        burst(ft.x, ft.y, '#ffd94d', 12, 150);
        events.push('pickup');
      }
    }

    // --- particles & popups ---
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 160 * dt; pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const pp = state.popups[i];
      pp.y -= 34 * dt; pp.life -= dt;
      if (pp.life <= 0) state.popups.splice(i, 1);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 30 * dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);

    // --- escape! ---
    if (state.distance >= GOAL_DISTANCE) {
      state.screen = 'escaped';
      state.score += 500;
      state.best = Math.max(state.best, state.distance);
      events.push('escaped');
      return events;
    }
    if (state.screen === 'over') state.best = Math.max(state.best, state.distance);
    return events;
  }

  return { state, step, reset, stageFor: () => stageFor(state.distance) };
}
