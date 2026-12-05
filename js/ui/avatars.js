/**
 * Avatar medallions — eight geometric Indic motifs, one per learner.
 * Pure SVG: gradient disc + white motif. Elegant, never clip-art.
 */

const PALETTES = [
  ['#fbbf24', '#ea7c12'],   // surya gold
  ['#2dd4bf', '#0e9488'],   // peacock teal
  ['#a78bfa', '#6d5bd0'],   // royal violet
  ['#f9a8d4', '#ec4899'],   // lotus pink
  ['#93c5fd', '#2563eb'],   // river blue
  ['#fda4af', '#e11d48'],   // kumkum red
  ['#a3e635', '#65a30d'],   // leaf green
  ['#fcd34d', '#c9a227'],   // gold leaf
];

const MOTIFS = {
  mandala: `<circle cx="32" cy="32" r="12" fill="none" stroke="#fff" stroke-width="3"/>
    <circle cx="32" cy="32" r="4" fill="#fff"/>
    <g stroke="#fff" stroke-width="2.6" stroke-linecap="round">
      <path d="M32 12v6M32 46v6M12 32h6M46 32h6M18 18l4.2 4.2M41.8 41.8 46 46M46 18l-4.2 4.2M22.2 41.8 18 46"/></g>`,
  trikona: `<path d="M32 14 50 46H14z" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round"/>
    <circle cx="32" cy="36" r="4.4" fill="#fff"/>`,
  lotus: `<g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round">
    <path d="M32 44c-4-3-6-8-5-14 3 2 5 5 5 8 0-3 2-6 5-8 1 6-1 11-5 14z" fill="#fff" stroke="none"/>
    <path d="M14 40c4 5 11 8 18 8s14-3 18-8"/>
    <path d="M20 32c1 5 4 9 8 11M44 32c-1 5-4 9-8 11"/></g>`,
  shankha: `<path d="M32 14a13 13 0 0 1 13 13c0 8-6 14-13 19-7-5-13-11-13-19a13 13 0 0 1 13-13z" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M32 22a6.5 6.5 0 0 1 6.5 6.5C38.5 33 35 36 32 38.6 29 36 25.5 33 25.5 28.5A6.5 6.5 0 0 1 32 22z" fill="#fff"/>`,
  diya: `<path d="M16 36h32c0 7-7 11-16 11s-16-4-16-11z" fill="#fff"/>
    <path d="M32 31c-3.4-2.2-3-6.4 0-9 3 2.6 3.4 6.8 0 9z" fill="#fff"/>
    <circle cx="32" cy="33.5" r="1.6" fill="#fff"/>`,
  surya: `<circle cx="32" cy="32" r="9" fill="#fff"/>
    <g stroke="#fff" stroke-width="3.2" stroke-linecap="round">
      <path d="M32 11v7M32 46v7M11 32h7M46 32h7M17 17l5 5M42 42l5 5M47 17l-5 5M22 42l-5 5"/></g>`,
  mayura: `<path d="M32 50c0-16 4-28 10-34" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>
    <ellipse cx="40" cy="20" rx="8.5" ry="11" transform="rotate(28 40 20)" fill="none" stroke="#fff" stroke-width="3"/>
    <circle cx="41.5" cy="18.5" r="3.6" fill="#fff"/>`,
  tara: `<path d="m32 12 4.6 11.4L48 28l-11.4 4.6L32 44l-4.6-11.4L16 28l11.4-4.6z" fill="#fff"/>
    <circle cx="32" cy="28" r="3" fill="currentColor"/>`,
};

export const AVATAR_KEYS = Object.keys(MOTIFS);

let uid = 0;

export function avatarSVG(idx = 0, size = 44) {
  const i = ((idx % AVATAR_KEYS.length) + AVATAR_KEYS.length) % AVATAR_KEYS.length;
  const [c1, c2] = PALETTES[i];
  // unique gradient id per instance: the same avatar is drawn in several
  // places at once, and a shared id inside a hidden copy stops it painting
  const gid = `av${i}-${++uid}`;
  return `
<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
  <defs><linearGradient id="${gid}" x1="8" y1="8" x2="56" y2="56">
    <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
  </linearGradient></defs>
  <circle cx="32" cy="32" r="30" fill="url(#${gid})"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="2"/>
  <g color="${c2}">${MOTIFS[AVATAR_KEYS[i]]}</g>
</svg>`;
}

export function defaultAvatar(name = '') {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return h % AVATAR_KEYS.length;
}
