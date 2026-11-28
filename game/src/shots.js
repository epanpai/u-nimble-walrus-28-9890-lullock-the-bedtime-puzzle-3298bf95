// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot that always turns the
// lowest unsettled tile toward its target phase, so the frame is what a real session
// looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_BREATHING, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 5;
const PLAY_SETTLED = 4;

/** Turn tile `index` until it settles, stepping the world between turns. */
function settleTile(world, index) {
  const tile = world.tiles[index];
  let guard = 0;
  while (!tile.settled && guard < 40) {
    world.turnTile(index);
    for (let step = 0; step < Math.ceil(0.7 / STEP); step += 1) world.step(STEP);
    guard += 1;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  world.screen = SCREEN_PLAY;
  if (name !== 'play' && name !== 'end') {
    world.screen = SCREEN_TITLE;
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_TITLE };
  }
  const target = name === 'end' ? world.tiles.length : PLAY_SETTLED;
  let guard = 0;
  while (world.settledCount() < target && guard < world.tiles.length) {
    for (let index = 0; index < world.tiles.length; index += 1) {
      if (!world.tiles[index].settled) {
        settleTile(world, index);
        break;
      }
    }
    guard += 1;
  }
  // Let the ring drift a little so the frame is mid-motion, not frozen.
  for (let index = 0; index < 3 / STEP; index += 1) world.step(STEP);
  if (name === 'end') {
    // The moon sets, then the breathing cue is caught mid-inhale.
    for (let index = 0; index < 9 / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_BREATHING };
  }
  return { screen: SCREEN_PLAY };
}
