/**
 * Progress — the learner's record, in four tabs so nothing piles up:
 *   Overview · Achievements · Skills · Settings
 */

import { el, median, fmtMs } from '../engine/util.js';
import {
  masteryOf, starsOf, levelOf, listProfiles, switchProfile, createProfile, getPB,
  THEMES, setTheme, setAvatar, toggleSound, GOALS, dailyGoal, setDailyGoal, recentDays, xpToday,
} from '../engine/state.js';
import { setSoundEnabled } from '../engine/audio.js';
import { insightsFor } from '../engine/insight.js';
import { courseStats, badgeState } from '../engine/rewards.js';
import { TECHNIQUES } from '../data/techniques.js';
import { icon } from '../ui/icons.js';
import { avatarSVG, AVATAR_KEYS, defaultAvatar } from '../ui/avatars.js';
import { ring, starRow } from '../ui/widgets.js';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'skills', label: 'Skills' },
  { id: 'settings', label: 'Settings' },
];

export function mountProfile(container, { profile, tab = 'overview' }) {
  if (!TABS.some(t => t.id === tab)) tab = 'overview';
  const stats = courseStats(profile);
  const badges = badgeState(profile, stats);
  const earned = badges.filter(b => b.done).length;
  const lv = levelOf(profile);
  const pctToNext = lv.next ? Math.round(((profile.xp - lv.xp) / (lv.next.xp - lv.xp)) * 100) : 100;
  const avIdx = profile.avatar ?? defaultAvatar(profile.name);

  /* ---------- header ---------- */
  const hero = el('section', { class: 'card profile-hero' },
    ring(pctToNext, {
      size: 92, stroke: 6, color: 'var(--amber)',
      inner: el('span', { class: 'brand-avatar', html: avatarSVG(avIdx, 68) }),
    }),
    el('div', { style: 'min-width:0;' },
      el('div', { class: 'ph-name' }, profile.name),
      el('div', { class: 'ph-level', html: `<b>Level ${lv.idx} · ${lv.title}</b> — ${lv.hint}` }),
      el('div', { class: 'bar amber' }, el('i', { style: `width:${pctToNext}%;` })),
      el('div', { class: 'ph-next' }, lv.next
        ? `${profile.xp.toLocaleString()} XP · ${(lv.next.xp - profile.xp).toLocaleString()} more to reach ${lv.next.title}`
        : `${profile.xp.toLocaleString()} XP · highest level reached`)));

  const seg = el('div', { class: 'seg', role: 'tablist', style: 'margin:18px 0 16px;' },
    TABS.map(t => el('button', {
      class: t.id === tab ? 'is-active' : '', role: 'tab', 'aria-selected': t.id === tab ? 'true' : 'false',
      onclick: () => { location.hash = `#/profile/${t.id}`; },
    }, t.label, t.id === 'achievements' ? el('span', { class: 'count' }, `${earned}/${badges.length}`) : null)));

  const body = el('div', { class: 'stack view-enter' });
  container.append(hero, seg, body);

  const stat = (ico, tone, val, lbl, small = '') => el('div', { class: 'stat' },
    el('span', { class: `s-ico icon ${tone}`, html: icon(ico) }),
    el('div', { style: 'min-width:0;' },
      el('div', { class: 's-val' }, val, small ? el('small', {}, small) : null),
      el('div', { class: 's-lbl' }, lbl)));

  /* ================= overview ================= */
  if (tab === 'overview') {
    const days = recentDays(profile, 7);
    const goal = dailyGoal(profile);
    const max = Math.max(goal, ...days.map(d => d.xp));
    const weekXp = days.reduce((n, d) => n + d.xp, 0);
    const chart = el('div', { class: 'chart', role: 'img', 'aria-label': `XP per day this week, ${weekXp} in total` },
      days.map(d => {
        const h = d.xp ? Math.max(Math.round((d.xp / max) * 104), 8) : (d.active ? 8 : 4);
        const bar = el('i', { class: 'c-bar', style: 'height:4px;' });
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.height = `${h}px`; }));
        return el('div', { class: `col ${d.xp >= goal ? 'hit' : d.xp > 0 || d.active ? 'some' : ''} ${d.today ? 'today' : ''}`, title: `${d.xp} XP` },
          el('span', { class: 'c-val' }, d.xp ? String(d.xp) : ''),
          bar,
          el('span', { class: 'c-lbl' }, d.label));
      }));

    const chips = insightsFor(profile).slice(0, 4);
    body.append(
      el('div', { class: 'stat-row four' },
        stat('flameFill', 'flame', String(stats.streak), 'Day streak', stats.bestStreak > stats.streak ? ` best ${stats.bestStreak}` : ''),
        stat('gem', 'amber', profile.xp.toLocaleString(), 'Total XP'),
        stat('star', 'brand', String(stats.stars), 'Stars earned', ` / ${stats.maxStars}`),
        stat('target', 'good', stats.accuracy === null ? '—' : `${stats.accuracy}%`, 'Accuracy', stats.attempts ? ` of ${stats.attempts.toLocaleString()}` : '')),
      el('div', { class: 'grid-2' },
        el('section', { class: 'card' },
          el('div', { class: 'card-head' }, el('h3', {}, 'This week'), el('span', { class: 'tiny faint num' }, `${weekXp.toLocaleString()} XP`)),
          chart,
          el('div', { class: 'chart-goal' }, `Daily goal: ${goal} XP · today ${xpToday(profile)} XP`)),
        el('section', { class: 'card' },
          el('div', { class: 'card-head' },
            el('h3', {}, 'Achievements'),
            el('button', { class: 'link', onclick: () => { location.hash = '#/profile/achievements'; } }, 'View all')),
          el('div', { class: 'badge-strip' },
            [...badges].sort((a, b) => Number(b.done) - Number(a.done)).slice(0, 10).map(b =>
              el('span', { class: `medal-mini ${b.tier} ${b.done ? '' : 'locked'}`, title: `${b.title} — ${b.desc}`, html: icon(b.done ? b.ico : 'lock') }))),
          el('p', { class: 'tiny muted', style: 'margin-top:14px;' },
            (() => {
              const next = badges.filter(b => !b.done).sort((a, b) => (b.have / b.goal) - (a.have / a.goal))[0];
              return next ? `${earned} of ${badges.length} earned. Closest: ${next.title} (${next.have}/${next.goal}).` : 'Every badge earned. Remarkable.';
            })()))),
      el('section', { class: 'card' },
        el('div', { class: 'card-head' },
          el('h3', {}, 'Coach insights'),
          el('span', { class: 'tiny faint' }, 'Darpaṇa · the mirror')),
        chips.length
          ? el('div', { style: 'display:grid;gap:10px;' }, chips.map(c =>
              el('button', { class: `insight-chip ${c.kind}`, onclick: () => { location.hash = `#/t/${c.tid}/practice`; } },
                el('span', { class: 'icon chip-ico', html: icon(c.icon) }),
                el('div', { style: 'min-width:0;flex:1;' },
                  el('div', { class: 'chip-title' }, c.title),
                  el('div', { class: 'chip-text' }, c.text)),
                el('span', { class: 'icon faint', html: icon('chevRight') }))))
          : el('p', { class: 'muted', style: 'font-size:14.5px;' },
              'As you practise, this space will point out patterns in how you work — hesitation, repeated slips, fading memories — and what to do about each.')));
  }

  /* ================= achievements ================= */
  if (tab === 'achievements') {
    body.append(
      el('div', { class: 'badge-grid' },
        [...badges].sort((a, b) => Number(b.done) - Number(a.done)).map(b =>
          el('div', { class: `badge ${b.tier} ${b.done ? '' : 'locked'}` },
            el('span', { class: 'medal icon', html: icon(b.done ? b.ico : 'lock') }),
            el('div', { class: 'b-title' }, b.title),
            el('div', { class: 'b-desc' }, b.desc),
            b.done ? null : el('div', { class: 'bar thin' }, el('i', { style: `width:${Math.round((b.have / b.goal) * 100)}%;` })),
            el('div', { class: 'b-prog' }, b.done ? 'Earned' : `${b.have.toLocaleString()} / ${b.goal.toLocaleString()}`)))));
  }

  /* ================= skills ================= */
  if (tab === 'skills') {
    const masteryCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' }, el('h3', {}, 'Mastery by realm'),
        el('span', { class: 'tiny faint' }, `${stats.mastery}% of the course`)),
      stats.realms.map(r => el('div', { class: 'mastery-group' },
        el('div', { class: 'mg-head' },
          el('h4', {}, `${r.n}. ${r.name}`),
          el('span', { class: 'tiny faint num' }, `${r.stars} / ${r.maxStars} stars`)),
        r.techniques.map(t => {
          const m = masteryOf(profile, t.id);
          return el('button', { class: 'mastery-row', onclick: () => { location.hash = `#/t/${t.id}`; } },
            el('span', { class: 'name' }, t.title),
            starRow(starsOf(profile, t.id)),
            el('span', { class: 'mastery-bar' }, el('i', { style: `width:${m}%;background:${t.color};display:block;` })),
            el('span', { class: 'pct' }, `${m}%`));
        }))));

    const allTimes = TECHNIQUES.flatMap(t =>
      (profile.techniques[t.id]?.attempts || []).filter(a => a.c && a.ms > 0).map(a => a.ms)).slice(-40);
    const speedCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' }, el('h3', {}, 'Answer speed'),
        allTimes.length >= 5 ? el('span', { class: 'tiny faint num' }, `median ${fmtMs(median(allTimes))}`) : null),
      allTimes.length >= 5 ? spark(allTimes)
        : el('p', { class: 'muted', style: 'font-size:14.5px;' }, 'Answer a few more problems and your speed curve will appear here.'),
      allTimes.length >= 5 ? el('p', { class: 'tiny faint', style: 'margin-top:8px;' }, 'Your last 40 correct answers — lower is faster.') : null);

    const pbRows = [
      { name: 'Saṅgama (all techniques)', pb: getPB(profile, '__sangama') },
      ...TECHNIQUES.map(t => ({ name: t.title, pb: getPB(profile, t.id) })),
    ].filter(x => x.pb).sort((a, b) => b.pb.score - a.pb.score);
    const pbCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' }, el('h3', {}, 'Race bests'), el('span', { class: 'tiny faint' }, 'answers in 60 seconds')),
      pbRows.length ? el('div', {}, pbRows.map(x =>
        el('div', { class: 'pb-row' },
          el('span', { class: 'name' }, x.name),
          el('span', { class: 'tiny faint num' }, `${x.pb.acc}% accuracy`),
          el('span', { class: 'score num' }, String(x.pb.score)))))
        : el('p', { class: 'muted', style: 'font-size:14.5px;' }, 'No races yet. Finish a one-minute race and your best score will be kept here.'));

    body.append(masteryCard, el('div', { class: 'grid-2' }, speedCard, pbCard));
  }

  /* ================= settings ================= */
  if (tab === 'settings') {
    const curGoal = dailyGoal(profile);
    const curTheme = profile.theme === 'ratri' ? 'ratri' : 'bodha';
    const rerender = () => { window.dispatchEvent(new HashChangeEvent('hashchange')); };

    const soundSwitch = el('button', {
      class: `switch ${profile.sound ? 'on' : ''}`, role: 'switch', 'aria-checked': profile.sound ? 'true' : 'false', 'aria-label': 'sound effects',
      onclick: () => {
        const on = toggleSound(profile); setSoundEnabled(on);
        soundSwitch.classList.toggle('on', on); soundSwitch.setAttribute('aria-checked', on ? 'true' : 'false');
      },
    });

    const others = listProfiles();
    body.append(
      el('section', { class: 'card' },
        el('div', { class: 'card-head' }, el('h3', {}, 'Daily goal')),
        el('p', { class: 'tiny muted', style: 'margin:-6px 0 14px;' }, 'Reaching your goal extends your streak. Pick what you can keep up every day.'),
        el('div', { class: 'option-grid' },
          GOALS.map(g => el('button', {
            class: `option ${g.xp === curGoal ? 'is-active' : ''}`, 'aria-pressed': g.xp === curGoal ? 'true' : 'false',
            onclick: () => { setDailyGoal(profile, g.xp); rerender(); },
          }, el('span', { class: 'o-title' }, g.name), el('span', { class: 'o-sub' }, `${g.xp} XP a day · ${g.hint}`))))),
      el('section', { class: 'card' },
        el('div', { class: 'card-head' }, el('h3', {}, 'Appearance')),
        el('span', { class: 'field-label' }, 'Theme'),
        el('div', { class: 'option-grid' },
          THEMES.map(t => el('button', {
            class: `option theme-swatch ${t.id === curTheme ? 'is-active' : ''}`, 'aria-pressed': t.id === curTheme ? 'true' : 'false',
            onclick: () => { setTheme(profile, t.id); rerender(); },
          },
            el('span', { class: 'sw-strip' }, t.sw.map(c => el('i', { style: `background:${c};` }))),
            el('span', { class: 'o-title' }, t.name), el('span', { class: 'o-sub' }, t.hint)))),
        el('span', { class: 'field-label' }, 'Avatar'),
        el('div', { class: 'avatar-grid' },
          AVATAR_KEYS.map((k, i) => el('button', {
            class: `avatar-pick ${i === avIdx ? 'is-active' : ''}`, 'aria-label': `avatar ${k}`,
            onclick: () => { setAvatar(profile, i); rerender(); },
            html: avatarSVG(i, 46),
          }))),
        el('div', { class: 'switch-row', style: 'margin-top:18px;padding-top:16px;border-top:1px solid var(--border);' },
          el('div', {}, el('div', { style: 'font-weight:700;' }, 'Sound effects'), el('div', { class: 'tiny muted' }, 'Chimes for correct answers and milestones')),
          soundSwitch)),
      el('section', { class: 'card' },
        el('div', { class: 'card-head' }, el('h3', {}, 'Learners on this device')),
        el('div', { class: 'profile-list' },
          others.map(p => el('button', {
            class: `profile-item ${p.id === profile.id ? 'is-me' : ''}`,
            onclick: () => { if (p.id !== profile.id) { switchProfile(p.id); location.hash = '#/'; location.reload(); } },
          },
            el('span', { class: 'brand-avatar', html: avatarSVG(p.avatar ?? defaultAvatar(p.name), 34) }),
            el('span', { class: 'pname' }, p.name, p.id === profile.id ? ' (you)' : ''),
            el('span', { class: 'pmeta' }, `${levelOf(p).title} · ${p.xp.toLocaleString()} XP`)))),
        el('button', {
          class: 'btn ghost small', style: 'margin-top:12px;',
          onclick: () => {
            const name = prompt('Name of the new learner?');
            if (name && name.trim()) { createProfile(name); location.hash = '#/'; location.reload(); }
          },
        }, el('span', { class: 'icon btn-ico', html: icon('plus') }), 'Add a learner'),
        el('p', { class: 'tiny faint', style: 'margin-top:12px;' }, 'Progress is stored in this browser only. There are no accounts and nothing leaves your device.')));
  }

  return { destroy() {} };
}

function spark(times) {
  const w = 560, h = 90, pad = 6;
  const cv = el('canvas', { width: w * 2, height: h * 2, style: `width:100%;height:${h}px;display:block;`, role: 'img', 'aria-label': 'answer speed trend' });
  const ctx = cv.getContext('2d');
  ctx.scale(2, 2);
  const css = getComputedStyle(document.documentElement);
  const brand = css.getPropertyValue('--brand').trim() || '#4f46e5';
  const max = Math.max(...times), min = Math.min(...times);
  const x = i => pad + (i / (times.length - 1)) * (w - pad * 2);
  const y = v => pad + ((v - min) / (max - min || 1)) * (h - pad * 2);
  ctx.beginPath();
  times.forEach((v, i) => { i === 0 ? ctx.moveTo(x(i), y(v)) : ctx.lineTo(x(i), y(v)); });
  ctx.strokeStyle = brand; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.stroke();
  ctx.lineTo(x(times.length - 1), h - pad); ctx.lineTo(x(0), h - pad); ctx.closePath();
  ctx.globalAlpha = 0.1; ctx.fillStyle = brand; ctx.fill();
  return cv;
}
