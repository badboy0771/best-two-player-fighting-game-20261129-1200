// Ember Clash — the match: screens, rounds, the timer, hit-stop, KO slow-mo and
// the CPU opponent. The loop in main.js hands it two control sets a frame (one
// per player, keyboard or AI) and it advances everything: fighters, projectiles,
// particles, the round clock and the banners. Sounds leave as event names.
import { BODY, GROUND_Y, HIT_STUN, ROUNDS_TO_WIN, ROUND_TIME, STEP } from './config.js';
import { createFighter, FIGHTER_ORDER, resetFighterForRound } from './fighters.js';
import { faceEachOther, separate, stepPhysics, tryJump, walk } from './physics.js';
import { createProjectile, startAttack, stepProjectiles, updateAttack } from './combat.js';

const INTRO_TIME = 1.5;
const ROUND_END_TIME = 2.2;
const START_X = [440, 840];

/** A fresh match waiting on the title screen. */
export function createMatch() {
  return {
    mode: '2p',
    screen: 'title',
    select: { p1: 0, p2: 1, p1Locked: false, p2Locked: false },
    selectPrev: { p1: 0, p2: 0 },
    fighters: [createFighter('kira', 0, START_X[0]), createFighter('batu', 1, START_X[1])],
    round: 1,
    timer: ROUND_TIME,
    lowTimeWarned: false,
    hitStop: 0,
    slowmo: 1,
    slowmoT: 0,
    shake: 0,
    particles: [],
    projectiles: [],
    banner: null,
    screenT: 0,
    time: 0,
    displayHp: [100, 100],
    roundWinner: null,
    matchWinner: null,
    hover: null,
    ai: { thinkT: 0, plan: 'approach', planT: 0 },
    sounds: [],
  };
}

function sound(match, name) {
  match.sounds.push(name);
}

function addSparks(match, x, y, color, n, kind = 'spark') {
  for (let i = 0; i < n; i += 1) {
    const angle = (i / n) * Math.PI * 2 + 0.35;
    const speed = 160 + (i % 4) * 70;
    match.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.28 + (i % 3) * 0.07,
      maxLife: 0.42,
      size: 5 + (i % 3) * 3,
      color,
      kind,
      angle,
    });
  }
}

function addDust(match, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    match.particles.push({
      x: x + (i - n / 2) * 14, y: y - (i % 3) * 6,
      vx: (i % 2 === 0 ? -1 : 1) * (30 + i * 8), vy: -30 - i * 6,
      life: 0.5, maxLife: 0.5, size: 6 + (i % 3) * 2,
      color: '#8a7a9e', kind: 'dust', angle: 0,
    });
  }
}

function startRound(match) {
  resetFighterForRound(match.fighters[0], START_X[0]);
  resetFighterForRound(match.fighters[1], START_X[1]);
  match.timer = ROUND_TIME;
  match.lowTimeWarned = false;
  match.projectiles = [];
  match.particles = [];
  match.hitStop = 0;
  match.slowmo = 1;
  match.roundWinner = null;
  match.displayHp = [match.fighters[0].maxHp, match.fighters[1].maxHp];
  match.screen = 'intro';
  match.screenT = 0;
  match.banner = { title: `ROUND ${match.round}`, sub: 'First to 2 rounds takes the roof' };
  sound(match, 'bell');
}

function startMatch(match) {
  const sel = match.select;
  const p1 = FIGHTER_ORDER[sel.p1];
  const p2 = match.mode === 'cpu' ? FIGHTER_ORDER[Math.floor(Math.random() * 2)] : FIGHTER_ORDER[sel.p2];
  match.fighters = [createFighter(p1, 0, START_X[0]), createFighter(p2, 1, START_X[1])];
  match.round = 1;
  match.matchWinner = null;
  startRound(match);
}

function endRound(match, winner) {
  match.roundWinner = winner;
  if (winner) winner.rounds += 1;
  match.screen = 'roundEnd';
  match.screenT = 0;
  match.banner = winner
    ? { title: 'K.O.', sub: `${winner.def.name} takes round ${match.round}` }
    : { title: 'TIME UP — DRAW', sub: 'No one takes this round' };
  match.projectiles = [];
  sound(match, 'ko');
}

function endMatch(match, winner) {
  match.matchWinner = winner;
  match.screen = 'matchEnd';
  match.screenT = 0;
  match.banner = null;
  sound(match, 'bell');
}

/** The CPU: approach until in range, strike, block sometimes, jump to close in. */
function cpuControls(match, me, foe) {
  const ai = match.ai;
  ai.thinkT -= STEP;
  if (ai.thinkT <= 0) {
    ai.thinkT = 0.18;
    const dist = Math.abs(me.x - foe.x);
    const r = Math.random();
    if (foe.state === 'attack' && dist < 190 && r < 0.45) ai.plan = 'block';
    else if (me.meter >= 50 && dist > 320 && r < 0.6) ai.plan = 'special';
    else if (dist < 130) ai.plan = r < 0.55 ? 'kick' : 'jab';
    else if (dist < 260 && r < 0.3) ai.plan = 'sweep';
    else if (dist > 420 && r < 0.2) ai.plan = 'jump';
    else ai.plan = 'approach';
    ai.planT = 0.35;
  }
  const c = { axis: 0, jump: false, guard: false, jab: false, kick: false, special: false, sweep: false };
  const dir = foe.x > me.x ? 1 : -1;
  if (ai.plan === 'approach') c.axis = dir;
  else if (ai.plan === 'block') c.guard = true;
  else if (ai.plan === 'jump') {
    c.axis = dir;
    c.jump = true;
  } else if (ai.plan === 'jab') c.jab = true;
  else if (ai.plan === 'kick') c.kick = true;
  else if (ai.plan === 'sweep') {
    c.guard = true;
    c.kick = true;
  } else if (ai.plan === 'special') c.special = true;
  return c;
}

/** One fighter's frame: read controls, move, attack, or sit out a stun. */
function stepFighter(match, f, foe, c, dt) {
  if (f.hitFlash > 0) f.hitFlash -= dt;
  if (f.state === 'ko') {
    f.stateT += dt;
    return;
  }
  if (f.state === 'hit') {
    f.stateT += dt;
    if (f.stateT >= HIT_STUN) {
      f.state = 'idle';
      f.stateT = 0;
    }
    stepPhysics(f, dt);
    return;
  }
  if (f.state === 'attack') {
    const fx = [];
    const spawn = updateAttack(f, foe, dt, fx);
    if (spawn === 'special') {
      match.projectiles.push(createProjectile(f));
      sound(match, 'special');
    }
    for (const e of fx) applyFx(match, e);
    stepPhysics(f, dt);
    return;
  }
  // Idle, walking, jumping or guarding.
  f.block = c.guard && f.onGround;
  f.state = f.block ? 'block' : f.state === 'jump' ? 'jump' : c.axis !== 0 ? 'walk' : 'idle';
  if (c.jump && tryJump(f)) sound(match, 'jump');
  if (f.onGround) {
    if (c.axis !== 0 && !f.block) walk(f, c.axis, dt);
    else f.vx = 0;
  }
  if (c.jab && startAttack(f, 'jab')) sound(match, 'whoosh');
  else if (c.kick && !c.sweep && startAttack(f, 'kick')) sound(match, 'whoosh');
  else if (c.sweep && startAttack(f, 'sweep')) sound(match, 'whoosh');
  else if (c.special && startAttack(f, 'special')) sound(match, 'whoosh');
  const wasAirborne = !f.onGround;
  stepPhysics(f, dt);
  if (wasAirborne && f.onGround) addDust(match, f.x, GROUND_Y, 5);
}

/** Turn a combat event into sparks, shake, hit-stop and sound. */
function applyFx(match, e) {
  if (e.type === 'hit') {
    match.hitStop = Math.max(match.hitStop, e.hitStop);
    match.shake = 14;
    addSparks(match, e.x, e.y, '#ffd23e', 10);
    addSparks(match, e.x, e.y, '#ff5a2a', 6);
    sound(match, 'hit');
  } else if (e.type === 'blocked') {
    match.shake = 5;
    addSparks(match, e.x, e.y, '#7ec8ff', 7);
    sound(match, 'block');
  } else if (e.type === 'burst') {
    addSparks(match, e.x, e.y, e.color, 12);
    match.shake = 8;
    sound(match, 'hit');
  } else if (e.type === 'ko') {
    match.slowmo = 0.22;
    match.slowmoT = 0.9;
    match.shake = 22;
    addSparks(match, e.x, e.y, '#ffd23e', 16);
    addDust(match, e.x, GROUND_Y, 8);
  }
}

function stepParticles(match, dt) {
  for (let i = match.particles.length - 1; i >= 0; i -= 1) {
    const p = match.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
    p.life -= dt;
    if (p.life <= 0) match.particles.splice(i, 1);
  }
}

function stepFight(match, controls, dt) {
  const [a, b] = match.fighters;
  match.timer -= dt;
  if (match.timer <= 10 && !match.lowTimeWarned) {
    match.lowTimeWarned = true;
    sound(match, 'bell');
  }
  if (match.timer <= 0) {
    match.timer = 0;
    const winner = a.hp === b.hp ? null : a.hp > b.hp ? a : b;
    if (winner) {
      winner.state = 'win';
      const loser = winner === a ? b : a;
      if (loser.state !== 'ko') loser.state = 'idle';
    }
    endRound(match, winner);
    return;
  }
  if (match.hitStop > 0) {
    match.hitStop -= 1;
    stepParticles(match, dt);
    return;
  }
  const scale = match.slowmo;
  const sdt = dt * scale;
  if (match.slowmoT > 0) {
    match.slowmoT -= dt;
    if (match.slowmoT <= 0) match.slowmo = 1;
  }
  stepFighter(match, a, b, controls[0], sdt);
  stepFighter(match, b, a, controls[1], sdt);
  faceEachOther(a, b);
  separate(a, b);
  const fx = [];
  stepProjectiles(match.projectiles, a, b, sdt, fx);
  for (const e of fx) applyFx(match, e);
  stepParticles(match, sdt);
  if (match.shake > 0) match.shake = Math.max(0, match.shake - dt * 40);
  for (let i = 0; i < 2; i += 1) {
    const target = match.fighters[i].hp;
    match.displayHp[i] += (target - match.displayHp[i]) * Math.min(1, dt * 6);
    if (Math.abs(match.displayHp[i] - target) < 0.5) match.displayHp[i] = target;
  }
  const loser = a.hp <= 0 ? a : b.hp <= 0 ? b : null;
  if (loser && match.screen === 'fight') {
    const winner = loser === a ? b : a;
    winner.state = 'win';
    endRound(match, winner);
  }
}

/**
 * Advance the match one frame. `controls` is [P1, P2] control sets; `ui` carries
 * the frame's menu input ({ confirm, pause, click, hover }). Returns nothing;
 * sounds queue on match.sounds for main.js to play.
 */
export function stepMatch(match, controls, ui, dt) {
  match.time += dt;
  match.hover = ui.hover || null;
  const [a, b] = match.fighters;

  if (match.screen === 'title') {
    if (ui.clickId === '2p' || ui.clickId === 'cpu') {
      match.mode = ui.clickId === 'cpu' ? 'cpu' : '2p';
      match.screen = 'select';
      match.select = { p1: 0, p2: 1, p1Locked: false, p2Locked: false };
      sound(match, 'select');
    } else if (ui.confirm) {
      match.mode = '2p';
      match.screen = 'select';
      match.select = { p1: 0, p2: 1, p1Locked: false, p2Locked: false };
      sound(match, 'select');
    }
    return;
  }

  if (match.screen === 'select') {
    const sel = match.select;
    const c0 = controls[0];
    const c1 = controls[1];
    // Axis is held down, so only the fresh press (0 -> +/-1) changes the pick.
    const edge = (slot, axis) => {
      const prev = match.selectPrev[slot];
      match.selectPrev[slot] = axis;
      return prev === 0 && axis !== 0 ? axis : 0;
    };
    if (!sel.p1Locked) {
      const e0 = edge('p1', c0.axis);
      if (e0 !== 0) {
        sel.p1 = (sel.p1 + (e0 > 0 ? 1 : FIGHTER_ORDER.length - 1)) % FIGHTER_ORDER.length;
        sound(match, 'select');
      }
      if (c0.jab || ui.clickId === 'p1-kira') {
        sel.p1Locked = true;
        sound(match, 'select');
      }
    }
    if (match.mode !== 'cpu' && !sel.p2Locked) {
      const e1 = edge('p2', c1.axis);
      if (e1 !== 0) {
        sel.p2 = (sel.p2 + (e1 > 0 ? 1 : FIGHTER_ORDER.length - 1)) % FIGHTER_ORDER.length;
        sound(match, 'select');
      }
      if (c1.jab || ui.clickId === 'p2-batu') {
        sel.p2Locked = true;
        sound(match, 'select');
      }
    }
    if (ui.confirm && sel.p1Locked && (sel.p2Locked || match.mode === 'cpu')) {
      startMatch(match);
    }
    return;
  }

  if (match.screen === 'intro') {
    match.screenT += dt;
    if (match.screenT > 0.55 && match.banner && match.banner.title.startsWith('ROUND')) {
      match.banner = { title: 'FIGHT!', sub: '' };
      sound(match, 'round');
    }
    if (match.screenT >= INTRO_TIME) {
      match.screen = 'fight';
      match.banner = null;
    }
    return;
  }

  if (match.screen === 'fight') {
    if (ui.pause) {
      match.screen = 'paused';
      sound(match, 'select');
      return;
    }
    const p2 = match.mode === 'cpu' ? cpuControls(match, b, a) : controls[1];
    stepFight(match, [controls[0], p2], dt);
    return;
  }

  if (match.screen === 'paused') {
    if (ui.pause || ui.clickId === 'resume' || ui.confirm) {
      match.screen = 'fight';
      sound(match, 'select');
    }
    return;
  }

  if (match.screen === 'roundEnd') {
    match.screenT += dt;
    stepParticles(match, dt);
    if (match.shake > 0) match.shake = Math.max(0, match.shake - dt * 40);
    if (match.screenT >= ROUND_END_TIME) {
      const w = match.roundWinner;
      if (w && w.rounds >= ROUNDS_TO_WIN) endMatch(match, w);
      else {
        match.round += 1;
        startRound(match);
      }
    }
    return;
  }

  if (match.screen === 'matchEnd') {
    stepParticles(match, dt);
    if (ui.clickId === 'rematch' || (ui.confirm && match.screenT > 0.4)) {
      match.screenT = 0;
      startMatch(match);
    } else if (ui.clickId === 'menu') {
      match.screen = 'title';
      match.banner = null;
      match.fighters = [createFighter('kira', 0, START_X[0]), createFighter('batu', 1, START_X[1])];
    }
    match.screenT += dt;
    return;
  }
}
