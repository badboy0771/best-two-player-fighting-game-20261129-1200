// Ember Clash — the staged scenes behind ?shot=cover|special|ko. Each one puts a
// real match into a fixed, deterministic state (no randomness: the particles are
// placed by hand) so the screenshot is exactly what a short game really looks
// like, and the same URL always gives the same frame.
import { GROUND_Y } from './config.js';
import { createFighter } from './fighters.js';

/** Put `match` into the named scene and return the screen to draw over it. */
export function stageShot(name, match) {
  match.time = 12.4;
  match.projectiles = [];
  match.particles = [];
  match.shake = 0;
  match.hitStop = 0;
  match.slowmo = 1;

  if (name === 'special') {
    // Kira's fireball is mid-flight, Batu is guarding, Kira's meter is nearly full.
    match.screen = 'fight';
    match.round = 1;
    match.timer = 31;
    match.fighters = [
      createFighter('kira', 0, 500),
      createFighter('batu', 1, 860),
    ];
    const [a, b] = match.fighters;
    a.hp = 100;
    b.hp = 90;
    a.meter = 82;
    b.meter = 40;
    a.state = 'attack';
    a.attack = { kind: 'special', move: a.def.special, t: 13 / 60 };
    a.attackHit = true;
    b.state = 'block';
    b.block = true;
    match.displayHp = [100, 90];
    match.projectiles = [
      { x: 730, y: GROUND_Y - 165, vx: 560, damage: 12, owner: a, life: 1.2, color: '#ffd23e', core: '#e8491d' },
    ];
    match.particles = [
      { x: 700, y: 440, vx: -120, vy: -30, life: 0.3, maxLife: 0.4, size: 7, color: '#ffd23e', kind: 'spark', angle: 0.4 },
      { x: 680, y: 460, vx: -140, vy: -10, life: 0.25, maxLife: 0.4, size: 6, color: '#ff5a2a', kind: 'spark', angle: -0.6 },
      { x: 660, y: 430, vx: -100, vy: -50, life: 0.28, maxLife: 0.4, size: 5, color: '#ffe9a8', kind: 'spark', angle: 1.1 },
    ];
    match.banner = null;
    return;
  }

  if (name === 'ko') {
    // Round over: Batu is down, the K.O. banner is up, Kira has the first round.
    match.screen = 'roundEnd';
    match.round = 1;
    match.timer = 12;
    match.fighters = [
      createFighter('kira', 0, 560),
      createFighter('batu', 1, 780),
    ];
    const [a, b] = match.fighters;
    a.hp = 64;
    b.hp = 0;
    a.meter = 55;
    b.meter = 20;
    a.rounds = 1;
    a.state = 'win';
    b.state = 'ko';
    match.displayHp = [64, 0];
    match.banner = { title: 'K.O.', sub: 'KIRA takes round 1' };
    match.particles = [
      { x: 780, y: 480, vx: 90, vy: -80, life: 0.35, maxLife: 0.42, size: 7, color: '#ffd23e', kind: 'spark', angle: 0.8 },
      { x: 760, y: 500, vx: -70, vy: -60, life: 0.3, maxLife: 0.42, size: 6, color: '#ff5a2a', kind: 'spark', angle: -0.4 },
      { x: 800, y: 520, vx: 40, vy: -40, life: 0.28, maxLife: 0.42, size: 5, color: '#ffe9a8', kind: 'spark', angle: 1.2 },
    ];
    return;
  }

  // Cover (default): mid-fight, Kira's kick is landing on Batu with sparks flying.
  match.screen = 'fight';
  match.round = 1;
  match.timer = 42;
  match.fighters = [
    createFighter('kira', 0, 560),
    createFighter('batu', 1, 700),
  ];
  const [a, b] = match.fighters;
  a.hp = 100;
  b.hp = 78;
  a.meter = 35;
  b.meter = 22;
  a.state = 'attack';
  a.attack = { kind: 'kick', move: a.def.kick, t: 10 / 60 };
  a.attackHit = true;
  b.state = 'hit';
  b.stateT = 0.1;
  b.hitFlash = 0.1;
  b.vx = 0;
  match.displayHp = [100, 78];
  match.banner = null;
  match.particles = [
    { x: 668, y: 480, vx: 220, vy: -140, life: 0.35, maxLife: 0.42, size: 13, color: '#ffd23e', kind: 'spark', angle: 0.5 },
    { x: 668, y: 480, vx: -180, vy: -100, life: 0.3, maxLife: 0.42, size: 11, color: '#ff5a2a', kind: 'spark', angle: -0.9 },
    { x: 668, y: 480, vx: 60, vy: -220, life: 0.32, maxLife: 0.42, size: 12, color: '#ffe9a8', kind: 'spark', angle: 1.4 },
    { x: 668, y: 480, vx: 140, vy: 40, life: 0.28, maxLife: 0.42, size: 9, color: '#ffd23e', kind: 'spark', angle: 2.2 },
    { x: 668, y: 480, vx: -100, vy: 120, life: 0.25, maxLife: 0.42, size: 9, color: '#ff5a2a', kind: 'spark', angle: -2.0 },
    { x: 690, y: 460, vx: 260, vy: -60, life: 0.3, maxLife: 0.42, size: 10, color: '#ffd23e', kind: 'spark', angle: 0.2 },
    { x: 650, y: 500, vx: -220, vy: 60, life: 0.28, maxLife: 0.42, size: 8, color: '#ffe9a8', kind: 'spark', angle: -1.5 },
  ];
}
