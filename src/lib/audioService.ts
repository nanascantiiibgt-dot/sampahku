/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Simple lightweight retro synthesized sound effects using the Web Audio API.
// Complete fallback if browser audio context is blocked.

let isSoundEnabled = true;
let globalAudioCtx: AudioContext | null = null;

export function setSoundEnabled(enabled: boolean) {
  isSoundEnabled = enabled;
  try {
    localStorage.setItem("sampahku_sound", JSON.stringify(enabled));
  } catch (e) {
    // disregard storage issues
  }
}

export function getSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const saved = localStorage.getItem("sampahku_sound");
    if (saved !== null) {
      return JSON.parse(saved);
    }
  } catch (e) {
    // disregard
  }
  return true;
}

function getAudioContext(): AudioContext | null {
  try {
    if (!globalAudioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return null;
      globalAudioCtx = new AudioContextClass();
    }
    
    // Resume context if suspended (common browser behavior)
    if (globalAudioCtx.state === 'suspended') {
      globalAudioCtx.resume();
    }
    
    return globalAudioCtx;
  } catch (e) {
    return null;
  }
}

export function playCutePop() {
  if (!isSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const dest = ctx.destination;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(dest);

  // Organic pop sound: rapid sine frequency slide downwards
  osc.type = "sine";
  osc.frequency.setValueAtTime(600, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.08);

  gain.gain.setValueAtTime(0.15, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);

  osc.start();
  osc.stop(ctx.currentTime + 0.1);
}

export function playSuccessChirp() {
  if (!isSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const dest = ctx.destination;
  
  // Create a nice double chirp (harmonious third)
  const playNote = (freq: number, start: number, duration: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(dest);
    
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.setValueAtTime(freq * 1.05, start + duration * 0.5); // mini pitch bend
    
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    
    osc.start(start);
    osc.stop(start + duration);
  };

  const now = ctx.currentTime;
  playNote(494, now, 0.08);       // B4
  playNote(659, now + 0.07, 0.18); // E5 (bright resolution)
  playNote(880, now + 0.15, 0.25); // A5 (joyful lift)
}

export function playFailureBuzzer() {
  if (!isSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const dest = ctx.destination;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(dest);

  // Sad sliding triangle wave
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(180, ctx.currentTime);
  osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.22);

  // Lowpass filter for a muffled buzzer sound
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(400, ctx.currentTime);
  
  osc.disconnect(gain);
  osc.connect(filter);
  filter.connect(gain);

  gain.gain.setValueAtTime(0.15, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

  osc.start();
  osc.stop(ctx.currentTime + 0.26);
}

export function playVictoryChime() {
  if (!isSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const dest = ctx.destination;
  const now = ctx.currentTime;

  const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major Arpeggio
  const dur = 0.12;

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(dest);
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + idx * 0.08);
    
    gain.gain.setValueAtTime(0.1, now + idx * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + dur * 1.5);
    
    osc.start(now + idx * 0.08);
    osc.stop(now + idx * 0.08 + dur * 2);
  });
}
