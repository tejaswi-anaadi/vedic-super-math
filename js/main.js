/**
 * Vedic Super Math — boot, router, app shell.
 * Anaadi iGurukulam & Anaadi Innovation Labs.
 *
 * Shell: a labelled sidebar on desktop, a labelled tab bar on mobile,
 * and a quiet top bar that always shows streak + XP.
 */

import { el, ri, toast } from './engine/util.js';
import { transition, rangoliRain } from './engine/motion.js';
import {
  currentProfile, createProfile, listProfiles, switchProfile,
  levelOf, toggleSound, completeDaily, dailyPicks, techRecord,
  setTheme, streakCountedToday, xpToday, dailyGoal,
} from './engine/state.js';
import { setSoundEnabled, chimeLevel } from './engine/audio.js';
import { getTechnique } from './data/techniques.js';
import { hamsaEl } from './ui/hamsa.js';
import { icon, logoMark } from './ui/icons.js';
import { avatarSVG, defaultAvatar } from './ui/avatars.js';
import { questEvent } from './engine/quests.js';
import { checkBadges } from './engine/rewards.js';
import { mountHome } from './views/home.js';
import { mountTechnique } from './views/technique.js';
import { mountKosha } from './views/kosha.js';
import { mountProfile } from './views/profile.js';
import { mountPractice } from './views/practice.js';
import { mountArena } from './views/arena.js';
import { mountArcade, mountCards } from './arcade/hub.js';
import { mountRun } from './arcade/run.js';

const app = document.getElementById('app');
let view = null;
const go = (hash) => { location.hash = hash; };

/* ================= welcome ================= */

function showGate() {
  const profiles = listProfiles();
  const nameInput = el('input', { id: 'gate-name', placeholder: 'e.g. Arjuna', maxlength: '24', autocomplete: 'given-name' });
  const start = () => {
    const name = nameInput.value.trim();
    if (!name) { nameInput.focus(); return; }
    createProfile(name);
    boot();
  };
  nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') start(); });

  const point = (ico, text) => el('div', {}, el('span', { class: 'icon', html: icon(ico) }), text);
  const art = el('div', { class: 'gate-art' },
    el('div', { class: 'brand' },
      el('span', { class: 'brand-logo', html: logoMark(40) }),
      el('div', {}, el('div', { class: 'brand-name', style: 'color:#fff;' }, 'Vedic Super Math'),
        el('div', { class: 'brand-sub', style: 'color:rgba(255,255,255,0.6);' }, 'Anaadi iGurukulam'))),
    el('div', {},
      el('h2', { html: 'Calculate <em>faster</em> than you can write.' }),
      el('p', { class: 'ga-sub' }, '23 mental-math techniques from the Vedic mathematics tradition, taught one clear step at a time.'),
      el('div', { class: 'gate-points' },
        point('book', 'Short visual lessons — one idea per screen'),
        point('target', 'Practice that adapts, with hints that fade'),
        point('flameFill', 'Streaks, XP and badges that keep you going'))),
    el('div', { class: 'gate-demo', html: '98 × 97 = <span class="hl">95</span> | <span class="hl">06</span><small>from base 100: (98 − 3) and (2 × 3) — no long multiplication</small>' }));

  const form = el('div', { class: 'gate-form' },
    el('div', { class: 'gate-card view-enter' },
      el('span', { class: 'brand-logo', html: logoMark(56) }),
      el('h1', {}, profiles.length ? 'Welcome back' : 'Start learning in seconds'),
      el('p', { class: 'lede' }, profiles.length
        ? 'Pick up where you left off, or add a new learner.'
        : 'No account, no email. Just tell us what to call you.'),
      profiles.length ? el('div', { class: 'profile-list' },
        ...profiles.map(p => el('button', {
          class: 'profile-item', onclick: () => { switchProfile(p.id); boot(); },
        },
          el('span', { class: 'brand-avatar', html: avatarSVG(p.avatar ?? defaultAvatar(p.name), 34) }),
          el('span', { class: 'pname' }, p.name),
          el('span', { class: 'pmeta' }, `${levelOf(p).title} · ${p.xp} XP`),
          el('span', { class: 'icon faint', html: icon('chevRight') })))) : null,
      profiles.length ? el('div', { class: 'divider' }, 'or add a learner') : null,
      el('label', { for: 'gate-name' }, 'Your first name'),
      nameInput,
      el('button', { class: 'btn primary large block', onclick: start }, 'Start learning',
        el('span', { class: 'icon btn-ico', html: icon('arrowRight') })),
      el('p', { class: 'fine' }, 'Free · progress is saved on this device')));

  app.replaceChildren(el('div', { class: 'gate' }, art, form));
  if (!profiles.length) nameInput.focus();
}

/* ================= app shell ================= */

const NAV = [
  { id: 'arcade', ico: 'star', to: '#/', label: 'Arcade', match: h => h === '#/' || h === '#' || h === '' || h.startsWith('#/arcade') },
  { id: 'learn', ico: 'path', to: '#/learn', label: 'Learn', match: h => h.startsWith('#/learn') || h.startsWith('#/t/') },
  { id: 'daily', ico: 'lamp', to: '#/sandhya', label: 'Daily', long: 'Daily practice', match: h => h.startsWith('#/sandhya') },
  { id: 'arena', ico: 'bolt', to: '#/arena/sangama', label: 'Arena', match: h => h.startsWith('#/arena') },
  { id: 'library', ico: 'library', to: '#/kosha', label: 'Library', match: h => h.startsWith('#/kosha') },
  { id: 'progress', ico: 'chart', to: '#/profile', label: 'Progress', match: h => h.startsWith('#/profile') },
];

function applyTheme(profile) {
  document.documentElement.dataset.theme = profile.theme === 'ratri' ? 'ratri' : '';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', profile.theme === 'ratri' ? '#0f0d15' : '#f7f6f2');
}

function levelCard(profile) {
  const lv = levelOf(profile);
  const pct = lv.next ? Math.round(((profile.xp - lv.xp) / (lv.next.xp - lv.xp)) * 100) : 100;
  return el('button', { class: 'level-card', onclick: () => go('#/profile'), 'aria-label': 'your progress' },
    el('div', { class: 'lv-top' },
      el('span', { class: 'brand-avatar', html: avatarSVG(profile.avatar ?? defaultAvatar(profile.name), 36) }),
      el('div', { style: 'min-width:0;' },
        el('div', { class: 'lv-name' }, profile.name),
        el('div', { class: 'lv-sub' }, `Level ${lv.idx} · ${lv.title}`))),
    el('div', { class: 'bar amber' }, el('i', { style: `width:${pct}%;` })),
    el('div', { class: 'lv-sub', style: 'margin-top:6px;' },
      lv.next ? `${(lv.next.xp - profile.xp).toLocaleString()} XP to ${lv.next.title}` : 'Highest level reached'));
}

function sidebar(profile, here) {
  return el('aside', { class: 'sidebar' },
    el('button', { class: 'brand', onclick: () => go('#/') },
      el('span', { class: 'brand-logo', html: logoMark(38) }),
      el('div', {},
        el('div', { class: 'brand-name' }, 'Vedic Super Math'),
        el('div', { class: 'brand-sub' }, 'Gaṇita Loka'))),
    el('nav', { 'aria-label': 'main' },
      ...NAV.map(n => el('button', {
        class: `nav-item ${n.match(here) ? 'is-active' : ''}`,
        'aria-current': n.match(here) ? 'page' : null,
        onclick: () => go(n.to),
      },
        el('span', { class: 'icon', html: icon(n.ico) }),
        el('span', {}, n.long || n.label),
        n.id === 'daily'
          ? el('span', { class: `nav-hint ${profile.daily.doneToday ? 'done' : ''}` }, profile.daily.doneToday ? 'Done' : '+50 XP')
          : null))),
    el('div', { class: 'side-foot', 'data-level-slot': '1' }, levelCard(profile)));
}

function tabbar(here) {
  return el('nav', { class: 'tabbar', 'aria-label': 'main' },
    ...NAV.map(n => el('button', {
      class: `tab-btn ${n.match(here) ? 'is-active' : ''}`,
      'aria-current': n.match(here) ? 'page' : null,
      onclick: () => go(n.to),
    },
      el('span', { class: 'icon', html: icon(n.ico) }),
      el('span', {}, n.label))));
}

function topbar(profile, title) {
  const soundBtn = el('button', {
    class: 'icon-btn hide-sm', title: 'Sound on / off', 'aria-label': 'toggle sound',
    html: icon(profile.sound ? 'sound' : 'mute'),
    onclick: () => {
      const on = toggleSound(profile);
      setSoundEnabled(on);
      soundBtn.innerHTML = icon(on ? 'sound' : 'mute');
    },
  });
  const themeBtn = el('button', {
    class: 'icon-btn hide-sm', title: 'Light / dark', 'aria-label': 'toggle dark mode',
    html: icon(profile.theme === 'ratri' ? 'sun' : 'moon'),
    onclick: () => {
      setTheme(profile, profile.theme === 'ratri' ? 'bodha' : 'ratri');
      applyTheme(profile);
      themeBtn.innerHTML = icon(profile.theme === 'ratri' ? 'sun' : 'moon');
    },
  });
  const counted = streakCountedToday(profile);
  return el('header', { class: 'topbar' },
    el('button', { class: 'brand', onclick: () => go('#/'), 'aria-label': 'home' },
      el('span', { class: 'brand-logo', html: logoMark(34) }),
      el('div', { class: 'brand-name' }, 'Vedic Super Math')),
    el('div', { class: 'topbar-title' }, title),
    el('div', { class: 'topbar-right' },
      el('button', {
        class: `chip streak ${counted ? 'on' : ''}`, 'data-streak-pill': '1', onclick: () => go('#/profile'),
        title: counted ? 'Streak extended today' : `Earn ${Math.max(dailyGoal(profile) - xpToday(profile), 0)} more XP today to extend your streak`,
      }, el('span', { class: 'icon', html: icon('flameFill') }), el('span', { 'data-streak-val': '1' }, String(profile.daily.streak))),
      el('button', { class: 'chip xp', 'data-xp-pill': '1', onclick: () => go('#/profile'), title: 'Total XP' },
        el('span', { class: 'icon', html: icon('gem') }),
        el('span', { 'data-xp-val': '1' }, profile.xp.toLocaleString()), el('span', { class: 'lbl-txt' }, 'XP')),
      themeBtn, soundBtn,
      el('button', { class: 'avatar-btn', onclick: () => go('#/profile'), 'aria-label': 'your progress', html: avatarSVG(profile.avatar ?? defaultAvatar(profile.name), 32) })));
}

/* keep the chrome honest while XP is being earned inside a view */
function refreshChrome() {
  const p = currentProfile();
  if (!p) return;
  const xp = document.querySelector('[data-xp-val]');
  if (xp) xp.textContent = p.xp.toLocaleString();
  const sv = document.querySelector('[data-streak-val]');
  if (sv) sv.textContent = String(p.daily.streak);
  const sp = document.querySelector('[data-streak-pill]');
  if (sp) sp.classList.toggle('on', streakCountedToday(p));
  const slot = document.querySelector('[data-level-slot]');
  if (slot) slot.replaceChildren(levelCard(p));
}

/* ================= router ================= */

function route() {
  const profile = currentProfile();
  if (!profile) { document.documentElement.dataset.theme = ''; showGate(); return; }
  applyTheme(profile);
  setSoundEnabled(profile.sound);
  checkBadges(profile).forEach(b => toast(`Badge unlocked · ${b.title}`, { kind: 'badge' }));

  transition(() => {
    if (view) { view.destroy?.(); view = null; }
    const hash = location.hash || '#/';
    const parts = hash.slice(2).split('/').filter(Boolean);

    let title = 'Learn';
    let narrow = false;
    let mount = null;

    // full-screen arcade runs: no app chrome at all
    if (parts[0] === 'arcade' && (parts[1] === 'play' || parts[1] === 'rush')) {
      const tech = parts[1] === 'play' ? getTechnique(parts[2]) : null;
      if (parts[1] === 'play' && !tech) { go('#/'); return; }
      const holder = el('div', { class: 'ax-holder' });
      app.replaceChildren(holder);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      view = mountRun(holder, {
        profile, tech, rush: parts[1] === 'rush', hard: parts[3] === 'hard',
        onExit: () => go('#/'),
        onNext: (t, opt = {}) => {
          const h = t === 'rush' ? '#/arcade/rush' : `#/arcade/play/${t.id}${opt.hard ? '/hard' : ''}`;
          if (location.hash === h) route(); else go(h);
        },
      });
      return;
    }

    let titleArcade = false;
    if (parts.length === 0 || (parts[0] === 'arcade' && !parts[1])) {
      title = 'Arcade'; titleArcade = true;
      mount = c => mountArcade(c, { profile });
    } else if (parts[0] === 'arcade' && parts[1] === 'cards') {
      title = 'Sūtra cards';
      mount = c => mountCards(c, { profile });
    } else if (parts[0] === 'learn') {
      mount = c => mountHome(c, { profile });
    } else if (parts[0] === 't' && parts[1]) {
      const tech = getTechnique(parts[1]);
      if (!tech) { go('#/'); return; }
      title = tech.title;
      mount = c => mountTechnique(c, { tech, profile, tab: parts[2] || null });
    } else if (parts[0] === 'kosha') {
      title = 'Library';
      mount = c => mountKosha(c);
    } else if (parts[0] === 'profile') {
      title = 'Progress';
      mount = c => mountProfile(c, { profile, tab: parts[1] || 'overview' });
    } else if (parts[0] === 'arena' && parts[1] === 'sangama') {
      title = 'Arena'; narrow = true;
      mount = c => mountArena(c, { tech: null, profile });
    } else if (parts[0] === 'sandhya') {
      title = 'Daily practice'; narrow = true;
      mount = c => mountSandhya(c, { profile });
    } else {
      go('#/'); return;
    }

    const content = el('main', { class: `content view-enter ${narrow ? 'narrow' : ''} ${titleArcade ? 'is-arcade' : ''}` });
    const bar = topbar(profile, title);
    app.replaceChildren(
      el('div', { class: 'layout' }, sidebar(profile, hash), el('div', { class: 'main' }, bar, content)),
      tabbar(hash));
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });   // never animate a page change
    view = mount(content);
  });
}

window.addEventListener('scroll', () => {
  const bar = document.querySelector('.topbar');
  if (bar) bar.classList.toggle('scrolled', window.scrollY > 4);
}, { passive: true });

/* ================= daily practice (sādhanā) ================= */

function mountSandhya(container, { profile }) {
  const picks = dailyPicks(profile, 3);
  const queue = [];
  for (let i = 0; i < 12; i++) {
    const tech = picks[i % picks.length];
    const band = Math.min(techRecord(profile, tech.id).maxBand, 4);
    queue.push({ tech, band: ri(1, band) });
  }
  container.append(
    el('div', { style: 'text-align:center;margin:4px 0 18px;' },
      el('div', { class: 'eyebrow' }, 'Daily practice · sādhanā'),
      el('h1', { style: 'margin-top:6px;' }, 'Twelve problems, one sitting'),
      el('p', { class: 'muted', style: 'margin-top:6px;' },
        profile.daily.doneToday ? 'Already done today — extra practice still earns XP.' : `A mix of ${picks.map(t => t.title).join(', ')} — chosen because they need you most today.`)));

  return mountPractice(container, {
    tech: picks[0], profile, queue,
    onComplete({ correct, total }) {
      const first = completeDaily(profile);
      if (first) { chimeLevel(); rangoliRain({ bursts: 5 }); questEvent(profile, 'sadhana', 1); }
      const swan = hamsaEl({ size: 96, pose: first ? 'celebrate' : 'idle' });
      swan.style.margin = '0 auto';
      container.replaceChildren(
        el('div', { class: 'arena-result pop-in', style: 'text-align:center;margin-top:20px;' },
          swan,
          el('div', { class: 'eyebrow' }, 'Daily practice complete'),
          el('h2', {}, first ? 'Today’s lamp is lit' : 'Extra practice — well done'),
          el('p', { class: 'muted', style: 'margin-top:6px;' }, `${correct} of ${total} correct.`),
          first ? el('div', { class: 'xp-earned' }, el('span', { class: 'icon', html: icon('gem') }), '+50 XP bonus') : null,
          el('div', { class: 'arena-stats-row' },
            el('div', { class: 'stat-tile' }, el('div', { class: 'val' }, String(profile.daily.streak)), el('div', { class: 'lbl' }, 'day streak')),
            el('div', { class: 'stat-tile' }, el('div', { class: 'val' }, `${Math.round((correct / total) * 100)}%`), el('div', { class: 'lbl' }, 'accuracy'))),
          el('div', { class: 'btn-row' },
            el('button', { class: 'btn primary', onclick: () => go('#/learn') }, 'Back to Learn'))));
    },
  });
}

/* ================= boot & reward events ================= */

function boot() {
  if (!location.hash) location.hash = '#/';
  route();
}

window.addEventListener('hashchange', route);
window.addEventListener('vsm:simdone', () => {
  const p = currentProfile();
  if (p) questEvent(p, 'sim_done', 1);
});
window.addEventListener('vsm:gamedone', () => {
  const p = currentProfile();
  if (p) questEvent(p, 'game_play', 1);
});

/* achievements are re-checked shortly after anything that could earn one */
let badgeTimer = 0;
function scheduleBadgeCheck() {
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => {
    const p = currentProfile();
    if (p) checkBadges(p).forEach(b => toast(`Badge unlocked · ${b.title}`, { kind: 'badge', ms: 4200 }));
  }, 900);
}
window.addEventListener('vsm:xp', () => { refreshChrome(); scheduleBadgeCheck(); });
['vsm:wavedone', 'vsm:arenadone', 'vsm:gamedone', 'vsm:step'].forEach(ev => window.addEventListener(ev, scheduleBadgeCheck));
window.addEventListener('vsm:goal', (e) => {
  refreshChrome();
  const n = e.detail?.streak || 1;
  toast('Daily goal reached', { kind: 'goal', sub: `${n}-day streak`, ms: 4200 });
});
window.addEventListener('vsm:levelup', (e) => {
  const lv = e.detail?.level;
  if (!lv) return;
  chimeLevel();
  rangoliRain({ bursts: 4 });
  toast(`Level ${lv.idx} · ${lv.title}`, { kind: 'level', sub: 'Level up', ms: 4600 });
});

boot();
