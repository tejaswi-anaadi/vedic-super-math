/**
 * Smṛti Match — the memory game.
 * Six problem↔answer pairs from the technique, face down.
 * Trains recall + recognition (the "I know this shape" reflex)
 * rather than computation under pressure.
 */

import { el } from '../engine/util.js';
import { rangoliBurst, rangoliRain, countUp } from '../engine/motion.js';
import { addXp, persist } from '../engine/state.js';
import { chimeCorrect, chimeWrong, chimeLevel } from '../engine/audio.js';
import { icon } from '../ui/icons.js';

const PAIRS = 6;

export function mountMatch(container, { tech, profile }) {
  let dead = false;

  const wrap = el('div', { class: 'match-wrap view-enter' });
  container.append(wrap);

  function newDeck() {
    // unique problems by answer so every card has exactly one partner
    const seen = new Set();
    const pairs = [];
    let guard = 0;
    while (pairs.length < PAIRS && guard++ < 200) {
      const p = tech.gen(Math.random() < 0.7 ? 1 : 2);
      if (seen.has(p.answer)) continue;
      seen.add(p.answer);
      pairs.push(p);
    }
    const cards = [];
    pairs.forEach((p, i) => {
      cards.push({ key: i, face: p.text, kind: 'q' });
      cards.push({ key: i, face: p.answer, kind: 'a' });
    });
    // shuffle
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }

  function start() {
    const deck = newDeck();
    let open = [];          // currently flipped (max 2)
    let matched = 0, moves = 0;
    const t0 = performance.now();

    const movesEl = el('span', { style: 'font-family:var(--font-play);font-weight:800;' }, '0');
    const hud = el('div', { class: 'practice-meta' },
      el('div', { class: 'tiny muted', style: 'font-weight:700;' }, 'flip two — match the problem to its answer'),
      el('div', { class: 'tiny muted' }, movesEl, ' moves'));

    const grid = el('div', { class: 'match-grid' });
    const cardEls = deck.map((c, idx) => {
      const inner = el('div', { class: 'match-inner' },
        el('div', { class: 'match-face match-back', html: icon('spark') }),
        el('div', { class: `match-face match-front ${c.kind}` }, c.face));
      const cardEl = el('button', {
        class: 'match-card', 'aria-label': 'card',
        onclick: () => flip(idx),
      }, inner);
      return cardEl;
    });
    grid.append(...cardEls);
    wrap.replaceChildren(hud, grid);

    function flip(idx) {
      if (dead) return;
      const cardEl = cardEls[idx];
      if (cardEl.classList.contains('is-open') || cardEl.classList.contains('is-matched') || open.length === 2) return;
      cardEl.classList.add('is-open');
      open.push(idx);
      if (open.length === 2) {
        moves++;
        movesEl.textContent = String(moves);
        const [i, j] = open;
        const a = deck[i], b = deck[j];
        if (a.key === b.key && a.kind !== b.kind) {
          matched++;
          chimeCorrect();
          setTimeout(() => {
            cardEls[i].classList.add('is-matched');
            cardEls[j].classList.add('is-matched');
            const r = cardEls[j].getBoundingClientRect();
            rangoliBurst(r.left + r.width / 2, r.top + r.height / 2, { count: 12, power: 0.7 });
            open = [];
            if (matched === PAIRS) finish(moves, performance.now() - t0);
          }, 420);
        } else {
          chimeWrong();
          setTimeout(() => {
            cardEls[i].classList.remove('is-open');
            cardEls[j].classList.remove('is-open');
            open = [];
          }, 850);
        }
      }
    }

    function finish(moves, ms) {
      const secs = ms / 1000;
      const perfect = moves === PAIRS;
      const xp = Math.max(10, 60 - (moves - PAIRS) * 5);
      addXp(profile, xp); persist();
      if (perfect) rangoliRain({ bursts: 4 });
      chimeLevel();
      const xpEl = el('span', { style: 'font-family:var(--font-play);font-weight:800;font-size:38px;color:var(--saffron-deep);' }, '0');
      wrap.replaceChildren(el('div', { class: 'card wave-break pop-in' },
        el('h3', {}, perfect ? 'A perfect memory!' : 'All pairs found'),
        el('div', { style: 'margin:6px 0;' }, '+', xpEl, el('span', { class: 'muted', style: 'font-size:16px;' }, ' xp')),
        el('div', { class: 'tiny muted' }, `${moves} moves · ${secs.toFixed(0)}s ${perfect ? '· flawless — every flip a match' : ''}`),
        el('div', { style: 'display:flex;gap:10px;justify-content:center;margin-top:16px;' },
          el('button', { class: 'btn primary', onclick: start }, '↻ New deck'),
          el('button', { class: 'btn ghosty', onclick: () => { location.hash = `#/t/${tech.id}/practice`; } }, 'Practise instead'))));
      countUp(xpEl, xp, { ms: 600 });
    }
  }

  start();

  return { destroy() { dead = true; } };
}
