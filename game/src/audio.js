// Tiny WebAudio sound effects — no assets, everything synthesized.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.14, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + when;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

export const sfx = {
  found(streak = 0) {
    const base = 660 + Math.min(streak, 6) * 60;
    tone(base, 0.13, 'sine', 0.18);
    tone(base * 1.5, 0.2, 'sine', 0.16, 0.08);
  },
  wrong() { tone(180, 0.22, 'sawtooth', 0.07, 0, 110); },
  hint() { tone(880, 0.12, 'triangle', 0.14); tone(1174, 0.18, 'triangle', 0.12, 0.1); },
  click() { tone(520, 0.06, 'triangle', 0.08); },
  tick() { tone(980, 0.05, 'square', 0.04); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.26, 'triangle', 0.16, i * 0.13)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, i * 0.18)); },
};
