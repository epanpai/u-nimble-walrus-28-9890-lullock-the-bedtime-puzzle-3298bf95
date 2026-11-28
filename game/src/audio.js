// Every sound Lullock makes is synthesized here with WebAudio: a soft two-note pad
// that hums under the whole session, a quiet blip when a tile turns, a warm chime
// when a tile settles, and a slow swell that follows the breathing cue. No audio
// files, no network. Nothing starts until the player's first gesture, and the pad
// gets quieter as the session dims, never louder and never sudden.

import { DIM } from './config.js';

/** Build the sound maker. Call `unlock()` from a user gesture before any sound. */
export function makeAudio() {
  let context = null;
  let padGain = null;
  let breathGain = null;
  let muted = false;
  /** 0 = full volume, 1 = fully quieted by the session's dimming. */
  let quiet = 0;

  function ensureContext() {
    if (context !== null) return context;
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    // The pad: two slow oscillators a fifth apart through a dark low-pass filter.
    padGain = context.createGain();
    padGain.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    const low = context.createOscillator();
    low.type = 'sine';
    low.frequency.value = 110;
    const fifth = context.createOscillator();
    fifth.type = 'triangle';
    fifth.frequency.value = 164.81;
    const fifthGain = context.createGain();
    fifthGain.gain.value = 0.4;
    low.connect(filter);
    fifth.connect(fifthGain);
    fifthGain.connect(filter);
    filter.connect(padGain);
    padGain.connect(context.destination);
    low.start();
    fifth.start();
    // The breathing swell: one low sine whose gain follows the breath circle.
    breathGain = context.createGain();
    breathGain.gain.value = 0;
    const breath = context.createOscillator();
    breath.type = 'sine';
    breath.frequency.value = 196;
    breath.connect(breathGain);
    breathGain.connect(context.destination);
    breath.start();
    return context;
  }

  /** How loud the pad should be right now, given the session's quiet level. */
  function padLevel() {
    if (muted) return 0;
    return 0.045 * (1 - quiet * (1 - DIM.minVolume));
  }

  return {
    /** Start (or resume) audio from a user gesture; safe to call more than once. */
    unlock() {
      const audio = ensureContext();
      if (audio === null) return;
      if (audio.state === 'suspended') void audio.resume();
      padGain.gain.setTargetAtTime(padLevel(), audio.currentTime, 1.2);
    },

    /** Tell the pad how far the session has dimmed (0 at the start, 1 at the end). */
    setQuiet(level) {
      quiet = Math.max(0, Math.min(1, level));
      if (context !== null && padGain !== null) {
        padGain.gain.setTargetAtTime(padLevel(), context.currentTime, 1.5);
      }
    },

    /** A soft blip as a tile turns one phase. */
    turn() {
      const audio = ensureContext();
      if (audio === null || muted) return;
      const now = audio.currentTime;
      const voice = audio.createOscillator();
      voice.type = 'sine';
      voice.frequency.setValueAtTime(620, now);
      voice.frequency.exponentialRampToValueAtTime(470, now + 0.35);
      const gain = audio.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      voice.connect(gain);
      gain.connect(audio.destination);
      voice.start(now);
      voice.stop(now + 0.6);
    },

    /** A warm two-note chime when a tile settles into place. */
    settle() {
      const audio = ensureContext();
      if (audio === null || muted) return;
      const now = audio.currentTime;
      for (const [frequency, at] of [[523.25, 0], [659.25, 0.12]]) {
        const voice = audio.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const gain = audio.createGain();
        const start = now + at;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.06, start + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
        voice.connect(gain);
        gain.connect(audio.destination);
        voice.start(start);
        voice.stop(start + 1.5);
      }
    },

    /** Follow the breathing circle: `swell` 0 (breathed out) to 1 (breathed in). */
    breath(swell) {
      if (context === null || breathGain === null) return;
      const level = muted ? 0 : 0.05 * swell;
      breathGain.gain.setTargetAtTime(level, context.currentTime, 0.4);
    },

    /** Silence everything (pad and breath) while keeping the context alive. */
    setMuted(value) {
      muted = value;
      if (context !== null && padGain !== null) {
        padGain.gain.setTargetAtTime(padLevel(), context.currentTime, 0.3);
      }
      if (context !== null && breathGain !== null && muted) {
        breathGain.gain.setTargetAtTime(0, context.currentTime, 0.2);
      }
    },

    get isMuted() {
      return muted;
    },
  };
}
