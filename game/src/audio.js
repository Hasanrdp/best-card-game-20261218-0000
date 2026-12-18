// audio.js — tiny WebAudio synth: no files, no network. A gamelan-ish pluck for
// cards, a sizzle for combos, a low thud for damage, a little jingle for the win.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function pluck(freq, when, dur = 0.22, gain = 0.16, type = 'triangle') {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + when);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur + 0.02);
}

// Pelog-ish scale so random card plays still sound like a night market.
const SCALE = [262, 294, 349, 392, 440, 523, 587, 698, 784];

export const sfx = {
  play(value) { pluck(SCALE[Math.min(value, 9) - 1] || 392, 0); },
  combo() { pluck(784, 0); pluck(988, 0.07); pluck(1175, 0.14, 0.3, 0.18); },
  pas() { [523, 659, 784, 1047].forEach((f, i) => pluck(f, i * 0.09, 0.35, 0.18)); },
  tumpah() { pluck(196, 0, 0.3, 0.2, 'sawtooth'); pluck(147, 0.1, 0.4, 0.16, 'sawtooth'); },
  hurt() { pluck(110, 0, 0.35, 0.22, 'sine'); },
  coin() { pluck(1319, 0, 0.12, 0.1, 'square'); pluck(1760, 0.06, 0.18, 0.08, 'square'); },
  draw() { pluck(440, 0, 0.12, 0.07); },
  win() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => pluck(f, i * 0.13, 0.5, 0.18)); },
  lose() { [392, 349, 294, 262].forEach((f, i) => pluck(f, i * 0.18, 0.5, 0.16)); },
};
