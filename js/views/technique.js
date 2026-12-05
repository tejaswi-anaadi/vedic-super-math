/**
 * Technique page.
 * Breadcrumb → hero (what it is, which sūtra, your mastery) → a five-step
 * stepper (Understand · Watch · Practise · Play · Race) that remembers
 * what you have finished and always points at the next step.
 */

import { el, toast } from '../engine/util.js';
import { getSutra, isSubSutra } from '../data/sutras.js';
import { realmOf } from '../data/realms.js';
import { masteryOf, starsOf, STAR_NAMES, stepsOf, nextStep, markStep, addXp, LOOP } from '../engine/state.js';
import { mountScene } from '../canvas/scenes.js';
import { mountPractice } from './practice.js';
import { mountArena } from './arena.js';
import { mountPlay } from './play.js';
import { icon } from '../ui/icons.js';
import { ring, starRow, MODE_LABEL, MODE_ICON } from '../ui/widgets.js';

const STEP_XP = 10;

export function mountTechnique(container, { tech, profile, tab = null }) {
  let sub = null;
  if (tab === 'match') tab = 'play';
  if (!LOOP.includes(tab)) tab = nextStep(profile, tech.id) || 'practice';

  const sutra = tech.sutraId ? getSutra(tech.sutraId) : null;
  const realm = realmOf(tech.id);

  /* ---------- breadcrumb ---------- */
  const crumbs = el('nav', { class: 'crumbs', 'aria-label': 'breadcrumb' },
    el('button', { onclick: () => { location.hash = '#/'; } }, el('span', { class: 'icon', html: icon('arrowLeft') }), 'Learn'),
    el('span', { class: 'sep' }, '/'),
    el('span', {}, `Realm ${realm.n} · ${realm.name}`));

  /* ---------- hero ---------- */
  const masterySlot = el('div', { class: 'hero-mastery' });
  function renderMastery() {
    const m = masteryOf(profile, tech.id), stars = starsOf(profile, tech.id);
    masterySlot.replaceChildren(
      ring(m, { size: 84, stroke: 8, inner: el('div', { class: 'ring-num' }, `${m}%`) }),
      el('div', {},
        starRow(stars),
        el('div', { class: 'hm-lbl' }, stars ? STAR_NAMES[stars] : 'Mastery')));
  }
  renderMastery();

  const hero = el('header', { class: 'tech-hero', style: `--tc:${tech.color};` },
    el('div', { style: 'min-width:0;' },
      el('div', { class: 'eyebrow' },
        `Technique ${tech.order} · ${!sutra ? 'Supporting skill (abhyāsa)' : isSubSutra(tech.sutraId) ? 'Sub-sūtra' : 'Sūtra'}`),
      el('h1', {}, tech.title),
      el('div', { class: 'subtitle' }, tech.subtitle),
      sutra ? el('div', { class: 'sutra-strip' },
        el('span', { class: 'deva' }, sutra.deva),
        el('span', { class: 'iast' }, sutra.iast),
        el('span', { class: 'meaning' }, `“${sutra.meaning}”`)) : null,
      tech.sutraNote ? el('div', { class: 'sutra-note' }, tech.sutraNote) : null),
    masterySlot);

  const modeRow = el('div', { class: 'mode-bar', role: 'tablist', 'aria-label': 'lesson steps' });
  const body = el('div', {});
  container.append(crumbs, hero, modeRow, body);

  const goTab = (id) => { location.hash = `#/t/${tech.id}/${id}`; };

  function renderModes() {
    const steps = stepsOf(profile, tech.id);
    const nx = nextStep(profile, tech.id);
    modeRow.replaceChildren(...LOOP.map((id, i) =>
      el('button', {
        class: `mode-seg ${id === tab ? 'is-active' : ''} ${steps[id] ? 'done' : ''} ${id === nx ? 'is-next' : ''}`,
        role: 'tab', 'aria-selected': id === tab ? 'true' : 'false',
        title: steps[id] ? `${MODE_LABEL[id]} — done` : MODE_LABEL[id],
        onclick: () => goTab(id),
      },
        el('span', { class: 'seg-node', html: steps[id] && id !== tab ? icon('check') : (id === tab ? icon(MODE_ICON[id]) : String(i + 1)) }),
        el('span', { class: 'seg-lbl' }, MODE_LABEL[id]))));
  }

  /** first completion of a lesson step earns a little XP */
  function complete(step, { reward = false } = {}) {
    const first = markStep(profile, tech.id, step);
    if (first && reward) {
      addXp(profile, STEP_XP);
      toast(`${MODE_LABEL[step]} complete`, { kind: 'quest', sub: `+${STEP_XP} XP` });
    }
    renderModes();
    renderMastery();
  }

  /* ---------- Understand: one idea per screen ---------- */
  function renderLearn() {
    let i = 0;
    const n = tech.learn.length;
    const flow = el('div', { class: 'learn-flow view-enter' });
    body.append(flow);

    function show() {
      const panel = tech.learn[i];
      const last = i === n - 1;
      flow.replaceChildren(
        el('div', { class: 'learn-progress' },
          el('div', { class: 'bar' }, el('i', { style: `width:${Math.round(((i + 1) / n) * 100)}%;` })),
          el('span', { class: 'lp-txt' }, `Idea ${i + 1} of ${n}`)),
        el('article', { class: 'card learn-panel rise-in' },
          el('h3', {}, panel.h),
          ...panel.p.map(p => el('p', { html: p })),
          panel.worked ? el('div', { class: 'worked', html: panel.worked.join('<br>') }) : null,
          panel.why ? el('div', { class: 'why' }, el('span', { class: 'icon', html: icon('bulb') }), el('span', {}, panel.why)) : null),
        el('div', { class: 'learn-nav' },
          el('button', { class: 'btn ghost', disabled: i === 0 ? '' : null, onclick: () => { i--; show(); } },
            el('span', { class: 'icon btn-ico', html: icon('arrowLeft') }), 'Back'),
          el('div', { class: 'learn-dots', 'aria-hidden': 'true' }, tech.learn.map((_, k) => el('i', { class: k === i ? 'on' : '' }))),
          el('button', {
            class: 'btn primary',
            onclick: () => {
              if (!last) { i++; show(); window.scrollTo({ top: flow.offsetTop - 90, behavior: 'smooth' }); return; }
              complete('learn', { reward: true });
              goTab('canvas');
            },
          }, last ? 'Watch it move' : 'Next', el('span', { class: 'icon btn-ico', html: icon('arrowRight') }))));
    }
    show();
  }

  function renderBody() {
    if (sub) { sub.destroy?.(); sub = null; }
    body.replaceChildren();
    renderModes();
    // the full sūtra note belongs to "Understand"; elsewhere keep the header short
    hero.classList.toggle('compact', tab !== 'learn');

    if (tab === 'learn') {
      renderLearn();
    } else if (tab === 'canvas') {
      const stage = el('div', { class: 'sim-wrap view-enter' });
      body.append(stage);
      sub = mountScene(stage, tech);
      stage.append(el('div', { class: 'next-step' },
        el('button', { class: 'btn primary', onclick: () => { complete('canvas', { reward: true }); goTab('practice'); } },
          'Start practising', el('span', { class: 'icon btn-ico', html: icon('arrowRight') }))));
    } else if (tab === 'practice') {
      sub = mountPractice(body, { tech, profile });
    } else if (tab === 'play') {
      sub = mountPlay(body, { tech, profile });
    } else if (tab === 'arena') {
      sub = mountArena(body, { tech, profile });
    }
  }

  /* ---------- progress events from the modes ---------- */
  const onSim = () => { if (tab === 'canvas') complete('canvas', { reward: true }); };
  const onWave = (e) => { if (e.detail?.tid === tech.id) complete('practice'); };
  const onGame = () => { if (tab === 'play') complete('play'); };
  const onArena = (e) => { if (e.detail?.tid === tech.id) complete('arena'); };
  const onXp = () => renderMastery();
  window.addEventListener('vsm:simdone', onSim);
  window.addEventListener('vsm:wavedone', onWave);
  window.addEventListener('vsm:gamedone', onGame);
  window.addEventListener('vsm:arenadone', onArena);
  window.addEventListener('vsm:xp', onXp);

  renderBody();

  return {
    destroy() {
      if (sub) sub.destroy?.();
      window.removeEventListener('vsm:simdone', onSim);
      window.removeEventListener('vsm:wavedone', onWave);
      window.removeEventListener('vsm:gamedone', onGame);
      window.removeEventListener('vsm:arenadone', onArena);
      window.removeEventListener('vsm:xp', onXp);
    },
  };
}
