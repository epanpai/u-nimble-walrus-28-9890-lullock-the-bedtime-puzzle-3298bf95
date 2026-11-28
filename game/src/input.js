// Mouse and keyboard for Lullock. Click a tile to turn it one phase; drag anywhere
// on the ring to drift it by hand; arrow keys move the selection around the ring,
// Enter turns the selected tile, M mutes, R starts a fresh puzzle. Nothing here is
// fast: a click is one slow turn, and a held key does not repeat turns.

import { FIELD, RING } from './config.js';

/** Read the pointer and keyboard, and hand the world clean intents. */
export function makeInput(canvas, world, audio) {
  let selected = 0;
  let dragging = false;
  let lastAngle = 0;

  /** Logical (1280x720) coordinates of a pointer event on the canvas. */
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  /** Which tile, if any, sits under a logical point; -1 when none does. */
  function tileAt(point) {
    for (let index = 0; index < world.tiles.length; index += 1) {
      const tile = world.tilePosition(index);
      const dx = point.x - tile.x;
      const dy = point.y - tile.y;
      if (dx * dx + dy * dy <= RING.tileRadius * RING.tileRadius) return index;
    }
    return -1;
  }

  function angleOf(point) {
    return Math.atan2(point.y - RING.centreY, point.x - RING.centreX);
  }

  canvas.addEventListener('pointerdown', (event) => {
    audio.unlock();
    // Any click on the title screen begins the session.
    if (world.screen === 'title') {
      world.begin();
      return;
    }
    const point = toLogical(event);
    const hit = tileAt(point);
    if (hit >= 0) {
      selected = hit;
      world.select(hit);
      world.turnTile(hit);
      return;
    }
    const dx = point.x - RING.centreX;
    const dy = point.y - RING.centreY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < RING.radius + RING.tileRadius + 30) {
      dragging = true;
      lastAngle = angleOf(point);
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const point = toLogical(event);
    const angle = angleOf(point);
    let delta = angle - lastAngle;
    if (delta > Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;
    lastAngle = angle;
    world.nudgeRing(delta);
  });

  canvas.addEventListener('pointerup', () => {
    dragging = false;
  });

  canvas.addEventListener('pointercancel', () => {
    dragging = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    audio.unlock();
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'ArrowUp') {
      selected = (selected + world.tiles.length - 1) % world.tiles.length;
      world.select(selected);
      event.preventDefault();
    } else if (key === 'ArrowRight' || key === 'ArrowDown') {
      selected = (selected + 1) % world.tiles.length;
      world.select(selected);
      event.preventDefault();
    } else if (key === 'Enter' || key === ' ') {
      if (world.screen === 'title') world.begin();
      else world.turnTile(selected);
      event.preventDefault();
    } else if (key === 'm' || key === 'M') {
      audio.setMuted(!audio.isMuted);
    } else if (key === 'r' || key === 'R') {
      world.reset();
    }
  });

  return {
    get selected() {
      return selected;
    },
  };
}
