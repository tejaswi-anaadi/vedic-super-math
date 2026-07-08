/**
 * Sūtra Kośa — the reference shelf. All sixteen sūtras and thirteen
 * sub-sūtras, with the techniques each one governs in this app.
 */

import { el } from '../engine/util.js';
import { SUTRAS, SUB_SUTRAS } from '../data/sutras.js';
import { TECHNIQUES } from '../data/techniques.js';

export function mountKosha(container) {
  const head = el('div', { style: 'max-width:720px;margin:26px auto 0;' },
    el('div', { class: 'eyebrow' }, 'sūtra kośa · सूत्रकोश'),
    el('h1', { style: 'font-size:34px;font-weight:350;margin-top:6px;' }, 'The Sixteen Threads'),
    el('p', { class: 'muted', style: 'margin-top:10px;' },
      'The sūtras of Bharati Krishna Tirtha’s Vedic Mathematics — sixteen aphorisms and thirteen sub-sūtras. ',
      'Names, order and meanings follow the source books of this project ',
      el('em', {}, '(Fundamental & Vedic Mathematics; Vedic Mathematics Fun, App. C–D)'),
      '. Techniques playable in this app are linked under their governing sūtra.'),
    el('p', { class: 'tiny muted', style: 'margin-top:8px;' },
      'The source PDFs print the names without diacritics; the IAST and Devanāgarī shown here are the standard forms of those same names. Two OCR slips in the printed lists are noted where they occur.'));

  function section(title, items) {
    const grid = el('div', { class: 'kosha-grid' });
    for (const s of items) {
      const used = TECHNIQUES.filter(t => t.sutraId === s.id);
      grid.append(el('div', { class: 'card tight kosha-item' },
        el('div', { class: 'num' }, String(s.n)),
        el('div', { style: 'flex:1;' },
          el('div', { class: 'deva' }, s.deva),
          el('div', { class: 'iast' }, s.iast),
          el('div', { class: 'meaning' }, `“${s.meaning}”`),
          s.apps ? el('div', { class: 'tiny muted', style: 'margin-top:5px;' }, s.apps) : null,
          s.note ? el('div', { class: 'tiny muted', style: 'margin-top:3px;font-style:italic;' }, s.note) : null,
          s.ocrNote ? el('div', { class: 'flag-note' }, s.ocrNote) : null,
          used.length ? el('div', { class: 'uses' },
            used.map(t => el('span', {
              class: 'use-pill', onclick: () => { location.hash = `#/t/${t.id}`; },
            }, `▸ ${t.title}`))) : null)));
    }
    return el('div', { style: 'margin-top:34px;' },
      el('h2', { style: 'font-size:22px;font-weight:400;color:var(--gold-bright);' }, title), grid);
  }

  container.append(head,
    el('div', { style: 'max-width:760px;margin:0 auto;' },
      section('The Sixteen Sūtras', SUTRAS),
      section('The Thirteen Sub-Sūtras', SUB_SUTRAS),
      el('p', { class: 'tiny muted', style: 'margin:30px 0 0;text-align:center;' },
        'Carried with care. If you find any discrepancy with the source texts, it is ours to correct — the tradition deserves exactness.')));

  return { destroy() {} };
}
