/**
 * Persistent state: profiles, per-technique mastery, XP, daily sādhanā.
 * Everything lives in localStorage so each learner on the device keeps
 * their own journey.
 */

import { TECHNIQUES } from '../data/techniques.js';
import { median, clamp } from './util.js';

const KEY = 'vsm.v1';

const LEVELS = [
  { xp: 0,     title: 'Aṅkura',     hint: 'the sprout' },
  { xp: 300,   title: 'Abhyāsī',    hint: 'the practiser' },
  { xp: 900,   title: 'Gaṇaka',     hint: 'the reckoner' },
  { xp: 2000,  title: 'Dhīmat',     hint: 'the keen-minded' },
  { xp: 4000,  title: 'Medhāvī',    hint: 'the brilliant' },
  { xp: 7500,  title: 'Gaṇitajña',  hint: 'knower of gaṇita' },
  { xp: 13000, title: 'Sūtradhāra', hint: 'holder of the threads' },
  { xp: 21000, title: 'Ācārya',     hint: 'the teacher' },
];

let db = null;

function load() {
  if (db) return db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || null; } catch { db = null; }
  if (!db) db = { profiles: {}, currentId: null };
  return db;
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(db));
}

/* ---------------- profiles ---------------- */

export function listProfiles() {
  load();
  return Object.values(db.profiles).sort((a, b) => b.lastSeen - a.lastSeen);
}

export function createProfile(name) {
  load();
  const id = 'p' + Math.random().toString(36).slice(2, 9);
  db.profiles[id] = {
    id, name: name.trim(), createdAt: Date.now(), lastSeen: Date.now(),
    xp: 0, sound: true, theme: 'bodha', avatar: null,
    techniques: {}, // tid -> record
    daily: { lastDate: null, streak: 0, doneToday: false },
  };
  db.currentId = id;
  save();
  return db.profiles[id];
}

export function switchProfile(id) { load(); db.currentId = id; save(); }

export function currentProfile() {
  load();
  const p = db.profiles[db.currentId] || null;
  if (p) { p.lastSeen = Date.now(); refreshDaily(p); }
  return p;
}

function refreshDaily(p) {
  const today = new Date().toDateString();
  // sādhanā "done" flag is per calendar day
  if (p.daily.doneDate !== undefined) p.daily.doneToday = p.daily.doneDate === today;
  else if (p.daily.lastDate !== today) p.daily.doneToday = false;
  if (p.daily.lastDate !== today) {
    // a missed day breaks the streak (one-day grace: yesterday keeps it)
    const yesterday = new Date(Date.now() - 864e5).toDateString();
    if (p.daily.lastDate !== yesterday && p.daily.lastDate !== null) p.daily.streak = 0;
  }
}

/* ---------------- days, daily goal, streak ---------------- */

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const GOALS = [
  { xp: 30, name: 'Easy', hint: 'about 5 minutes' },
  { xp: 60, name: 'Steady', hint: 'about 10 minutes' },
  { xp: 120, name: 'Serious', hint: 'about 20 minutes' },
  { xp: 200, name: 'Intense', hint: '30 minutes or more' },
];

export function dailyGoal(p) { return p.goal || 60; }
export function setDailyGoal(p, xp) { p.goal = xp; save(); }
export function xpToday(p) { return (p.log && p.log[dayKey()]) || 0; }

/** The streak counts any day the learner reaches the daily goal
    (or completes the daily practice). Once per calendar day. */
function bumpStreak(p) {
  const today = new Date().toDateString();
  if (p.daily.lastDate === today) return false;
  const yesterday = new Date(Date.now() - 864e5).toDateString();
  p.daily.streak = p.daily.lastDate === yesterday ? p.daily.streak + 1 : 1;
  p.daily.lastDate = today;
  p.daily.best = Math.max(p.daily.best || 0, p.daily.streak);
  return true;
}

export function streakCountedToday(p) {
  return p.daily.lastDate === new Date().toDateString();
}

/** Last `n` days, oldest first: [{key, label, xp, active, today}] */
export function recentDays(p, n = 7) {
  const out = [];
  const log = p.log || {};
  // days covered by the current streak count as active even if they
  // pre-date XP logging (older profiles)
  const last = p.daily.lastDate ? new Date(p.daily.lastDate) : null;
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
    const key = dayKey(d);
    const xp = log[key] || 0;
    let inStreak = false;
    if (last && p.daily.streak > 0) {
      const l = new Date(last); l.setHours(12, 0, 0, 0);
      const diff = Math.round((l - d) / 864e5);
      inStreak = diff >= 0 && diff < p.daily.streak;
    }
    out.push({
      key, xp, today: i === 0,
      label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()],
      active: inStreak || xp >= dailyGoal(p),
    });
  }
  return out;
}

const emit = (name, detail) => {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(name, { detail }));
};

/** The single door through which all XP enters. Logs it against today,
    advances the streak when the daily goal is reached, and announces
    level-ups and goal completion to the UI. */
export function grantXp(p, amount) {
  if (!amount || amount <= 0) return 0;
  const lvBefore = levelOf(p).idx;
  const goal = dailyGoal(p);
  const before = xpToday(p);
  p.xp += amount;
  p.log = p.log || {};
  p.log[dayKey()] = before + amount;
  let goalHit = false;
  if (before < goal && before + amount >= goal) { goalHit = true; bumpStreak(p); }
  save();
  emit('vsm:xp', { amount });
  if (goalHit) emit('vsm:goal', { streak: p.daily.streak });
  const lvAfter = levelOf(p);
  if (lvAfter.idx > lvBefore) emit('vsm:levelup', { level: lvAfter });
  return amount;
}

/* ---------------- the five-step loop per technique ---------------- */

export const LOOP = ['learn', 'canvas', 'practice', 'play', 'arena'];

/** Which steps of the loop this learner has completed for a technique.
    Older profiles have no explicit record, so sensible steps are
    inferred from their practice history. */
export function stepsOf(p, tid) {
  const r = p.techniques[tid];
  if (!r) return {};
  const s = {};
  if (r.totalAttempts > 0) { s.learn = true; s.canvas = true; }
  if (r.totalAttempts >= 5) s.practice = true;
  if (r.pb) s.arena = true;
  return { ...s, ...(r.steps || {}) };
}

export function nextStep(p, tid) {
  const s = stepsOf(p, tid);
  return LOOP.find(k => !s[k]) || null;
}

/** Marks a step complete. Returns true the first time. */
export function markStep(p, tid, step) {
  const r = techRecord(p, tid);
  const had = !!stepsOf(p, tid)[step];
  r.steps = r.steps || {};
  if (!r.steps[step]) { r.steps[step] = Date.now(); r.lastSeen = r.lastSeen || Date.now(); save(); }
  if (!had) emit('vsm:step', { tid, step });
  return !had;
}

/* ---------------- lifetime counters (for achievements) ---------------- */

export function bumpStat(p, key, value = 1, mode = 'sum') {
  p.stats = p.stats || {};
  const cur = p.stats[key] || 0;
  p.stats[key] = mode === 'max' ? Math.max(cur, value) : cur + value;
}

/* ---------------- technique records ---------------- */

export function techRecord(p, tid) {
  if (!p.techniques[tid]) {
    p.techniques[tid] = {
      band: 1, maxBand: 1,
      attempts: [],            // last 40 {c: bool, ms, band}
      totalAttempts: 0, totalCorrect: 0,
      pb: null,                // {score, acc, bestStreak, opm, marks: [ms,...]}
      bandMastery: [0, 0, 0, 0],
    };
  }
  return p.techniques[tid];
}

const TARGET = (tid, band) => {
  const t = TECHNIQUES.find(x => x.id === tid);
  return (t ? t.bands[band - 1].target : 8) * 1000;
};

/**
 * Record one attempt and update mastery. Returns xp earned.
 * extra: { hint, firstMs, error } — hint usage, hesitation (ms before
 * first keystroke), and the classified error for wrong answers.
 */
export function recordAttempt(p, tid, band, correct, ms, streak, inArena = false, extra = {}) {
  const r = techRecord(p, tid);
  r.attempts.push({
    c: correct, ms, band, t: Date.now(),
    h: !!extra.hint, fk: Math.round(extra.firstMs || 0),
    e: correct ? null : (extra.error || null),
  });
  if (r.attempts.length > 50) r.attempts.shift();
  r.totalAttempts++;
  r.lastSeen = Date.now();
  if (correct) r.totalCorrect++;

  // band mastery: accuracy (last 14 at this band) x speed vs target
  const recent = r.attempts.filter(a => a.band === band).slice(-14);
  const acc = recent.length ? recent.filter(a => a.c).length / recent.length : 0;
  const times = recent.filter(a => a.c).map(a => a.ms);
  const speed = times.length >= 3 ? clamp(TARGET(tid, band) / median(times), 0, 1) : 0;
  const conf = clamp(recent.length / 10, 0, 1); // need volume before mastery rises
  r.bandMastery[band - 1] = Math.round(100 * conf * (0.62 * acc + 0.38 * speed));

  // unlock the next band
  if (r.bandMastery[band - 1] >= 72 && band === r.maxBand && band < 4) {
    r.maxBand = band + 1;
  }

  let xp = 0;
  if (correct) {
    const streakMult = 1 + 0.1 * Math.min(streak, 10);
    xp = Math.round((inArena ? 10 + band * 5 : 8 + band * 4) * streakMult);
  }
  save();
  if (xp) grantXp(p, xp);
  return xp;
}

/** Overall mastery 0..100 across the four bands. */
export function masteryOf(p, tid) {
  const r = p.techniques[tid];
  if (!r) return 0;
  return Math.round(r.bandMastery.reduce((s, m) => s + m, 0) / 4);
}

export function starsOf(p, tid) {
  const m = masteryOf(p, tid);
  return m >= 88 ? 3 : m >= 60 ? 2 : m >= 30 ? 1 : 0;
}

export const STAR_NAMES = ['', 'Abhyāsa', 'Kauśala', 'Siddhi'];

/* ---------------- retention (memory) model ----------------
   Mastery decays exponentially while a technique rests; stars slow
   the decay (spacing effect). strength = what survives today. */

export function strengthOf(p, tid) {
  const r = p.techniques[tid];
  if (!r) return 0;
  const m = masteryOf(p, tid);
  if (!r.lastSeen) return m;
  const days = (Date.now() - r.lastSeen) / 864e5;
  const halflife = 4 + starsOf(p, tid) * 5; // days
  return m * Math.pow(0.5, days / halflife);
}

export function reviewDue(p, tid) {
  const m = masteryOf(p, tid);
  return m >= 30 && strengthOf(p, tid) < 0.72 * m;
}

/** Adaptive support: 2 = full steps, 1 = collapsed, 0 = hidden. */
export function supportLevel(p, tid, band) {
  const r = p.techniques[tid];
  if (!r) return 2;
  const recent = r.attempts.filter(a => a.band === band).slice(-8);
  if (recent.length < 4) return 2;
  const acc = recent.filter(a => a.c).length / recent.length;
  return acc < 0.6 ? 2 : acc < 0.88 ? 1 : 0;
}

/* ---------------- arena PB ---------------- */

export function savePB(p, tid, run) {
  const r = techRecord(p, tid);
  const isPB = !r.pb || run.score > r.pb.score;
  if (isPB) { r.pb = run; save(); }
  return isPB;
}

export function getPB(p, tid) {
  return p.techniques[tid]?.pb || null;
}

/* ---------------- xp & levels ---------------- */

export function levelOf(p) {
  let lv = LEVELS[0], next = null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (p.xp >= LEVELS[i].xp) { lv = LEVELS[i]; next = LEVELS[i + 1] || null; }
  }
  return { ...lv, next, idx: LEVELS.indexOf(lv) + 1 };
}

export function addXp(p, amount) { grantXp(p, amount); }

/* ---------------- daily sādhanā ---------------- */

export function completeDaily(p) {
  const today = new Date().toDateString();
  if (p.daily.doneToday) return false;
  p.daily.doneToday = true;
  p.daily.doneDate = today;
  bumpStreak(p);
  save();
  grantXp(p, 50);
  return true;
}

/** Pick techniques for today's mixed session: weakest SURVIVING strength
    (so faded memories resurface before they are lost — spaced repetition). */
export function dailyPicks(p, count = 3) {
  const ranked = TECHNIQUES
    .map(t => ({ t, s: strengthOf(p, t.id) }))
    .sort((a, b) => a.s - b.s);
  return ranked.slice(0, count).map(x => x.t);
}

export function toggleSound(p) { p.sound = !p.sound; save(); return p.sound; }

export const THEMES = [
  { id: 'bodha', name: 'Light', hint: 'Bodha · day', sw: ['#fbfaf7', '#ffffff', '#4f46e5', '#f59e0b'] },
  { id: 'ratri', name: 'Dark', hint: 'Rātri · night', sw: ['#121019', '#1c1926', '#8b85ff', '#fbbf24'] },
];

export function setTheme(p, id) { p.theme = id; save(); }
export function setAvatar(p, idx) { p.avatar = idx; save(); }

export function persist() { save(); }
