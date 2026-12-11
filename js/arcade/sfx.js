/**
 * Arcade sound — synthesized chiptune-ish blips (no audio files).
 * Follows the same on/off switch as the rest of the app.
 */
import { soundEnabled } from '../engine/audio.js';

let ctx = null, master = null;
function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { t = 0, dur = 0.12, type = 'square', vol = 0.06, slide = 0, attack = 0.005 } = {}) {
  const a = ac();
  const t0 = a.currentTime + t;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

function noise({ t = 0, dur = 0.2, vol = 0.08, hp = 800 } = {}) {
  const a = ac();
  const t0 = a.currentTime + t;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = hp;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

const safe = (fn) => (...args) => { if (!soundEnabled()) return; try { fn(...args); } catch { /* no audio */ } };

const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];

/** correct answer — pitch climbs with the combo */
export const sfxHit = safe((combo = 0) => {
  const f = SCALE[Math.min(combo, SCALE.length - 1)];
  tone(f, { dur: 0.09, vol: 0.05 });
  tone(f * 1.5, { t: 0.05, dur: 0.14, vol: 0.045, type: 'triangle' });
});
export const sfxMiss = safe(() => {
  tone(196, { dur: 0.22, type: 'sawtooth', vol: 0.05, slide: 0.5 });
  noise({ dur: 0.12, vol: 0.04, hp: 300 });
});
export const sfxPop = safe(() => { tone(900, { dur: 0.06, vol: 0.04, slide: 1.8, type: 'triangle' }); noise({ dur: 0.05, vol: 0.03, hp: 2500 }); });
export const sfxCoin = safe(() => { tone(987.77, { dur: 0.07, vol: 0.045 }); tone(1318.5, { t: 0.07, dur: 0.22, vol: 0.045 }); });
export const sfxBlip = safe(() => tone(660, { dur: 0.04, vol: 0.03, type: 'triangle' }));
export const sfxCount = safe((final = false) => tone(final ? 1046.5 : 523.25, { dur: final ? 0.4 : 0.14, vol: 0.06, type: 'square' }));
export const sfxWhoosh = safe(() => noise({ dur: 0.28, vol: 0.05, hp: 1200 }));
export const sfxBossHit = safe(() => {
  tone(140, { dur: 0.25, type: 'square', vol: 0.08, slide: 0.4 });
  noise({ dur: 0.18, vol: 0.09, hp: 200 });
  tone(1200, { t: 0.02, dur: 0.1, vol: 0.03, type: 'triangle' });
});
export const sfxBossLaugh = safe(() => [0, 0.11, 0.22].forEach((t, i) => tone(220 - i * 25, { t, dur: 0.09, type: 'sawtooth', vol: 0.045 })));
export const sfxComboUp = safe((lvl = 2) => [0, 0.06, 0.12].forEach((t, i) => tone(SCALE[Math.min(lvl + i * 2, 9)], { t, dur: 0.1, vol: 0.045 })));
export const sfxFever = safe(() => [0, 0.07, 0.14, 0.21, 0.28].forEach((t, i) => tone(SCALE[i * 2], { t, dur: 0.16, vol: 0.05, type: 'square' })));
export const sfxWin = safe(() => {
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
  notes.forEach((f, i) => tone(f, { t: i * 0.1, dur: i === notes.length - 1 ? 0.6 : 0.12, vol: 0.055 }));
  notes.forEach((f, i) => tone(f / 2, { t: i * 0.1, dur: 0.12, vol: 0.03, type: 'triangle' }));
});
export const sfxLose = safe(() => [392, 349.23, 311.13, 261.63].forEach((f, i) => tone(f, { t: i * 0.18, dur: 0.22, vol: 0.05, type: 'triangle' })));
export const sfxStar = safe((i = 0) => { tone(SCALE[3 + i * 2], { dur: 0.25, vol: 0.06, type: 'square' }); tone(SCALE[5 + i * 2], { t: 0.08, dur: 0.3, vol: 0.04, type: 'triangle' }); });
export const sfxUnlock = safe(() => [0, 0.08, 0.16, 0.24, 0.32, 0.4].forEach((t, i) => tone(SCALE[i + 2], { t, dur: 0.2, vol: 0.045, type: i % 2 ? 'triangle' : 'square' })));
export const sfxTick = safe(() => tone(1400, { dur: 0.025, vol: 0.02, type: 'square' }));
