/**
 * Home v3 — the Bodha Board.
 * A continue-card for instant re-entry, then every technique as a
 * sticker tile on labelled realm shelves. No hunting; one glance.
 */

import { el } from '../engine/util.js';
import { stagger } from '../engine/motion.js';
import { TECHNIQUES } from '../data/techniques.js';
import { getSutra } from '../data/sutras.js';
import { masteryOf, starsOf, dailyPicks, getPB, reviewDue } from '../engine/state.js';
import { hamsaEl, randomTip } from '../ui/hamsa.js';
import { icon } from '../ui/icons.js';
import { todaysQuests, questProgress, questDone } from '../engine/quests.js';

const REALMS = [
  { title: 'Ādhāra · Number Sense', after: 0 },
  { title: 'Gati · Patterns', after: 4 },
  { title: 'Nikhilaṁ · Base Magic', after: 10 },
  { title: 'Ūrdhva · The Loom', after: 15 },
  { title: 'Bhāga · Division', after: 17 },
  { title: 'Ghana · Cubes & Roots', after: 19 },
];

export function mountHome(container, { profile }) {
  const ordered = [...TECHNIQUES].sort((a, b) => a.order - b.order);
  const current = ordered.find(t => masteryOf(profile, t.id) < 30) || ordered[ordered.length - 1];

  /* ---------- hero ---------- */
  const hero = el('div', { class: 'hero' },
    el('h1', { html: `Namaste, <span class="accent">${escapeHtml(profile.name)}</span>` }),
    el('p', {}, 'Pick a sticker, play a sūtra. Watch it, practise it, race it — the board remembers everything.'));

  /* ---------- continue card ---------- */
  const curMastery = masteryOf(profile, current.id);
  const swan = hamsaEl({ size: 64, pose: 'idle' });
  swan.className = 'hamsa-corner';
  const continueCard = el('div', { class: 'continue-card', style: `background:${current.color};` },
    el('div', { class: 'cc-info' },
      el('div', { class: 'cc-kicker' }, curMastery > 0 ? 'continue where you left off' : 'begin here'),
      el('h2', {}, current.title),
      el('div', { class: 'cc-sutra' }, current.sutraId ? (getSutra(current.sutraId)?.iast || '') : 'abhyāsa skill')),
    el('div', { class: 'cc-mastery' }, `${curMastery}%`),
    el('button', {
      class: 'btn primary', style: 'font-size:17px;',
      onclick: () => { location.hash = `#/t/${current.id}`; },
    }, el('span', { class: 'icon btn-ico', html: icon('play') }), curMastery > 0 ? 'Continue' : 'Start'),
    swan);

  /* ---------- sādhanā + quests ---------- */
  const picks = dailyPicks(profile);
  const lit = profile.daily.doneToday;
  const banner = el('div', { class: `sadhana-banner ${lit ? 'lit' : ''}` },
    el('div', { class: 'flame' }, '🪔'),
    el('div', { class: 'grow' },
      el('h3', {}, lit ? 'The lamp is lit!' : 'Daily Sādhanā'),
      el('div', { class: 'tiny muted' },
        lit ? `Day ${profile.daily.streak} — return tomorrow to keep the flame.`
            : `12 quick problems · ${picks.map(t => t.title).join(' · ')} · +50 xp`)),
    el('div', {},
      el('div', { class: 'day-big' }, String(profile.daily.streak)),
      el('div', { class: 'tiny muted', style: 'text-align:center;' }, 'day streak')),
    lit ? el('span', { style: 'font-size:20px;' }, '✓')
        : el('button', { class: 'btn primary small', onclick: () => { location.hash = '#/sandhya'; } }, 'Begin'));

  const quests = todaysQuests(profile);
  const questCard = el('div', { class: 'card tight quest-card' },
    el('div', { class: 'eyebrow', style: 'margin-bottom:8px;' }, 'today’s three'),
    ...quests.map(q => {
      const prog = questProgress(profile, q);
      const done = questDone(profile, q);
      return el('div', { class: `quest-row ${done ? 'done' : ''}` },
        el('span', { class: 'q-ico icon', html: icon(q.ico) }),
        el('span', { class: 'q-label' }, q.label),
        el('span', { class: 'q-bar' }, el('i', { style: `width:${Math.round((done ? q.target : prog) / q.target * 100)}%;` })),
        el('span', { class: 'q-xp' }, done ? '✓' : `+${q.xp}`));
    }));

  /* ---------- shelves of sticker tiles ---------- */
  const shelves = [];
  let shelf = null, tilesWrap = null;
  ordered.forEach((t, i) => {
    const realm = REALMS.find(r => r.after === i);
    if (realm) {
      tilesWrap = el('div', { class: 'shelf-tiles' });
      shelf = el('div', { class: 'shelf' },
        el('span', { class: 'shelf-label' }, realm.title), tilesWrap);
      shelves.push(shelf);
    }
    const m = masteryOf(profile, t.id);
    const stars = starsOf(profile, t.id);
    const due = reviewDue(profile, t.id);
    const isCurrent = t.id === current.id;
    tilesWrap.append(el('button', {
      class: `tile ${isCurrent ? 'is-current' : ''}`,
      'aria-label': `${t.title}, mastery ${m} percent`,
      onclick: () => { location.hash = `#/t/${t.id}`; },
    },
      el('span', { class: 't-num' }, String(t.order)),
      el('span', { class: 't-stripe', style: `background:${t.color};` }),
      el('span', { class: 't-title' }, t.title),
      el('span', { class: 't-sutra' }, t.sutraId ? (getSutra(t.sutraId)?.iast || '') : 'abhyāsa'),
      el('span', { class: 't-bar' }, el('i', { style: `width:${m}%;` })),
      stars > 0 ? el('span', { class: 'stars-badge' }, `★${stars}`) : null,
      due ? el('span', { class: 'due-dot icon', title: 'memory fading — revisit today', html: icon('refresh') }) : null));
  });

  // Saṅgama tile on the last shelf
  {
    const pb = getPB(profile, '__sangama');
    tilesWrap.append(el('button', {
      class: 'tile tile-dark', 'aria-label': 'Sangama mixed arena',
      onclick: () => { location.hash = '#/arena/sangama'; },
    },
      el('span', { class: 't-num' }, '⚡'),
      el('span', { class: 't-stripe', style: 'background:repeating-linear-gradient(45deg,#ffb703 0 8px,#ef476f 8px 16px);' }),
      el('span', { class: 't-title' }, 'Saṅgama Arena'),
      el('span', { class: 't-sutra' }, pb ? `every technique · best ${pb.score}` : 'every technique · 60s')));
  }

  // the haṁsa with a tip, perched above the first shelf
  const tipSwan = hamsaEl({ size: 64, pose: 'think', say: randomTip(), bubblePos: 'side' });
  tipSwan.className = 'hamsa-perch';
  tipSwan.style.right = '2%';
  tipSwan.style.top = '-34px';
  shelves[0].style.position = 'relative';
  shelves[0].append(tipSwan);

  container.append(hero, continueCard, banner, questCard, ...shelves);
  stagger([hero, continueCard, banner, questCard, ...shelves], { step: 60 });

  return { destroy() {} };
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
