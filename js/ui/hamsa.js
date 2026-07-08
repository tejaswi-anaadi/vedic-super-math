/**
 * The haṁsa — VSM's guide. The swan of discernment: in Indian thought,
 * the bird that separates milk from water — i.e. sees the essential
 * pattern inside the mixture. Geometric, elegant, never cartoonish.
 *
 * Pure SVG, three poses: 'idle' | 'think' | 'celebrate'
 */

export function hamsaSVG({ size = 80, pose = 'idle', flip = false } = {}) {
  const wing = pose === 'celebrate'
    ? 'M44 46 Q58 18 84 14 Q66 34 58 48 Q52 52 44 46Z'   // raised wing
    : 'M42 48 Q60 36 80 40 Q64 50 54 56 Q46 56 42 48Z';   // folded wing
  const head = pose === 'think'
    ? 'M30 34 Q24 22 32 16 Q42 12 44 22 L40 28'           // tilted
    : 'M32 36 Q24 20 34 14 Q44 10 45 20 L41 27';
  const sparkles = pose === 'celebrate'
    ? `<circle cx="86" cy="12" r="2.4" fill="#f59e0b"/>
       <circle cx="92" cy="24" r="1.8" fill="#ec4899"/>
       <circle cx="80" cy="4" r="1.6" fill="#0e9488"/>`
    : '';
  return `
<svg width="${size}" height="${size}" viewBox="0 0 100 80" xmlns="http://www.w3.org/2000/svg"
     style="${flip ? 'transform:scaleX(-1);' : ''}" aria-hidden="true">
  <!-- water line -->
  <path d="M8 66 Q24 62 40 66 T72 66 T98 66" fill="none" stroke="#bfdfdb" stroke-width="2.5" stroke-linecap="round"/>
  <!-- body -->
  <path d="M26 52 Q30 38 44 36 Q66 33 74 44 Q80 52 70 58 Q54 64 38 60 Q28 58 26 52Z"
        fill="#ffffff" stroke="#33275b" stroke-width="2.6" stroke-linejoin="round"/>
  <!-- wing -->
  <path d="${wing}" fill="#fdf3cf" stroke="#33275b" stroke-width="2.4" stroke-linejoin="round"/>
  <!-- neck + head -->
  <path d="${head}" fill="none" stroke="#33275b" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M33 35 Q28 24 36 17 Q43 13 44 21 Q44 25 40 27 L36 30 Q33 33 33 35Z" fill="#ffffff" stroke="none"/>
  <!-- beak -->
  <path d="M42 19 L52 22 L42 26 Z" fill="#f59e0b" stroke="#33275b" stroke-width="2" stroke-linejoin="round"/>
  <!-- eye -->
  <circle cx="39" cy="20" r="1.9" fill="#33275b"/>
  <!-- tilak: tiny gold bindu -->
  <circle cx="35.5" cy="16.5" r="1.3" fill="#c9a227"/>
  ${sparkles}
</svg>`;
}

/** Returns an element containing the haṁsa, optionally with a speech bubble. */
export function hamsaEl({ size = 80, pose = 'idle', flip = false, say = null, bubblePos = 'top' } = {}) {
  const wrap = document.createElement('div');
  wrap.style.position = 'relative';
  wrap.style.width = `${size}px`;
  wrap.innerHTML = hamsaSVG({ size, pose, flip });
  if (say) {
    const b = document.createElement('div');
    b.className = 'speech';
    b.textContent = say;
    if (bubblePos === 'top') { b.style.bottom = `${size - 6}px`; b.style.left = '40%'; }
    else { b.style.left = `${size + 8}px`; b.style.top = '0'; b.style.minWidth = '160px'; }
    wrap.append(b);
  }
  return wrap;
}

const TIPS = [
  'Every digit bows to 9 — only the last bows to 10.',
  'Don’t multiply the numbers. Multiply their shadows.',
  'A streak is just attention, repeated.',
  'Slow is smooth. Smooth becomes fast.',
  'The base is a friend you measure from.',
  'One more than the one before — that’s the whole secret of 75².',
];

export function randomTip() {
  return TIPS[Math.floor(Math.random() * TIPS.length)];
}
