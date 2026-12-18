// audio.js — tiny WebAudio synth: no audio files, everything is oscillators.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.12, type = "sine", gain = 0.06, slide = 0) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
const seq = (notes, step = 90, type = "triangle") =>
  notes.forEach((f, i) => setTimeout(() => tone(f, 0.16, type, 0.07), i * step));

export const sfx = {
  click: () => tone(660, 0.06, "triangle", 0.04),
  draw: () => tone(520, 0.08, "sine", 0.04, 240),
  summon: () => { tone(180, 0.18, "triangle", 0.08, 120); tone(360, 0.14, "sine", 0.05); },
  spell: () => seq([880, 1174, 1568], 60, "sine"),
  relic: () => seq([523, 659, 784], 80, "triangle"),
  attack: () => tone(140, 0.16, "sawtooth", 0.07, -70),
  hit: () => tone(110, 0.2, "square", 0.06, -50),
  death: () => tone(320, 0.3, "triangle", 0.06, -240),
  heal: () => seq([659, 880], 90, "sine"),
  buff: () => seq([440, 660], 70, "triangle"),
  freeze: () => tone(1568, 0.25, "sine", 0.05, -600),
  season: () => seq([392, 523, 659, 784], 110, "triangle"),
  win: () => seq([523, 659, 784, 1046, 1318], 130, "triangle"),
  lose: () => seq([392, 330, 262, 196], 180, "triangle"),
};
