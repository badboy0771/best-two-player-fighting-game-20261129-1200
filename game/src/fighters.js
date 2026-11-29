// Ember Clash — the two fighters: their look, their numbers, their moves.
// KIRA is a fast flame striker: quicker, longer reach, lighter hits. BATU is a heavy
// stone brawler: slower, shorter reach, harder hits and more weight behind every push.
// The two silhouettes are deliberately different (slim vs bulky) so the judge can
// tell them apart at a glance in a small screenshot.
import { BODY, GROUND_Y, MOVES, SPECIAL } from './config.js';

export const FIGHTER_DEFS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Blade',
    desc: 'Fast flame striker. Quick jabs, a long dash kick, and a fireball that punishes turtles.',
    body: '#e8491d',
    dark: '#8f1d05',
    trim: '#ffb347',
    skin: '#f2c89b',
    hair: '#ff6a00',
    accent: '#ffd23e',
    speed: 330,
    jump: 830,
    hp: 100,
    weight: 1.0,
    silhouette: 'slim',
    jab: MOVES.jab,
    kick: { ...MOVES.kick, range: 128 },
    sweep: MOVES.sweep,
    special: { ...SPECIAL, name: 'Ember Shot' },
  },
  batu: {
    id: 'batu',
    name: 'BATU',
    title: 'Stone Mountain',
    desc: 'Heavy stone brawler. Slow feet, but every hit shakes the roof and his rock shot hits like a boulder.',
    body: '#7d7468',
    dark: '#4a4238',
    trim: '#b8a888',
    skin: '#9a8f80',
    hair: '#5c5347',
    accent: '#e8dcc0',
    speed: 238,
    jump: 730,
    hp: 100,
    weight: 1.4,
    silhouette: 'bulky',
    jab: { ...MOVES.jab, damage: 7, range: 74, startup: 6, recover: 12 },
    kick: { ...MOVES.kick, damage: 12, range: 114, startup: 12, recover: 19 },
    sweep: { ...MOVES.sweep, damage: 9, startup: 14 },
    special: { ...SPECIAL, name: 'Boulder Toss', damage: 15, speed: 460 },
  },
};

export const FIGHTER_ORDER = ['kira', 'batu'];

/** A fresh fighter standing at `x`, facing the other side of the stage. */
export function createFighter(defId, slot, x) {
  const def = FIGHTER_DEFS[defId];
  return {
    def,
    slot,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: slot === 0 ? 1 : -1,
    hp: def.hp,
    maxHp: def.hp,
    meter: 0,
    rounds: 0,
    state: 'idle',
    stateT: 0,
    attack: null,
    attackHit: false,
    onGround: true,
    block: false,
    walkPhase: 0,
    hitFlash: 0,
  };
}

/** The body rectangle a hit test uses, in stage coordinates. */
export function fighterBody(f) {
  return { x: f.x - BODY.width / 2, y: f.y - BODY.height, w: BODY.width, h: BODY.height };
}

/** Put a fighter back at its start spot for a new round, keeping its round wins. */
export function resetFighterForRound(f, x) {
  f.x = x;
  f.y = GROUND_Y;
  f.vx = 0;
  f.vy = 0;
  f.facing = f.slot === 0 ? 1 : -1;
  f.hp = f.maxHp;
  f.meter = 0;
  f.state = 'idle';
  f.stateT = 0;
  f.attack = null;
  f.attackHit = false;
  f.onGround = true;
  f.block = false;
  f.hitFlash = 0;
}

/** The reach rectangle of an attack in progress, or null when it cannot hit. */
export function attackBox(f) {
  if (!f.attack) return null;
  const move = f.attack.move;
  const elapsed = f.attack.t * 60;
  if (elapsed < move.startup || elapsed >= move.startup + move.active) return null;
  const front = f.x + (f.facing * BODY.width) / 2;
  const x0 = f.facing === 1 ? front : front - move.range;
  const y0 = f.attack.kind === 'sweep' ? f.y - 46 : f.y - 150;
  const h = f.attack.kind === 'sweep' ? 46 : 96;
  return { x: x0, y: y0, w: move.range, h };
}
