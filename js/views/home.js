/**
 * Learn — the home page.
 * One obvious next action (Continue), one card for today's goal and
 * quests, then the course as six collapsible realms. Only the realm
 * you are working in is open, so the page never shows 23 things at once.
 */

import { el } from '../engine/util.js';
import { stagger } from '../engine/motion.js';
import { SUTRAS, getSutra } from '../data/sutras.js';
import { ORDERED, realmOf } from '../data/realms.js';
import {
  masteryOf, starsOf, getPB, reviewDue, stepsOf, nextStep, LOOP,
  xpToday, dailyGoal, recentDays, streakCountedToday, dayKey,
} from '../engine/state.js';
import { courseStats } from '../engine/rewards.js';
import { hamsaEl, randomTip } from '../ui/hamsa.js';
import { icon } from '../ui/icons.js';
import { ring, starRow, stepPips, MODE_LABEL } from '../ui/widgets.js';
import { todaysQuests, questProgress, questDone } from '../engine/quests.js';

const OPEN_KEY = 'vsm.openRealms';

export function mountHome(container, { profile }) {
  const stats = courseStats(profile);
  const current = ORDERED.find(t => masteryOf(profile, t.id) < 30) || ORDERED[ORDERED.length - 1];
  const curRealm = realmOf(current.id);
  const curSteps = stepsOf(profile, current.id);
  const curNext = nextStep(profile, current.id) || 'practice';
  const started = Object.keys(curSteps).length > 0;
  const doneCount = LOOP.filter(k => curSteps[k]).length;

  /* ---------- greeting ---------- */
  const goal = dailyGoal(profile), today = xpToday(profile);
  const left = Math.max(goal - today, 0);
  const head = el('div', { class: 'page-head' },
    el('h1', { html: `Namaste, <span class="accent">${escapeHtml(profile.name)}</span>` }),
    el('p', {}, left === 0
      ? 'Today’s goal is done — anything more is a bonus.'
      : today === 0 ? `A few minutes is all it takes. ${goal} XP keeps your streak alive.`
                    : `${left} XP to go for today’s goal. You’re close.`));

  /* ---------- continue ---------- */
  const sutra = current.sutraId ? getSutra(current.sutraId) : null;
  const corner = hamsaEl({ size: 70, pose: started ? 'idle' : 'celebrate' });
  corner.classList.add('hamsa-corner');
  corner.style.position = 'absolute';
  const continueCard = el('section', { class: 'continue', style: `--tc:${current.color};`, 'aria-label': 'continue learning' },
    corner,
    el('div', {},
      el('div', { class: 'eyebrow' }, el('span', { class: 'dot' }),
        `${started ? 'Continue' : 'Start here'} · Realm ${curRealm.n} · ${curRealm.name}`),
      el('h2', {}, current.title),
      el('div', { class: 'c-sub' }, current.subtitle),
      el('div', { class: 'c-steps' },
        stepPips(curSteps, { next: curNext, dark: true }),
        el('span', { class: 'c-next', html: `Step ${Math.min(doneCount + 1, 5)} of 5 · <b>${MODE_LABEL[curNext]}</b>` }))),
    el('div', { class: 'c-cta' },
      el('button', {
        class: 'btn primary large',
        onclick: () => { location.hash = `#/t/${current.id}/${curNext}`; },
      }, started ? 'Continue' : 'Start lesson', el('span', { class: 'icon btn-ico', html: icon('arrowRight') })),
      el('span', { class: 'tiny' }, sutra ? sutra.iast : 'Supporting skill')));

  /* ---------- today: goal · streak · quests ---------- */
  const pct = Math.min(Math.round((today / goal) * 100), 100);
  const goalRing = ring(pct, {
    size: 76, stroke: 8, color: pct >= 100 ? 'var(--good)' : 'var(--amber)',
    inner: el('div', {}, el('div', { class: 'ring-num' }, String(today)), el('div', { class: 'ring-lbl' }, `/ ${goal} xp`)),
  });
  const counted = streakCountedToday(profile);
  const week = el('div', { class: 'week', 'aria-label': 'this week' },
    recentDays(profile, 7).map(d => el('div', { class: `day ${d.active ? 'active' : ''} ${d.today ? 'today' : ''}`, title: `${d.xp} XP` },
      el('span', { class: 'd-dot icon', html: icon(d.active ? 'flameFill' : 'flame') }),
      el('span', {}, d.label))));

  const lit = profile.daily.doneToday;
  const quests = todaysQuests(profile);
  const doneQuests = quests.filter(q => questDone(profile, q)).length;
  const dailyTask = el('div', { class: `task feature ${lit ? 'done' : ''}` },
    el('span', { class: 't-ico icon', html: icon(lit ? 'check' : 'lamp') }),
    el('div', { style: 'min-width:0;' },
      el('div', { class: 't-label' }, 'Daily practice'),
      el('div', { class: 't-meta' }, lit ? 'Done for today' : '12 mixed problems · about 3 minutes')),
    lit ? el('span', { class: 't-reward' }, 'Done')
        : el('button', { class: 'btn primary small', onclick: () => { location.hash = '#/sandhya'; } }, 'Start · +50'));
  const questRows = el('div', { class: 'task-list quest-rows' },
    quests.map(q => {
      const done = questDone(profile, q);
      const prog = done ? q.target : questProgress(profile, q);
      return el('div', { class: `task ${done ? 'done' : ''}` },
        el('span', { class: 't-ico icon', html: icon(done ? 'check' : q.ico) }),
        el('div', { style: 'min-width:0;' },
          el('div', { class: 't-label' }, q.label),
          el('div', { class: 'bar' }, el('i', { style: `width:${Math.round((prog / q.target) * 100)}%;` }))),
        el('span', { class: 't-reward' }, done ? 'Done' : `+${q.xp} XP`));
    }));

  // quests fold away on small screens so the path stays close to the top
  let questsOpen = false;
  try { questsOpen = sessionStorage.getItem('vsm.questsOpen') === '1'; } catch { /* private mode */ }
  const questToggle = el('button', {
    class: 'quest-toggle', 'aria-expanded': questsOpen ? 'true' : 'false',
    onclick: () => {
      questsOpen = !questsOpen;
      todayCard.classList.toggle('quests-open', questsOpen);
      questToggle.setAttribute('aria-expanded', questsOpen ? 'true' : 'false');
      try { sessionStorage.setItem('vsm.questsOpen', questsOpen ? '1' : '0'); } catch { /* private mode */ }
    },
  },
    el('span', { class: 'qt-title' }, 'Daily quests'),
    el('span', { class: 'qt-count' }, `${doneQuests} of ${quests.length} done`),
    el('span', { class: 'qt-xp' }, `+${quests.filter(q => !questDone(profile, q)).reduce((n, q) => n + q.xp, 0)} XP`),
    el('span', { class: 'qt-chev icon', html: icon('chevDown') }));

  const todayCard = el('section', { class: `card today ${questsOpen ? 'quests-open' : ''}`, 'aria-label': 'today' },
    el('div', { class: 'today-top' },
      goalRing,
      el('div', { class: 't-info' },
        el('div', { class: 't-big' }, pct >= 100 ? 'Goal reached' : 'Today’s goal'),
        el('div', { class: 't-sub' }, pct >= 100 ? 'Nicely done. See you tomorrow.' : `${left} XP to go`)),
      el('div', { style: 'text-align:right;' },
        el('div', { class: 't-big', style: 'display:flex;align-items:center;gap:4px;justify-content:flex-end;' },
          el('span', { class: 'icon', html: icon('flameFill'), style: `color:${profile.daily.streak ? 'var(--flame)' : 'var(--surface-3)'};` }),
          String(profile.daily.streak)),
        el('div', { class: 't-sub' }, counted ? 'day streak · safe' : 'day streak'))),
    week,
    el('div', { class: 'today-tasks' }, dailyTask),
    questToggle,
    questRows);

  /* ---------- sūtra of the day + the haṁsa ---------- */
  const s = SUTRAS[hashStr(dayKey()) % SUTRAS.length];
  const swan = hamsaEl({ size: 54, pose: 'think' });
  swan.style.flex = 'none';
  const tipCard = el('section', { class: 'card tight wide-only' },
    el('div', { class: 'eyebrow', style: 'margin-bottom:10px;' }, 'Sūtra of the day'),
    el('div', { class: 'deva', style: 'font-size:19px;' }, s.deva),
    el('div', { class: 'iast tiny muted' }, s.iast),
    el('div', { class: 'tiny faint' }, `“${s.meaning}”`),
    el('div', { class: 'hamsa-tip', style: 'margin-top:14px;padding-top:14px;border-top:1px solid var(--border);' },
      swan, el('div', { class: 'tip-text' }, randomTip())));

  /* ---------- the path ---------- */
  let open;
  try { open = JSON.parse(sessionStorage.getItem(OPEN_KEY)); } catch { open = null; }
  if (!open || typeof open !== 'object') open = {};
  if (!(curRealm.id in open)) open[curRealm.id] = true;
  const saveOpen = () => { try { sessionStorage.setItem(OPEN_KEY, JSON.stringify(open)); } catch { /* private mode */ } };

  const realmEls = stats.realms.map(r => {
    const isCur = r.id === curRealm.id;
    const isDone = r.earned === r.techniques.length;
    const body = el('div', { class: 'realm-body' },
      r.techniques.map(t => {
        const m = masteryOf(profile, t.id);
        const stars = starsOf(profile, t.id);
        const steps = stepsOf(profile, t.id);
        const nx = nextStep(profile, t.id);
        const isStarted = Object.keys(steps).length > 0 || m > 0;
        const due = reviewDue(profile, t.id);
        const isNow = t.id === current.id;
        const su = t.sutraId ? getSutra(t.sutraId) : null;
        return el('button', {
          class: `tile ${isStarted ? 'started' : ''} ${stars >= 1 ? 'earned' : ''} ${isNow ? 'is-current' : ''}`,
          style: `--tc:${t.color};`,
          'aria-label': `${t.title}, ${stars} of 3 stars, mastery ${m} percent`,
          onclick: () => { location.hash = `#/t/${t.id}${isNow && nx ? '/' + nx : ''}`; },
        },
          el('span', { class: 't-num', html: stars >= 1 ? icon('check') : String(t.order) }),
          isNow ? el('span', { class: 'sticker next' }, 'Up next')
            : due ? el('span', { class: 'sticker review', title: 'Memory fading — a short revisit restores it', html: icon('refresh') + 'Review' })
            : stars > 0 ? el('span', { class: 'sticker' }, '★'.repeat(stars)) : null,
          el('span', { class: 't-stripe' }),
          el('span', { class: 't-title' }, t.title),
          el('span', { class: 't-sutra' }, su ? su.iast : 'Supporting skill'),
          el('span', { class: 't-foot' },
            stepPips(steps, { next: isNow ? nx : null }),
            m > 0 ? el('span', { class: 'tiny', style: 'font-weight:800;font-family:var(--font-play);' }, `${m}%`) : null));
      }));

    const wrap = el('section', { class: `realm ${open[r.id] ? 'open' : ''} ${isCur ? 'is-current' : ''} ${isDone ? 'is-done' : ''}` });
    const headBtn = el('button', {
      class: 'realm-head', 'aria-expanded': open[r.id] ? 'true' : 'false',
      onclick: () => {
        open[r.id] = !open[r.id];
        wrap.classList.toggle('open', open[r.id]);
        headBtn.setAttribute('aria-expanded', open[r.id] ? 'true' : 'false');
        saveOpen();
      },
    },
      el('span', { class: 'realm-num', html: isDone ? icon('check') : String(r.n) }),
      el('span', { style: 'min-width:0;' },
        el('span', { class: 'realm-title', style: 'display:block;' }, r.name, el('span', { class: 'sk' }, r.sk)),
        el('span', { class: 'realm-sub', style: 'display:block;' }, r.blurb)),
      el('span', { class: 'realm-prog' },
        el('span', { class: 'rp-txt' }, `${r.earned} / ${r.techniques.length} learned`),
        el('span', { class: 'bar good', style: 'display:block;' }, el('i', { style: `width:${Math.round((r.earned / r.techniques.length) * 100)}%;` }))),
      el('span', { class: 'realm-chev icon', html: icon('chevDown') }));
    wrap.append(headBtn, body);
    return wrap;
  });

  const pb = getPB(profile, '__sangama');
  const arenaBanner = el('section', { class: 'arena-banner' },
    el('span', { class: 'ab-ico icon', html: icon('bolt') }),
    el('div', {},
      el('h3', {}, 'Saṅgama Arena'),
      el('div', { class: 'tiny muted' }, pb ? `Every technique, 60 seconds. Your best: ${pb.score}.` : 'Every technique, mixed, in a 60-second race against your own best.')),
    el('button', { class: 'btn brand', onclick: () => { location.hash = '#/arena/sangama'; } }, pb ? 'Beat your best' : 'Enter the arena'));

  const pathHead = el('div', { class: 'section-title' },
    el('h2', {}, 'Your path'),
    el('span', { class: 'tiny muted', style: 'display:inline-flex;align-items:center;gap:6px;font-weight:600;' },
      el('span', { class: 'icon', style: 'color:var(--amber);', html: icon('starFill') }),
      `${stats.stars} / ${stats.maxStars} stars · ${stats.mastery}% mastered`));

  const top = el('div', { class: 'home-top' }, head, continueCard);
  const rail = el('aside', { class: 'home-rail' }, todayCard, tipCard);
  const path = el('div', { class: 'home-path' }, pathHead, ...realmEls, arenaBanner);
  container.append(el('div', { class: 'home-grid' }, top, rail, path));
  stagger([head, continueCard, todayCard, pathHead, ...realmEls], { step: 45, cap: 360 });

  return { destroy() {} };
}

function hashStr(str) {
  let h = 7;
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 100003;
  return h;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
