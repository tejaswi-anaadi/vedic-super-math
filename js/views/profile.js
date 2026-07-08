/**
 * Profile — the journey: level, mastery per technique, speed trend,
 * and switching between learners on this device.
 */

import { el, median, fmtMs } from '../engine/util.js';
import { TECHNIQUES } from '../data/techniques.js';
import {
  masteryOf, starsOf, levelOf, listProfiles, switchProfile,
  createProfile, getPB, STAR_NAMES,
} from '../engine/state.js';
import { insightsFor } from '../engine/insight.js';
import { icon } from '../ui/icons.js';
import { THEMES, setTheme, setAvatar } from '../engine/state.js';
import { avatarSVG, AVATAR_KEYS, defaultAvatar } from '../ui/avatars.js';

export function mountProfile(container, { profile }) {
  const lv = levelOf(profile);
  const pctToNext = lv.next ? Math.round(((profile.xp - lv.xp) / (lv.next.xp - lv.xp)) * 100) : 100;

  const totals = TECHNIQUES.reduce((acc, t) => {
    const r = profile.techniques[t.id];
    if (r) { acc.attempts += r.totalAttempts; acc.correct += r.totalCorrect; }
    return acc;
  }, { attempts: 0, correct: 0 });

  const levelCard = el('div', { class: 'card' },
    el('div', { class: 'eyebrow' }, 'your rank'),
    el('h2', { style: 'font-size:30px;font-weight:350;margin-top:6px;' }, lv.title,
      el('span', { class: 'muted', style: 'font-size:15px;margin-left:10px;font-family:var(--font-ui);' }, lv.hint)),
    el('div', { class: 'tiny muted', style: 'margin:10px 0 6px;' },
      `${profile.xp} xp`, lv.next ? ` · ${lv.next.xp - profile.xp} to ${lv.next.title}` : ' · the summit'),
    el('div', { class: 'mastery-bar', style: 'height:8px;' }, el('i', { style: `width:${pctToNext}%;` })),
    el('div', { class: 'arena-stats-row', style: 'justify-content:flex-start;margin:18px 0 0;' },
      stat(String(totals.attempts), 'problems met'),
      stat(totals.attempts ? `${Math.round((totals.correct / totals.attempts) * 100)}%` : '—', 'accuracy'),
      stat(String(profile.daily.streak), 'day streak')));

  /* Darpaṇa — the mirror: adaptive-intelligence insights */
  const chips = insightsFor(profile);
  const darpanaCard = el('div', { class: 'card' },
    el('div', { class: 'eyebrow', style: 'margin-bottom:10px;' }, 'darpaṇa · the mirror'),
    chips.length
      ? el('div', { style: 'display:grid;gap:9px;' }, chips.map(c =>
          el('div', { class: `insight-chip ${c.kind}` },
            el('span', { class: 'icon chip-ico', html: icon(c.icon) }),
            el('div', {},
              el('div', { class: 'chip-title' }, c.title),
              el('div', { class: 'chip-text' }, c.text)))))
      : el('p', { class: 'tiny muted' },
          'The mirror watches how you work — hesitation, slips, fading memories — and reflects back what to do next. Practise a little more and it will begin to speak.'));

  /* mastery per technique */
  const rows = TECHNIQUES.map(t => {
    const m = masteryOf(profile, t.id);
    const s = starsOf(profile, t.id);
    const r = profile.techniques[t.id];
    const times = r ? r.attempts.filter(a => a.c).map(a => a.ms).filter(ms => ms > 0) : [];
    return el('div', { class: 'mastery-row' },
      el('span', { class: 'name' }, t.title,
        el('span', { class: 'tiny muted', style: 'margin-left:8px;' }, s ? STAR_NAMES[s] : '')),
      el('span', { class: 'stars' }, s ? '★'.repeat(s) : '·'),
      el('div', { class: 'mastery-bar' }, el('i', { style: `width:${m}%;background:linear-gradient(90deg,${t.color}55,${t.color});` })),
      el('span', { class: 'tiny muted', style: 'min-width:64px;text-align:right;' },
        times.length >= 3 ? `~${fmtMs(median(times))}` : `${m}%`));
  });

  const masteryCard = el('div', { class: 'card' },
    el('div', { class: 'eyebrow', style: 'margin-bottom:10px;' }, 'mastery of the techniques'),
    ...rows);

  /* speed trend sparkline across recent correct answers */
  const allTimes = TECHNIQUES.flatMap(t =>
    (profile.techniques[t.id]?.attempts || []).filter(a => a.c && a.ms > 0).map(a => a.ms)).slice(-40);
  const sparkCard = el('div', { class: 'card' },
    el('div', { class: 'eyebrow', style: 'margin-bottom:10px;' }, 'mental speed — recent answers'),
    allTimes.length >= 5 ? spark(allTimes) :
      el('p', { class: 'tiny muted' }, 'Answer a few more problems and your speed curve will appear here.'),
    el('p', { class: 'tiny muted', style: 'margin-top:10px;' },
      allTimes.length >= 5 ? `median ${fmtMs(median(allTimes))} per problem — lower is swifter` : ''));

  /* arena bests */
  const pbRows = [
    ...TECHNIQUES.map(t => ({ name: t.title, pb: getPB(profile, t.id) })),
    { name: 'Saṅgama (mixed)', pb: getPB(profile, '__sangama') },
  ].filter(x => x.pb);
  const pbCard = el('div', { class: 'card' },
    el('div', { class: 'eyebrow', style: 'margin-bottom:10px;' }, 'arena bests'),
    pbRows.length ? el('div', {}, pbRows.map(x =>
      el('div', { class: 'mastery-row' },
        el('span', { class: 'name' }, x.name),
        el('span', { class: 'tiny muted' }, `${x.pb.acc}% acc`),
        el('span', { style: 'font-family:var(--font-display);color:var(--gold-bright);min-width:46px;text-align:right;' }, String(x.pb.score)))))
      : el('p', { class: 'tiny muted' }, 'No arena runs yet — the ghosts are waiting to be born.'));

  /* Look & Feel — themes and avatars */
  const curTheme = profile.theme || 'dawn';
  const curAvatar = profile.avatar ?? defaultAvatar(profile.name);
  const lookCard = el('div', { class: 'card' },
    el('div', { class: 'eyebrow', style: 'margin-bottom:10px;' }, 'look & feel'),
    el('div', { class: 'lookfeel-grid' },
      ...THEMES.map(t => el('button', {
        class: `theme-swatch ${t.id === curTheme ? 'is-active' : ''}`,
        onclick: () => { setTheme(profile, t.id); document.documentElement.dataset.theme = t.id === 'dawn' ? '' : t.id; location.reload(); },
      },
        el('span', { class: 'sw-strip' }, t.sw.map(c => el('i', { style: `background:${c};` }))),
        el('span', { class: 'sw-name' }, `${t.name} · ${t.hint}`)))),
    el('div', { class: 'eyebrow', style: 'margin:18px 0 4px;' }, 'your medallion'),
    el('div', { class: 'avatar-grid' },
      ...AVATAR_KEYS.map((k, i) => el('button', {
        class: `avatar-pick ${i === curAvatar ? 'is-active' : ''}`,
        'aria-label': `avatar ${k}`,
        onclick: () => { setAvatar(profile, i); location.reload(); },
        html: avatarSVG(i, 46),
      }))));

  /* learners on this device */
  const others = listProfiles();
  const switcher = el('div', { class: 'card' },
    el('div', { class: 'eyebrow', style: 'margin-bottom:10px;' }, 'learners on this device'),
    el('div', { class: 'profile-list' },
      ...others.map(p => el('div', {
        class: 'profile-item',
        onclick: () => { if (p.id !== profile.id) { switchProfile(p.id); location.hash = '#/'; location.reload(); } },
      },
        el('span', { class: 'pname' }, p.name, p.id === profile.id ? ' (you)' : ''),
        el('span', { class: 'pmeta' }, `${p.xp} xp`))),
      el('button', {
        class: 'btn ghost small', style: 'margin-top:6px;',
        onclick: () => {
          const name = prompt('Name of the new learner?');
          if (name && name.trim()) { createProfile(name); location.hash = '#/'; location.reload(); }
        },
      }, '+ New learner')));

  container.append(
    el('div', { style: 'max-width:760px;margin:26px auto 0;' },
      el('div', { class: 'eyebrow' }, 'the journey of ' + profile.name),
      el('h1', { style: 'font-size:32px;font-weight:350;margin:6px 0 18px;' }, 'Your Gaṇita Journey'),
      el('div', { style: 'display:grid;gap:16px;' }, levelCard, lookCard, darpanaCard, masteryCard, sparkCard, pbCard, switcher)));

  return { destroy() {} };
}

function stat(v, l) {
  return el('div', { class: 'stat-tile' }, el('div', { class: 'val' }, v), el('div', { class: 'lbl' }, l));
}

function spark(times) {
  const w = 560, h = 80, pad = 6;
  const cv = el('canvas', { class: 'spark', width: w * 2, height: h * 2, style: `width:100%;max-width:${w}px;height:${h}px;` });
  const ctx = cv.getContext('2d');
  ctx.scale(2, 2);
  const max = Math.max(...times), min = Math.min(...times);
  const x = i => pad + (i / (times.length - 1)) * (w - pad * 2);
  const y = v => h - pad - ((max - v) / (max - min || 1)) * -(h - pad * 2) - (h - pad * 2);
  ctx.strokeStyle = '#c9a96a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  times.forEach((v, i) => {
    const yy = pad + ((v - min) / (max - min || 1)) * (h - pad * 2);
    i === 0 ? ctx.moveTo(x(i), yy) : ctx.lineTo(x(i), yy);
  });
  ctx.stroke();
  ctx.fillStyle = 'rgba(201,169,106,0.10)';
  ctx.lineTo(x(times.length - 1), h - pad);
  ctx.lineTo(x(0), h - pad);
  ctx.closePath();
  ctx.fill();
  return cv;
}
