/**
 * Technique page v2 — a realm chamber.
 * Hero banner in the technique's hue · four big mode cards ·
 * Watch → Touch → Do → Race.
 */

import { el } from '../engine/util.js';
import { stagger } from '../engine/motion.js';
import { getSutra, isSubSutra } from '../data/sutras.js';
import { masteryOf, starsOf, STAR_NAMES } from '../engine/state.js';
import { mountScene } from '../canvas/scenes.js';
import { mountPractice } from './practice.js';
import { mountArena } from './arena.js';
import { mountPlay } from './play.js';
import { icon } from '../ui/icons.js';

const MODES = [
  { id: 'learn', ico: 'book', title: 'Understand' },
  { id: 'canvas', ico: 'play', title: 'Simulation' },
  { id: 'practice', ico: 'target', title: 'Practise' },
  { id: 'play', ico: 'cards', title: 'Play' },
  { id: 'arena', ico: 'bolt', title: 'Race' },
];

export function mountTechnique(container, { tech, profile, tab = 'learn' }) {
  let sub = null;

  const sutra = tech.sutraId ? getSutra(tech.sutraId) : null;
  const stars = starsOf(profile, tech.id);
  const mastery = masteryOf(profile, tech.id);

  const hero = el('div', { class: 'tech-hero', style: `background: ${tech.color};` },
    el('div', { class: 'eyebrow', style: 'color: rgba(255,255,255,0.85);' },
      `technique ${tech.order} · ${!sutra ? 'abhyāsa — supporting skill' : isSubSutra(tech.sutraId) ? 'sub-sūtra' : 'sūtra'}`),
    el('h1', {}, tech.title),
    el('div', { class: 'subtitle' }, tech.subtitle),
    sutra ? el('div', { class: 'sutra-strip' },
      el('span', { class: 'deva' }, sutra.deva),
      el('span', { class: 'iast' }, sutra.iast),
      el('span', { class: 'meaning' }, `“${sutra.meaning}”`)) : null,
    tech.sutraNote ? el('div', { class: 'tiny', style: 'margin-top:10px;opacity:0.92;max-width:420px;' }, '☞ ', tech.sutraNote) : null,
    el('div', { class: 'hero-mastery' },
      el('div', { style: 'font-family:var(--font-play);font-size:34px;font-weight:800;' }, `${mastery}%`),
      el('div', { class: 'tiny', style: 'opacity:0.9;' }, stars ? `★`.repeat(stars) + ` ${STAR_NAMES[stars]}` : 'mastery')));

  const modeRow = el('div', { class: 'mode-bar', role: 'tablist' });
  const body = el('div', {});
  container.append(hero, modeRow, body);
  stagger([hero, modeRow], { step: 70 });

  function renderModes() {
    modeRow.replaceChildren(...MODES.map(m =>
      el('button', {
        class: `mode-seg ${m.id === tab ? 'is-active' : ''}`,
        role: 'tab', 'aria-selected': m.id === tab ? 'true' : 'false',
        style: m.id === tab ? `--seg:${tech.color};` : '',
        onclick: () => { tab = m.id; location.hash = `#/t/${tech.id}/${m.id}`; },
      },
        el('span', { class: 'seg-ico icon', html: icon(m.ico) }),
        el('span', { class: 'seg-lbl' }, m.title))));
  }

  function renderBody() {
    if (sub) { sub.destroy?.(); sub = null; }
    body.replaceChildren();
    renderModes();

    if (tab === 'learn') {
      const flow = el('div', { class: 'learn-flow' });
      tech.learn.forEach((panel, i) => {
        flow.append(el('div', { class: 'card learn-panel' },
          el('div', { class: 'eyebrow', style: `color:${tech.color};margin-bottom:6px;` }, `idea ${i + 1} of ${tech.learn.length}`),
          el('h3', {}, panel.h),
          ...panel.p.map(p => el('p', { html: p })),
          panel.worked ? el('div', { class: 'worked', html: panel.worked.join('<br>') }) : null,
          panel.why ? el('div', { class: 'why' }, '∵ ', panel.why) : null));
      });
      flow.append(el('div', { style: 'text-align:center;margin-top:4px;' },
        el('button', { class: 'btn primary', onclick: () => { tab = 'canvas'; location.hash = `#/t/${tech.id}/canvas`; } },
          el('span', { class: 'icon btn-ico', html: icon('play') }), 'Now watch it move')));
      body.append(flow);
      stagger([...flow.children], { step: 90 });
    } else if (tab === 'canvas') {
      const stage = el('div', { class: 'sim-wrap view-enter' });
      body.append(stage);
      sub = mountScene(stage, tech);
      stage.append(el('div', { style: 'text-align:center;margin-top:18px;' },
        el('button', { class: 'btn primary', onclick: () => { tab = 'practice'; location.hash = `#/t/${tech.id}/practice`; } },
          el('span', { class: 'icon btn-ico', html: icon('target') }), 'I’m ready to practise')));
    } else if (tab === 'practice') {
      sub = mountPractice(body, { tech, profile });
    } else if (tab === 'play' || tab === 'match') {
      sub = mountPlay(body, { tech, profile });
    } else if (tab === 'arena') {
      sub = mountArena(body, { tech, profile });
    }
  }

  renderBody();

  return {
    setTab(t) { tab = t; renderBody(); },
    destroy() { if (sub) sub.destroy?.(); },
  };
}

function darken(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = 0.72;
  const r = Math.round((n >> 16) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}
