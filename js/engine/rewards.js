/**
 * Rewards — course statistics and achievements.
 * Everything here is derived from the learner's record, so badges can
 * never drift out of sync with real progress. Unlock timestamps are
 * the only thing stored (profile.badges).
 */

import { TECHNIQUES } from '../data/techniques.js';
import { realmList } from '../data/realms.js';
import { masteryOf, starsOf, levelOf, getPB, stepsOf, persist } from './state.js';

/** One pass over the profile → every number the UI and badges need. */
export function courseStats(p) {
  let attempts = 0, correct = 0, stars = 0, started = 0, siddhi = 0, masterySum = 0, arenaBest = 0;
  for (const t of TECHNIQUES) {
    const r = p.techniques[t.id];
    const s = starsOf(p, t.id);
    stars += s;
    if (s === 3) siddhi++;
    masterySum += masteryOf(p, t.id);
    if (r) {
      attempts += r.totalAttempts; correct += r.totalCorrect;
      if (r.totalAttempts > 0 || Object.keys(stepsOf(p, t.id)).length) started++;
      if (r.pb) arenaBest = Math.max(arenaBest, r.pb.score);
    }
  }
  const sangama = getPB(p, '__sangama');
  if (sangama) arenaBest = Math.max(arenaBest, sangama.score);
  const realms = realmList().map(r => ({
    ...r,
    stars: r.techniques.reduce((n, t) => n + starsOf(p, t.id), 0),
    maxStars: r.techniques.length * 3,
    earned: r.techniques.filter(t => starsOf(p, t.id) >= 1).length,
    mastery: Math.round(r.techniques.reduce((n, t) => n + masteryOf(p, t.id), 0) / r.techniques.length),
  }));
  const st = p.stats || {};
  return {
    attempts, correct, stars, started, siddhi, arenaBest, realms,
    accuracy: attempts ? Math.round((correct / attempts) * 100) : null,
    maxStars: TECHNIQUES.length * 3,
    total: TECHNIQUES.length,
    mastery: Math.round(masterySum / TECHNIQUES.length),
    realmsDone: realms.filter(r => r.earned === r.techniques.length).length,
    streak: p.daily.streak,
    bestStreak: Math.max(p.daily.best || 0, p.daily.streak),
    combo: Math.max(st.best_streak || 0, ...TECHNIQUES.map(t => p.techniques[t.id]?.pb?.bestStreak || 0)),
    golden: st.golden || 0,
    perfect: st.perfect_wave || 0,
    games: st.game_play || 0,
    sadhana: st.sadhana || 0,
    level: levelOf(p).idx,
    xp: p.xp,
  };
}

/* tier: bronze | silver | gold — drives the medal colour */
export const BADGES = [
  { id: 'first',    tier: 'bronze', ico: 'spark',   title: 'First Step',       desc: 'Answer your first problem correctly',     get: s => s.correct, goal: 1 },
  { id: 'c50',      tier: 'bronze', ico: 'target',  title: 'Fifty Strong',     desc: 'Answer 50 problems correctly',            get: s => s.correct, goal: 50 },
  { id: 'c250',     tier: 'silver', ico: 'target',  title: 'Quarter Thousand', desc: 'Answer 250 problems correctly',           get: s => s.correct, goal: 250 },
  { id: 'c1000',    tier: 'gold',   ico: 'target',  title: 'Thousand Minds',   desc: 'Answer 1,000 problems correctly',         get: s => s.correct, goal: 1000 },
  { id: 'streak3',  tier: 'bronze', ico: 'flameFill', title: 'Warming Up',       desc: 'Keep a 3-day streak',                     get: s => s.bestStreak, goal: 3 },
  { id: 'streak7',  tier: 'silver', ico: 'flameFill', title: 'Full Week',        desc: 'Keep a 7-day streak',                     get: s => s.bestStreak, goal: 7 },
  { id: 'streak30', tier: 'gold',   ico: 'flameFill', title: 'Unbroken Month',   desc: 'Keep a 30-day streak',                    get: s => s.bestStreak, goal: 30 },
  { id: 'star1',    tier: 'bronze', ico: 'star',    title: 'First Star',       desc: 'Earn a star on any technique',            get: s => s.stars, goal: 1 },
  { id: 'star10',   tier: 'silver', ico: 'star',    title: 'Constellation',    desc: 'Earn 10 stars across the course',         get: s => s.stars, goal: 10 },
  { id: 'siddhi',   tier: 'gold',   ico: 'gem',     title: 'Siddhi',           desc: 'Take any technique to three stars',       get: s => s.siddhi, goal: 1 },
  { id: 'explorer', tier: 'bronze', ico: 'path',    title: 'Explorer',         desc: 'Start 5 different techniques',            get: s => s.started, goal: 5 },
  { id: 'realm',    tier: 'silver', ico: 'library', title: 'Realm Keeper',     desc: 'Earn a star on every technique in a realm', get: s => s.realmsDone, goal: 1 },
  { id: 'arena10',  tier: 'bronze', ico: 'bolt',    title: 'Quick Mind',       desc: 'Score 10 in a one-minute race',           get: s => s.arenaBest, goal: 10 },
  { id: 'arena20',  tier: 'gold',   ico: 'bolt',    title: 'Lightning',        desc: 'Score 20 in a one-minute race',           get: s => s.arenaBest, goal: 20 },
  { id: 'combo10',  tier: 'silver', ico: 'trophy',  title: 'Ten in a Row',     desc: 'Reach a 10-answer streak',                get: s => s.combo, goal: 10 },
  { id: 'perfect',  tier: 'bronze', ico: 'check',   title: 'Perfect Wave',     desc: 'Finish a practice wave without a miss',   get: s => s.perfect, goal: 1 },
  { id: 'golden',   tier: 'silver', ico: 'gem',     title: 'Gold Rush',        desc: 'Catch 3 golden problems',                 get: s => s.golden, goal: 3 },
  { id: 'gamer',    tier: 'silver', ico: 'cards',   title: 'Arcade Regular',   desc: 'Finish 10 arcade games',                  get: s => s.games, goal: 10 },
];

export function badgeState(p, stats = courseStats(p)) {
  return BADGES.map(b => {
    const have = Math.min(b.get(stats), b.goal);
    return { ...b, have, done: !!(p.badges && p.badges[b.id]) || have >= b.goal, at: p.badges?.[b.id] || null };
  });
}

/** Returns badges unlocked since the last check (and records them).
    The very first check on a profile is silent, so learners who
    already have progress are not flooded with toasts. */
export function checkBadges(p) {
  const stats = courseStats(p);
  const first = !p.badges;
  p.badges = p.badges || {};
  const fresh = [];
  for (const b of BADGES) {
    if (!p.badges[b.id] && b.get(stats) >= b.goal) {
      p.badges[b.id] = Date.now();
      if (!first) fresh.push(b);
    }
  }
  if (fresh.length || first) persist();
  return fresh;
}
