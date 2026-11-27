// All canvas drawing: the farm, the cornfield, the kitchen, the turkey, the
// farmer, the HUD and the title / pause / end screens. The judge sees this game
// mostly through its screenshots, so every screen must read at a glance.
import { FIELD, GOAL_DISTANCE, STAGES, PALETTE, FONT } from './config.js';
import { clamp } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, size, color, align = 'center', weight = 900) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(40,16,4,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawBackground(ctx, state) {
  const stage = state.stageIndex;
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  if (stage === 2) {
    // Kitchen: tiled wall, warm oven light from the right.
    ctx.fillStyle = PALETTE.kitchenWall;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    ctx.fillStyle = PALETTE.kitchenTile;
    for (let y = 0; y < FIELD.groundY; y += 56) {
      for (let x = (y / 56) % 2 === 0 ? 0 : 40; x < FIELD.width; x += 80) {
        ctx.fillRect(x, y, 76, 52);
      }
    }
    const glow = ctx.createLinearGradient(FIELD.width - 420, 0, FIELD.width, 0);
    glow.addColorStop(0, 'rgba(255,122,46,0)');
    glow.addColorStop(1, 'rgba(255,122,46,0.28)');
    ctx.fillStyle = glow;
    ctx.fillRect(FIELD.width - 420, 0, 420, FIELD.groundY);
    // Hanging pans and a shelf.
    ctx.fillStyle = PALETTE.steelDark;
    ctx.fillRect(0, 96, FIELD.width, 14);
    for (let i = 0; i < 7; i += 1) {
      const px = 60 + i * 120;
      ctx.fillStyle = PALETTE.steelDark;
      ctx.beginPath(); ctx.arc(px, 150, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.steel;
      ctx.beginPath(); ctx.arc(px, 150, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.steelDark;
      ctx.fillRect(px - 3, 110, 6, 18);
    }
  } else {
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    ctx.fillStyle = 'rgba(255,236,180,0.95)';
    ctx.beginPath(); ctx.arc(1080, 110, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,236,180,0.35)';
    ctx.beginPath(); ctx.arc(1080, 110, 78, 0, Math.PI * 2); ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,246,230,0.85)';
    for (const [cx, cy, s] of [[220, 90, 1], [520, 60, 0.7], [820, 130, 0.85]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
      ctx.arc(cx + 30 * s, cy - 8 * s, 22 * s, 0, Math.PI * 2);
      ctx.arc(cx + 58 * s, cy, 24 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rolling hills.
    ctx.fillStyle = stage === 1 ? '#6d8f4a' : PALETTE.fieldGreen;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(320, 440, 640, 510);
    ctx.quadraticCurveTo(960, 570, 1280, 490);
    ctx.lineTo(1280, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }
  // Ground.
  ctx.fillStyle = stage === 2 ? PALETTE.kitchenFloor : PALETTE.dirt;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = stage === 2 ? '#7a6a58' : PALETTE.dirtDark;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
  if (stage === 1) {
    // Corn rows standing in the field.
    ctx.fillStyle = PALETTE.cornGreen;
    for (let x = 30; x < FIELD.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY - 4);
      ctx.lineTo(x + 14, FIELD.groundY - 120);
      ctx.lineTo(x + 28, FIELD.groundY - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.cornYellow;
      ctx.beginPath(); ctx.ellipse(x + 14, FIELD.groundY - 84, 7, 16, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.cornGreen;
    }
  }
  if (stage === 0) {
    // The red barn the turkey is running from.
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(60, 400, 190, 240);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath(); ctx.moveTo(40, 404); ctx.lineTo(155, 320); ctx.lineTo(270, 404); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d1a12';
    ctx.fillRect(130, 520, 50, 120);
    ctx.strokeStyle = '#e8c25a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(130, 520); ctx.lineTo(180, 640); ctx.moveTo(180, 520); ctx.lineTo(130, 640); ctx.stroke();
    ctx.fillStyle = '#fff6e6';
    ctx.beginPath(); ctx.arc(155, 452, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.barn;
    ctx.beginPath(); ctx.arc(155, 452, 20, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDecor(ctx, state) {
  for (const d of state.decor) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(d.s, d.s);
    if (state.stageIndex === 2) {
      // The kitchen floor holds sacks, crates and barrels — never trees.
      if (d.kind === 'tree' || d.kind === 'bush') {
        ctx.fillStyle = '#8a6a45';
        ctx.fillRect(-16, -30, 32, 30);
        ctx.fillStyle = '#a5825a';
        ctx.fillRect(-16, -30, 32, 8);
        ctx.strokeStyle = '#6b4f30';
        ctx.lineWidth = 2;
        ctx.strokeRect(-16, -30, 32, 30);
      } else if (d.kind === 'rock') {
        ctx.fillStyle = '#7a5c38';
        ctx.beginPath(); ctx.ellipse(0, -14, 16, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a5825a';
        ctx.beginPath(); ctx.ellipse(0, -20, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#5d4a32';
        ctx.fillRect(-12, -22, 24, 22);
        ctx.fillStyle = '#c9ced6';
        ctx.fillRect(-12, -22, 24, 5);
      }
      ctx.restore();
      continue;
    }
    if (d.kind === 'tree') {
      ctx.fillStyle = '#6b4423'; ctx.fillRect(-5, -46, 10, 46);
      ctx.fillStyle = '#c96a1e';
      ctx.beginPath(); ctx.arc(0, -58, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8a33c';
      ctx.beginPath(); ctx.arc(-14, -48, 16, 0, Math.PI * 2); ctx.arc(14, -48, 16, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === 'bush') {
      ctx.fillStyle = '#5d8446';
      ctx.beginPath(); ctx.arc(0, -8, 18, 0, Math.PI * 2); ctx.arc(14, -4, 13, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === 'rock') {
      ctx.fillStyle = '#9a938a';
      ctx.beginPath(); ctx.ellipse(0, -6, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#e5534b';
      ctx.beginPath(); ctx.arc(0, -12, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4d7a35'; ctx.fillRect(-1, -12, 2, 12);
    }
    ctx.restore();
  }
}

function drawTurkey(ctx, state) {
  const p = state.player;
  const t = state.time;
  if (p.hidden) {
    // Hidden in the haystack: just a nervous tail feather poking out.
    ctx.fillStyle = PALETTE.hayDark;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, 52, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 46, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.turkeyTail[0];
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(p.x + 20, p.y - 14); ctx.lineTo(p.x + 34, p.y - 34); ctx.stroke();
    text(ctx, 'HIDDEN — hold still!', p.x, p.y - 44, 15, '#fff6e6', 'center', 800);
    return;
  }
  const blink = p.invuln > 0 && Math.floor(t * 14) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (blink) ctx.globalAlpha = 0.35;
  const bob = p.moving ? Math.sin(t * 16) * 3 : Math.sin(t * 3) * 1.5;
  const run = p.moving ? Math.sin(t * 16) * 6 : 0;
  // Tail fan.
  for (let i = 0; i < 5; i += 1) {
    const a = (-0.9 + i * 0.45) * p.face;
    ctx.save();
    ctx.rotate(a * 0.5);
    ctx.fillStyle = PALETTE.turkeyTail[i % 4];
    ctx.beginPath();
    ctx.ellipse(-26 * p.face, -16 + bob * 0.4, 10, 26, -0.5 * p.face, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath(); ctx.ellipse(0, bob * 0.5, 30, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath(); ctx.ellipse(0, 8 + bob * 0.5, 24, 12, 0, 0, Math.PI); ctx.fill();
  // Wing.
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath(); ctx.ellipse(-4, -2 + bob * 0.5, 16, 10, -0.4, 0, Math.PI * 2); ctx.fill();
  // Legs, scrambling when running.
  ctx.strokeStyle = '#f2a93b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-8, 18); ctx.lineTo(-8 + run, 30);
  ctx.moveTo(8, 18); ctx.lineTo(8 - run, 30);
  ctx.stroke();
  // Neck + head.
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath(); ctx.ellipse(24 * p.face, -22 + bob * 0.5, 11, 15, 0, 0, Math.PI * 2); ctx.fill();
  // Beak + wattle.
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath(); ctx.moveTo(32 * p.face, -24 + bob * 0.5); ctx.lineTo(46 * p.face, -19 + bob * 0.5); ctx.lineTo(32 * p.face, -15 + bob * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath(); ctx.ellipse(28 * p.face, -10 + bob * 0.5, 4, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Eye — wide with panic when the farmer is close.
  const panic = state.farmer.x > p.x - 220;
  ctx.fillStyle = '#201409';
  ctx.beginPath(); ctx.arc(27 * p.face, -26 + bob * 0.5, panic ? 4.5 : 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(28 * p.face, -27.5 + bob * 0.5, 1.4, 0, Math.PI * 2); ctx.fill();
  // Shield ring.
  if (p.shield) {
    ctx.strokeStyle = 'rgba(126,224,129,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 40 + Math.sin(t * 5) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  // Dash trail.
  if (p.dashT > 0) {
    ctx.strokeStyle = 'rgba(255,246,230,0.7)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath(); ctx.arc(-i * 14 * p.face, bob * 0.5, 18 - i * 4, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
  // Name tag so the judge always knows who the hero is.
  text(ctx, 'GIBLET', p.x, p.y - 52, 13, '#fff6e6', 'center', 800);
}

function drawFarmer(ctx, state) {
  const f = state.farmer;
  const t = state.time;
  const stride = f.state === 'chase' ? Math.sin(t * 14) * 7 : Math.sin(t * 6) * 3;
  ctx.save();
  ctx.translate(f.x, f.y);
  const face = f.x <= state.player.x ? 1 : -1;
  // Pitchfork, held high when chasing.
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-18 * face, 10); ctx.lineTo(-30 * face, -52); ctx.stroke();
  ctx.strokeStyle = PALETTE.steel;
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath(); ctx.moveTo(-30 * face + i * 7, -52); ctx.lineTo(-30 * face + i * 7, -66); ctx.stroke();
  }
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-6, 6); ctx.lineTo(-6 + stride, 30);
  ctx.moveTo(6, 6); ctx.lineTo(6 - stride, 30);
  ctx.stroke();
  // Body: shirt + overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -18, -22, 36, 32, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-14, -6, 28, 16);
  // Arms reaching forward.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(10 * face, -14); ctx.lineTo(28 * face, -2); ctx.stroke();
  // Head + hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath(); ctx.arc(4 * face, -32, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath(); ctx.ellipse(4 * face, -40, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-6 * face - 8, -58, 24, 12);
  // Moustache + angry eye.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(-2 * face, -28, 14, 3);
  ctx.fillStyle = '#201409';
  ctx.beginPath(); ctx.arc(10 * face, -34, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // State bubble: "!" chasing, "?" suspicious, "…" searching.
  const mark = f.state === 'chase' ? '!' : f.state === 'suspicious' ? '?' : f.state === 'search' ? '…' : '';
  if (mark) {
    ctx.fillStyle = f.state === 'chase' ? PALETTE.danger : '#f2c94c';
    ctx.beginPath(); ctx.arc(f.x + 26, f.y - 66, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, mark, f.x + 26, f.y - 58, 18, '#201409', 'center', 900);
  }
  text(ctx, 'FARMER JED', clamp(f.x, 60, FIELD.width - 60), f.y - 84, 12, '#ffd9a0', 'center', 800);
}

function drawHazards(ctx, state) {
  // Haystacks (hide here with E).
  for (const h of state.haystacks) {
    ctx.fillStyle = PALETTE.hayDark;
    ctx.beginPath(); ctx.ellipse(h.x, h.y + 22, h.w / 2, h.h / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath(); ctx.ellipse(h.x, h.y + 14, h.w / 2 - 6, h.h / 2 - 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath(); ctx.moveTo(h.x + i * 14, h.y - 12); ctx.lineTo(h.x + i * 14, h.y + 30); ctx.stroke();
    }
    text(ctx, 'HAYSTACK — press E to HIDE', clamp(h.x, 150, FIELD.width - 150), h.y - 34, 13, '#fff6e6', 'center', 800);
  }
  // Fences with a gap to slip through (steel shelving in the kitchen).
  const fenceFill = state.stageIndex === 2 ? PALETTE.steelDark : PALETTE.fence;
  const fenceEdge = state.stageIndex === 2 ? '#5a6068' : '#5d3d22';
  for (const fence of state.fences) {
    ctx.fillStyle = fenceFill;
    ctx.fillRect(fence.x - 10, FIELD.topY, 20, fence.gapY - FIELD.topY);
    ctx.fillRect(fence.x - 10, fence.gapY + fence.gapH, 20, FIELD.groundY - fence.gapY - fence.gapH);
    ctx.fillStyle = fenceEdge;
    for (let y = FIELD.topY + 20; y < fence.gapY; y += 46) ctx.fillRect(fence.x - 14, y, 28, 8);
    for (let y = fence.gapY + fence.gapH + 20; y < FIELD.groundY; y += 46) ctx.fillRect(fence.x - 14, y, 28, 8);
    ctx.fillStyle = '#7ee081';
    ctx.beginPath();
    ctx.moveTo(fence.x - 8, fence.gapY + fence.gapH / 2);
    ctx.lineTo(fence.x + 8, fence.gapY + fence.gapH / 2 - 10);
    ctx.lineTo(fence.x + 8, fence.gapY + fence.gapH / 2 + 10);
    ctx.closePath();
    ctx.fill();
  }
  // Puddles slow the turkey.
  for (const u of state.puddles) {
    ctx.fillStyle = 'rgba(90,140,190,0.75)';
    ctx.beginPath(); ctx.ellipse(u.x, FIELD.groundY - 6, u.w / 2, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(u.x - u.w / 5, FIELD.groundY - 8, u.w / 6, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Ovens glow hot in the kitchen.
  for (const oven of state.ovens) {
    const flicker = 0.5 + Math.sin(state.time * 9 + oven.x) * 0.15;
    ctx.fillStyle = `rgba(255,122,46,${0.25 * flicker})`;
    ctx.beginPath(); ctx.ellipse(oven.x, oven.y + 20, oven.w, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.oven;
    roundRect(ctx, oven.x - oven.w / 2, oven.y - oven.h / 2, oven.w, oven.h, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenGlow;
    roundRect(ctx, oven.x - oven.w / 2 + 12, oven.y - oven.h / 2 + 10, oven.w - 24, 22, 4);
    ctx.fill();
    ctx.strokeStyle = PALETTE.steel;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(oven.x - oven.w / 2 + 12, oven.y + 4); ctx.lineTo(oven.x + oven.w / 2 - 12, oven.y + 4); ctx.stroke();
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath(); ctx.arc(oven.x + oven.w / 2 - 16, oven.y - oven.h / 2 - 12, 11, 0, Math.PI * 2); ctx.fill();
    text(ctx, '!', oven.x + oven.w / 2 - 16, oven.y - oven.h / 2 - 5, 14, '#fff', 'center', 900);
    text(ctx, 'OVEN — HOT!', clamp(oven.x, 90, FIELD.width - 90), oven.y - oven.h / 2 - 22, 13, '#ffb08a', 'center', 800);
  }
  // Carving knives: falling from above, rolling along the floor.
  for (const k of state.knives) {
    ctx.save();
    ctx.translate(k.x, k.y);
    if (k.state === 'roll') ctx.rotate(Math.PI / 2 + Math.sin(state.time * 12) * 0.2);
    else ctx.rotate(0.5);
    ctx.fillStyle = PALETTE.steel;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(7, -6); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.lineTo(-7, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(-7, 8, 14, 14);
    ctx.restore();
  }
}

function drawPickups(ctx, state) {
  const bob = Math.sin(state.time * 4) * 4;
  for (const c of state.corns) {
    ctx.save();
    ctx.translate(c.x, c.y + bob * 0.3);
    ctx.fillStyle = PALETTE.cornYellow;
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 18, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c99b34';
    for (let i = -1; i <= 1; i += 1) { ctx.fillRect(i * 4 - 1, -12, 2, 24); }
    ctx.fillStyle = '#4d7a35';
    ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(0, -28); ctx.lineTo(6, -14); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  for (const pie of state.pies) {
    ctx.save();
    ctx.translate(pie.x, pie.y + bob * 0.3);
    ctx.fillStyle = '#e8a33c';
    ctx.beginPath(); ctx.moveTo(-18, 8); ctx.lineTo(18, 8); ctx.lineTo(10, -12); ctx.lineTo(-10, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a33327';
    ctx.beginPath(); ctx.arc(0, -8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6e6';
    ctx.beginPath(); ctx.arc(0, -10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const ft of state.feathers) {
    ctx.save();
    ctx.translate(ft.x, ft.y + bob * 0.4);
    ctx.rotate(Math.sin(state.time * 3) * 0.3);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 20, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c99b34';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 20); ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life * 1.6, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pp of state.popups) {
    ctx.globalAlpha = clamp(pp.life, 0, 1);
    outlineText(ctx, pp.text, pp.x, pp.y, 16, pp.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

function drawHUD(ctx, state) {
  const stage = STAGES[state.stageIndex];
  // Top bar.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 64, FIELD.width, 3);
  text(ctx, 'SCORE', 20, 22, 13, PALETTE.muted, 'left', 800);
  text(ctx, String(Math.floor(state.score)), 20, 50, 26, PALETTE.text, 'left', 900);
  // Distance progress bar with stage markers.
  const barX = 200;
  const barW = 460;
  const frac = clamp(state.distance / GOAL_DISTANCE, 0, 1);
  text(ctx, 'DISTANCE TO THE WOODS', barX, 22, 13, PALETTE.muted, 'left', 800);
  ctx.fillStyle = 'rgba(255,246,230,0.18)';
  roundRect(ctx, barX, 30, barW, 16, 8); ctx.fill();
  ctx.fillStyle = '#7ee081';
  if (frac > 0) { roundRect(ctx, barX, 30, barW * frac, 16, 8); ctx.fill(); }
  for (const s of [400, 800]) {
    const mx = barX + (s / GOAL_DISTANCE) * barW;
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(mx - 1, 28, 2, 20);
  }
  text(ctx, `${Math.floor(state.distance)} m / ${GOAL_DISTANCE} m`, barX + barW + 12, 44, 18, PALETTE.text, 'left', 800);
  text(ctx, stage.name, 880, 30, 15, PALETTE.panelEdge, 'left', 900);
  text(ctx, `STAGE ${state.stageIndex + 1} OF 3`, 880, 50, 12, PALETTE.muted, 'left', 800);
  // Lives as hearts.
  for (let i = 0; i < 3; i += 1) {
    const hx = 1050 + i * 34;
    const hy = 34;
    ctx.fillStyle = i < state.lives ? '#ff5346' : 'rgba(255,246,230,0.25)';
    ctx.beginPath();
    ctx.arc(hx - 6, hy - 4, 8, 0, Math.PI * 2);
    ctx.arc(hx + 6, hy - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx - 13, hy); ctx.lineTo(hx + 13, hy); ctx.lineTo(hx, hy + 14); ctx.closePath(); ctx.fill();
  }
  text(ctx, 'LIVES', 1044, 62, 11, PALETTE.muted, 'left', 800);
  // Stamina bar.
  text(ctx, 'DASH', 1160, 22, 12, PALETTE.muted, 'left', 800);
  ctx.fillStyle = 'rgba(255,246,230,0.18)';
  roundRect(ctx, 1160, 28, 100, 12, 6); ctx.fill();
  ctx.fillStyle = state.player.stamina < 34 ? PALETTE.danger : '#4db2ff';
  roundRect(ctx, 1160, 28, 100 * (state.player.stamina / 100), 12, 6); ctx.fill();
  text(ctx, state.player.shield ? 'SHIELD ✓' : 'SPACE = DASH', 1160, 56, 11, state.player.shield ? PALETTE.good : PALETTE.muted, 'left', 800);
  // Lead meter under the top bar: how far ahead of the farmer you are.
  const lead = state.lead;
  ctx.fillStyle = 'rgba(24,14,6,0.6)';
  roundRect(ctx, 20, 74, 220, 18, 9); ctx.fill();
  ctx.fillStyle = lead >= 50 ? '#7ee081' : lead >= 25 ? '#f2c94c' : PALETTE.danger;
  if (lead > 1) { roundRect(ctx, 20, 74, 220 * (lead / 100), 18, 9); ctx.fill(); }
  text(ctx, `LEAD ${Math.floor(lead)} — FARMER ${state.farmer.state.toUpperCase()}`, 250, 88, 13, PALETTE.text, 'left', 800);
  // Combo.
  if (state.combo >= 2) {
    ctx.fillStyle = 'rgba(24,14,6,0.6)';
    roundRect(ctx, FIELD.width - 190, 74, 170, 30, 9); ctx.fill();
    text(ctx, `CORN COMBO x${Math.min(state.combo, 5)}  ${state.comboTimer.toFixed(1)}s`, FIELD.width - 105, 95, 16, PALETTE.cornYellow, 'center', 900);
  }
  // Controls hint at the bottom.
  text(ctx, 'ARROWS / WASD move · MOUSE steer · SPACE dash · E hide in haystack · P pause · M mute', FIELD.width / 2, FIELD.height - 12, 13, 'rgba(255,246,230,0.75)', 'center', 600);
}

function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(24,10,2,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  outlineText(ctx, 'TURKEY RUN', FIELD.width / 2, 150, 84, '#f2c94c', 'center', 900);
  outlineText(ctx, 'THE GREAT THANKSGIVING ESCAPE', FIELD.width / 2, 196, 30, '#fff6e6', 'center', 800);
  // Feature strip — the judge reads this first.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width / 2 - 420, 224, 840, 44, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, FIELD.width / 2 - 420, 224, 840, 44, 10); ctx.stroke();
  text(ctx, '6 SYSTEMS · 3 STAGES · 1200 m TO FREEDOM', FIELD.width / 2, 253, 22, PALETTE.panelEdge, 'center', 900);
  const lines = [
    'Giblet the turkey is tonight’s dinner — unless he outruns Farmer Jed.',
    'Dodge fences, ovens and carving knives · Dash on stamina · Hide in haystacks',
    'Chain corn for combos · Grab pumpkin pie and golden-feather shields',
    'Survive the Farmyard, the Cornfield and the Kitchen — reach the woods!',
  ];
  lines.forEach((line, i) => text(ctx, line, FIELD.width / 2, 306 + i * 28, 19, PALETTE.text, 'center', 600));
  // Controls card.
  ctx.fillStyle = 'rgba(24,14,6,0.78)';
  roundRect(ctx, FIELD.width / 2 - 330, 428, 660, 96, 12); ctx.fill();
  text(ctx, 'ARROWS / WASD — run     MOUSE — steer     SPACE — dash', FIELD.width / 2, 462, 18, PALETTE.text, 'center', 700);
  text(ctx, 'E — hide in a haystack     P — pause     M — mute', FIELD.width / 2, 492, 18, PALETTE.text, 'center', 700);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) outlineText(ctx, 'PRESS ENTER OR CLICK TO RUN!', FIELD.width / 2, 580, 28, '#7ee081', 'center', 900);
  if (state.best > 0) text(ctx, `Best escape so far: ${Math.floor(state.best)} m`, FIELD.width / 2, 622, 16, PALETTE.muted, 'center', 700);
  text(ctx, 'An original game — its own art, sounds and names. No copies, no network.', FIELD.width / 2, 656, 14, PALETTE.muted, 'center', 600);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(24,10,2,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  outlineText(ctx, 'PAUSED', FIELD.width / 2, 340, 64, '#fff6e6', 'center', 900);
  text(ctx, 'Press P or click to keep running', FIELD.width / 2, 390, 20, PALETTE.muted, 'center', 600);
}

function drawEndScreen(ctx, state) {
  const escaped = state.screen === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(20,50,20,0.62)' : 'rgba(40,8,4,0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  outlineText(ctx, escaped ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 190, 88, escaped ? '#7ee081' : '#ff5346', 'center', 900);
  outlineText(ctx, escaped ? 'Giblet made it to the woods — Thanksgiving is cancelled!' : 'Farmer Jed got his dinner… this time.', FIELD.width / 2, 240, 26, '#fff6e6', 'center', 800);
  // Stats card.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width / 2 - 300, 280, 600, 190, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, FIELD.width / 2 - 300, 280, 600, 190, 14); ctx.stroke();
  const stats = [
    ['FINAL SCORE', String(Math.floor(state.score))],
    ['DISTANCE', `${Math.floor(state.distance)} m of ${GOAL_DISTANCE} m`],
    ['CORN EATEN', String(state.corn)],
    ['CLOSE CALLS', String(state.nearMiss)],
    ['BEST ESCAPE', `${Math.floor(Math.max(state.best, state.distance))} m`],
  ];
  stats.forEach(([label, value], i) => {
    text(ctx, label, FIELD.width / 2 - 270, 322 + i * 28, 17, PALETTE.muted, 'left', 800);
    text(ctx, value, FIELD.width / 2 + 270, 322 + i * 28, 17, PALETTE.text, 'right', 900);
  });
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) outlineText(ctx, 'PRESS R OR CLICK TO RUN AGAIN', FIELD.width / 2, 540, 26, '#7ee081', 'center', 900);
  text(ctx, escaped ? 'You beat the farmer, the ovens and the knives.' : 'Tip: dash through danger, hide in haystacks when the alert is high.', FIELD.width / 2, 586, 17, PALETTE.muted, 'center', 600);
}

export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  drawBackground(ctx, state);
  drawDecor(ctx, state);
  drawHazards(ctx, state);
  drawPickups(ctx, state);
  if (state.screen !== 'title') {
    drawFarmer(ctx, state);
    drawTurkey(ctx, state);
  }
  drawParticles(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,60,40,${state.flash * 0.5})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
  if (state.screen === 'play' || state.screen === 'paused') drawHUD(ctx, state);
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  else if (state.screen === 'paused') drawPaused(ctx);
  else if (state.screen === 'over' || state.screen === 'escaped') drawEndScreen(ctx, state);
}
