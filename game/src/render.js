// Everything Lullock shows, drawn on one canvas in a fixed 1280x720 logical space:
// a dusky sky that fills with stars, a sleeping crescent moon, a slow ring of eight
// moon-phase tiles, and the closing breathing circle. Colours are lerped toward
// night as the session dims, so the darkening is smooth, never a jump.

import { BREATH, FIELD, MOON, PALETTE, PHASES, RING, TILE_COUNT } from './config.js';
import { makeRandom } from './random.js';

/** Parse "#rrggbb" into [r, g, b]. */
function rgb(hex) {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

/** Mix `hex` toward deep night by `amount` (0 = the colour, 1 = night). */
function night(hex, amount) {
  const [r, g, b] = rgb(hex);
  const nightColour = [5, 7, 15];
  const mix = (from, to) => Math.round(from + (to - from) * amount);
  return `rgb(${mix(r, nightColour[0])}, ${mix(g, nightColour[1])}, ${mix(b, nightColour[2])})`;
}

/** A vertical sky gradient for the current brightness (1 = evening, lower = night). */
function skyGradient(ctx, brightness) {
  const dark = 1 - brightness;
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, night(PALETTE.skyTop, dark * 0.55));
  gradient.addColorStop(0.55, night(PALETTE.skyMid, dark * 0.55));
  gradient.addColorStop(1, night(PALETTE.skyLow, dark * 0.55));
  return gradient;
}

/** Draw one moon phase: a disc whose lit part grows and shrinks with `phase` (0..8). */
export function drawMoonPhase(ctx, x, y, radius, phase, bright, dark) {
  const lit = phase <= 4 ? phase / 4 : (8 - phase) / 4;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = bright;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  // The shadow is a disc of the same size sliding across: centred at new moon,
  // off to the left at full (waxing) or off to the right at full (waning).
  const offset = phase <= 4 ? -2 * radius * lit : 2 * radius * lit;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(x + offset, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(239, 234, 247, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

/** The sleeping crescent moon in the middle, sinking and fading as it sets. */
function drawMoon(ctx, world, brightness) {
  const setDrop = MOON.setDrop * world.moonset;
  const x = RING.centreX;
  const y = RING.centreY + setDrop;
  const alpha = 1 - world.moonset * 0.85;
  ctx.save();
  ctx.globalAlpha = alpha;
  const glow = ctx.createRadialGradient(x, y, MOON.radius * 0.4, x, y, MOON.radius * 2.4);
  glow.addColorStop(0, 'rgba(247, 239, 219, 0.20)');
  glow.addColorStop(1, 'rgba(247, 239, 219, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - MOON.radius * 2.4, y - MOON.radius * 2.4, MOON.radius * 4.8, MOON.radius * 4.8);
  // A thin waning crescent, drawn as a phase glyph against a deep night shadow,
  // with a closed eye and a soft cheek.
  drawMoonPhase(ctx, x, y, MOON.radius, 7.0, night(PALETTE.moon, 1 - brightness), night('#20224a', 1 - brightness));
  ctx.strokeStyle = night('#8a7a5c', 1 - brightness);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x - 18, y - 8, 13, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.fillStyle = 'rgba(214, 164, 164, 0.35)';
  ctx.beginPath();
  ctx.arc(x - 34, y + 22, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The ring of tiles, each slowly turning, settled ones glowing gold. */
function drawRing(ctx, world, brightness) {
  const dark = 1 - brightness;
  ctx.save();
  ctx.strokeStyle = `rgba(180, 170, 220, ${0.16 * brightness + 0.05})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(RING.centreX, RING.centreY, RING.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (let index = 0; index < world.tiles.length; index += 1) {
    const tile = world.tiles[index];
    const position = world.tilePosition(index);
    const shown = world.tileShownPhase(tile);
    // The tile breathes out a little as its phase turns, then settles back.
    const pulse = tile.turn >= 1 ? 1 : 1 + 0.06 * Math.sin(tile.turn * Math.PI);
    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.scale(pulse, pulse);
    if (tile.settled) {
      ctx.shadowColor = 'rgba(232, 201, 122, 0.8)';
      ctx.shadowBlur = 22;
    }
    ctx.fillStyle = night(PALETTE.tileFace, dark * 0.6);
    ctx.beginPath();
    ctx.arc(0, 0, RING.tileRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = tile.settled ? night(PALETTE.tileSettledRim, dark * 0.4) : night(PALETTE.tileRim, dark * 0.5);
    ctx.lineWidth = tile.settled ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, RING.tileRadius, 0, Math.PI * 2);
    ctx.stroke();
    drawMoonPhase(ctx, 0, 0, RING.tileRadius - 13, shown, night(PALETTE.moon, dark * 0.5), night(PALETTE.tileFace, dark * 0.6));
    ctx.restore();
    // The phase's name, small beneath the tile, and a gold star when it settles.
    // The title screen hides the names so its text has room to breathe.
    if (world.screen !== 'title') {
      ctx.save();
      ctx.fillStyle = night(PALETTE.tileMuted, dark * 0.4);
      ctx.font = '12px ' + 'system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(PHASES[tile.phase], position.x, position.y + RING.tileRadius + 17);
      if (tile.settled) {
        ctx.fillStyle = night(PALETTE.wishStar, dark * 0.3);
        ctx.font = '16px system-ui, sans-serif';
        ctx.fillText('✦', position.x, position.y - RING.tileRadius - 10);
      }
      ctx.restore();
    }
    // The selection ring, and the small marker where the sequence begins.
    if (index === world.selected && world.screen === 'play') {
      ctx.save();
      ctx.strokeStyle = `rgba(239, 234, 247, ${0.55 * brightness + 0.15})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(position.x, position.y, RING.tileRadius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (index === 0 && world.screen !== 'title') {
      ctx.save();
      ctx.fillStyle = night(PALETTE.wishStar, dark * 0.3);
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ start', position.x, position.y - RING.tileRadius - 34);
      ctx.restore();
    }
  }
}

/** Stars that fade in as the room darkens, plus one wish star per settled tile. */
function drawStars(ctx, world, brightness) {
  const dark = 1 - brightness;
  const random = makeRandom(world.seed * 7919 + 13);
  ctx.save();
  for (let index = 0; index < 80; index += 1) {
    const x = random() * FIELD.width;
    const y = random() * FIELD.height * 0.62;
    const radius = 0.6 + random() * 1.5;
    const twinkle = 0.55 + 0.45 * Math.sin(world.elapsed * 0.5 + index * 1.7);
    ctx.globalAlpha = (0.2 + 0.75 * dark) * twinkle;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const settled = world.settledCount();
  for (let index = 0; index < TILE_COUNT; index += 1) {
    const x = 150 + index * 140;
    const y = 66 + Math.sin(index * 1.3) * 16;
    const lit = index < settled;
    ctx.globalAlpha = lit ? 0.95 : 0.22;
    ctx.fillStyle = PALETTE.wishStar;
    ctx.font = lit ? '20px system-ui, sans-serif' : '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', x, y);
  }
  ctx.restore();
}

/** One centred line of text. */
function line(ctx, text, x, y, font, colour, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** The closing breathing cue: a circle that swells and shrinks with the breath.
 * Its words stay bright even at full dim: the cue must read at a glance. */
function drawBreathing(ctx, world, brightness) {
  const part = world.breathPart();
  const radius = 62 + part.swell * 58;
  const centreY = 330;
  ctx.save();
  ctx.globalAlpha = 0.95;
  const glow = ctx.createRadialGradient(640, centreY, radius * 0.3, 640, centreY, radius * 1.9);
  glow.addColorStop(0, 'rgba(205, 188, 240, 0.20)');
  glow.addColorStop(1, 'rgba(205, 188, 240, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(640 - radius * 2, centreY - radius * 2, radius * 4, radius * 4);
  ctx.strokeStyle = PALETTE.breathCircle;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, centreY, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const word = part.part === 'in' ? 'breathe in…' : part.part === 'hold' ? 'hold…' : 'breathe out…';
  line(ctx, word, 640, centreY + 8, '28px system-ui, sans-serif', PALETTE.text);
  line(ctx, `slow breath ${world.breathIndex + 1} of ${BREATH.breaths}`, 640, 500, '15px system-ui, sans-serif', PALETTE.muted);
}

/** Draw the whole world for this frame. */
export function drawWorld(ctx, world) {
  const brightness = world.brightness();
  const dark = 1 - brightness;
  ctx.fillStyle = skyGradient(ctx, brightness);
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawStars(ctx, world, brightness);
  // A low horizon glow the moon sets into.
  const horizon = ctx.createRadialGradient(640, 700, 20, 640, 700, 520);
  horizon.addColorStop(0, `rgba(107, 74, 125, ${0.28 * brightness + 0.06})`);
  horizon.addColorStop(1, 'rgba(107, 74, 125, 0)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 180, FIELD.width, FIELD.height - 180);

  if (world.screen !== 'title') {
    line(ctx, 'L U L L O C K', 640, 44, '26px system-ui, sans-serif', night(PALETTE.text, dark * 0.5), 0.85);
  }
  drawMoon(ctx, world, brightness);
  drawRing(ctx, world, brightness);

  if (world.screen === 'title') {
    // A dark scrim over the moon so the title reads, with the puzzle dim behind it.
    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 24, 0.45)';
    ctx.beginPath();
    ctx.arc(640, 372, 168, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    line(ctx, 'Lullock', 640, 356, '64px system-ui, sans-serif', PALETTE.text);
    line(ctx, 'the bedtime puzzle that dims you to sleep', 640, 398, '19px system-ui, sans-serif', PALETTE.muted);
    line(ctx, 'turn the tiles until the moon waxes and wanes in order around the ring', 640, 656, '16px system-ui, sans-serif', PALETTE.text, 0.9);
    line(ctx, 'click a tile to turn it · drag the ring to drift it · M sound · R restart', 640, 682, '14px system-ui, sans-serif', PALETTE.muted);
    const pulse = 0.6 + 0.4 * Math.sin(world.elapsed * 1.4);
    line(ctx, 'click anywhere to begin', 640, 710, '16px system-ui, sans-serif', PALETTE.text, pulse);
  } else if (world.screen === 'play') {
    const hint = world.settledCount() === 0
      ? 'click a tile to turn it — the moon grows full, then fades, in order around the ring'
      : world.settledCount() < TILE_COUNT
        ? 'settled tiles glow gold · the room dims and quiets as you go'
        : '';
    if (hint) line(ctx, hint, 640, 688, '14px system-ui, sans-serif', night(PALETTE.muted, dark * 0.4), 0.75 * brightness + 0.2);
  } else if (world.screen === 'breathing') {
    drawBreathing(ctx, world, brightness);
  } else if (world.screen === 'goodnight') {
    line(ctx, 'goodnight.', 640, 300, '54px system-ui, sans-serif', night(PALETTE.text, dark * 0.4));
    line(ctx, 'sleep well — Lullock keeps the moon safe.', 640, 344, '18px system-ui, sans-serif', night(PALETTE.muted, dark * 0.4));
    line(ctx, 'press R to dream again', 640, 560, '15px system-ui, sans-serif', night(PALETTE.muted, dark * 0.4), 0.8);
  }

  // The final hush: a night veil over everything, deepest at the end.
  if (dark > 0.01) {
    ctx.fillStyle = `rgba(7, 10, 24, ${dark * 0.22})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}
