/**
 * App sound — the same Indian soundscape as the arcade (engine/nada.js):
 * santoor for a right answer, a soft tabla + sitar sag for a wrong one,
 * bansuri + temple bell for milestones, tabla "ti" for the race clock.
 */
import { santoor, pluck, tabla, bell, flute, swar, SA } from './nada.js';

let enabled = true;
let streak = 0;

export function setSoundEnabled(on) { enabled = on; }
export const soundEnabled = () => enabled;

export function chimeCorrect() {
  if (!enabled) return;
  try {
    const n = Math.min(streak++, 7);          // consecutive rights climb the rāg
    santoor(swar(2 + n), { vol: 0.18 });
    santoor(swar(4 + n), { t: 0.07, vol: 0.12 });
  } catch { /* audio unavailable */ }
}

export function chimeWrong() {
  streak = 0;
  if (!enabled) return;
  try {
    tabla('ke', { vol: 0.12 });
    pluck('sitar', swar(3, SA / 2), { t: 0.03, vol: 0.1, bend: [0.89, 0.06, 0.12], tone: 2400, dur: 1.1 });
  } catch { /* audio unavailable */ }
}

export function chimeLevel() {
  streak = 0;
  if (!enabled) return;
  try {
    const d = flute([[swar(2), 0.14], [swar(3), 0.14], [swar(4), 0.14], [swar(5), 0.7]], { vol: 0.09 });
    tabla('dha', { t: d - 0.7, vol: 0.17 });
    bell(SA * 2, { t: d - 0.7, vol: 0.1, dur: 2 });
  } catch { /* audio unavailable */ }
}

export function tickArena() {
  if (!enabled) return;
  try { tabla('ti', { vol: 0.1 }); } catch { /* */ }
}
