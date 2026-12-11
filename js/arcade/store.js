/**
 * Arcade progress — lives on the learner's profile under `p.arcade`,
 * saved with the rest of `vsm.v1`. Coins, per-level best scores and
 * stars, collected sūtra cards, power-ups and the daily chest.
 */
import { persist, stepsOf, dayKey } from '../engine/state.js';
import { ORDERED, realmList } from '../data/realms.js';
import { getSutra, isSubSutra } from '../data/sutras.js';

export function arcadeOf(p) {
  if (!p.arcade) p.arcade = { coins: 50, levels: {}, cards: {}, power: { shield: 1, slow: 1, split: 1 }, rush: null, chest: null, seenIntro: false };
  const a = p.arcade;
  a.levels ||= {}; a.cards ||= {}; a.power ||= { shield: 0, slow: 0, split: 0 };
  return a;
}

export function levelRec(p, tid) {
  return arcadeOf(p).levels[tid] || { best: 0, stars: 0, plays: 0, hard: 0 };
}

/** Level n is open if it's the first, the previous one is cleared, or
    the learner already finished the lesson in the Learn path. */
export function isOpen(p, tid) {
  const i = ORDERED.findIndex(t => t.id === tid);
  if (i <= 0) return true;
  if (levelRec(p, tid).stars > 0) return true;
  if (levelRec(p, ORDERED[i - 1].id).stars > 0) return true;
  const s = stepsOf(p, tid);
  return !!(s.learn || s.practice);
}

export function nextLevel(p) {
  return ORDERED.find(t => isOpen(p, t.id) && levelRec(p, t.id).stars === 0) || ORDERED.find(t => levelRec(p, t.id).stars < 3) || ORDERED[0];
}

export function totalStars(p) {
  return ORDERED.reduce((s, t) => s + levelRec(p, t.id).stars, 0);
}

/** Save a finished run. Returns { newBest, newStars, firstClear }. */
export function saveRun(p, tid, { score, stars, hard = false }) {
  const a = arcadeOf(p);
  const r = a.levels[tid] || { best: 0, stars: 0, plays: 0, hard: 0 };
  const res = { newBest: score > r.best, newStars: Math.max(0, stars - r.stars), firstClear: r.stars === 0 && stars > 0 };
  r.plays++;
  r.best = Math.max(r.best, score);
  r.stars = Math.max(r.stars, stars);
  if (hard && stars > 0) r.hard = Math.max(r.hard || 0, stars);
  a.levels[tid] = r;
  persist();
  return res;
}

export function addCoins(p, n) { const a = arcadeOf(p); a.coins = Math.max(0, (a.coins || 0) + n); persist(); return a.coins; }
export function spendCoins(p, n) { const a = arcadeOf(p); if ((a.coins || 0) < n) return false; a.coins -= n; persist(); return true; }

/* ---------------- power-ups ---------------- */
export const POWERS = [
  { id: 'shield', name: 'Kavaca', what: 'Shield', desc: 'Blocks one miss — you keep your heart.', cost: 40, glyph: '🛡️' },
  { id: 'slow',   name: 'Manda',  what: 'Slow-mo', desc: 'Every timer runs 40% slower for one round.', cost: 30, glyph: '⏳' },
  { id: 'split',  name: 'Dvidhā', what: '50 / 50', desc: 'Knocks out half the wrong answers in a bubble round.', cost: 20, glyph: '✂️' },
];
export function usePower(p, id) { const a = arcadeOf(p); if (!a.power[id]) return false; a.power[id]--; persist(); return true; }
export function buyPower(p, id) {
  const pw = POWERS.find(x => x.id === id);
  if (!pw || !spendCoins(p, pw.cost)) return false;
  const a = arcadeOf(p); a.power[id] = (a.power[id] || 0) + 1; persist(); return true;
}

/* ---------------- sūtra cards ----------------
   One card per sūtra the game actually teaches, plus one "abhyāsa"
   skill card for each supporting skill (no sūtra attribution). All
   names and meanings come straight from data/sutras.js. */
export function cardList() {
  const seen = new Map();
  for (const t of ORDERED) {
    const key = t.sutraId || `skill:${t.id}`;
    if (!seen.has(key)) {
      const s = t.sutraId ? getSutra(t.sutraId) : null;
      seen.set(key, { key, sutra: s, sub: t.sutraId ? isSubSutra(t.sutraId) : false, techs: [], color: t.color, skill: !t.sutraId, title: t.sutraId ? null : t.title });
    }
    seen.get(key).techs.push(t);
  }
  return [...seen.values()];
}
export const cardKeyOf = (tech) => tech.sutraId || `skill:${tech.id}`;
export function cardState(p, key) { return arcadeOf(p).cards[key] || null; }   // null | 'base' | 'foil'
/** Grants/upgrades a card. Returns 'new' | 'foil' | null. */
export function grantCard(p, tech, stars) {
  const a = arcadeOf(p);
  const key = cardKeyOf(tech);
  const cur = a.cards[key];
  const want = stars >= 3 ? 'foil' : stars > 0 ? 'base' : null;
  if (!want) return null;
  if (!cur) { a.cards[key] = want; persist(); return want === 'foil' ? 'foil' : 'new'; }
  if (cur === 'base' && want === 'foil') { a.cards[key] = 'foil'; persist(); return 'foil'; }
  return null;
}

/* ---------------- daily chest ---------------- */
export function chestReady(p) { return arcadeOf(p).chest !== dayKey(); }
export function openChest(p) {
  const a = arcadeOf(p);
  if (a.chest === dayKey()) return null;
  a.chest = dayKey();
  const roll = Math.random();
  let prize;
  if (roll < 0.55) prize = { kind: 'coins', n: [25, 30, 40, 50, 60][Math.floor(Math.random() * 5)] };
  else if (roll < 0.9) { const pw = POWERS[Math.floor(Math.random() * POWERS.length)]; prize = { kind: 'power', id: pw.id, n: 1, pw }; }
  else prize = { kind: 'coins', n: 150, jackpot: true };
  if (prize.kind === 'coins') a.coins += prize.n; else a.power[prize.id] = (a.power[prize.id] || 0) + 1;
  persist();
  return prize;
}

/* ---------------- Saṅgama rush (endless) ---------------- */
export function rushBest(p) { return arcadeOf(p).rush?.best || 0; }
export function saveRush(p, score, wave) {
  const a = arcadeOf(p);
  const best = a.rush?.best || 0;
  a.rush = { best: Math.max(best, score), wave: Math.max(a.rush?.wave || 0, wave), at: score > best ? Date.now() : a.rush?.at };
  persist();
  return score > best;
}
export function rushPool(p) {
  const pool = ORDERED.filter(t => levelRec(p, t.id).stars > 0);
  return pool.length >= 2 ? pool : ORDERED.slice(0, 4);
}

export { realmList, ORDERED };
