/**
 * VSM icon system v2 — duotone. Each icon is a soft fill of the same
 * color at 15% beneath crisp 2.4px rounded strokes. Modern, warm,
 * unmistakably one family. All currentColor — they tint anywhere.
 */

const S = (inner) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
/* duotone underlay: fill, no stroke */
const U = (d) => `<path d="${d}" fill="currentColor" fill-opacity="0.15" stroke="none"/>`;
const UC = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="currentColor" fill-opacity="0.15" stroke="none"/>`;

const ICONS = {
  /* modes */
  book: S(U('M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z') +
    '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5"/><path d="M9 8h6M9 12h4"/>'),
  play: S(UC(12, 12, 9) + '<circle cx="12" cy="12" r="9"/><path d="M10 8.6v6.8l5.4-3.4z" fill="currentColor" stroke="none"/>'),
  target: S(UC(12, 12, 9) + '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>'),
  cards: S(U('M3 6h11v14H5a2 2 0 0 1-2-2z') +
    '<rect x="3" y="6" width="11" height="14" rx="2.4"/><path d="M9 3.5h9.5a2 2 0 0 1 2 2V17"/><path d="m6.8 12.4 1.7 1.7 3.1-3.4"/>'),
  bolt: S(U('M13 2 5 13.2h5.4L10.5 22l8-11.2h-5.4z') + '<path d="M13 2 5 13.2h5.4L10.5 22l8-11.2h-5.4z"/>'),

  /* games */
  comet: S(UC(8, 16, 4.2) + '<circle cx="8" cy="16" r="4.2"/><path d="M11.5 12.5 21 3M14.5 8.5l4.2-1.6M15.4 13.1l3.2.4"/>'),
  steps: S(U('M3 21v-4h5v-4h5V9h5V5h3v16z') + '<path d="M3 21v-4h5v-4h5V9h5V5h3"/><path d="M3 21h18"/>'),
  yantra: S(UC(12, 12, 9) + '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.4"/><path d="M12 7.6 15.8 14H8.2z"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>'),
  eye: S(U('M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z') +
    '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  check: S('<path d="m4.5 12.5 5 5 10-11"/>'),

  /* status & rewards */
  lamp: S(U('M4.5 14h15c0 3-3.4 5.5-7.5 5.5S4.5 17 4.5 14z') +
    '<path d="M4.5 14h15c0 3-3.4 5.5-7.5 5.5S4.5 17 4.5 14z"/><path d="M12 11.5c-1.9-1.2-1.7-3.5 0-5 1.7 1.5 1.9 3.8 0 5z" fill="currentColor" stroke="none"/>'),
  star: S(U('m12 3.5 2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.1l-5.1 2.8 1.1-5.6L3.8 9.4l5.7-.7z') +
    '<path d="m12 3.5 2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.1l-5.1 2.8 1.1-5.6L3.8 9.4l5.7-.7z"/>'),
  gem: S(U('M7 4h10l4 5-9 11L3 9z') + '<path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18M9.5 9 12 20 14.5 9"/>'),
  spark: S('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.4 2.4M15.6 15.6 18 18M18 6l-2.4 2.4M8.4 15.6 6 18"/>'),
  flame: S(U('M12 21c-3.8 0-6.5-2.5-6.5-6 0-2.6 1.6-4.3 3-6 .9-1.1 1.9-2.4 2.4-4.5 2.6 1.6 7.6 5.9 7.6 10.5 0 3.5-2.7 6-6.5 6z') +
    '<path d="M12 21c-3.8 0-6.5-2.5-6.5-6 0-2.6 1.6-4.3 3-6 .9-1.1 1.9-2.4 2.4-4.5 2.6 1.6 7.6 5.9 7.6 10.5 0 3.5-2.7 6-6.5 6z"/>'),
  lock: S(U('M5.5 10.5h13V20a0 0 0 0 1 0 0h-13z') + '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.4"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
  refresh: S('<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3.5V7h-3.5"/>'),
  trophy: S(U('M8 4h8v5a4 4 0 0 1-8 0z') + '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H4.5c0 3 1.5 4.8 3.5 5M16 5h3.5c0 3-1.5 4.8-3.5 5"/><path d="M12 13v3.5M8.5 20.5h7"/>'),
  quest: S(U('M5 3h14v18l-7-4-7 4z') + '<path d="M5 3h14v18l-7-4-7 4z"/><path d="M9 8.5h6M9 12h4"/>'),

  /* chrome */
  library: S(U('M2.5 8 12 3l9.5 5v0h-19z') + '<path d="M4 21V8M9 21V8M15 21V8M20 21V8"/><path d="M2.5 8 12 3l9.5 5"/><path d="M2.5 21h19"/>'),
  journey: S(UC(12, 8, 3.6) + '<circle cx="12" cy="8" r="3.6"/><path d="M5 20.5c.8-3.8 3.6-5.7 7-5.7s6.2 1.9 7 5.7"/>'),
  sound: S(U('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z') + '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),
  mute: S(U('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z') + '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>'),
  palette: S(U('M12 3a9 9 0 1 0 0 18c1.5 0 2.2-.9 2.2-2 0-1.3-1-1.8-1-3 0-1.3 1-2 2.4-2H18a4 4 0 0 0 4-4c0-4-4.5-7-10-7z') +
    '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2.2-.9 2.2-2 0-1.3-1-1.8-1-3 0-1.3 1-2 2.4-2H18a4 4 0 0 0 4-4c0-4-4.5-7-10-7z"/><circle cx="8" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="13" cy="7.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="7.5" cy="13.5" r="1.2" fill="currentColor" stroke="none"/>'),
  back: S('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
  brain: S('<path d="M9.5 21V6.5A3.5 3.5 0 0 1 13 3c1.6 0 3 1 3.4 2.5C18.4 6 20 7.6 20 9.7c0 .9-.3 1.8-.8 2.4.5.7.8 1.5.8 2.4 0 2.2-1.7 3.9-3.8 4.2"/><path d="M9.5 6.5C7.6 6.7 6 8.3 6 10.3c0 .8.2 1.5.7 2.1-.4.6-.7 1.4-.7 2.2 0 2 1.6 3.6 3.5 3.9"/><path d="M13 9.5h3M13 14h2.5"/>'),
  ghost: S(U('M5 21V10a7 7 0 0 1 14 0v11l-2.8-2-2.6 2-2.6-2-2.6 2z') +
    '<path d="M5 21V10a7 7 0 0 1 14 0v11l-2.8-2-2.6 2-2.6-2-2.6 2z"/><circle cx="9.5" cy="10.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="14.5" cy="10.5" r="1.2" fill="currentColor" stroke="none"/>'),
};

export function icon(name) {
  return ICONS[name] || ICONS.spark;
}

/** VSM logo — indigo tile, one unbroken gradient kolam knot, gold bindu. */
export function logoMark(size = 44) {
  return `
<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <rect x="4" y="4" width="56" height="56" rx="14" fill="#ffb703" stroke="#17121f" stroke-width="4"/>
  <path d="M17 44 V26 Q17 18 25 18 H39 Q47 18 47 26 V36 Q47 44 39 44 H28"
        stroke="#17121f" stroke-width="6" stroke-linecap="round" fill="none"/>
  <circle cx="20" cy="50" r="4.5" fill="#17121f"/>
</svg>`;
}

export function logoLockup(size = 84) {
  return logoMark(size);
}
