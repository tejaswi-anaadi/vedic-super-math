/**
 * Realms — the six units of the course. Each realm owns a contiguous
 * slice of the technique sequence (by `order`). `from` is the index of
 * its first technique in the sorted list. Titles follow the original
 * board labels; only presentation metadata is added here.
 */

import { TECHNIQUES } from './techniques.js';

export const REALMS = [
  { id: 'adhara',   name: 'Number Sense', sk: 'Ādhāra',   from: 0,  blurb: 'Warm up the mind: add, subtract and check from left to right.' },
  { id: 'gati',     name: 'Patterns',     sk: 'Gati',     from: 4,  blurb: 'Fast multiplication patterns and squares you can see at a glance.' },
  { id: 'nikhilam', name: 'Base Magic',   sk: 'Nikhilaṁ', from: 10, blurb: 'Measure numbers from a base and let the complements do the work.' },
  { id: 'urdhva',   name: 'The Loom',     sk: 'Ūrdhva',   from: 15, blurb: 'Vertically and crosswise — one weave for any multiplication.' },
  { id: 'bhaga',    name: 'Division',     sk: 'Bhāga',    from: 17, blurb: 'Divide in a single line, with remainders that fall out naturally.' },
  { id: 'ghana',    name: 'Cubes & Roots', sk: 'Ghana',   from: 19, blurb: 'Cubes, square roots and cube roots — read straight off the digits.' },
];

export const ORDERED = [...TECHNIQUES].sort((a, b) => a.order - b.order);

/** [{...realm, techniques:[…]}] in course order. */
export function realmList() {
  return REALMS.map((r, i) => ({
    ...r,
    n: i + 1,
    techniques: ORDERED.slice(r.from, REALMS[i + 1] ? REALMS[i + 1].from : ORDERED.length),
  }));
}

export function realmOf(tid) {
  return realmList().find(r => r.techniques.some(t => t.id === tid)) || null;
}
