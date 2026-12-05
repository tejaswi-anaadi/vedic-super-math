/**
 * Library — the Sūtra Kośa. All sixteen sūtras and thirteen sub-sūtras,
 * searchable, with the techniques each one governs in this app.
 * Names, order and meanings come straight from data/sutras.js.
 */

import { el } from '../engine/util.js';
import { SUTRAS, SUB_SUTRAS } from '../data/sutras.js';
import { TECHNIQUES } from '../data/techniques.js';
import { icon } from '../ui/icons.js';

const fold = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function mountKosha(container) {
  let set = 'sutras', query = '';

  const head = el('div', { class: 'page-head' },
    el('div', { class: 'eyebrow' }, 'Sūtra Kośa · सूत्रकोश'),
    el('h1', { style: 'margin-top:6px;' }, 'The sūtra library'),
    el('p', { style: 'max-width:680px;' },
      'The sixteen sūtras and thirteen sub-sūtras of Bharati Krishna Tirtha’s Vedic Mathematics. Tap a technique to start learning it.'));

  const input = el('input', { type: 'search', placeholder: 'Search by name, meaning or technique', 'aria-label': 'search the library' });
  const segSutra = el('button', { onclick: () => { set = 'sutras'; render(); } }, 'Sūtras', el('span', { class: 'count' }, String(SUTRAS.length)));
  const segSub = el('button', { onclick: () => { set = 'subs'; render(); } }, 'Sub-sūtras', el('span', { class: 'count' }, String(SUB_SUTRAS.length)));
  const toolbar = el('div', { class: 'toolbar' },
    el('div', { class: 'search' }, el('span', { class: 'icon', html: icon('search') }), input),
    el('div', { class: 'seg', role: 'tablist' }, segSutra, segSub));

  const grid = el('div', { class: 'kosha-grid' });
  const foot = el('p', { class: 'tiny faint', style: 'margin:26px auto 0;text-align:center;max-width:620px;' },
    'Names, order and meanings follow the source books of this project (Fundamental & Vedic Mathematics; Vedic Mathematics Fun, App. C–D). ',
    'The sources print the names without diacritics; the IAST and Devanāgarī shown are the standard forms of the same names. ',
    'If you find a discrepancy with the source texts, it is ours to correct.');

  function card(s) {
    const used = TECHNIQUES.filter(t => t.sutraId === s.id);
    return el('div', { class: 'card tight kosha-item' },
      el('div', { class: 'num' }, String(s.n)),
      el('div', { style: 'flex:1;min-width:0;' },
        el('div', { class: 'deva' }, s.deva),
        el('div', { class: 'iast' }, s.iast),
        el('div', { class: 'meaning' }, `“${s.meaning}”`),
        s.apps ? el('div', { class: 'tiny faint', style: 'margin-top:6px;' }, s.apps) : null,
        s.note ? el('div', { class: 'tiny faint', style: 'margin-top:3px;font-style:italic;' }, s.note) : null,
        s.ocrNote ? el('div', { class: 'flag-note' }, s.ocrNote) : null,
        used.length ? el('div', { class: 'uses' },
          used.map(t => el('button', { class: 'use-pill', onclick: () => { location.hash = `#/t/${t.id}`; } },
            t.title, el('span', { class: 'icon', html: icon('chevRight') })))) : null));
  }

  function render() {
    segSutra.className = set === 'sutras' ? 'is-active' : '';
    segSub.className = set === 'subs' ? 'is-active' : '';
    const q = fold(query.trim());
    // a search looks across both lists so nothing is hidden behind a tab
    const pool = q ? [...SUTRAS, ...SUB_SUTRAS] : (set === 'sutras' ? SUTRAS : SUB_SUTRAS);
    const items = pool.filter(s => !q ||
      fold(`${s.iast} ${s.meaning} ${s.apps || ''} ${s.deva}`).includes(q) ||
      TECHNIQUES.some(t => t.sutraId === s.id && fold(t.title).includes(q)));
    grid.replaceChildren(...items.map(card));
    if (!items.length) grid.replaceChildren(el('div', { class: 'empty', style: 'grid-column:1/-1;' }, `Nothing matches “${query.trim()}”.`));
  }
  input.addEventListener('input', () => { query = input.value; render(); });

  container.append(head, toolbar, grid, foot);
  render();
  return { destroy() {} };
}
