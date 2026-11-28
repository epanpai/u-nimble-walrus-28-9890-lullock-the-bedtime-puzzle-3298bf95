# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/epanpai/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/epanpai/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a complete, original, playable bedtime puzzle for desktop Chrome. One
session is one slow rotating puzzle: eight moon-phase tiles turn around a sleeping
crescent moon. Click a tile to turn it one phase; when a tile's phase matches its
place in the waxing sequence around the ring, it settles, a star lights in the sky,
and the scene dims and quiets a little more. When all eight settle, the moon slowly
sets and the session closes on a short breathing cue — four slow breaths in and out —
then goodnight. There is no score, no timer, no fail state and no fast action.

## How to open it

Serve `game/` with any static HTTP server and open `index.html` — no install, no
network, no build step:

```sh
node serve.ts
# then open http://localhost:8080
```

## How to play

- **Click a tile** to turn it one phase forward (slow 45° turn).
- **Drag the ring** to drift it by hand; it also drifts on its own, gently.
- **Arrow keys** move the selection, **Enter** turns the selected tile.
- **M** mutes, **R** starts a fresh puzzle.

## What is inside

- `game/` — the whole app, plain static files: `index.html` plus ES modules in
  `game/src/` (config, seeded random, WebAudio synth, input, world, render, shots).
  All art is drawn in canvas code and all sound is synthesized in WebAudio; there
  are no image or audio files and nothing loads over the network.
- `screenshots/` — three real renders of the app in a browser: the bright start,
  the dimmed middle, and the closing breathing cue.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the dossier house's library, unchanged from the kit.

Built for the make.fun bounty
[Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).
MIT licensed.
