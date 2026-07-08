/**
 * Vedic Super Math v2 — boot, router, topbar.
 * Anaadi iGurukulam & Anaadi Innovation Labs.
 */

import { el, ri } from './engine/util.js';
import { transition } from './engine/motion.js';
import { startCosmos } from './canvas/cosmos.js';
import {
  currentProfile, createProfile, listProfiles, switchProfile,
  levelOf, toggleSound, completeDaily, dailyPicks, techRecord,
} from './engine/state.js';
import { setSoundEnabled, chimeLevel } from './engine/audio.js';
import { getTechnique } from './data/techniques.js';
import { hamsaSVG, hamsaEl } from './ui/hamsa.js';
import { icon, logoMark, logoLockup } from './ui/icons.js';
import { avatarSVG, defaultAvatar } from './ui/avatars.js';
import { THEMES, setTheme } from './engine/state.js';
import { SUTRAS } from './data/sutras.js';
import { todaysQuests, questEvent } from './engine/quests.js';
import { rangoliRain } from './engine/motion.js';
import { mountHome } from './views/home.js';
import { mountTechnique } from './views/technique.js';
import { mountKosha } from './views/kosha.js';
import { mountProfile } from './views/profile.js';
import { mountPractice } from './views/practice.js';
import { mountArena } from './views/arena.js';

const app = document.getElementById('app');
let view = null;

startCosmos();

/* ================= first-run gate ================= */

function showGate() {
  const profiles = listProfiles();
  const nameInput = el('input', { placeholder: 'What shall we call you?', maxlength: '24' });
  const start = () => {
    const name = nameInput.value.trim();
    if (!name) { nameInput.focus(); return; }
    createProfile(name);
    boot();
  };
  nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') start(); });

  const mark = el('div', { class: 'pop-in', html: logoLockup(92) });
  mark.style.margin = '0 auto';
  mark.style.width = '92px';

  app.replaceChildren(el('div', { class: 'gate' },
    el('div', { class: 'card gate-card view-enter' },
      mark,
      el('div', { class: 'deva', style: 'color:var(--royal);margin-top:10px;font-size:19px;' }, 'गणितलोकः'),
      el('h1', {}, 'Vedic Super Math'),
      el('p', { class: 'muted tiny' }, 'A playable universe of Bhāratīya mental mathematics', el('br'), 'Anaadi iGurukulam · Anaadi Innovation Labs'),
      profiles.length ? el('div', { class: 'profile-list' },
        ...profiles.map(p => el('div', {
          class: 'profile-item',
          onclick: () => { switchProfile(p.id); boot(); },
        },
          el('span', { class: 'pname' }, p.name),
          el('span', { class: 'pmeta' }, `${p.xp} xp · ${levelOf(p).title}`))),
        el('div', { class: 'tiny muted', style: 'margin:14px 0 2px;' }, '— or begin anew —')) : null,
      nameInput,
      el('button', { class: 'btn primary', style: 'margin-top:16px;width:100%;font-size:17px;', onclick: start }, 'Enter Gaṇita Loka'))));
  nameInput.focus();
}

/* ================= topbar ================= */

function topbar(profile) {
  const lv = levelOf(profile);
  const soundPill = el('span', { class: 'pill', title: 'sound', onclick: () => {
    const on = toggleSound(profile);
    setSoundEnabled(on);
    soundPill.querySelector('.ico').innerHTML = icon(on ? 'sound' : 'mute');
  } }, el('span', { class: 'ico icon', html: icon(profile.sound ? 'sound' : 'mute') }));

  const themePill = el('span', { class: 'pill', title: 'switch theme', onclick: () => {
    const order = THEMES.map(t => t.id);
    const cur = profile.theme || 'dawn';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    setTheme(profile, next);
    applyTheme(profile);
  } }, el('span', { class: 'ico icon', html: icon('palette') }));

  const avIdx = profile.avatar ?? defaultAvatar(profile.name);
  return el('div', { class: 'topbar' },
    el('div', { class: 'brand', onclick: () => { location.hash = '#/'; } },
      el('span', { class: 'brand-logo', html: logoMark(44) }),
      el('div', {},
        el('div', { class: 'brand-name' }, 'Vedic Super Math'),
        el('div', { class: 'brand-sub' }, 'Gaṇita Loka'))),
    el('div', { class: 'topbar-right' },
      el('span', { class: 'pill flame', title: 'day streak' }, el('span', { class: 'ico icon', html: icon('lamp') }), el('span', {}, String(profile.daily.streak))),
      el('span', { class: 'pill gold', 'data-xp-pill': '1', onclick: () => { location.hash = '#/profile'; }, title: 'your journey' },
        el('span', { class: 'brand-avatar', html: avatarSVG(avIdx, 22) }), el('span', { class: 'lbl-txt' }, `${lv.title} · `), el('span', {}, `${profile.xp} xp`)),
      el('span', { class: 'pill', onclick: () => { location.hash = '#/kosha'; }, title: 'Sūtra Kośa' }, el('span', { class: 'ico icon', html: icon('library') }), el('span', { class: 'lbl-txt' }, 'Kośa')),
      themePill,
      soundPill));
}

/* ================= router ================= */

function applyTheme(profile) {
  // any legacy saved theme id maps to the day board
  document.documentElement.dataset.theme = profile.theme === 'ratri' ? 'ratri' : '';
}

function ticker() {
  const parts = SUTRAS.map(s =>
    `<span class="t-deva">${s.deva}</span>&nbsp;&nbsp;${s.iast} — “${s.meaning}”<span class="t-sep">✦</span>`).join('');
  return el('div', { class: 'ticker', 'aria-hidden': 'true' },
    el('span', { class: 'ticker-track', html: parts + parts }));
}

function dock(profile) {
  const here = location.hash || '#/';
  const items = [
    { ico: 'path', to: '#/', label: 'the path', active: here === '#/' || here === '#' },
    { ico: 'bolt', to: '#/arena/sangama', label: 'Saṅgama arena', active: here.startsWith('#/arena') },
    { ico: 'lamp', to: '#/sandhya', label: 'daily sādhanā', center: true, active: here.startsWith('#/sandhya') },
    { ico: 'library', to: '#/kosha', label: 'Sūtra Kośa', active: here.startsWith('#/kosha') },
    { ico: 'journey', to: '#/profile', label: 'your journey', active: here.startsWith('#/profile') },
  ];
  return el('div', { class: 'dock', role: 'navigation', 'aria-label': 'main' },
    ...items.map(it => el('button', {
      class: `dock-btn ${it.center ? 'dock-center' : ''} ${it.active && !it.center ? 'is-active' : ''}`,
      title: it.label, 'aria-label': it.label,
      onclick: () => { location.hash = it.to; },
    }, el('span', { class: 'icon', html: icon(it.ico) }))));
}

function route() {
  const profile = currentProfile();
  if (!profile) { document.documentElement.dataset.theme = ''; showGate(); return; }
  applyTheme(profile);
  setSoundEnabled(profile.sound);

  transition(() => {
    if (view) { view.destroy?.(); view = null; }
    const hash = location.hash || '#/';
    const parts = hash.slice(2).split('/').filter(Boolean);

    const shell = el('div', { class: 'shell' });
    const content = el('div', { class: 'view-enter' });
    shell.append(topbar(profile), ticker(), content);
    app.replaceChildren(shell, dock(profile));
    window.scrollTo(0, 0);

    const back = (label = '← the path') =>
      el('span', { class: 'backlink', onclick: () => { location.hash = '#/'; } }, label);

    if (parts.length === 0) {
      view = mountHome(content, { profile });
    } else if (parts[0] === 't' && parts[1]) {
      const tech = getTechnique(parts[1]);
      if (!tech) { location.hash = '#/'; return; }
      content.append(back());
      view = mountTechnique(content, { tech, profile, tab: parts[2] || 'learn' });
    } else if (parts[0] === 'kosha') {
      content.append(back());
      view = mountKosha(content);
    } else if (parts[0] === 'profile') {
      content.append(back());
      view = mountProfile(content, { profile });
    } else if (parts[0] === 'arena' && parts[1] === 'sangama') {
      content.append(back());
      content.append(el('div', { style: 'height:14px;' }));
      view = mountArena(content, { tech: null, profile });
    } else if (parts[0] === 'sandhya') {
      content.append(back());
      view = mountSandhya(content, { profile });
    } else {
      location.hash = '#/';
    }
  });
}

/* ================= daily sādhanā ================= */

function mountSandhya(container, { profile }) {
  const picks = dailyPicks(profile, 3);
  const queue = [];
  for (let i = 0; i < 12; i++) {
    const tech = picks[i % picks.length];
    const band = Math.min(techRecord(profile, tech.id).maxBand, 4);
    queue.push({ tech, band: ri(1, band) });
  }
  container.append(
    el('div', { style: 'text-align:center;margin:14px 0 14px;' },
      el('div', { class: 'eyebrow' }, 'daily sādhanā · दैनिक साधना'),
      el('h1', { style: 'font-size:30px;margin-top:4px;' }, 'Twelve problems, one sitting'),
      el('p', { class: 'muted tiny' }, 'Drawn from the techniques that need you most today.')));

  return mountPractice(container, {
    tech: picks[0], profile, queue,
    onComplete({ correct, total }) {
      const first = completeDaily(profile);
      if (first) { chimeLevel(); rangoliRain({ bursts: 5 }); questEvent(profile, 'sadhana', 1); }
      const swan = hamsaEl({ size: 100, pose: first ? 'celebrate' : 'idle' });
      swan.style.margin = '0 auto';
      container.replaceChildren(
        el('div', { class: 'arena-result pop-in', style: 'text-align:center;margin-top:34px;' },
          swan,
          el('div', { class: 'eyebrow' }, 'sādhanā complete'),
          el('h2', {}, first ? 'The lamp is lit 🪔' : 'Practised again — strength upon strength'),
          el('p', { class: 'muted' }, `${correct} of ${total} answered truly.`,
            first ? ` Day streak: ${profile.daily.streak} · +50 xp` : ''),
          el('button', { class: 'btn primary', style: 'margin-top:16px;', onclick: () => { location.hash = '#/'; } }, 'Back to the path')));
    },
  });
}

/* ================= boot ================= */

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
boot();
