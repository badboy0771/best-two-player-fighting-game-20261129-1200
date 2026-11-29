// Ember Clash — shared tuning constants: stage, timing, fighter size and moves.
// One place holds every number the combat, physics and render code agree on, so a
// balance change never has to be chased through three files.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 612;
export const STAGE = { left: 64, right: 1216 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 2200;
export const BODY = { width: 64, height: 188 };
export const BEST_KEY = 'ember-clash-wins';

// A move is timed in frames at 60 fps: startup (cannot hit yet), active (the hit
// window), recover (open to punishment). Reach, damage, pushback, hit-stop and the
// meter it builds are all part of what makes two moves feel different.
export const MOVES = {
  jab: { kind: 'jab', startup: 4, active: 3, recover: 9, range: 80, damage: 5, push: 90, hitStop: 3, meter: 8 },
  kick: { kind: 'kick', startup: 9, active: 4, recover: 15, range: 120, damage: 9, push: 170, hitStop: 4, meter: 12 },
  sweep: { kind: 'sweep', startup: 12, active: 4, recover: 19, range: 102, damage: 7, push: 150, hitStop: 4, meter: 10 },
};

// The special is a projectile that costs half a full meter. It is the only move
// that travels, so it punishes a player who only walks backwards.
export const SPECIAL = { cost: 50, startup: 12, active: 2, recover: 18, damage: 12, speed: 560, hitStop: 5 };

// How long each fighter is stunned after taking a clean hit, and how much meter a
// blocked hit still gives the defender.
export const HIT_STUN = 0.32;
export const BLOCK_CHIP = 1;
export const METER_ON_TAKE = 6;
export const METER_ON_BLOCK = 5;
