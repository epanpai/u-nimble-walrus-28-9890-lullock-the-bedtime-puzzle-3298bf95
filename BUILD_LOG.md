# Build log — Lullock: the bedtime puzzle that dims you to sleep

## Competition facts (verified from detail API, 29 Nov 2026 ~06:00 WIB)

- Slug: `u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95`
- Title: "Lullock: the bedtime puzzle that dims you to sleep" — category Games
- Pot $2 (1st place only), entry FREE (entryFeesUsd "0.00"), escrow FUNDED
  (held 2,000,000 base units = $2.00, escrow 8H67iR48rcQTP1YNATH2Yx3Zzxc9GvzpJKZTRsA2F1q1)
- Opens 2026-11-28T22:49:07Z, deadline 2026-11-30T15:00:00Z (= 30 Nov 22:00 WIB)
- Harness program/v1, judge z-ai/glm-5.3-flash, blind rounds (next round 2026-11-29T12:12:44Z)
- 1 submission when screened. Session started after opening — thinking_in_window OK.
- Task: one slow rotating puzzle, scene gradually dims and quiets, ends on a short
  breathing cue. No score, no timer, no fail state, no fast action. Judged on:
  (1) complete playable bedtime puzzle, (2) calm unhurried feel, (3) smooth dimming
  + quieting and breathing cue quality, (4) original soft art, (5) source structure.

## Game design (original)

- "Lullock": a ring of 8 moon-phase tiles slowly turning around a sleeping crescent
  moon. Each tile shows one of the 8 moon phases; click a tile (or keyboard) to turn
  it one phase forward with a slow 45-degree spin. A tile "settles" when its phase
  matches its slot in the waxing sequence around the ring (new -> crescent -> quarter
  -> gibbous -> full -> gibbous -> quarter -> crescent).
- The whole ring drifts at a gentle 0.8 degrees/second — visible, unhurried motion.
- Every settled tile lights one star in the sky, dims the scene a little more
  (100% -> ~35% brightness across 8 tiles) and quiets the ambient sound.
- When all 8 settle, the moon slowly sets, then a breathing cue: a soft circle
  breathes in (4s) / holds (1s) / out (6s) for 4 slow breaths, then a "goodnight"
  screen. No score, no timer, no fail state anywhere.
- Sound is 100% synthesized WebAudio (soft pad, turn blips, settle chime, breath
  swell) — no audio files, no network. Starts on first user gesture.
- All art is drawn in canvas code — no image files, no copied assets.

## Files (each one clear job, named for what it does)

- game/index.html — page shell, canvas, status line
- game/src/config.js — tuning numbers, palette, moon phases
- game/src/random.js — seeded RNG (mulberry32)
- game/src/audio.js — WebAudio synth: pad, turn blip, settle chime, breath swell
- game/src/input.js — mouse + keyboard (click tile, arrows select, Enter turns, M mute, R restart)
- game/src/world.js — state machine: title/play/breathing/goodnight, tile turning, dim/quiet, breaths
- game/src/render.js — canvas drawing: sky, stars, sleeping moon, ring, tiles, breathing circle, screens
- game/src/shots.js — deterministic screenshot scenes driven through the real rules
- game/src/main.js — boot, fixed-step loop, ?shot= hook, __shotReady flag
- main.ts / serve.ts / shots.json / README.md — written in this session (not starter copies)
- vendor/makefun-game.ts — copied byte-identical from the kit starter (RULES requires it unchanged)
- LICENSE — MIT, copied from the kit starter

## Build steps

- (log appended as steps complete)
