/* Small shared utilities */

/* CanvasRenderingContext2D.roundRect polyfill — Safari < 16 lacks it,
   which left every simulation canvas silently blank. Runs on first import. */
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.max(0, Math.min(Number(r) || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  };
}

export const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const pad = (n, w) => String(n).padStart(w, '0');
export const digitsOf = (n) => String(n).split('').map(Number);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/** el('div', {class:'card', onclick: fn}, child1, 'text', ...) */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined) node.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined) continue;
    node.append(c.nodeType ? c : document.createTextNode(c));
  }
  return node;
}

/** toast('text') or toast('title', { kind: 'badge'|'quest'|'level'|'goal', sub, ms }) */
export function toast(msg, opts = {}) {
  if (typeof opts === 'number') opts = { ms: opts };
  const { ms = 3200, kind = '', sub = '' } = opts;
  const root = document.getElementById('toast-root');
  if (!root) return;
  const t = el('div', { class: `toast ${kind ? 'toast-' + kind : ''}` },
    kind ? el('span', { class: 'toast-dot' }) : null,
    el('span', { class: 'toast-msg' }, msg),
    sub ? el('span', { class: 'toast-sub' }, sub) : null);
  root.append(t);
  setTimeout(() => { t.classList.add('out'); }, ms - 300);
  setTimeout(() => t.remove(), ms);
}

export function xpBurst(x, y, amount) {
  const f = el('div', { class: 'xp-float' }, `+${amount} XP`);
  f.style.left = `${x}px`;
  f.style.top = `${y}px`;
  document.body.append(f);
  setTimeout(() => f.remove(), 1150);
}

export function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export const fmtMs = (ms) => `${(ms / 1000).toFixed(1)}s`;
