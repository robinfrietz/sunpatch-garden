// audio.js — tiny procedural WebAudio sounds for Sunpatch Garden: soft pops
// for sowing, a watery sweep for the can, a bright chime for harvest and a
// coin jingle for sales. No audio files, no network. Sound starts on the
// first user gesture, as browsers require.

let ctx = null;
let muted = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gainValue, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  gain.gain.setValueAtTime(gainValue, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noiseBurst(dur, gainValue, freq) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const gain = ac.createGain();
  gain.gain.value = gainValue;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export function soundSow() {
  tone(220, 0.12, 'sine', 0.12, 140);
  noiseBurst(0.08, 0.05, 700);
}

export function soundWater() {
  noiseBurst(0.35, 0.16, 1600);
  tone(500, 0.3, 'sine', 0.05, 320);
}

export function soundHarvest() {
  tone(660, 0.1, 'triangle', 0.14);
  setTimeout(() => tone(880, 0.14, 'triangle', 0.14), 70);
}

export function soundCoin() {
  tone(1180, 0.07, 'square', 0.06);
  setTimeout(() => tone(1560, 0.12, 'square', 0.06), 60);
}

export function soundClick() {
  tone(440, 0.05, 'sine', 0.06);
}

export function soundError() {
  tone(160, 0.15, 'sawtooth', 0.06, 120);
}

export function soundNewDay() {
  tone(523, 0.12, 'triangle', 0.1);
  setTimeout(() => tone(659, 0.12, 'triangle', 0.1), 100);
  setTimeout(() => tone(784, 0.2, 'triangle', 0.1), 200);
}
