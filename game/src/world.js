// The puzzle itself: eight moon-phase tiles on a slow ring, the dimming and the
// quieting that follow each settled tile, the moon setting, and the closing
// breathing cue. There is no score, no timer and no fail state: the only progress
// is tiles settling, stars lighting and the room getting darker and quieter.

import { BREATH, DIM, MOON, PHASES, RING, TILE_COUNT } from './config.js';
import { makeRandom, shuffled } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_GOODNIGHT = 'goodnight';

/** How far a tile has turned toward its next phase, 0 (at rest) to 1 (arrived). */
export const TURN_DONE = 1;

/** Make a fresh world. `audio` is the sound maker; `seed` deals the puzzle. */
export function makeWorld(audio, seed) {
  const world = {
    screen: SCREEN_TITLE,
    tiles: [],
    ringAngle: 0,
    selected: 0,
    /** 0 at the start of a session, 1 when every tile has settled. */
    dim: 0,
    /** Seconds the world has run (the ring drifts on this clock). */
    elapsed: 0,
    /** 0..1 through the moon setting after the last tile settles. */
    moonset: 0,
    /** Which breath of the closing cue, and where inside it. */
    breathIndex: 0,
    breathTime: 0,
    /** The seed that dealt this puzzle (for screenshots and restarts). */
    seed,
  };

  /** How many tiles sit in their right phase. */
  function settledCount() {
    let count = 0;
    for (const tile of world.tiles) if (tile.settled) count += 1;
    return count;
  }

  /** Deal a new puzzle: a shuffled set of phases, one per slot. */
  function deal() {
    const random = makeRandom(world.seed);
    const phases = shuffled(PHASES.map((_, index) => index), random);
    world.tiles = phases.map((phase, slot) => ({
      slot,
      phase,
      target: slot,
      settled: phase === slot,
      turn: TURN_DONE,
      turnFrom: phase,
    }));
    world.ringAngle = 0;
    world.dim = settledCount() / TILE_COUNT;
    world.moonset = 0;
    world.breathIndex = 0;
    world.breathTime = 0;
  }

  deal();

  /** Where tile `index` sits on the canvas right now, ring drift included. */
  world.tilePosition = function tilePosition(index) {
    const angle = world.ringAngle + (index / TILE_COUNT) * Math.PI * 2 - Math.PI / 2;
    return {
      x: RING.centreX + Math.cos(angle) * RING.radius,
      y: RING.centreY + Math.sin(angle) * RING.radius,
      angle,
    };
  };

  /** The phase a tile shows mid-turn: it eases from the old phase to the next one. */
  world.tileShownPhase = function tileShownPhase(tile) {
    if (tile.turn >= TURN_DONE) return tile.phase;
    const eased = tile.turn * tile.turn * (3 - 2 * tile.turn);
    return (tile.turnFrom + eased) % TILE_COUNT;
  };

  /** Move the keyboard/mouse selection to tile `index`. */
  world.select = function select(index) {
    world.selected = index;
  };

  /** Turn tile `index` one phase forward, slowly, if it is at rest and playing. */
  world.turnTile = function turnTile(index) {
    if (world.screen !== SCREEN_PLAY) return false;
    const tile = world.tiles[index];
    if (!tile || tile.turn < TURN_DONE) return false;
    tile.turnFrom = tile.phase;
    tile.phase = (tile.phase + 1) % TILE_COUNT;
    tile.turn = 0;
    audio.turn();
    return true;
  };

  /** Rotate the ring by hand by `radians` (dragging); the puzzle does not care. */
  world.nudgeRing = function nudgeRing(radians) {
    world.ringAngle += radians;
  };

  /** Leave the title screen and start the session (and the sound). */
  world.begin = function begin() {
    if (world.screen !== SCREEN_TITLE) return;
    world.screen = SCREEN_PLAY;
    audio.unlock();
  };

  /** Deal a fresh puzzle and return to the title screen. */
  world.reset = function reset() {
    world.screen = SCREEN_TITLE;
    world.selected = 0;
    deal();
    audio.setQuiet(0);
  };

  /** One breath of the closing cue: in, hold, out — and which part we are in. */
  world.breathPart = function breathPart() {
    const total = BREATH.inSeconds + BREATH.holdSeconds + BREATH.outSeconds;
    const time = world.breathTime % total;
    if (time < BREATH.inSeconds) {
      return { part: 'in', swell: time / BREATH.inSeconds };
    }
    if (time < BREATH.inSeconds + BREATH.holdSeconds) {
      return { part: 'hold', swell: 1 };
    }
    const out = (time - BREATH.inSeconds - BREATH.holdSeconds) / BREATH.outSeconds;
    return { part: 'out', swell: 1 - out };
  };

  /** Step the world by `dt` seconds: drift, turns, dimming, moonset, breathing. */
  world.step = function step(dt) {
    world.elapsed += dt;
    world.ringAngle += ((RING.driftDegreesPerSecond * Math.PI) / 180) * dt;
    let settledChanged = false;
    for (const tile of world.tiles) {
      if (tile.turn < TURN_DONE) {
        tile.turn = Math.min(TURN_DONE, tile.turn + dt / RING.turnSeconds);
        if (tile.turn >= TURN_DONE && tile.phase === tile.target && !tile.settled) {
          tile.settled = true;
          settledChanged = true;
          audio.settle();
        }
      }
    }
    if (settledChanged) {
      const settled = settledCount();
      world.dim = settled / TILE_COUNT;
      audio.setQuiet(world.dim);
    }
    if (world.screen === SCREEN_PLAY && settledCount() === TILE_COUNT) {
      world.screen = SCREEN_BREATHING;
      world.moonset = 0;
      world.breathIndex = 0;
      world.breathTime = 0;
    }
    if (world.screen === SCREEN_BREATHING) {
      if (world.moonset < 1) {
        world.moonset = Math.min(1, world.moonset + dt / MOON.setSeconds);
      } else {
        world.breathTime += dt;
        const total = BREATH.inSeconds + BREATH.holdSeconds + BREATH.outSeconds;
        const breaths = Math.floor(world.breathTime / total);
        if (breaths >= BREATH.breaths) {
          world.screen = SCREEN_GOODNIGHT;
          audio.breath(0);
        } else {
          world.breathIndex = breaths;
          audio.breath(world.breathPart().swell);
        }
      }
    }
  };

  /** Brightness right now, 1 at the start of a session down to DIM.minBrightness. */
  world.brightness = function brightness() {
    return 1 - world.dim * (1 - DIM.minBrightness);
  };

  world.settledCount = settledCount;

  return world;
}
