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

  /* navigation & ui */
  home: S(U('M4 10.5 12 4l8 6.5V20H4z') + '<path d="M4 10.5 12 4l8 6.5V20h-5.2v-5.5H9.2V20H4z"/>'),
  path: S('<circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="6" r="2.4"/><path d="M8.4 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.6"/>'),
  chart: S(U('M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z') + '<path d="M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z"/>'),
  medal: S(UC(12, 14.5, 5.5) + '<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 3 12 9l3.5-6"/><path d="m12 12.4.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" fill="currentColor" stroke="none"/>'),
  settings: S('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>'),
  search: S('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  chevDown: S('<path d="m6 9.5 6 6 6-6"/>'),
  chevRight: S('<path d="m9.5 6 6 6-6 6"/>'),
  arrowRight: S('<path d="M4.5 12h15M13.5 6l6 6-6 6"/>'),
  arrowLeft: S('<path d="M19.5 12h-15M10.5 6l-6 6 6 6"/>'),
  clock: S(UC(12, 12, 9) + '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.3 2"/>'),
  calendar: S(U('M4 9h16v11H4z') + '<rect x="4" y="5" width="16" height="15" rx="2.6"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4"/>'),
  moon: S(U('M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z') + '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
  sun: S(UC(12, 12, 4.2) + '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5"/>'),
  plus: S('<path d="M12 5v14M5 12h14"/>'),
  flag: S(U('M6 4h12l-2.5 4.5L18 13H6z') + '<path d="M6 21V4h12l-2.5 4.5L18 13H6"/>'),
  bulb: S(U('M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2h5c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z') + '<path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2h5c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"/><path d="M9.8 19h4.4M10.6 21.5h2.8"/>'),
  starFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2.8 2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3L2.9 9.4l6.3-.8z"/></svg>',
  flameFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 22c-4.2 0-7.2-2.8-7.2-6.6 0-2.9 1.8-4.8 3.3-6.6 1-1.2 2.1-2.7 2.6-5 .1-.5.7-.7 1.1-.4 2.9 2 7.4 6.6 7.4 12 0 3.800-3 6.600-7.200 6.600zm0-3.100c1.700 0 2.900-1.100 2.900-2.700 0-1.500-1-2.700-2.900-4.300-1.900 1.600-2.900 2.800-2.900 4.300 0 1.600 1.200 2.700 2.900 2.700z"/></svg>',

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

/** VSM logo — amber tile, one unbroken kolam stroke, a single bindu. */
export function logoMark(size = 44) {
  return `
<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <rect x="2" y="2" width="60" height="60" rx="17" fill="#ffb703"/>
  <path d="M19 43 V27 Q19 19 27 19 H38 Q46 19 46 27 V35 Q46 43 38 43 H29"
        stroke="#1a1625" stroke-width="6" stroke-linecap="round" fill="none"/>
  <circle cx="20.500" cy="48.500" r="4" fill="#1a1625"/>
</svg>`;
}

export function logoLockup(size = 84) {
  return logoMark(size);
}
