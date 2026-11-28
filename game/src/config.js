// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Everything here is slow on purpose: this is a wind-down, not a race.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The eight moon phases in waxing order around the ring: the puzzle's answer. */
export const PHASES = [
  'new',
  'waxing crescent',
  'first quarter',
  'waxing gibbous',
  'full',
  'waning gibbous',
  'last quarter',
  'waning crescent',
];

export const TILE_COUNT = 8;

/** Centre of the ring and the sleeping moon, and how far out the tiles sit. */
export const RING = {
  centreX: 640,
  centreY: 372,
  radius: 218,
  tileRadius: 47,
  /** Degrees the whole ring drifts each second: one slow turn takes 7.5 minutes. */
  driftDegreesPerSecond: 0.8,
  /** Seconds one tile takes to turn one phase: deliberately unhurried. */
  turnSeconds: 0.6,
};

/** The moon in the middle: size, and how far it sinks when the puzzle is done. */
export const MOON = {
  radius: 92,
  setSeconds: 7,
  setDrop: 150,
};

/** How the scene dims and quiets as tiles settle: from bright to a night-time hush. */
export const DIM = {
  /** Brightness left when every tile has settled (1 = full brightness). */
  minBrightness: 0.34,
  /** Ambient volume left when every tile has settled (1 = full volume). */
  minVolume: 0.35,
};

/** The closing breathing cue: four slow breaths, then goodnight. */
export const BREATH = {
  breaths: 4,
  inSeconds: 4,
  holdSeconds: 1,
  outSeconds: 6,
};

export const PALETTE = {
  skyTop: '#141c38',
  skyMid: '#2b2a52',
  skyLow: '#4a3560',
  horizonGlow: '#6b4a7d',
  star: '#e8e4ff',
  wishStar: '#ffd98a',
  moon: '#f4ead2',
  moonShade: '#d9c9a3',
  moonGlow: '#f7efdb',
  tileFace: '#3d3a63',
  tileRim: '#6f68a3',
  tileSettledRim: '#e8c97a',
  tileText: '#efeaf7',
  tileMuted: '#9a94c2',
  text: '#efeaf7',
  muted: '#b3abd4',
  breathCircle: '#cdbcf0',
  overlay: '#070a18',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
