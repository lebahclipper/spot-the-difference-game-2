// Tiny procedural WebAudio sounds: soft underwater blips, no audio files.
// Everything is created lazily on the first user gesture and every call is
// wrapped so a blocked AudioContext can never break the game.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') ac.resume();
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    const t = ac.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration only */ }
}

export function playFind(combo) {
  const base = 620 + Math.min(combo, 6) * 70;
  tone(base, 0.16, 'sine', 0.12, base * 1.5);
  tone(base * 2, 0.22, 'sine', 0.05, base * 2.4);
}

export function playMiss() { tone(180, 0.22, 'triangle', 0.1, 110); }
export function playHint() { tone(880, 0.3, 'sine', 0.07, 1320); }
export function playSplash() { tone(320, 0.35, 'sine', 0.08, 640); }

export function playFanfare() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tone(f, 0.32, 'sine', 0.1), i * 120);
  });
}
