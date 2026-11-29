// Ember Clash — movement physics: gravity, jumping, stage bounds, and the push
// that keeps two bodies from standing inside each other. No fighter ever leaves the
// rooftop, and a jump always lands back on it.
import { BODY, GRAVITY, GROUND_Y, STAGE } from './config.js';

/** Advance one fighter's position for `dt` seconds: gravity, landing, stage walls. */
export function stepPhysics(f, dt) {
  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
      }
    }
  }
  f.x += f.vx * dt;
  const half = BODY.width / 2;
  if (f.x < STAGE.left + half) f.x = STAGE.left + half;
  if (f.x > STAGE.right - half) f.x = STAGE.right - half;
}

/** Start a jump from the ground; returns false when the fighter cannot jump now. */
export function tryJump(f) {
  if (!f.onGround) return false;
  if (f.state !== 'idle' && f.state !== 'walk') return false;
  f.vy = -f.def.jump;
  f.onGround = false;
  f.state = 'jump';
  f.stateT = 0;
  f.block = false;
  return true;
}

/** Walk toward `axis` (-1, 0, 1) at the fighter's own speed, facing the foe. */
export function walk(f, axis, dt) {
  f.vx = axis * f.def.speed;
  f.x += f.vx * dt;
  const half = BODY.width / 2;
  if (f.x < STAGE.left + half) f.x = STAGE.left + half;
  if (f.x > STAGE.right - half) f.x = STAGE.right - half;
  if (axis !== 0) f.walkPhase += dt * 11;
}

/** Push two overlapping fighters apart, the heavier one moving less. */
export function separate(a, b) {
  const overlap = BODY.width * 0.92 - Math.abs(a.x - b.x);
  if (overlap <= 0) return;
  if (a.y < GROUND_Y - 40 || b.y < GROUND_Y - 40) return;
  const total = a.def.weight + b.def.weight;
  const pushA = (overlap * b.def.weight) / total;
  const pushB = (overlap * a.def.weight) / total;
  if (a.x < b.x) {
    a.x -= pushA;
    b.x += pushB;
  } else {
    a.x += pushA;
    b.x -= pushB;
  }
  const half = BODY.width / 2;
  a.x = Math.max(STAGE.left + half, Math.min(STAGE.right - half, a.x));
  b.x = Math.max(STAGE.left + half, Math.min(STAGE.right - half, b.x));
}

/** Face each fighter toward the other; only called while both are on the ground. */
export function faceEachOther(a, b) {
  if (!a.onGround || !b.onGround) return;
  if (a.state === 'ko' || b.state === 'ko') return;
  a.facing = a.x < b.x ? 1 : -1;
  b.facing = b.x < a.x ? 1 : -1;
}
