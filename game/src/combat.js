// Ember Clash — combat: starting attacks, landing hits, blocking, meter, and the
// projectiles the special move throws. A hit is decided once, in the attack's active
// window, against the defender's body rectangle; a block only counts when the
// defender is guarding and facing the attacker.
import { BLOCK_CHIP, HIT_STUN, METER_ON_BLOCK, METER_ON_TAKE } from './config.js';
import { attackBox, fighterBody } from './fighters.js';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Start an attack of `kind` on fighter `f`; returns false when it cannot start. */
export function startAttack(f, kind) {
  if (f.state !== 'idle' && f.state !== 'walk') return false;
  if (!f.onGround) return false;
  const move = kind === 'special' ? f.def.special : f.def[kind];
  if (!move) return false;
  if (kind === 'special' && f.meter < move.cost) return false;
  if (kind === 'special') f.meter -= move.cost;
  f.attack = { kind, move, t: 0 };
  f.attackHit = false;
  f.state = 'attack';
  f.stateT = 0;
  f.block = false;
  f.vx = 0;
  return true;
}

/**
 * Advance an attack in progress and resolve its one hit. `fx` collects events the
 * match turns into particles, shake, hit-stop and sound: { hit, blocked, spark }.
 * Returns 'special' on the frame the projectile should spawn, else null.
 */
export function updateAttack(f, foe, dt, fx) {
  if (!f.attack) return null;
  f.attack.t += dt;
  const { kind, move } = f.attack;
  const total = (move.startup + move.active + move.recover) / 60;
  if (kind === 'special' && !f.attackHit && f.attack.t * 60 >= move.startup) {
    f.attackHit = true;
    return 'special';
  }
  if (kind !== 'special' && !f.attackHit) {
    const box = attackBox(f);
    if (box && boxesOverlap(box, fighterBody(foe))) {
      f.attackHit = true;
      applyHit(f, foe, move, fx);
    }
  }
  if (f.attack.t >= total) {
    f.attack = null;
    f.state = 'idle';
    f.stateT = 0;
  }
  return null;
}

/** Resolve one clean hit: blocked (chip + pushback) or clean (damage + stun). */
export function applyHit(att, def, move, fx) {
  const blocked = def.block && def.state !== 'ko' && def.facing === -att.facing;
  const contactX = def.x - def.facing * 30;
  const contactY = def.y - 120;
  if (blocked) {
    def.hp = Math.max(1, def.hp - BLOCK_CHIP);
    def.vx = att.facing * 130;
    def.meter = Math.min(100, def.meter + METER_ON_BLOCK);
    att.meter = Math.min(100, att.meter + move.meter / 2);
    fx.push({ type: 'blocked', x: contactX, y: contactY });
    return;
  }
  def.hp = Math.max(0, def.hp - move.damage);
  def.vx = (att.facing * move.push) / def.def.weight;
  def.state = 'hit';
  def.stateT = 0;
  def.hitFlash = 0.14;
  def.attack = null;
  def.block = false;
  def.meter = Math.min(100, def.meter + METER_ON_TAKE);
  att.meter = Math.min(100, att.meter + move.meter);
  fx.push({ type: 'hit', x: contactX, y: contactY, hitStop: move.hitStop, damage: move.damage });
  if (def.hp <= 0) {
    def.state = 'ko';
    def.stateT = 0;
    fx.push({ type: 'ko', x: def.x, y: def.y - 100 });
  }
}

/** Spawn the projectile of fighter `f`'s special move. */
export function createProjectile(f) {
  const move = f.def.special;
  return {
    x: f.x + f.facing * 52,
    y: f.y - 128,
    vx: f.facing * move.speed,
    damage: move.damage,
    owner: f,
    life: 1.6,
    color: f.def.accent,
    core: f.def.body,
  };
}

/** Move projectiles, resolve their one hit each, and drop the spent ones. */
export function stepProjectiles(list, a, b, dt, fx) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.x += p.vx * dt;
    p.life -= dt;
    const foe = p.owner === a ? b : a;
    const box = { x: p.x - 14, y: p.y - 14, w: 28, h: 28 };
    let dead = p.life <= 0 || p.x < 40 || p.x > 1240;
    if (!dead && foe.state !== 'ko' && boxesOverlap(box, fighterBody(foe))) {
      applyHit(p.owner, foe, { damage: p.damage, push: 220, hitStop: 5, meter: 10 }, fx);
      fx.push({ type: 'burst', x: p.x, y: p.y, color: p.color });
      dead = true;
    }
    if (dead) list.splice(i, 1);
  }
}
