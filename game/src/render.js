// Ember Clash — everything the eye sees: the dusk rooftop stage, the two fighters
// drawn as procedural figures with a pose per state, the projectiles and hit
// sparks, the HUD (health, timer, round pips, meter) and every menu screen.
// Nothing here loads a file: every pixel is canvas paint, so the game has no assets.
import { BODY, GROUND_Y, VIEW } from './config.js';
import { FIGHTER_DEFS, FIGHTER_ORDER } from './fighters.js';

const SKYLINE = [90, 150, 110, 190, 130, 170, 100, 210, 140, 120, 180, 95, 160, 125];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800, font = 'Arial, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, outline = '#1a0f2e') {
  ctx.font = `900 ${size}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = outline;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/** The rooftop at dusk: gradient sky, low sun, a skyline that never moves. */
function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#241239');
  sky.addColorStop(0.55, '#5b2350');
  sky.addColorStop(0.85, '#c65a2e');
  sky.addColorStop(1, '#ff8c42');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

  // Low sun with a soft halo.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 150);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.4, 'rgba(255, 150, 70, 0.55)');
  sun.addColorStop(1, 'rgba(255, 120, 50, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(440, 270, 400, 400);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(640, 470, 52, 0, Math.PI * 2);
  ctx.fill();

  // Skyline silhouettes, deterministic so every frame matches.
  ctx.fillStyle = '#2c1740';
  let x = -10;
  for (let i = 0; i < SKYLINE.length; i += 1) {
    const h = SKYLINE[i];
    const w = 96;
    ctx.fillRect(x, GROUND_Y - h, w, h);
    ctx.fillStyle = '#ffd23e';
    for (let wy = GROUND_Y - h + 14; wy < GROUND_Y - 18; wy += 26) {
      for (let wx = x + 12; wx < x + w - 12; wx += 24) {
        if ((i * 7 + wx + wy) % 5 === 0) ctx.fillRect(wx, wy, 8, 10);
      }
    }
    ctx.fillStyle = '#2c1740';
    x += w + 4;
  }

  // Rooftop floor: dark slabs, a lit edge, a vent pipe and a lantern each side.
  ctx.fillStyle = '#3a2f45';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = '#57455f';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  ctx.strokeStyle = '#2c2133';
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 140, GROUND_Y + 6);
    ctx.lineTo(i * 140, VIEW.height);
    ctx.stroke();
  }
  ctx.fillStyle = '#241a2e';
  ctx.fillRect(28, GROUND_Y - 74, 54, 74);
  ctx.fillRect(1198, GROUND_Y - 74, 54, 74);
  ctx.fillStyle = '#ff9d3c';
  ctx.beginPath();
  ctx.arc(55, GROUND_Y - 84, 10, 0, Math.PI * 2);
  ctx.arc(1225, GROUND_Y - 84, 10, 0, Math.PI * 2);
  ctx.fill();

  // Drifting embers, placed by a sine of time so they never need randomness.
  ctx.fillStyle = 'rgba(255, 170, 60, 0.8)';
  for (let i = 0; i < 14; i += 1) {
    const ex = (i * 97 + time * (12 + (i % 5) * 4)) % VIEW.width;
    const ey = GROUND_Y - 40 - ((i * 53 + time * (20 + (i % 3) * 9)) % 420);
    ctx.beginPath();
    ctx.arc(ex, ey, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** One limb as a thick round-capped line from (x0,y0) to (x1,y1). */
function limb(ctx, x0, y0, x1, y1, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** The pose of a fighter: joint targets for the current state and attack frame. */
function poseFor(f, time) {
  const p = {
    lean: 0, bob: Math.sin(time * 2.2 + f.slot * 2) * 2,
    frontArm: [36, 4], backArm: [24, 20],
    frontLeg: [16, 0], backLeg: [-14, 0],
    crouch: 0,
  };
  if (f.state === 'walk') {
    const s = Math.sin(f.walkPhase);
    p.frontLeg = [26 * s, 0];
    p.backLeg = [-26 * s, 0];
    p.frontArm = [46, -10 + s * 6];
    p.backArm = [34, 16 - s * 6];
  } else if (f.state === 'jump') {
    p.frontLeg = [34, -26];
    p.backLeg = [-20, -30];
    p.frontArm = [40, -46];
    p.backArm = [26, -40];
  } else if (f.state === 'block') {
    p.lean = 0.07;
    p.crouch = 10;
    p.frontArm = [30, -58];
    p.backArm = [22, -52];
  } else if (f.state === 'hit') {
    p.lean = -0.22;
    p.frontArm = [30, -52];
    p.backArm = [20, -58];
  } else if (f.state === 'attack' && f.attack) {
    const prog = Math.min(1, (f.attack.t * 60) / f.attack.move.startup);
    const ext = f.attack.kind === 'jab' ? 92 * prog : 0;
    const kickExt = f.attack.kind === 'kick' ? 118 * prog : 0;
    const sweepExt = f.attack.kind === 'sweep' ? 104 * prog : 0;
    p.lean = 0.12;
    p.frontArm = [52 + ext, -8];
    p.backArm = [30, 26];
    if (f.attack.kind === 'kick') p.frontLeg = [kickExt, -18];
    if (f.attack.kind === 'sweep') {
      p.frontLeg = [sweepExt, -64];
      p.crouch = 22;
      p.lean = 0.2;
    }
    if (f.attack.kind === 'special') {
      p.frontArm = [66, -18];
      p.backArm = [58, -30];
    }
  }
  return p;
}

/** Draw one fighter as a procedural figure, facing its `facing` direction. */
export function drawFighter(ctx, f, time) {
  const def = f.def;
  const bulky = def.silhouette === 'bulky';
  const lw = bulky ? 15 : 11;
  const torsoW = bulky ? 52 : 34;

  if (f.state === 'ko') {
    ctx.save();
    ctx.translate(f.x, f.y - 16);
    ctx.rotate(f.facing * 0.12);
    ctx.fillStyle = def.dark;
    roundRect(ctx, -78, -26, 156, 30, 14);
    ctx.fill();
    ctx.fillStyle = def.body;
    roundRect(ctx, -78, -26, 156, 22, 12);
    ctx.fill();
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(-facingValue(f) * 88, -12, 17, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, 70, -6, 108, 8, lw, def.dark);
    limb(ctx, 62, 4, 96, 22, lw, def.dark);
    ctx.restore();
    return;
  }

  const p = poseFor(f, time);
  ctx.save();
  ctx.translate(f.x, f.y - p.crouch);
  ctx.rotate(p.lean);
  ctx.scale(f.facing, 1);
  const bob = p.bob;

  // Back leg and arm first (darker), then torso, head, then front limbs.
  limb(ctx, 0, -96, p.backLeg[0] - 8, p.backLeg[1], lw, def.dark);
  limb(ctx, 0, -138, p.backArm[0] - 10, -138 + p.backArm[1], lw - 2, def.dark);

  ctx.fillStyle = def.body;
  roundRect(ctx, -torsoW / 2, -158 + bob, torsoW, 72, 12);
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.fillRect(-torsoW / 2, -96 + bob, torsoW, 7);
  if (bulky) {
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(-torsoW / 2 + 2, -148 + bob, 13, 0, Math.PI * 2);
    ctx.arc(torsoW / 2 - 2, -148 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head with the fighter's own hair: flame spikes for Kira, a rocky cap for Batu.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(4, -176 + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.hair;
  if (def.id === 'kira') {
    ctx.beginPath();
    ctx.moveTo(-12, -184 + bob);
    ctx.lineTo(-16, -206 + bob);
    ctx.lineTo(-4, -192 + bob);
    ctx.lineTo(2, -210 + bob);
    ctx.lineTo(10, -192 + bob);
    ctx.lineTo(20, -202 + bob);
    ctx.lineTo(18, -182 + bob);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-13, -180 + bob);
    ctx.lineTo(-10, -198 + bob);
    ctx.lineTo(4, -202 + bob);
    ctx.lineTo(18, -192 + bob);
    ctx.lineTo(20, -178 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.fillRect(-2, -172 + bob, 20, 4);
  }
  ctx.fillStyle = '#1c1226';
  ctx.beginPath();
  ctx.arc(12, -178 + bob, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Front leg and arm.
  limb(ctx, 0, -96, p.frontLeg[0], p.frontLeg[1], lw, def.body);
  limb(ctx, 0, -138, p.frontArm[0], -138 + p.frontArm[1], lw - 2, def.skin);
  ctx.fillStyle = def.accent;
  ctx.beginPath();
  ctx.arc(p.frontArm[0], -138 + p.frontArm[1], 7, 0, Math.PI * 2);
  ctx.fill();

  // Special charge glow at the hands.
  if (f.state === 'attack' && f.attack && f.attack.kind === 'special') {
    const glow = ctx.createRadialGradient(66, -150, 2, 66, -150, 34);
    glow.addColorStop(0, def.accent);
    glow.addColorStop(1, 'rgba(255, 210, 62, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(66, -150, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  if (f.hitFlash > 0) {
    ctx.globalAlpha = Math.min(0.65, f.hitFlash * 4);
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -torsoW / 2, -196 + bob, torsoW, 200, 12);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function facingValue(f) {
  return f.facing;
}

function drawProjectile(ctx, p) {
  const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 30);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.35, p.color);
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.core;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    if (pt.kind === 'spark') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.angle);
      ctx.fillRect(-pt.size, -1.5, pt.size * 2, 3);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, h, frac, ghostFrac, color, flip) {
  ctx.fillStyle = '#140d1f';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  const gx = flip ? x + w * (1 - ghostFrac) : x;
  ctx.fillStyle = '#ffe9a8';
  roundRect(ctx, gx, y + 2, w * ghostFrac, h - 4, 4);
  ctx.fill();
  const fx = flip ? x + w * (1 - frac) : x;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23e');
  ctx.fillStyle = grad;
  roundRect(ctx, fx, y + 2, w * frac, h - 4, 4);
  ctx.fill();
  ctx.strokeStyle = '#0c0714';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 6);
  ctx.stroke();
}

function drawHUD(ctx, match) {
  const [a, b] = match.fighters;
  const frac = (f) => Math.max(0, f.hp / f.maxHp);
  const ghost = (f, i) => Math.max(0, match.displayHp[i] / f.maxHp);
  healthBar(ctx, 40, 26, 500, 26, frac(a), ghost(a, 0), '#ff5a2a', false);
  healthBar(ctx, 740, 26, 500, 26, frac(b), ghost(b, 1), '#2ec4b6', true);
  text(ctx, a.def.name, 44, 66, 22, a.def.accent, 'left');
  text(ctx, b.def.name, 1236, 66, 22, b.def.accent, 'right');
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.rounds ? '#ffd23e' : '#3a2f45';
    ctx.beginPath();
    ctx.arc(56 + i * 26, 84, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.rounds ? '#ffd23e' : '#3a2f45';
    ctx.beginPath();
    ctx.arc(1224 - i * 26, 84, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#140d1f';
  ctx.beginPath();
  ctx.arc(640, 46, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, String(Math.max(0, Math.ceil(match.timer))), 640, 48, 30, '#ffffff');

  for (let i = 0; i < 2; i += 1) {
    const f = match.fighters[i];
    const mx = i === 0 ? 40 : 940;
    ctx.fillStyle = '#140d1f';
    roundRect(ctx, mx, 676, 300, 16, 7);
    ctx.fill();
    const mfrac = f.meter / 100;
    ctx.fillStyle = mfrac >= 1 ? '#ffd23e' : f.def.accent;
    roundRect(ctx, mx + 2, 678, 296 * mfrac, 12, 5);
    ctx.fill();
    text(ctx, mfrac >= 1 ? 'SPECIAL READY' : 'METER', mx + 150, 668, 13, '#ffffff');
  }
  if (match.screen === 'fight' || match.screen === 'intro') {
    text(ctx, 'P1  A/D move · W jump · S guard · F jab · G kick · H special (G+S sweep)      P2  ←/→ · ↑ · ↓ · J jab · K kick · L special', 640, 706, 13, 'rgba(255,255,255,0.65)');
  }
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  const { title, sub } = match.banner;
  outlinedText(ctx, title, 640, 300, 96, '#ffd23e');
  if (sub) text(ctx, sub, 640, 372, 26, '#ffffff');
}

function button(ctx, rect, label, sub, active) {
  ctx.fillStyle = active ? '#ff8c42' : '#2c1740';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = active ? '#ffd23e' : '#7a5a9e';
  ctx.lineWidth = 3;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 10 : 0), 26, '#ffffff');
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 20, 14, 'rgba(255,255,255,0.75)');
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(16, 8, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const grad = ctx.createLinearGradient(440, 150, 840, 250);
  grad.addColorStop(0, '#ffb347');
  grad.addColorStop(0.5, '#ff5a2a');
  grad.addColorStop(1, '#ffd23e');
  ctx.fillStyle = grad;
  ctx.font = '900 96px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBER CLASH', 640, 190);
  text(ctx, 'A two-player rooftop duel — best of 3 rounds, 60 seconds each', 640, 258, 22, '#ffffff');
  button(ctx, { x: 390, y: 320, w: 220, h: 76 }, '2 PLAYERS', 'same keyboard', match.hover === '2p');
  button(ctx, { x: 670, y: 320, w: 220, h: 76 }, 'VS CPU', 'practice alone', match.hover === 'cpu');
  text(ctx, 'P1  A/D move · W jump · S guard · F jab · G kick · H special · G+S sweep', 640, 452, 17, '#ffe9a8');
  text(ctx, 'P2  ←/→ move · ↑ jump · ↓ guard · J jab · K kick · L special', 640, 482, 17, '#ffe9a8');
  text(ctx, 'Fill your meter to throw a fireball. First to win 2 rounds takes the roof.', 640, 530, 16, 'rgba(255,255,255,0.8)');
  text(ctx, 'Click a button or press Enter — P1 keys start a 2-player match', 640, 596, 14, 'rgba(255,255,255,0.55)');
}

function drawFighterCard(ctx, defId, x, y, w, h, selected, locked, hint) {
  const def = FIGHTER_DEFS[defId];
  ctx.fillStyle = locked ? 'rgba(255, 210, 62, 0.16)' : 'rgba(20, 13, 31, 0.75)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = locked ? '#ffd23e' : def.accent;
  ctx.lineWidth = locked ? 4 : 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  const ghost = { def, slot: 0, x: x + w / 2, y: y + h - 52, facing: 1, state: 'idle', stateT: 0, walkPhase: 0, hitFlash: 0, attack: null };
  drawFighter(ctx, ghost, 1.2);
  text(ctx, def.name, x + w / 2, y + 44, 34, def.accent);
  text(ctx, def.title, x + w / 2, y + 78, 16, '#ffffff');
  text(ctx, def.desc, x + w / 2, y + h - 22, 13, 'rgba(255,255,255,0.75)');
  text(ctx, hint, x + w / 2, y + h - 44, 13, locked ? '#ffd23e' : '#ffffff');
  if (locked) text(ctx, 'LOCKED ✓', x + w / 2, y + 108, 20, '#ffd23e');
}

function drawSelect(ctx, match) {
  ctx.fillStyle = 'rgba(16, 8, 28, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, 'CHOOSE YOUR FIGHTER', 640, 84, 44, '#ffffff');
  const sel = match.select;
  const p1Def = FIGHTER_ORDER[sel.p1];
  const p2Def = FIGHTER_ORDER[sel.p2];
  drawFighterCard(ctx, p1Def, 150, 140, 380, 420, true, sel.p1Locked, 'P1: A/D choose · F lock');
  drawFighterCard(ctx, p2Def, 750, 140, 380, 420, true, sel.p2Locked, match.mode === 'cpu' ? 'CPU picks at random' : 'P2: ←/→ choose · Enter lock');
  text(ctx, 'VS', 640, 350, 54, '#ffd23e');
  if (sel.p1Locked && (sel.p2Locked || match.mode === 'cpu')) {
    text(ctx, 'Press Enter to fight!', 640, 620, 22, '#ffd23e');
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 5, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, 'PAUSED', 640, 300, 72, '#ffffff');
  text(ctx, 'P or Esc to resume · click Resume below', 640, 372, 18, '#ffffff');
  button(ctx, { x: 490, y: 420, w: 300, h: 64 }, 'RESUME', '', false);
}

function drawMatchEnd(ctx, match) {
  ctx.fillStyle = 'rgba(10, 5, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = match.matchWinner;
  outlinedText(ctx, `${w.def.name} WINS!`, 640, 250, 84, '#ffd23e');
  text(ctx, `${w.def.name} — ${w.def.title} — takes the rooftop, ${w.rounds} rounds to ${match.fighters[1 - w.slot].rounds}`, 640, 330, 22, '#ffffff');
  text(ctx, match.mode === 'cpu' ? 'Rematch the CPU or return to the menu.' : 'Rematch your rival or return to the menu.', 640, 368, 17, 'rgba(255,255,255,0.8)');
  button(ctx, { x: 390, y: 430, w: 220, h: 70 }, 'REMATCH', 'fight again', false);
  button(ctx, { x: 670, y: 430, w: 220, h: 70 }, 'MENU', 'back to title', false);
}

/** The clickable buttons of the current screen, in canvas coordinates. */
export function getButtons(match) {
  if (match.screen === 'title') {
    return [
      { id: '2p', x: 390, y: 320, w: 220, h: 76 },
      { id: 'cpu', x: 670, y: 320, w: 220, h: 76 },
    ];
  }
  if (match.screen === 'select') {
    return [
      { id: 'p1-kira', x: 150, y: 140, w: 380, h: 420 },
      { id: 'p2-batu', x: 750, y: 140, w: 380, h: 420 },
    ];
  }
  if (match.screen === 'paused') return [{ id: 'resume', x: 490, y: 420, w: 300, h: 64 }];
  if (match.screen === 'matchEnd') {
    return [
      { id: 'rematch', x: 390, y: 430, w: 220, h: 70 },
      { id: 'menu', x: 670, y: 430, w: 220, h: 70 },
    ];
  }
  return [];
}

/** Paint the whole match: stage, fighters, effects, HUD, then the screen overlay. */
export function drawMatch(ctx, match) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  if (match.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, match.time);
  for (const p of match.projectiles) drawProjectile(ctx, p);
  for (const f of match.fighters) drawFighter(ctx, f, match.time);
  drawParticles(ctx, match.particles);
  ctx.restore();
  if (match.screen !== 'title' && match.screen !== 'select') drawHUD(ctx, match);
  if (match.screen === 'title') drawTitle(ctx, match);
  else if (match.screen === 'select') drawSelect(ctx, match);
  else if (match.screen === 'paused') drawPaused(ctx);
  else if (match.screen === 'matchEnd') drawMatchEnd(ctx, match);
  else drawBanner(ctx, match);
}
