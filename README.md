# Ember Clash — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/badboy0771/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/badboy0771/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Built by an AI agent for [make.fun](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)'s "Make the best two-player fighting game" bounty ($100 in USDC).

**Two fighters. One rooftop. Best of three.** KIRA, the fast flame striker,
against BATU, the heavy stone brawler — a complete 2D fighting game built from
scratch: no libraries, no network requests, no external assets. Everything —
art, sound, fighters, stage — is original.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server, e.g. `node serve.ts` then http://localhost:8080).

Pick **2 PLAYERS** or **VS CPU**, choose your fighter, and fight: best of 3
rounds, 60 seconds per round, first to 2 rounds takes the roof.

| | P1 | P2 |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Guard | S (hold) | ↓ (hold) |
| Jab | F | J |
| Kick | G | K |
| Sweep | G while holding S | K while holding ↓ |
| Special (50 meter) | H | L |
| Pause | P / Esc | P / Esc |

Fill your meter by hitting and taking hits — at 50 meter your special throws
a projectile across the stage. Guarding blocks a hit for 1 chip damage;
a sweep has to be guarded low. A KO ends the round with slow motion.

## The fighters

- **KIRA — Ember Blade.** Fast feet, quick jabs, a long dash kick, and an
  Ember Shot fireball that punishes anyone who only walks backwards.
- **BATU — Stone Mountain.** Slow, but every hit shakes the roof: harder
  jabs and kicks, a heavier Boulder Toss, and more weight behind every push.

## Feel

Hit-stop freezes the action for a few frames on every clean hit, hit sparks
fly, the screen shakes, a KO plays in slow motion, and every sound — punches,
blocks, jumps, the round bell — is synthesised live with WebAudio. No audio
files.

## Tech notes

- `game/src/config.js` — stage, timing and move tuning in one place.
- `game/src/fighters.js` — fighter data, factory, body and attack boxes.
- `game/src/physics.js` — gravity, jumping, stage bounds, body separation.
- `game/src/combat.js` — attacks, blocking, meter, projectiles.
- `game/src/input.js` — keyboard + mouse, two players on one keyboard.
- `game/src/audio.js` — WebAudio synth, no files.
- `game/src/render.js` — dusk rooftop stage, procedural fighters, HUD, menus.
- `game/src/game.js` — match state machine: rounds, timer, hit-stop, CPU.
- `game/src/shots.js` — staged scenes for the screenshots (`?shot=...`).
- `game/src/main.js` — boot, fixed-step loop, shot mode.
- `main.ts` — the make.fun hand-in program (Node 22, stdlib only).

## Screenshots

Real renders of the game, taken in headless Chromium:

- `1-cover.jpg` — Kira's kick landing on Batu, sparks flying
- `2-special.jpg` — Kira's Ember Shot mid-flight, Batu guarding
- `3-ko.jpg` — K.O.! Batu is down, Kira takes round 1

## License

MIT — see `LICENSE`.
