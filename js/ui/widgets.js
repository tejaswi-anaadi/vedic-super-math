/**
 * Small shared UI pieces: progress ring, star row, step pips.
 */

import { el } from '../engine/util.js';
import { icon } from './icons.js';
import { LOOP } from '../engine/state.js';

/** Circular progress. `inner` is a node or string placed in the centre. */
export function ring(pct, { size = 72, stroke = 7, inner = null, color = null } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  const wrap = el('div', { class: 'ring', style: `width:${size}px;height:${size}px;${color ? `--ring:${color};` : ''}` });
  wrap.innerHTML = `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
  <circle class="trk" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
  <circle class="val" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"
          stroke-dasharray="${c}" stroke-dashoffset="${c}"/>
</svg>`;
  const val = wrap.querySelector('.val');
  // animate from empty on mount
  requestAnimationFrame(() => requestAnimationFrame(() => { val.style.strokeDashoffset = String(c * (1 - p / 100)); }));
  wrap.setPct = (np) => { val.style.strokeDashoffset = String(c * (1 - Math.max(0, Math.min(100, np)) / 100)); };
  if (inner !== null) wrap.append(el('div', { class: 'ring-in' }, inner));
  return wrap;
}

export function starRow(n, max = 3) {
  return el('span', { class: 'stars', role: 'img', 'aria-label': `${n} of ${max} stars` },
    Array.from({ length: max }, (_, i) => el('span', { class: `icon ${i < n ? 'on' : ''}`, html: icon('starFill') })));
}

/** Five pips for the Understand → Watch → Practise → Play → Race loop. */
export function stepPips(steps, { next = null, dark = false } = {}) {
  const done = LOOP.filter(k => steps[k]).length;
  return el('span', { class: `pips ${dark ? 'on-dark' : ''}`, role: 'img', 'aria-label': `${done} of 5 steps done` },
    LOOP.map(k => el('i', { class: steps[k] ? 'on' : k === next ? 'now' : '' })));
}

export const MODE_LABEL = { learn: 'Understand', canvas: 'Watch', practice: 'Practise', play: 'Play', arena: 'Race' };
export const MODE_ICON = { learn: 'book', canvas: 'play', practice: 'target', play: 'cards', arena: 'bolt' };
