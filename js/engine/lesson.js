/**
 * Lesson builder — turns any technique's existing data into an interactive,
 * step-by-step lesson. Nothing here invents content: ideas come from
 * `tech.learn`, worked problems and their moves from `tech.gen(band)`,
 * and the "what went wrong" feedback from each problem's `traps`.
 *
 * A lesson is a list of screens:
 *   hook    — a problem to wonder at, and how few moves it takes this way
 *   idea    — one idea, with its worked example revealed line by line
 *   guided  — a fresh problem solved together, one move at a time
 *   order   — put the moves in the right order
 *   spot    — three answers, one right; the wrong ones are real slips
 *   solo    — a problem alone, with hints on request
 *   done    — recap and reward
 */

import { choice } from './util.js';

export const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

const INT = /^\d+$/;
const SIGNED = /^[+−-]?\d+$/;
const TAILED = /^(.*)(=|→)\s*([+−-]?\d+)((?:\s*\([^)]*\)|\s*✓)*)\s*$/;

function signOptions(v) {
  const neg = /^[−-]/.test(v), plus = /^\+/.test(v);
  const n = Number(v.replace(/^[+−-]/, ''));
  const fmt = (k, negative) => (negative ? '−' : plus || neg ? '+' : '') + k;
  const opts = new Set([v.replace(/^-/, '−'), fmt(n, !neg), fmt(n + 1, neg)]);
  if (n > 1) opts.add(fmt(n - 1, neg));
  return shuffle([...opts]).slice(0, 4);
}

/** two believable near-misses of a short numeric string */
function mutate(v) {
  const runs = [...v.matchAll(/\d+/g)];
  const out = new Set();
  if (runs.length >= 2) {
    const a = runs[0], b = runs.find(r => r[0] !== a[0]);
    if (b) {
      const s = v.slice(0, a.index) + b[0] + v.slice(a.index + a[0].length, b.index) + a[0] + v.slice(b.index + b[0].length);
      if (s !== v) out.add(s);
    }
  }
  let guard = 0;
  while (out.size < 2 && guard++ < 40 && runs.length) {
    const r = choice(runs), n = Number(r[0]);
    const nn = n + choice([1, -1, 2, n >= 20 ? 10 : 1]);
    if (nn < 0) continue;
    const s = v.slice(0, r.index) + String(nn).padStart(r[0].length, '0') + v.slice(r.index + r[0].length);
    if (s !== v) out.add(s);
  }
  return [...out].slice(0, 2);
}

/**
 * What to ask for one move of a worked problem.
 *   input  — type the number that completes `lead … tail`
 *   choice — pick the value that completes it (signed numbers)
 *   pick   — pick the whole line among near-misses
 *   reveal — nothing sensible to ask; show it
 */
export function questionFor(step, problem, isLast) {
  const v = String(step.value).trim();
  const isAnswer = isLast && INT.test(problem.answer);

  if (INT.test(v)) return { kind: 'input', lead: '', tail: '', answer: v, final: isAnswer && Number(v) === Number(problem.answer) };
  if (SIGNED.test(v)) return { kind: 'choice', lead: '', tail: '', answer: v.replace(/^-/, '−'), options: signOptions(v) };

  const m = v.match(TAILED);
  if (m) {
    const lead = `${m[1].trim()} ${m[2]}`.trim(), tail = (m[4] || '').trim(), ans = m[3];
    if (INT.test(ans)) return { kind: 'input', lead, tail, answer: ans, final: isAnswer && Number(ans) === Number(problem.answer) };
    return { kind: 'choice', lead, tail, answer: ans.replace(/^-/, '−'), options: signOptions(ans) };
  }

  const words = (v.match(/[A-Za-z]{3,}/g) || []).length;
  if (!/\d/.test(v) || words > 3 || v.includes('+→') || v.length > 34) return { kind: 'reveal' };
  const wrong = mutate(v);
  if (wrong.length < 2) return { kind: 'reveal' };
  return { kind: 'pick', answer: v, options: shuffle([v, ...wrong]) };
}

function problemWithTraps(tech) {
  for (const band of [2, 1, 3, 4]) {
    for (let k = 0; k < 6; k++) {
      const p = tech.gen(band);
      const traps = (p.traps || []).filter(t => t.v !== p.answer);
      if (traps.length && INT.test(p.answer)) return { ...p, traps };
    }
  }
  return null;
}

function orderable(tech) {
  for (let k = 0; k < 6; k++) {
    const p = tech.gen(1);
    let steps = p.steps || [];
    // the closing "Answer" line is not a move
    if (steps.length && INT.test(String(steps[steps.length - 1].value).trim())) steps = steps.slice(0, -1);
    const labels = steps.map(s => s.label);
    if (labels.length >= 3 && new Set(labels).size === labels.length && labels.every(l => l.length <= 70)) {
      return { problem: p, labels: labels.slice(0, 4) };
    }
  }
  return null;
}

export function buildLesson(tech) {
  const screens = [];
  const hook = tech.gen(tech.bands.length > 1 ? 2 : 1);
  screens.push({ type: 'hook', problem: hook });

  const ord = orderable(tech);
  const spot = problemWithTraps(tech);

  tech.learn.forEach((panel, k) => {
    screens.push({ type: 'idea', panel, k });
    if (k === 0) screens.push({ type: 'guided', problem: tech.gen(1) });
    if (k === 1) screens.push(ord ? { type: 'order', ...ord } : { type: 'guided', problem: tech.gen(1) });
  });
  if (spot) screens.push({ type: 'spot', problem: spot });
  screens.push({ type: 'solo', problem: tech.gen(tech.bands.length > 1 ? 2 : 1) });
  screens.push({ type: 'done' });
  return screens;
}
