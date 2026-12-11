/**
 * Arena v2 — race your ghost.
 * Two swan lanes · combo flame · screen-edge ignition ·
 * mudrā seal results with count-ups and rangoli rain.
 */

import { el, choice, clamp } from '../engine/util.js';
import { countUp, rangoliRain, rangoliBurst, shake } from '../engine/motion.js';
import { recordAttempt, techRecord, savePB, getPB, masteryOf } from '../engine/state.js';
import { chimeCorrect, chimeWrong, chimeLevel, tickArena } from '../engine/audio.js';
import { TECHNIQUES } from '../data/techniques.js';
import { hamsaEl } from '../ui/hamsa.js';
import { questEvent } from '../engine/quests.js';
import { icon } from '../ui/icons.js';

const DURATION = 60_000;

export function mountArena(container, { tech = null, profile }) {
  const mixed = tech === null;
  const arenaId = mixed ? '__sangama' : tech.id;
  let timer = 0, dead = false;
  let glowEl = null;

  const wrap = el('div', { class: 'arena-wrap view-enter' });
  container.append(wrap);

  /* ================= pre screen ================= */
  function showPre() {
    const pb = getPB(profile, arenaId);
    const swan = hamsaEl({ size: 88, pose: pb ? 'think' : 'idle' });
    swan.style.margin = '6px auto 0';
    wrap.replaceChildren(
      el('div', { class: 'arena-pre' },
        swan,
        el('div', { class: 'eyebrow' }, mixed ? 'Saṅgama arena · every technique' : 'One-minute race'),
        el('h2', {}, mixed ? 'All techniques, one minute' : `${tech.title} in 60 seconds`),
        el('p', { class: 'muted', style: 'max-width:430px;margin:0 auto;' },
          pb ? 'Your ghost is on the second lane — your best run, replayed in real time. Beat it.'
             : mixed ? 'Problems flow from every technique, leaning toward the ones that need you most.'
                     : 'Answer as many as you can. Wrong answers break your streak, never your run.'),
        el('div', { class: 'arena-stats-row' },
          statTile(pb ? String(pb.score) : '—', 'your best'),
          statTile(pb ? `${pb.bestStreak}×` : '—', 'best streak'),
          statTile(pb ? `${pb.acc}%` : '—', 'accuracy')),
        el('button', { class: 'btn primary large', onclick: countdown },
          el('span', { class: 'icon btn-ico', html: icon('flag') }), pb ? 'Race your ghost' : 'Start the race')));
  }

  function statTile(v, l) {
    return el('div', { class: 'stat-tile' }, el('div', { class: 'val' }, v), el('div', { class: 'lbl' }, l));
  }

  /* ================= countdown ================= */
  function countdown() {
    let n = 3;
    const big = el('div', { class: 'countdown-big' }, '3');
    wrap.replaceChildren(big);
    const iv = setInterval(() => {
      n--;
      if (dead) { clearInterval(iv); return; }
      if (n === 0) { clearInterval(iv); run(); }
      else {
        const nb = el('div', { class: 'countdown-big' }, String(n));
        wrap.replaceChildren(nb);
        tickArena();
      }
    }, 800);
  }

  /* ================= the run ================= */
  function pickTech() {
    if (!mixed) return tech;
    const pool = TECHNIQUES.flatMap(t => {
      const m = masteryOf(profile, t.id);
      return Array(m < 30 ? 3 : m < 60 ? 2 : 1).fill(t);
    });
    return choice(pool);
  }

  function run() {
    const pb = getPB(profile, arenaId);
    let score = 0, streak = 0, bestStreak = 0, attempts = 0, xpTotal = 0;
    const marks = [];
    let curTech = pickTech();
    let band = clamp(techRecord(profile, curTech.id).maxBand, 1, 4);
    let problem = curTech.gen(band);
    const t0 = performance.now();

    glowEl = el('div', { class: 'arena-screen-glow' });
    document.body.append(glowEl);

    const timerEl = el('div', { class: 'arena-timer' }, '60.0');
    const scoreEl = el('span', { style: 'font-family:var(--font-play);font-weight:800;font-size:26px;' }, '0');
    const comboEl = el('div', { class: 'combo-flame' }, '');
    const youRunner = el('div', { class: 'race-runner you-r' }, '🦢');
    const ghostRunner = el('div', { class: 'race-runner ghost-r' }, '🦢');
    const track = el('div', { class: 'race-track' },
      el('div', { class: 'race-lane you' }), el('div', { class: 'race-lane ghost' }),
      youRunner, ghostRunner,
      el('span', { class: 'race-label' }, pb ? `ghost · ${pb.score}` : 'first run'));

    const probText = el('div', { class: 'problem-text' });
    const probSub = el('div', { class: 'problem-sub' });
    const input = el('input', {
      class: 'answer-input', type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'answer',
    });
    const numpad = el('div', { class: 'numpad' },
      ['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', 'GO'].map(k =>
        el('button', { class: k === 'GO' ? 'action go' : k === '⌫' ? 'action' : '', onclick: () => press(k) }, k === 'GO' ? 'Enter' : k)));

    const sky = el('div', { class: 'problem-sky' }, probText, probSub);
    const probCard = el('div', { class: 'card problem-card' }, sky,
      el('div', { class: 'answer-row' }, input), numpad);

    wrap.replaceChildren(
      el('div', { class: 'arena-hud' }, timerEl,
        el('div', {}, scoreEl, el('span', { class: 'muted tiny', style: 'font-weight:700;' }, ' answered')),
        comboEl),
      track, probCard);

    function showProblem() {
      probText.innerHTML = `${problem.text} <span class="q">= ?</span>`;
      probSub.textContent = problem.sub || '';
      sky.style.setProperty('--tc', curTech.color);
      input.value = ''; input.className = 'answer-input'; input.readOnly = false;
      input.focus();
    }
    showProblem();

    function press(k) {
      if (k === '⌫') input.value = input.value.slice(0, -1);
      else if (k === 'GO') submit();
      else if (input.value.length < 9) input.value += k;
      input.focus();
    }

    function renderCombo() {
      comboEl.innerHTML = streak >= 2 ? `${icon('flameFill')}${streak}×` : '';
      comboEl.className = `combo-flame ${streak >= 8 ? 'blazing' : streak >= 5 ? 'hot' : ''}`;
      glowEl.classList.toggle('on', streak >= 5);
    }

    function submit() {
      if (!input.value.trim()) return;
      attempts++;
      const elapsed = performance.now() - t0;
      if (input.value.trim() === problem.answer) {
        score++; streak++; bestStreak = Math.max(bestStreak, streak);
        marks.push(Math.round(elapsed));
        chimeCorrect();
        xpTotal += recordAttempt(profile, curTech.id, band, true, 0, streak, true);
        if (streak > 0 && streak % 5 === 0) {
          const r = input.getBoundingClientRect();
          rangoliBurst(r.left + r.width / 2, r.top, { count: 18, power: 1 });
        }
        curTech = pickTech();
        band = clamp(techRecord(profile, curTech.id).maxBand, 1, 4);
        problem = curTech.gen(band);
        scoreEl.textContent = String(score);
        renderCombo();
        showProblem();
      } else {
        streak = 0;
        renderCombo();
        chimeWrong();
        recordAttempt(profile, curTech.id, band, false, 0, 0, true);
        input.classList.add('wrong');
        shake(probCard);
        setTimeout(() => { input.classList.remove('wrong'); input.value = ''; input.focus(); }, 360);
      }
      updateTrack(performance.now() - t0);
    }

    function updateTrack(elapsed) {
      const span = Math.max(pb ? pb.score : 0, score, 8) + 2;
      youRunner.style.left = `${Math.max((score / span) * 94 + 3, 3)}%`;
      if (pb) {
        const ghostScore = pb.marks.filter(m => m <= elapsed).length;
        ghostRunner.style.left = `${Math.max((ghostScore / span) * 94 + 3, 3)}%`;
      } else {
        ghostRunner.style.display = 'none';
      }
    }
    updateTrack(0);

    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    input.addEventListener('input', () => { input.value = input.value.replace(/[^\d]/g, ''); });

    timer = setInterval(() => {
      if (dead) { clearInterval(timer); return; }
      const left = DURATION - (performance.now() - t0);
      timerEl.textContent = (Math.max(left, 0) / 1000).toFixed(1);
      if (left <= 10_000) timerEl.classList.add('low');
      updateTrack(performance.now() - t0);
      if (left <= 0) {
        clearInterval(timer);
        finish({ score, bestStreak, attempts, marks, xpTotal });
      }
    }, 100);
  }

  /* ================= result ================= */
  function finish({ score, bestStreak, attempts, marks, xpTotal }) {
    if (glowEl) { glowEl.remove(); glowEl = null; }
    const acc = attempts ? Math.round((score / attempts) * 100) : 0;
    const run = { score, acc, bestStreak, opm: score, marks, at: Date.now() };
    const isPB = score > 0 && savePB(profile, arenaId, run);
    questEvent(profile, 'arena_score', score);
    questEvent(profile, 'best_streak', bestStreak);
    if (attempts > 0) window.dispatchEvent(new CustomEvent('vsm:arenadone', { detail: { tid: arenaId, score } }));
    if (isPB) { chimeLevel(); rangoliRain({ bursts: 6 }); }

    const seal = el('div', { class: 'mudra-seal' }, '0');
    const swan = hamsaEl({ size: 80, pose: isPB ? 'celebrate' : 'idle' });
    swan.style.margin = '0 auto';

    wrap.replaceChildren(
      el('div', { class: 'arena-result' },
        el('div', { class: 'eyebrow' }, 'Race complete'),
        el('h2', {}, isPB ? 'New personal best!' : score === 0 ? 'Give it another go' : 'Good run'),
        seal,
        isPB ? el('div', { class: 'pb-banner' }, el('span', { class: 'icon', html: icon('trophy') }), 'Your ghost just got faster') : swan,
        el('div', { class: 'arena-stats-row' },
          statTile(`${acc}%`, 'accuracy'),
          statTile(`${bestStreak}×`, 'best streak'),
          statTile(`+${xpTotal}`, 'xp earned')),
        el('div', { class: 'btn-row', style: 'margin-top:6px;' },
          el('button', { class: 'btn primary', onclick: () => { wrap.replaceChildren(); showPre(); } }, 'Race again'),
          el('button', { class: 'btn ghosty', onclick: () => { location.hash = mixed ? '#/learn' : `#/t/${tech.id}/practice`; } }, mixed ? 'Back to Learn' : 'Back to practice'))));
    countUp(seal, score, { ms: 900 });
  }

  showPre();

  return {
    destroy() { dead = true; if (timer) clearInterval(timer); if (glowEl) glowEl.remove(); },
  };
}
