/**
 * Daily quests — three rotating goals per day. Completing one awards
 * XP instantly (toast + flight). Progress lives on the profile.
 */

import { toast } from './util.js';
import { addXp, persist, bumpStat } from './state.js';

const POOL = [
  { id: 'practice15', type: 'practice_correct', target: 15, label: 'Answer 15 practice problems', xp: 40, ico: 'target' },
  { id: 'arena10', type: 'arena_score', target: 10, label: 'Score 10+ in one arena run', xp: 50, ico: 'bolt', mode: 'max' },
  { id: 'games2', type: 'game_play', target: 2, label: 'Finish 2 arcade games', xp: 30, ico: 'cards' },
  { id: 'streak8', type: 'best_streak', target: 8, label: 'Reach an 8-streak anywhere', xp: 35, ico: 'flame', mode: 'max' },
  { id: 'sims2', type: 'sim_done', target: 2, label: 'Watch 2 simulations to the end', xp: 20, ico: 'play' },
  { id: 'sadhana', type: 'sadhana', target: 1, label: 'Light today’s lamp', xp: 25, ico: 'lamp' },
  { id: 'golden1', type: 'golden', target: 1, label: 'Catch a golden problem', xp: 30, ico: 'star' },
];

function hashDay(str) {
  let h = 7;
  for (const c of str) h = (h * 33 + c.charCodeAt(0)) % 100003;
  return h;
}

export function todaysQuests(profile) {
  const today = new Date().toDateString();
  if (!profile.daily.q || profile.daily.q.date !== today) {
    const h = hashDay(today + profile.id);
    const picks = [];
    let i = h;
    while (picks.length < 3) {
      const q = POOL[i % POOL.length];
      if (!picks.includes(q)) picks.push(q);
      i += 1 + (h % 3);
    }
    profile.daily.q = { date: today, ids: picks.map(q => q.id), progress: {}, claimed: {} };
    persist();
  }
  return profile.daily.q.ids.map(id => POOL.find(q => q.id === id)).filter(Boolean);
}

export function questProgress(profile, quest) {
  return Math.min(profile.daily.q?.progress?.[quest.id] || 0, quest.target);
}

export function questDone(profile, quest) {
  return !!profile.daily.q?.claimed?.[quest.id];
}

/** Report an event; auto-claims any quest it completes. */
export function questEvent(profile, type, value = 1) {
  // lifetime counters feed the achievements
  bumpStat(profile, type, value, (type === 'arena_score' || type === 'best_streak') ? 'max' : 'sum');
  const quests = todaysQuests(profile);
  const q = profile.daily.q;
  for (const quest of quests) {
    if (quest.type !== type || q.claimed[quest.id]) continue;
    const cur = q.progress[quest.id] || 0;
    q.progress[quest.id] = quest.mode === 'max' ? Math.max(cur, value) : cur + value;
    if (q.progress[quest.id] >= quest.target) {
      q.claimed[quest.id] = true;
      addXp(profile, quest.xp);
      toast(`Quest complete · ${quest.label}`, { kind: 'quest', sub: `+${quest.xp} XP` });
    }
  }
  persist();
}
