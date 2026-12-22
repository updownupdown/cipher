// Every sound is made on the spot with Web Audio, so there is nothing to download.
import { store } from './store.js';

let ctx = null;
let noiseBuf = null;
let last = 0;

function audio() {
  if (!store.pref('sound', true)) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx ||= new AC();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch (e) { return null; }
}

/** A short burst of filtered noise: wood, brass, paper, keys. */
function knock(ac, { at = 0, freq = 1800, q = 1.2, dur = 0.04, gain = 0.2, type = 'bandpass' }) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime + at;
  const src = ac.createBufferSource(); src.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t, Math.random() * 0.3, dur + 0.02);
}

/** A pitched tone with a soft edge. */
function tone(ac, { at = 0, freq = 440, to = null, dur = 0.12, gain = 0.08, type = 'sine' }) {
  const t = ac.currentTime + at;
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

const SOUNDS = {
  key: (ac) => { knock(ac, { freq: 2600, dur: 0.025, gain: 0.16 }); knock(ac, { at: 0.012, freq: 700, dur: 0.035, gain: 0.12 }); },
  tick: (ac) => knock(ac, { freq: 3400, q: 4, dur: 0.018, gain: 0.2 }),
  wood: (ac) => { tone(ac, { freq: 210, to: 140, dur: 0.07, gain: 0.12, type: 'triangle' }); knock(ac, { freq: 900, dur: 0.04, gain: 0.1 }); },
  rotor: (ac) => { knock(ac, { freq: 1500, q: 3, dur: 0.03, gain: 0.26 }); knock(ac, { at: 0.03, freq: 480, q: 2, dur: 0.05, gain: 0.22 }); },
  paper: (ac) => knock(ac, { freq: 4200, q: 0.5, dur: 0.09, gain: 0.06 }),
  wrong: (ac) => { tone(ac, { freq: 170, to: 120, dur: 0.16, gain: 0.12, type: 'triangle' }); },
  right: (ac) => { tone(ac, { freq: 587, dur: 0.14, gain: 0.06 }); tone(ac, { at: 0.08, freq: 880, dur: 0.22, gain: 0.06 }); },
  stamp: (ac) => { tone(ac, { freq: 120, to: 50, dur: 0.16, gain: 0.35 }); knock(ac, { freq: 500, q: 0.7, dur: 0.07, gain: 0.35 }); },
  solve: (ac) => [392, 494, 587, 784].forEach((f, i) => { tone(ac, { at: 0.1 + i * 0.085, freq: f, dur: 0.5, gain: 0.05, type: 'triangle' }); tone(ac, { at: 0.1 + i * 0.085, freq: f * 2, dur: 0.3, gain: 0.015 }); }),
  type: (ac) => knock(ac, { freq: 2200, dur: 0.02, gain: 0.06 }),
  bombe: (ac) => { for (let i = 0; i < 26; i++) knock(ac, { at: i * 0.082, freq: i % 2 ? 900 : 650, q: 3, dur: 0.04, gain: 0.13 }); knock(ac, { at: 2.18, freq: 300, q: 1, dur: 0.12, gain: 0.4 }); },
};

export function sfx(name) {
  const now = performance.now();
  if ((name === 'tick' || name === 'type' || name === 'wood') && now - last < 28) return; // a fast drag stays a ratchet, not a buzz
  last = now;
  const ac = audio();
  if (ac) try { SOUNDS[name]?.(ac); } catch (e) { /* sound is never essential */ }
}
