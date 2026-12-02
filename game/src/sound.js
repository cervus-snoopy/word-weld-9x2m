// sound.js — tiny WebAudio blips, no audio files: a pop for placing a word,
// a two-note chime for a weld, a low buzz for a rejected move, and a little
// arpeggio for finishing the board. Nothing loads over the network.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, at, dur, type = 'sine', gain = 0.08) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.02);
}

export function playClick() {
  tone(660, 0, 0.06, 'triangle', 0.05);
}

export function playPlace() {
  tone(520, 0, 0.09, 'sine', 0.09);
}

export function playWeld() {
  tone(523, 0, 0.12, 'sine', 0.09);
  tone(784, 0.09, 0.16, 'sine', 0.09);
}

export function playBad() {
  tone(160, 0, 0.16, 'sawtooth', 0.05);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22, 'sine', 0.09));
}
