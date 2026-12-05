/**
 * Practice v2 — the dojo.
 * Waves of five (mālā beads) · adaptive scaffold that fades ·
 * golden problems · rangoli bursts · XP that flies home.
 */

import { el } from '../engine/util.js';
import { rangoliBurst, xpFlight, countUp, stagger } from '../engine/motion.js';
import { recordAttempt, supportLevel, techRecord, persist, addXp } from '../engine/state.js';
import { classifyError, quickNote } from '../engine/insight.js';
import { questEvent } from '../engine/quests.js';
import { chimeCorrect, chimeWrong, chimeLevel } from '../engine/audio.js';
import { hamsaEl } from '../ui/hamsa.js';
import { icon } from '../ui/icons.js';

const WAVE = 5;

function darkenHex(hex) {
  const n = parseInt(hex.slice(1), 16), f = 0.7;
  return `rgb(${Math.round((n >> 16) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`;
}

export function mountPractice(container, { tech, profile, queue = null, onComplete = null }) {
  const mixed = !!queue;
  let rec = mixed ? null : techRecord(profile, tech.id);
  let band = mixed ? 1 : Math.min(rec.band, rec.maxBand);
  let problem = null, curTech = tech, golden = false;
  let streak = 0, qIndex = 0, sessionCorrect = 0;
  let waveResults = [];           // booleans for the current wave
  let waveCount = 0, waveCorrect = 0, waveMs = 0, waveXp = 0;
  let startTs = 0, answered = false, dead = false;
  let firstKeyTs = 0, hintUsed = false;   // hesitation + hint telemetry

  /* ---------- skeleton ---------- */
  const bandPillsWrap = el('div', { class: 'band-pills' });
  const malaWrap = el('div', { class: 'mala-string', 'aria-label': 'wave progress' });
  const progressLbl = el('div', { class: 'band-label', style: 'margin-left:0;' });
  const supportMeter = el('div', { class: 'support-meter' });
  const comboChip = el('span', { class: 'combo-chip', style: 'display:none;' });
  const meta = el('div', { class: 'practice-meta' },
    mixed ? progressLbl : bandPillsWrap, malaWrap, comboChip, supportMeter);

  const probText = el('div', { class: 'problem-text' });
  const probSub = el('div', { class: 'problem-sub' });
  const input = el('input', {
    class: 'answer-input', type: 'text', inputmode: 'numeric', autocomplete: 'off',
    'aria-label': 'your answer', maxlength: '9',
  });
  const feedback = el('div', { class: 'feedback-line' });
  const opsLine = el('div', { class: 'ops-compare' });
  const scaffold = el('div', { class: 'scaffold' });
  const numpad = buildNumpad();

  const sky = el('div', { class: 'problem-sky' }, probText, probSub);
  const card = el('div', { class: 'card problem-card' },
    sky,
    el('div', { class: 'answer-row' }, input),
    numpad, feedback, opsLine, scaffold);

  const wrap = el('div', { class: 'practice-wrap view-enter' }, meta, card);
  container.append(wrap);

  /* ---------- band pills & mālā ---------- */
  function renderBands() {
    if (mixed) { progressLbl.textContent = `Problem ${Math.min(qIndex + 1, queue.length)} of ${queue.length} · ${curTech.title}`; return; }
    bandPillsWrap.replaceChildren(
      ...curTech.bands.map((b, i) => {
        const n = i + 1;
        const locked = n > rec.maxBand;
        const pill = el('button', {
          class: `band-pill ${n === band ? 'is-active' : ''} ${locked ? 'locked' : ''}`,
          'aria-label': locked ? `level ${n}, locked` : `level ${n}: ${b.label}`,
          title: locked ? `Reach 72% on “${curTech.bands[i - 1].label}” to unlock` : b.label,
          onclick: () => { if (!locked) { band = n; rec.band = n; persist(); nextProblem(); } },
        });
        if (locked) pill.innerHTML = icon('lock'); else pill.textContent = String(n);
        return pill;
      }),
      el('span', { class: 'band-label' }, curTech.bands[band - 1].label));
  }

  function renderMala() {
    const beads = [];
    for (let i = 0; i < WAVE; i++) {
      const cls = i < waveResults.length ? (waveResults[i] ? 'good' : 'bad') : 'pending';
      beads.push(el('span', { class: `mala-bead ${cls}` }));
    }
    malaWrap.replaceChildren(...beads);
  }

  function renderSupport() {
    const lvl = mixed ? 1 : supportLevel(profile, curTech.id, band);
    supportMeter.replaceChildren(
      el('span', { class: 'dots' },
        [0, 1, 2].map(i => el('span', { class: `dot ${i < (3 - lvl) ? 'on' : ''}` }))),
      el('span', {}, lvl === 2 ? 'Steps shown' : lvl === 1 ? 'Steps on request' : 'On your own'));
    return lvl;
  }

  /* ---------- numpad ---------- */
  function buildNumpad() {
    const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', 'GO'];
    return el('div', { class: 'numpad' }, keys.map(k =>
      el('button', {
        class: k === 'GO' ? 'action go' : k === '⌫' ? 'action' : '',
        'data-key': k, 'aria-label': k === 'GO' ? 'check answer' : k === '⌫' ? 'delete' : k,
        onclick: () => press(k),
      }, k === 'GO' ? 'Check' : k)));
  }
  function goKey() { return numpad.querySelector('[data-key="GO"]'); }
  function press(k) {
    if (answered && k === 'GO') return advance();
    if (answered) return;
    if (k === '⌫') input.value = input.value.slice(0, -1);
    else if (k === 'GO') submit();
    else if (input.value.length < 9) {
      if (!firstKeyTs) firstKeyTs = performance.now();
      input.value += k;
    }
    input.focus();
  }

  /* ---------- scaffold ---------- */
  function showScaffold(steps, { full = false, collapsed = false } = {}) {
    scaffold.replaceChildren();
    const shown = full ? steps : steps.slice(0, -1);
    if (!shown.length) return;
    const title = el('div', { class: 'scaffold-title' },
      el('span', {}, full ? 'Solution steps' : 'How to start'));
    const list = el('div', {});
    shown.forEach((s, i) => {
      list.append(el('div', { class: 'step-line', style: `animation-delay:${i * 0.1}s` },
        el('span', { class: 'n' }, String(i + 1)),
        el('span', {}, s.label, ' — ', el('span', { class: 'v' }, s.value))));
    });
    if (collapsed) {
      list.style.display = 'none';
      const reveal = el('button', { class: 'btn small ghosty', onclick: () => { list.style.display = ''; reveal.remove(); hintUsed = true; } }, el('span', { class: 'icon btn-ico', html: icon('eye') }), 'Show the steps');
      scaffold.append(title, reveal, list);
    } else {
      scaffold.append(title, list);
    }
  }

  /* ---------- problem lifecycle ---------- */
  function nextProblem() {
    if (dead) return;
    if (mixed && qIndex >= queue.length) { finishSession(); return; }
    if (!mixed && waveResults.length >= WAVE) { waveBreak(); return; }
    if (mixed) { curTech = queue[qIndex].tech; band = queue[qIndex].band; }
    problem = curTech.gen(band);
    golden = !mixed && Math.random() < 1 / 12;
    answered = false;
    card.classList.toggle('golden', golden);
    probText.innerHTML = `${problem.text} <span class="q">= ?</span>`;
    probSub.textContent = (golden ? 'Golden problem · 3× XP · ' : '') + (problem.sub || '');
    goKey().textContent = 'Check';
    sky.style.setProperty('--tc', curTech.color);
    input.value = ''; input.className = 'answer-input'; input.readOnly = false;
    feedback.textContent = ''; feedback.className = 'feedback-line';
    opsLine.replaceChildren();
    const lvl = renderSupport();
    if (lvl === 2) showScaffold(problem.steps);
    else if (lvl === 1) showScaffold(problem.steps, { collapsed: true });
    else scaffold.replaceChildren();
    renderBands();
    renderMala();
    startTs = performance.now();
    firstKeyTs = 0; hintUsed = false;
    input.focus();
  }

  function submit() {
    if (answered || !input.value.trim()) return;
    const ms = performance.now() - startTs;
    const ok = input.value.trim() === problem.answer;
    answered = true;
    input.readOnly = true;
    waveResults.push(ok);
    waveCount++;

    if (ok) {
      streak++; sessionCorrect++; waveCorrect++; waveMs += ms;
      input.classList.add('correct');
      chimeCorrect();
      let xp = recordAttempt(profile, curTech.id, band, true, ms, streak, false,
        { hint: hintUsed, firstMs: firstKeyTs ? firstKeyTs - startTs : 0 });
      if (golden) { addXp(profile, xp * 2); xp *= 3; questEvent(profile, 'golden', 1); }
      waveXp += xp;
      questEvent(profile, 'practice_correct', 1);
      questEvent(profile, 'best_streak', streak);
      const r = input.getBoundingClientRect();
      rangoliBurst(r.left + r.width / 2, r.top + r.height / 2, { count: golden ? 34 : 16, power: golden ? 1.3 : 0.8 });
      xpFlight(r.right - 16, r.top, xp);
      const fast = ms / 1000 <= curTech.bands[band - 1].target;
      feedback.textContent = golden
        ? `Golden! +${xp} XP`
        : fast ? `Correct in ${(ms / 1000).toFixed(1)}s — fast!${streak >= 2 ? ` ${streak} in a row` : ''}`
               : `Correct · ${(ms / 1000).toFixed(1)}s${streak >= 2 ? ` · ${streak} in a row` : ''}`;
      feedback.className = 'feedback-line good';
      comboChip.style.display = streak >= 2 ? '' : 'none';
      comboChip.textContent = `${streak} streak · ×${(1 + 0.1 * Math.min(streak, 10)).toFixed(1)} XP`;
      if (problem.ops) {
        opsLine.replaceChildren(
          el('span', {}, 'school method ≈ ', el('b', {}, `${problem.ops.std} steps`)),
          el('span', {}, '·'),
          el('span', {}, 'this way ', el('b', {}, String(problem.ops.vedic))));
      }
      showScaffold(problem.steps, { full: true });
      setTimeout(() => { qIndex++; nextProblem(); }, 1200);
    } else {
      streak = 0;
      comboChip.style.display = 'none';
      input.classList.add('wrong');
      chimeWrong();
      const err = classifyError(problem, input.value.trim());
      recordAttempt(profile, curTech.id, band, false, ms, 0, false,
        { hint: hintUsed, firstMs: firstKeyTs ? firstKeyTs - startTs : 0, error: err });
      feedback.innerHTML = err.kind === 'conceptual'
        ? `${err.why} The answer is <strong>${problem.answer}</strong>.`
        : err.kind === 'careless'
          ? `${err.why} The answer is <strong>${problem.answer}</strong>.`
          : `The answer is <strong>${problem.answer}</strong>. Read the steps below, then press Next.`;
      goKey().textContent = 'Next';
      feedback.className = 'feedback-line bad';
      showScaffold(problem.steps, { full: true });
      renderSupport();
    }
    renderMala();
  }

  function advance() { qIndex++; nextProblem(); }

  /* ---------- wave break ---------- */
  function waveBreak() {
    const acc = Math.round((waveCorrect / WAVE) * 100);
    const avg = waveCorrect ? (waveMs / waveCorrect / 1000).toFixed(1) : '—';
    const pose = acc >= 80 ? 'celebrate' : 'idle';
    const swan = hamsaEl({ size: 90, pose });
    swan.style.margin = '0 auto';
    const scoreEl = el('span', { class: 'big-num' }, '0');
    const perfect = acc === 100;
    if (perfect) questEvent(profile, 'perfect_wave', 1);
    window.dispatchEvent(new CustomEvent('vsm:wavedone', { detail: { tid: curTech.id, perfect } }));
    const earned = waveXp;
    const breakCard = el('div', { class: 'card wave-break pop-in' },
      swan,
      el('h3', {}, acc === 100 ? 'A perfect wave!' : acc >= 80 ? 'Strong wave!' : 'Wave complete'),
      el('div', { style: 'margin:8px 0 2px;' }, scoreEl, el('span', { class: 'muted', style: 'font-size:18px;font-weight:600;' }, ` / ${WAVE} correct`)),
      el('div', { class: 'tiny muted' }, `${acc}% accuracy · ${avg}s average`),
      earned ? el('div', { class: 'xp-earned' }, el('span', { class: 'icon', html: icon('gem') }), `+${earned} XP this wave`) : null,
      (() => { const n = quickNote(profile, curTech.id); return n ? el('div', { class: 'coach-note' }, el('span', { class: 'icon', html: icon('bulb') }), el('span', {}, n)) : null; })(),
      el('div', { class: 'btn-row' },
        el('button', { class: 'btn primary', onclick: () => { waveResults = []; waveCorrect = 0; waveMs = 0; waveXp = 0; wrap.replaceChildren(meta, card); nextProblem(); } }, 'Next wave'),
        el('button', { class: 'btn ghosty', onclick: () => { location.hash = `#/t/${curTech.id}/arena`; } }, el('span', { class: 'icon btn-ico', html: icon('bolt') }), 'Race it')));
    wrap.replaceChildren(meta, breakCard);
    countUp(scoreEl, waveCorrect, { ms: 600 });
    if (acc === 100) { chimeLevel(); rangoliBurst(window.innerWidth / 2, window.innerHeight * 0.35, { count: 30, power: 1.3 }); }
  }

  function finishSession() {
    if (onComplete) onComplete({ correct: sessionCorrect, total: queue.length });
  }

  /* ---------- keyboard ---------- */
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); answered ? advance() : submit(); }
  });
  input.addEventListener('input', () => {
    if (!firstKeyTs && input.value) firstKeyTs = performance.now();
    input.value = input.value.replace(/[^\d]/g, '');
  });

  nextProblem();

  return { destroy() { dead = true; } };
}
