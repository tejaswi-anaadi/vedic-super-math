/**
 * Adaptive Learning Intelligence — the Darpaṇa (mirror).
 *
 * Tracks ten signals per learner per technique:
 *   accuracy · speed · hint usage · error patterns · conceptual
 *   misunderstandings · careless errors · hesitation time · memory
 *   weakness (retention decay) · technique confusion · retention.
 *
 * Two halves:
 *   classifyError(problem, given)  — names WHY an answer was wrong,
 *     using each generator's misconception traps + careless heuristics.
 *   insightsFor(profile)           — turns the attempt log into
 *     human-readable, actionable insight chips.
 */

import { TECHNIQUES } from '../data/techniques.js';
import { masteryOf, strengthOf, reviewDue } from './state.js';
import { median } from './util.js';

/* ---------------- error classification ---------------- */

/** digit multiset equality → transposition slip */
function sameDigits(a, b) {
  return a.length === b.length && a.split('').sort().join('') === b.split('').sort().join('');
}

export function classifyError(problem, given) {
  if (!given) return { kind: 'blank', why: null };
  // conceptual: matches a known misconception for THIS problem
  for (const t of problem.traps || []) {
    if (given === t.v) return { kind: 'conceptual', why: t.why };
  }
  const ans = problem.answer;
  // careless heuristics
  if (sameDigits(given, ans) && given !== ans)
    return { kind: 'careless', why: 'Right digits, wrong order — a transposition slip.' };
  const g = Number(given), a = Number(ans);
  if (Math.abs(g - a) <= 2)
    return { kind: 'careless', why: 'Off by a whisker — the method was right; one small step slipped.' };
  if (given.length === ans.length && [...given].filter((c, i) => c !== ans[i]).length === 1)
    return { kind: 'careless', why: 'A single digit slipped — everything else was right.' };
  if (Math.abs(given.length - ans.length) === 1 && (ans.includes(given) || given.includes(ans)))
    return { kind: 'careless', why: 'A digit went missing (or snuck in) while writing out the answer.' };
  return { kind: 'unknown', why: null };
}

/* ---------------- insight chips ---------------- */

/**
 * Returns [{tid, title, kind, text, icon}], strongest signals first.
 * kind: 'due' | 'conceptual' | 'careless' | 'hesitation' | 'hints' | 'rising'
 */
export function insightsFor(profile) {
  const out = [];
  for (const t of TECHNIQUES) {
    const r = profile.techniques[t.id];
    if (!r || !r.attempts || r.attempts.length < 4) {
      if (r && reviewDue(profile, t.id)) {
        out.push({ tid: t.id, title: t.title, kind: 'due', icon: 'refresh',
          text: `Memory fading — a short revisit will restore it.` });
      }
      continue;
    }
    const recent = r.attempts.slice(-12);
    const wrongs = recent.filter(x => !x.c);

    // retention / memory weakness
    if (reviewDue(profile, t.id)) {
      const s = Math.round(strengthOf(profile, t.id));
      out.push({ tid: t.id, title: t.title, kind: 'due', icon: 'refresh',
        text: `Retention has decayed to ~${s}% — due for revision today.` });
    }

    // conceptual misunderstanding: same named misconception twice+
    const whys = {};
    for (const x of wrongs) if (x.e?.kind === 'conceptual' && x.e.why) whys[x.e.why] = (whys[x.e.why] || 0) + 1;
    const topWhy = Object.entries(whys).sort((a, b) => b[1] - a[1])[0];
    if (topWhy && topWhy[1] >= 2) {
      out.push({ tid: t.id, title: t.title, kind: 'conceptual', icon: 'brain',
        text: `A pattern in your misses: ${topWhy[0]}` });
    }

    // careless rate
    const careless = wrongs.filter(x => x.e?.kind === 'careless').length;
    if (recent.length >= 8 && careless >= 3) {
      out.push({ tid: t.id, title: t.title, kind: 'careless', icon: 'eye',
        text: `${careless} slips in your last ${recent.length} — the method is yours; slow the final write-out by half a breath.` });
    }

    // hesitation: long pause before the first keystroke
    const fks = recent.filter(x => x.c && x.fk > 0 && x.ms > 0);
    if (fks.length >= 6) {
      const fkShare = median(fks.map(x => x.fk / x.ms));
      if (fkShare > 0.6) {
        out.push({ tid: t.id, title: t.title, kind: 'hesitation', icon: 'spark',
          text: `Most of your time passes before the first keystroke — trust the opening move; it is usually right.` });
      }
    }

    // hint reliance
    const hints = recent.filter(x => x.h).length;
    if (recent.length >= 8 && hints >= 5) {
      out.push({ tid: t.id, title: t.title, kind: 'hints', icon: 'book',
        text: `The guide is doing the walking (${hints} peeks of ${recent.length}) — try one wave with the diagram closed.` });
    }

    // rising speed — celebrate real progress
    const okTimes = r.attempts.filter(x => x.c && x.ms > 0).map(x => x.ms);
    if (okTimes.length >= 10) {
      const prev = median(okTimes.slice(-10, -5)), now = median(okTimes.slice(-5));
      if (now < prev * 0.82) {
        out.push({ tid: t.id, title: t.title, kind: 'rising', icon: 'bolt',
          text: `${((prev - now) / 1000).toFixed(1)}s faster per answer than last stretch — real speed is forming.` });
      }
    }
  }
  const rank = { conceptual: 0, due: 1, careless: 2, hesitation: 3, hints: 4, rising: 5 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind]).slice(0, 8);
}

/** One-line coach note for a wave break / session end, or null. */
export function quickNote(profile, tid) {
  const all = insightsFor(profile).filter(i => i.tid === tid);
  return all.length ? all[0].text : null;
}
