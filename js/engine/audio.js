/**
 * Synthesized sound — no assets. Soft, temple-bell-adjacent chimes.
 * Everything routed through a master gain so it stays gentle.
 */

let ctx = null;
let enabled = true;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSoundEnabled(on) { enabled = on; }
export const soundEnabled = () => enabled;

function bell(freq, t0, dur, gain) {
  const a = ac();
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function chimeCorrect() {
  if (!enabled) return;
  try {
    const t = ac().currentTime;
    bell(660, t, 0.5, 0.06);
    bell(990, t + 0.06, 0.6, 0.045);
  } catch { /* audio unavailable */ }
}

export function chimeWrong() {
  if (!enabled) return;
  try {
    const t = ac().currentTime;
    bell(220, t, 0.25, 0.05);
  } catch { /* audio unavailable */ }
}

export function chimeLevel() {
  if (!enabled) return;
  try {
    const t = ac().currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, t + i * 0.09, 0.8, 0.05));
  } catch { /* audio unavailable */ }
}

export function tickArena() {
  if (!enabled) return;
  try { bell(880, ac().currentTime, 0.08, 0.025); } catch { /* */ }
}
