/**
 * Arcade juice — one full-screen canvas for particles (sparks, confetti,
 * shockwave rings, coins) plus DOM pop-text, screen shake and flashes.
 * The canvas loop only runs while something is alive.
 */
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const PALETTE = ['#ffb703', '#fb8500', '#ef476f', '#06d6a0', '#118ab2', '#8338ec', '#ffd166', '#ffffff'];

let cv = null, ctx = null, parts = [], rings = [], running = false, dpr = 1;

function ensure() {
  if (cv && document.body.contains(cv)) return;
  cv = document.createElement('canvas');
  cv.className = 'ax-canvas';
  cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  ctx = cv.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
}
function resize() {
  if (!cv) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function loop() {
  if (!parts.length && !rings.length) { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); return; }
  running = true;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.t += 1 / 60;
    const k = r.t / r.life;
    if (k >= 1) { rings.splice(i, 1); continue; }
    ctx.beginPath();
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = 1 - k;
    ctx.lineWidth = r.w * (1 - k) + 1;
    ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 3)), 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= 1 / 60;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag;
    p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    const a = Math.min(1, p.life / p.fade);
    ctx.globalAlpha = a;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 0.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-p.vx * 2.2, -p.vy * 2.2); ctx.stroke();
    } else if (p.kind === 'coin') {
      const sx = Math.abs(Math.cos(p.rot * 2));
      ctx.scale(sx || 0.1, 1);
      ctx.fillStyle = '#ffb703'; ctx.strokeStyle = '#17121f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.28, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'star') {
      ctx.fillStyle = p.color; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const rr = k % 2 ? p.size * 0.45 : p.size; const ang = (k / 10) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(loop);
}
function kick() { if (!running) requestAnimationFrame(loop); }

/** Radial burst of sparks + confetti from a point. */
export function burst(x, y, { n = 26, colors = PALETTE, power = 1, kinds = ['spark', 'confetti', 'star'] } = {}) {
  if (reduced()) return;
  ensure();
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const v = (3 + Math.random() * 7) * power;
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    parts.push({
      kind, x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 2 * power,
      g: kind === 'spark' ? 0.08 : 0.18, drag: kind === 'spark' ? 0.94 : 0.975,
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      size: kind === 'star' ? 6 + Math.random() * 6 : 4 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 0.7 + Math.random() * 0.7, fade: 0.4,
    });
  }
  if (parts.length > 400) parts.splice(0, parts.length - 400);
  kick();
}

export function ring(x, y, { color = '#ffb703', r1 = 120, life = 0.5, w = 10 } = {}) {
  if (reduced()) return;
  ensure();
  rings.push({ x, y, r0: 8, r1, life, t: 0, color, w });
  kick();
}

/** Coins spray up from a point and fall. */
export function coinShower(x, y, n = 14) {
  if (reduced()) return;
  ensure();
  for (let i = 0; i < n; i++) {
    parts.push({ kind: 'coin', x, y, vx: (Math.random() - 0.5) * 9, vy: -6 - Math.random() * 8, g: 0.35, drag: 0.99,
      rot: Math.random() * 6, vr: 0.15 + Math.random() * 0.2, size: 7 + Math.random() * 4, color: '#ffb703', life: 1.6, fade: 0.4 });
  }
  kick();
}

/** Confetti rain over the whole screen. */
export function confetti(n = 140) {
  if (reduced()) return;
  ensure();
  for (let i = 0; i < n; i++) {
    parts.push({ kind: Math.random() < 0.2 ? 'star' : 'confetti', x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.5,
      vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, g: 0.05, drag: 0.995,
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, size: 7 + Math.random() * 7,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)], life: 3 + Math.random() * 1.5, fade: 0.8 });
  }
  kick();
}

export function centerOf(node) {
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Floating text ("+300", "PERFECT!", "x3 COMBO"). */
export function popText(x, y, text, { cls = '', ms = 900 } = {}) {
  const n = document.createElement('div');
  n.className = `ax-pop ${cls}`;
  n.textContent = text;
  n.style.left = `${x}px`; n.style.top = `${y}px`;
  document.body.append(n);
  setTimeout(() => n.remove(), ms);
}

/** Big centre-screen callout: "ROUND 2", "FEVER!", "K.O." */
export function callout(text, { cls = '', ms = 1100, sub = '' } = {}) {
  document.querySelectorAll('.ax-callout').forEach(o => o.remove());   // one voice at a time
  const n = document.createElement('div');
  n.className = `ax-callout ${cls}`;
  n.innerHTML = `<span class="ax-callout-main"></span>${sub ? '<span class="ax-callout-sub"></span>' : ''}`;
  n.firstChild.textContent = text;
  if (sub) n.lastChild.textContent = sub;
  document.body.append(n);
  setTimeout(() => n.remove(), ms);
  return n;
}

export function shakeEl(node, strength = 1) {
  if (!node || reduced()) return;
  const s = 8 * strength;
  node.animate([
    { transform: 'translate(0,0)' }, { transform: `translate(${-s}px,${s / 2}px)` }, { transform: `translate(${s}px,${-s / 2}px)` },
    { transform: `translate(${-s / 2}px,${-s / 3}px)` }, { transform: `translate(${s / 2}px,${s / 3}px)` }, { transform: 'translate(0,0)' },
  ], { duration: 320, easing: 'ease-out' });
}

export function flash(color = '#fff', ms = 160) {
  if (reduced()) return;
  const n = document.createElement('div');
  n.className = 'ax-flash';
  n.style.background = color;
  document.body.append(n);
  n.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }).onfinish = () => n.remove();
}

export function clearFx() { parts = []; rings = []; document.querySelectorAll('.ax-pop,.ax-callout').forEach(n => n.remove()); }
