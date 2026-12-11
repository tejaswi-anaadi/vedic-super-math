/**
 * Nāda — the app's Indian soundscape, synthesized live (no audio files).
 *
 *   santoor · sitar · tanpura  — plucked/hammered strings (Karplus–Strong)
 *   tabla                      — dayan + bayan bols: na, ta, tin, ti, ghe, ke, dha
 *   bansuri                    — breathy flute with vibrato and meend (glides)
 *   ghaṇṭā · ghungroo · manjira — temple bell, ankle bells, small cymbals
 *
 * Everything is tuned to one Sa and played in Rāg Bhūpālī
 * (Sa Re Ga Pa Dha), so any two sounds that overlap stay consonant.
 * Callers decide whether sound is on; this module only makes it.
 */

let ctx = null, out = null, wet = null;

export function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    // gentle master chain: soft compressor so nothing ever spikes
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    out = ctx.createGain(); out.gain.value = 0.7;
    out.connect(comp).connect(ctx.destination);
    // a short "courtyard" echo for warmth
    const dl = ctx.createDelay(1); dl.delayTime.value = 0.17;
    const fb = ctx.createGain(); fb.gain.value = 0.22;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    wet = ctx.createGain(); wet.gain.value = 0.18;
    wet.connect(dl); dl.connect(lp).connect(fb).connect(dl); lp.connect(out);
  }
  if (ctx.state === 'suspended' && !(ctx instanceof (window.OfflineAudioContext || Object))) ctx.resume();
  return ctx;
}
const now = () => ac().currentTime;
function bus(vol, echo = true) {
  const g = ac().createGain();
  g.gain.value = vol;
  g.connect(out);
  if (echo) g.connect(wet);
  return g;
}

/* ---------------- the scale ---------------- */
export const SA = 277.18;                                 // C♯ — a common tanpura Sa
const BHUPALI = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];            // Sa Re Ga Pa Dha (just intonation)
/** n-th note of Bhūpālī counting up from Sa (0 = Sa, 5 = upper Sa …) */
export const swar = (n, base = SA) => base * BHUPALI[((n % 5) + 5) % 5] * Math.pow(2, Math.floor(n / 5));

/* ---------------- strings: Karplus–Strong buffers ---------------- */
const STRINGS = {
  santoor: { f: 440, dur: 1.4, damp: 0.994, bright: 0.95, buzz: 0 },
  sitar:   { f: 220, dur: 2.4, damp: 0.9975, bright: 1, buzz: 2.2 },
  tanpura: { f: 110, dur: 4.5, damp: 0.9992, bright: 0.55, buzz: 1.6 },
};
const cache = {};
function stringBuffer(kind) {
  if (cache[kind]) return cache[kind];
  const a = ac(), sr = a.sampleRate, c = STRINGS[kind];
  const N = Math.round(sr / c.f);
  const len = Math.floor(sr * c.dur);
  const buf = a.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  let prev = 0;
  for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; prev = c.bright * r + (1 - c.bright) * prev; d[i] = prev; }
  d[N] = d[0];
  for (let i = N + 1; i < len; i++) d[i] = c.damp * 0.5 * (d[i - N] + d[i - N - 1]);
  let peak = 0;
  if (c.buzz) { const k = c.buzz, t = Math.tanh(k); for (let i = 0; i < len; i++) d[i] = Math.tanh(k * d[i]) / t; }   // jawari buzz
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]));
  for (let i = 0; i < len; i++) d[i] /= peak || 1;
  cache[kind] = { buf, base: sr / (N + 0.5) };
  return cache[kind];
}

/** pluck('santoor', freq, { t, vol, bend:[ratio, atSec], dur }) */
export function pluck(kind, freq, { t = 0, vol = 0.3, bend = null, dur = null, tone = 4200, dest = null } = {}) {
  const a = ac(), s = stringBuffer(kind), t0 = now() + t;
  const src = a.createBufferSource();
  src.buffer = s.buf;
  const rate = freq / s.base;
  src.playbackRate.setValueAtTime(rate, t0);
  if (bend) {   // meend — slide the pitch like a sitar string pulled sideways
    for (const [ratio, at, glide = 0.08] of (Array.isArray(bend[0]) ? bend : [bend])) src.playbackRate.setTargetAtTime(rate * ratio, t0 + at, glide);
  }
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = tone;
  const g = a.createGain();
  const len = dur || s.buf.duration / rate;
  g.gain.setValueAtTime(vol, t0);
  g.gain.setTargetAtTime(0.0001, t0 + len * 0.7, len * 0.12);
  src.connect(lp).connect(g).connect(dest || bus(1));
  src.start(t0);
  src.stop(t0 + len + 0.2);
}

/** Santoor: hammered — two strings per note, a soft hammer tick. */
export function santoor(freq, { t = 0, vol = 0.22 } = {}) {
  pluck('santoor', freq, { t, vol, tone: 5200 });
  pluck('santoor', freq * 1.0035, { t: t + 0.004, vol: vol * 0.6, tone: 4200 });
  noiseHit({ t, vol: vol * 0.25, freq: 6000, q: 0.8, dur: 0.012 });
}
/** a quick run up (or down) the rāg — the santoor's signature flourish */
export function santoorRun(from, to, { t = 0, step = 0.045, vol = 0.14 } = {}) {
  const dir = to >= from ? 1 : -1;
  let i = 0;
  for (let n = from; dir > 0 ? n <= to : n >= to; n += dir, i++) santoor(swar(n), { t: t + i * step, vol: vol * (0.75 + 0.25 * Math.sin(i)) });
  return i * step;
}

/* ---------------- noise helpers ---------------- */
let noiseBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  const a = ac(); noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function noiseHit({ t = 0, vol = 0.1, freq = 3000, q = 1, dur = 0.05, type = 'bandpass', echo = false } = {}) {
  const a = ac(), t0 = now() + t;
  const src = a.createBufferSource(); src.buffer = noise();
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(bus(1, echo));
  src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.02);
}
function partial(freq, { t = 0, vol = 0.1, dur = 0.4, attack = 0.002, type = 'sine', slideTo = null, slideAt = 0.02, glide = 0.08, echo = true } = {}) {
  const a = ac(), t0 = now() + t;
  const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.setTargetAtTime(slideTo, t0 + slideAt, glide);
  const g = a.createGain();
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(bus(1, echo));
  o.start(t0); o.stop(t0 + dur + 0.05);
}

/* ---------------- tabla ---------------- */
const DAYAN = SA;          // the right drum is tuned to Sa
/** tabla('na'|'ta'|'tin'|'ti'|'ghe'|'ke'|'dha'|'dhin', { t, vol }) */
export function tabla(bol, { t = 0, vol = 0.3 } = {}) {
  const f = DAYAN;
  const dayan = (ring, bright = 1) => {
    // the dayan's syahi gives it near-harmonic overtones
    partial(f, { t, vol: vol * 0.9, dur: ring });
    partial(f * 2, { t, vol: vol * 0.45 * bright, dur: ring * 0.6 });
    partial(f * 3, { t, vol: vol * 0.25 * bright, dur: ring * 0.4 });
    partial(f * 4, { t, vol: vol * 0.12 * bright, dur: ring * 0.25 });
    noiseHit({ t, vol: vol * 0.35, freq: 2800, q: 1.2, dur: 0.018 });
  };
  const bayan = (len = 0.55, v = 1) => {
    // the bayan's "gumki": the palm slides and the pitch swoops up
    partial(78, { t, vol: vol * 1.1 * v, dur: len, slideTo: 112, slideAt: 0.03, glide: 0.09, echo: false });
    partial(156, { t, vol: vol * 0.25 * v, dur: len * 0.5, slideTo: 210, slideAt: 0.03, glide: 0.09, echo: false });
    noiseHit({ t, vol: vol * 0.2, freq: 260, q: 1, dur: 0.03, type: 'lowpass' });
  };
  switch (bol) {
    case 'na': dayan(0.55); break;
    case 'ta': dayan(0.28, 0.8); break;
    case 'tin': partial(f * 2, { t, vol: vol * 0.55, dur: 0.5 }); partial(f * 3, { t, vol: vol * 0.2, dur: 0.3 }); noiseHit({ t, vol: vol * 0.2, freq: 3500, dur: 0.012 }); break;
    case 'ti': partial(f * 2, { t, vol: vol * 0.35, dur: 0.07, echo: false }); noiseHit({ t, vol: vol * 0.25, freq: 3200, q: 1.5, dur: 0.02 }); break;
    case 'ghe': bayan(); break;
    case 'ke': noiseHit({ t, vol: vol * 0.55, freq: 420, q: 0.8, dur: 0.06, type: 'lowpass' }); partial(95, { t, vol: vol * 0.3, dur: 0.08, echo: false }); break;
    case 'dha': dayan(0.55); bayan(0.6, 0.9); break;
    case 'dhin': partial(f * 2, { t, vol: vol * 0.5, dur: 0.5 }); bayan(0.6, 0.8); break;
    default: dayan(0.3);
  }
}
/** a short bol pattern, e.g. ['dha','ti','ta','dha'] at a tempo */
export function tablaPhrase(bols, { t = 0, step = 0.12, vol = 0.28 } = {}) {
  bols.forEach((b, i) => b && b !== '-' && tabla(b, { t: t + i * step, vol }));
  return bols.length * step;
}

/* ---------------- metal: ghaṇṭā, ghungroo, manjira ---------------- */
/** temple bell — inharmonic partials, long shimmer */
export function bell(freq = SA * 2, { t = 0, vol = 0.16, dur = 2.6 } = {}) {
  [[1, 1], [2.0, 0.5], [2.76, 0.42], [5.4, 0.2], [8.93, 0.08]].forEach(([r, a], i) =>
    partial(freq * r, { t, vol: vol * a, dur: dur / (1 + i * 0.6), attack: 0.003 }));
  noiseHit({ t, vol: vol * 0.15, freq: 5000, dur: 0.02 });
}
/** ankle bells — a bright little cluster */
export function ghungroo({ t = 0, vol = 0.07, n = 6 } = {}) {
  for (let i = 0; i < n; i++) {
    const tt = t + i * 0.012 + Math.random() * 0.02;
    partial(3800 + Math.random() * 2600, { t: tt, vol: vol * (0.6 + Math.random() * 0.4), dur: 0.12 + Math.random() * 0.1, attack: 0.001 });
  }
  noiseHit({ t, vol: vol * 0.6, freq: 7000, q: 0.7, dur: 0.09, type: 'highpass' });
}
/** small hand cymbals */
export function manjira({ t = 0, vol = 0.08 } = {}) {
  [2390, 3260, 4975, 6110, 7340].forEach((fr, i) => partial(fr, { t, vol: vol / (1 + i * 0.3), dur: 1.1 - i * 0.12, attack: 0.001 }));
  noiseHit({ t, vol: vol * 0.5, freq: 6500, dur: 0.05, type: 'highpass' });
}

/* ---------------- bansuri ---------------- */
/** flute(notes) — notes: [[freq, seconds], …]; glides between them (meend). */
export function flute(notes, { t = 0, vol = 0.12, vibrato = true } = {}) {
  const a = ac(), t0 = now() + t;
  const total = notes.reduce((s, n) => s + n[1], 0);
  const o = a.createOscillator(); o.type = 'sine';
  const o2 = a.createOscillator(); o2.type = 'triangle';
  const g = a.createGain(), g2 = a.createGain(); g2.gain.value = 0.18;
  const lfo = a.createOscillator(); lfo.frequency.value = 5.2;
  const lfoG = a.createGain(); lfoG.gain.value = 0;
  lfo.connect(lfoG); lfoG.connect(o.frequency); lfoG.connect(o2.frequency);
  // breath
  const br = a.createBufferSource(); br.buffer = noise(); br.loop = true;
  const bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.Q.value = 2.5;
  const bg = a.createGain(); bg.gain.value = 0;
  br.connect(bf).connect(bg);
  let tt = t0;
  notes.forEach(([f, d], i) => {
    if (i === 0) { o.frequency.setValueAtTime(f, tt); o2.frequency.setValueAtTime(f * 2, tt); bf.frequency.setValueAtTime(f * 2, tt); }
    else { o.frequency.setTargetAtTime(f, tt, 0.025); o2.frequency.setTargetAtTime(f * 2, tt, 0.025); bf.frequency.setTargetAtTime(f * 2, tt, 0.025); }
    // gentle tongue articulation between notes
    if (i > 0) { g.gain.setTargetAtTime(vol * 0.72, tt - 0.02, 0.01); g.gain.setTargetAtTime(vol, tt + 0.01, 0.03); }
    if (vibrato && d > 0.3) { lfoG.gain.setTargetAtTime(0, tt, 0.01); lfoG.gain.setTargetAtTime(f * 0.012, tt + 0.15, 0.08); }
    tt += d;
  });
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.07);
  g.gain.setTargetAtTime(0.0001, t0 + total - 0.12, 0.09);
  bg.gain.setValueAtTime(0, t0); bg.gain.linearRampToValueAtTime(vol * 0.22, t0 + 0.05); bg.gain.setTargetAtTime(vol * 0.08, t0 + 0.12, 0.1);
  bg.gain.setTargetAtTime(0.0001, t0 + total - 0.12, 0.09);
  const dest = bus(1);
  o.connect(g); o2.connect(g2).connect(g); g.connect(dest); bg.connect(dest);
  [o, o2, lfo, br].forEach(n => { n.start(t0); n.stop(t0 + total + 0.6); });
  return total;
}

/* ---------------- error ---------------- */
/** A clear "that's wrong" cue: two short, low, buzzy notes stepping down,
    each a slightly clashing pair (no bends, nothing comic). */
export function errorBuzz({ t = 0, vol = 0.06 } = {}) {
  const a = ac();
  [[SA * 0.75, 0], [SA * 0.5625, 0.15]].forEach(([f, dt]) => {      // Pa → Ma, low octave
    const t0 = now() + t + dt;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.7;
    const g = a.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.006);
    g.gain.setValueAtTime(vol, t0 + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    lp.connect(g).connect(bus(1, false));
    [f, f * 1.059].forEach(fr => {                                   // a semitone clash = "error"
      const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
      o.connect(lp); o.start(t0); o.stop(t0 + 0.25);
    });
  });
}

/* ---------------- tanpura drone ---------------- */
let droneTimer = null, droneBus = null;
/** Pa · Sa · Sa · low-Sa, forever, very softly. */
export function droneStart(vol = 0.09) {
  if (droneTimer) return;
  const a = ac();
  droneBus = a.createGain(); droneBus.gain.value = 0;
  droneBus.gain.linearRampToValueAtTime(vol, a.currentTime + 2);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
  droneBus.connect(lp).connect(out);
  const seq = [SA * 0.75, SA, SA, SA / 2];
  let i = 0;
  const step = () => { pluck('tanpura', seq[i % 4], { vol: 0.5, tone: 2200, dest: droneBus }); i++; };
  step();
  droneTimer = setInterval(step, 1150);
}
export function droneStop() {
  if (!droneTimer) return;
  clearInterval(droneTimer); droneTimer = null;
  const b = droneBus; droneBus = null;
  if (b) { b.gain.setTargetAtTime(0.0001, ac().currentTime, 0.3); setTimeout(() => b.disconnect(), 2500); }
}
export const droneOn = () => !!droneTimer;

/** test hook (dev-sound.html): render into a given (offline) context */
export function _useContext(c) {
  ctx = c; out = null; wet = null; noiseBuf = null;
  for (const k of Object.keys(cache)) delete cache[k];
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  out = c.createGain(); out.gain.value = 0.7; out.connect(comp).connect(c.destination);
  const dl = c.createDelay(1); dl.delayTime.value = 0.17;
  const fb = c.createGain(); fb.gain.value = 0.22;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
  wet = c.createGain(); wet.gain.value = 0.18;
  wet.connect(dl); dl.connect(lp).connect(fb).connect(dl); lp.connect(out);
}
