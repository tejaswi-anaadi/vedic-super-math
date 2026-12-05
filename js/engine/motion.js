/**
 * Motion core — route transitions, staggered mounts, count-ups,
 * rangoli particle bursts, XP flight. All juice lives here.
 */

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- route transition ----------
   Renders synchronously; entrance polish comes from the CSS spring
   classes (.view-enter etc). startViewTransition was tried and dropped:
   async render callbacks race when boot + hashchange both route. */
export function transition(render) {
  render();
}

/* ---------- staggered entrance for a list of elements ---------- */
export function stagger(els, { base = 0, step = 55, cls = 'rise-in', cap = 650 } = {}) {
  els.forEach((el, i) => {
    el.classList.add(cls);
    el.style.animationDelay = `${Math.min(base + i * step, cap)}ms`;
  });
}

/* ---------- count-up a number inside an element ---------- */
export function countUp(el, to, { from = 0, ms = 700, suffix = '' } = {}) {
  if (reduced()) { el.textContent = `${to}${suffix}`; return; }
  const t0 = performance.now();
  function tick(now) {
    const t = Math.min((now - t0) / ms, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = `${Math.round(from + (to - from) * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* ---------- rangoli burst: kolam dots + tiny triangles ---------- */
const FX_COLORS = ['#f59e0b', '#0e9488', '#ec4899', '#6d5bd0', '#c9a227', '#f97316'];

export function rangoliBurst(x, y, { count = 22, power = 1, colors = FX_COLORS } = {}) {
  if (reduced()) return;
  const root = document.getElementById('fx-root');
  for (let i = 0; i < count; i++) {
    const isDot = Math.random() < 0.7;
    const p = document.createElement('div');
    const c = colors[Math.floor(Math.random() * colors.length)];
    const size = 5 + Math.random() * 7;
    if (isDot) {
      p.className = 'fx-dot';
      p.style.cssText = `width:${size}px;height:${size}px;background:${c};`;
    } else {
      p.className = 'fx-tri';
      p.style.cssText = `border-left:${size * 0.7}px solid transparent;border-right:${size * 0.7}px solid transparent;border-bottom:${size * 1.2}px solid ${c};`;
    }
    // radial symmetry with jitter — rangoli, not random splatter
    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const v = (90 + Math.random() * 140) * power;
    const vx = Math.cos(ang) * v, vy = Math.sin(ang) * v - 60 * power;
    p.style.left = `${x}px`; p.style.top = `${y}px`;
    root.append(p);
    const spin = (Math.random() - 0.5) * 720;
    const dur = 700 + Math.random() * 500;
    p.animate([
      { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
      { transform: `translate(${vx * 0.7}px, ${vy * 0.7 + 40}px) rotate(${spin * 0.6}deg) scale(1)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${vx}px, ${vy + 160}px) rotate(${spin}deg) scale(0.6)`, opacity: 0 },
    ], { duration: dur, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' }).onfinish = () => p.remove();
  }
}

/** Full-screen celebration (PB, lamp lit, level up). */
export function rangoliRain({ bursts = 5 } = {}) {
  if (reduced()) return;
  const w = window.innerWidth;
  for (let i = 0; i < bursts; i++) {
    setTimeout(() => rangoliBurst(w * (0.15 + Math.random() * 0.7), window.innerHeight * 0.3, { count: 26, power: 1.4 }), i * 180);
  }
}

/* ---------- XP flight: golden dots fly from (x,y) to the XP pill ---------- */
export function xpFlight(x, y, amount) {
  const root = document.getElementById('fx-root');
  const target = document.querySelector('[data-xp-pill]');
  // floating "+N xp" label
  const f = document.createElement('div');
  f.className = 'xp-float';
  f.textContent = `+${amount} XP`;
  f.style.left = `${x}px`; f.style.top = `${y}px`;
  document.body.append(f);
  setTimeout(() => f.remove(), 1050);
  if (reduced() || !target) return;
  const r = target.getBoundingClientRect();
  const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
  const n = Math.min(3 + Math.floor(amount / 8), 7);
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    d.className = 'fx-dot';
    d.style.cssText = `width:9px;height:9px;background:#f5b00b;left:${x}px;top:${y}px;box-shadow:0 0 8px rgba(245,176,11,0.8);`;
    root.append(d);
    const midX = x + (Math.random() - 0.5) * 120, midY = y - 60 - Math.random() * 60;
    d.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${midX - x}px, ${midY - y}px) scale(1.2)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${tx - x}px, ${ty - y}px) scale(0.5)`, opacity: 0.9 },
    ], { duration: 650 + i * 70, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' }).onfinish = () => {
      d.remove();
      if (i === n - 1 && target.animate) {
        target.animate([
          { transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' },
        ], { duration: 260, easing: 'cubic-bezier(0.34,1.56,0.64,1)' });
      }
    };
  }
}

/* ---------- gentle screen shake (arena streak break) ---------- */
export function shake(el, px = 5) {
  if (reduced()) return;
  el.animate([
    { transform: 'translateX(0)' }, { transform: `translateX(-${px}px)` },
    { transform: `translateX(${px}px)` }, { transform: 'translateX(0)' },
  ], { duration: 280, iterations: 1 });
}
