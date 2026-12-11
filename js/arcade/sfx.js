/**
 * Arcade sound — an Indian soundscape (see engine/nada.js).
 * Santoor for right answers (climbing Rāg Bhūpālī with the combo),
 * tabla for clicks and countdowns, sitar meend for the boss, bansuri
 * for endings, temple bell for stars, ghungroo for coins, and a soft
 * tanpura drone under every level. Follows the app's sound switch.
 */
import { soundEnabled } from '../engine/audio.js';
import { santoor, santoorRun, pluck, tabla, tablaPhrase, bell, ghungroo, manjira, flute, swar, SA, droneStart, droneStop } from '../engine/nada.js';

const safe = (fn) => (...args) => { if (!soundEnabled()) return; try { fn(...args); } catch { /* no audio */ } };

/** correct answer — the santoor climbs the rāg as the combo grows */
export const sfxHit = safe((combo = 0) => {
  const n = Math.min(combo, 12);
  santoor(swar(n), { vol: 0.26 });
  if (n >= 4) santoor(swar(n + 2), { t: 0.06, vol: 0.12 });
});
/** wrong answer — a soft muted slap and a sitar note sagging down. Never harsh. */
export const sfxMiss = safe(() => {
  tabla('ke', { vol: 0.13 });
  pluck('sitar', swar(3, SA / 2), { t: 0.03, vol: 0.11, bend: [0.89, 0.06, 0.12], tone: 2400, dur: 1.1 });
});
/** a bubble bursting — a tiny shiver of ghungroo */
export const sfxPop = safe(() => ghungroo({ vol: 0.045, n: 4 }));
export const sfxCoin = safe(() => { ghungroo({ vol: 0.06 }); santoor(swar(10), { t: 0.03, vol: 0.12 }); santoor(swar(12), { t: 0.1, vol: 0.12 }); });
/** UI tap — a light "tin" on the tabla */
export const sfxBlip = safe(() => tabla('tin', { vol: 0.14 }));
/** 3 · 2 · 1 on the tabla, GO = "dha" with a bell */
export const sfxCount = safe((final = false) => {
  if (final) { tabla('dha', { vol: 0.3 }); bell(SA * 2, { vol: 0.1, dur: 1.8 }); }
  else tabla('na', { vol: 0.24 });
});
/** round change — a santoor flourish up the rāg */
export const sfxWhoosh = safe(() => santoorRun(0, 9, { step: 0.035, vol: 0.11 }));
/** striking the boss — "dha" + manjira */
export const sfxBossHit = safe(() => { tabla('dha', { vol: 0.3 }); manjira({ t: 0.02, vol: 0.05 }); });
/** the boss mocks you — a low sitar note wobbling */
export const sfxBossLaugh = safe(() => {
  pluck('sitar', SA / 2, { vol: 0.16, bend: [[1.12, 0.05, 0.05], [0.95, 0.2, 0.05], [1.06, 0.35, 0.05], [0.9, 0.5, 0.1]], tone: 2000 });
  tabla('ghe', { t: 0.02, vol: 0.22 });
});
/** combo milestone — santoor arpeggio + ankle bells */
export const sfxComboUp = safe((lvl = 2) => { santoorRun(lvl, lvl + 4, { step: 0.05, vol: 0.13 }); ghungroo({ t: 0.18, vol: 0.05 }); });
/** FEVER — a tabla roll and a two-octave santoor run */
export const sfxFever = safe(() => {
  tablaPhrase(['dha', 'ti', 'ta', 'ti', 'ta', 'dha'], { step: 0.075, vol: 0.17 });
  santoorRun(0, 12, { t: 0.05, step: 0.032, vol: 0.1 });
  manjira({ t: 0.45, vol: 0.06 });
});
/** level clear — a bansuri phrase in Bhūpālī, tabla, and the temple bell */
export const sfxWin = safe(() => {
  const d = flute([[swar(2), 0.16], [swar(3), 0.16], [swar(4), 0.16], [swar(5), 0.28], [swar(4), 0.14], [swar(5), 0.9]], { vol: 0.12 });
  tablaPhrase(['dha', '-', 'dha', '-', 'ti', 'ta', 'dha'], { t: 0.05, step: 0.16, vol: 0.2 });
  bell(SA * 2, { t: d - 0.85, vol: 0.12 });
});
/** run over — a kind, falling bansuri phrase. No drums. */
export const sfxLose = safe(() => flute([[swar(3), 0.3], [swar(2), 0.3], [swar(1), 0.3], [swar(0), 0.9]], { vol: 0.1 }));
/** stars landing — three temple bells: Sa, Ga, Pa */
export const sfxStar = safe((i = 0) => { bell(swar([5, 7, 8][i] || 5), { vol: 0.12, dur: 2 }); ghungroo({ t: 0.02, vol: 0.04, n: 3 }); });
/** unlocks, power-ups, new cards — santoor glissando + bell */
export const sfxUnlock = safe(() => { const d = santoorRun(0, 10, { step: 0.03, vol: 0.12 }); bell(SA * 4, { t: d, vol: 0.08, dur: 1.6 }); });
/** keypad — the lightest "ti" */
export const sfxTick = safe(() => tabla('ti', { vol: 0.12 }));

/** the tanpura under a level */
export const ambienceStart = safe(() => droneStart(0.17));
export const ambienceStop = () => { try { droneStop(); } catch { /* */ } };
