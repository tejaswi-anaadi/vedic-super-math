/**
 * The Simulation Theater v2 — numbers as physical, playful objects.
 *
 * Every scene is a short film in "beats": it autoplays on entry,
 * is scrubbable via kolam dots, and the number itself is manipulable.
 *
 * scene = {
 *   make(tech) -> state            // picks visual-friendly numbers
 *   captions(state) -> [html]      // one line per beat
 *   draw(g, state, bf, t)          // bf = beat float (beat index + progress)
 *   control?: {min, max, get, set} // ± stepper on the number
 * }
 */

import { ri, clamp, digitsOf, pad, el } from '../engine/util.js';

const INK = '#33275b', SOFT = '#8b80b0', GOLD = '#c9a227';
const SAFFRON = '#f59e0b', SAFFRON_D = '#c2620a';
const PEACOCK = '#0e9488', PEACOCK_D = '#0a6f66';
const LOTUS = '#ec4899', ROYAL = '#6d5bd0';

/* ---------------- drawing helpers ---------------- */

const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const back = (t) => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const seg = (bf, k) => clamp(bf - k, 0, 1); // progress of beat k

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

/** Chunky tile with a colored bottom edge — the app's physical signature. */
function tile(ctx, x, y, w, h, { fill = '#fff', edge = '#ddd2bc', stroke = INK, alpha = 1, pop = 1, r = 14 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const s = 0.7 + 0.3 * pop; // scale-in
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(s, s);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.fillStyle = edge;
  rr(ctx, x, y + 4, w, h, r); ctx.fill();
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = stroke;
  rr(ctx, x, y, w, h, r); ctx.stroke();
  ctx.restore();
}

function txt(ctx, s, x, y, { size = 30, color = INK, alpha = 1, font = '"Baloo 2", sans-serif', align = 'center', weight = 700 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
  ctx.restore();
}

function arrow(ctx, x1, y1, x2, y2, { alpha = 1, color = SAFFRON, curve = 0.25, width = 2.6 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  const mx = (x1 + x2) / 2 - (y2 - y1) * curve;
  const my = (y1 + y2) / 2 + (x2 - x1) * curve;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
  const ang = Math.atan2(y2 - my, x2 - mx);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 11 * Math.cos(ang - 0.45), y2 - 11 * Math.sin(ang - 0.45));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 11 * Math.cos(ang + 0.45), y2 - 11 * Math.sin(ang + 0.45));
  ctx.stroke();
  ctx.restore();
}

/** A digit tile that can fly from (x0,y0) to (x1,y1) with squash landing. */
function flyDigit(ctx, d, x0, y0, x1, y1, p, { color = '#fff', edge = '#ddd2bc', size = 60, alpha = 1 } = {}) {
  if (alpha <= 0.01 || p <= 0) return;
  const e = easeOut(p);
  const x = x0 + (x1 - x0) * e;
  const arc = -Math.sin(p * Math.PI) * 46;
  const y = y0 + (y1 - y0) * e + arc;
  const squash = p > 0.85 ? 1 - Math.sin((p - 0.85) / 0.15 * Math.PI) * 0.12 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 / squash, squash);
  ctx.translate(-x, -y);
  tile(ctx, x - size / 2, y - size / 2, size, size, { fill: color, edge, alpha, pop: 1, r: 12 });
  txt(ctx, String(d), x, y + 1, { size: size * 0.52, alpha });
  ctx.restore();
}

/* ============================================================
   1 · COMPLEMENT — digits bow to 9, the last bows to 10
   ============================================================ */

const complementScene = {
  make(tech) {
    return { n: ri(23, 88), base: 100, nines: tech.id === 'nines' };
  },
  control: {
    min: 11, max: 99,
    get: s => s.n,
    set: (s, v) => { s.n = (v % 10 === 0) ? v + 1 : v; },
  },
  captions(s) {
    const comp = s.base - s.n;
    if (s.nines) return [
      `<strong>${s.n} × 99.</strong> Watch — no multiplication will happen at all.`,
      `Left part: simply <strong>one less</strong> than ${s.n} → <strong>${s.n - 1}</strong>. <em>Ekanyūnena Pūrveṇa.</em>`,
      `Right part: the <strong>complement</strong> — each digit from 9, the last from 10 → <strong>${pad(comp, 2)}</strong>.`,
      `Snap them together: <strong>${s.n - 1}${pad(comp, 2)}</strong>. Two thoughts. Zero multiplying.`,
    ];
    return [
      `Meet <strong>${s.n}</strong>. Its base, <strong>${s.base}</strong>, floats above. The gap between them is the complement.`,
      `<em>All from 9…</em> each digit throws up its partner-to-<strong>9</strong>. <em>…the last from 10</em> — the final digit reaches for <strong>10</strong>.`,
      `The partners land in a row: <strong>${pad(comp, String(s.n).length)}</strong>. And see — ${s.n} + ${comp} = <strong>${s.base}</strong>, with never a borrow.`,
    ];
  },
  draw(g, s, bf, t) {
    const { ctx, w, h } = g;
    const ds = digitsOf(s.n);
    const comp = s.base - s.n;
    const cds = pad(comp, ds.length).split('').map(Number);
    const tw = 74, gap = 20;
    const totalW = ds.length * tw + (ds.length - 1) * gap;
    const x0 = w / 2 - totalW / 2;
    const yN = h * 0.66;
    const yC = h * 0.27;
    const bob = Math.sin(t * 1.5) * 3;

    // base halo — a soft arch
    txt(ctx, String(s.base), w / 2, h * 0.1, { size: 26, color: GOLD });
    ctx.save();
    ctx.strokeStyle = 'rgba(201,162,39,0.4)';
    ctx.setLineDash([1, 9]);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.95, h * 0.82, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
    ctx.restore();

    // the number's tiles
    ds.forEach((d, i) => {
      const x = x0 + i * (tw + gap);
      tile(ctx, x, yN + bob, tw, tw, { pop: 1 });
      txt(ctx, String(d), x + tw / 2, yN + tw / 2 + bob + 1, { size: 38 });
    });
    txt(ctx, s.nines ? `${s.n} × 99` : `${s.n}`, w / 2, yN + tw + 32 + bob, { size: 16, color: SOFT, font: 'Inter, sans-serif', weight: 600 });

    if (s.nines) {
      const p1 = back(seg(bf, 1));
      if (p1 > 0) {
        const lx = w * 0.24;
        tile(ctx, lx - 62, yC - 8, 124, 74, { fill: '#fff7e8', edge: '#eccd92', alpha: Math.min(p1, 1), pop: p1 });
        txt(ctx, String(s.n - 1), lx, yC + 30, { size: 40, color: SAFFRON_D, alpha: p1 });
        txt(ctx, `${s.n} − 1`, lx, yC - 26, { size: 13, color: SOFT, alpha: p1, font: 'Inter, sans-serif', weight: 600 });
      }
      const p2 = seg(bf, 2);
      if (p2 > 0) {
        const rx = w * 0.76;
        tile(ctx, rx - 62, yC - 8, 124, 74, { fill: '#effbf8', edge: '#bfe3dd', alpha: p2, pop: back(p2) });
        txt(ctx, pad(comp, 2), rx, yC + 30, { size: 40, color: PEACOCK_D, alpha: p2 });
        txt(ctx, `100 − ${s.n}`, rx, yC - 26, { size: 13, color: SOFT, alpha: p2, font: 'Inter, sans-serif', weight: 600 });
        ds.forEach((d, i) => {
          arrow(ctx, x0 + i * (tw + gap) + tw / 2, yN - 8 + bob, rx - 26 + i * 24, yC + 72, { alpha: p2 * 0.5, color: PEACOCK, curve: -0.12 });
        });
      }
      const p3 = seg(bf, 3);
      if (p3 > 0) {
        txt(ctx, `${s.n - 1} ${pad(comp, 2)}`, w / 2, h * 0.13 + 34, { size: 42, color: SAFFRON_D, alpha: p3 });
        txt(ctx, `= ${s.n * 99}`, w / 2, h * 0.13 + 76, { size: 20, color: SOFT, alpha: p3 });
      }
      return;
    }

    // beat 1: partners fly up
    const p1 = seg(bf, 1);
    if (p1 > 0) {
      ds.forEach((d, i) => {
        const last = i === ds.length - 1;
        const partner = last ? 10 - d : 9 - d;
        const x = x0 + i * (tw + gap) + tw / 2;
        const dp = clamp(p1 * ds.length - i * 0.55, 0, 1); // staggered
        if (dp <= 0) return;
        flyDigit(ctx, partner, x, yN + bob, x, yC + tw * 0.4, dp, {
          color: last ? '#effbf8' : '#fff7e8',
          edge: last ? '#bfe3dd' : '#eccd92',
          size: 64, alpha: 1,
        });
        if (dp > 0.7) {
          txt(ctx, last ? 'from 10' : 'from 9', x, yC - 22, { size: 12.5, color: last ? PEACOCK : SAFFRON_D, alpha: (dp - 0.7) / 0.3, font: 'Inter, sans-serif', weight: 700 });
        }
      });
    }
    // beat 2: the equation glows
    const p2 = seg(bf, 2);
    if (p2 > 0) {
      txt(ctx, `${s.n} + ${comp} = ${s.base}`, w / 2, h * 0.48, { size: 30, color: SAFFRON_D, alpha: p2 });
      txt(ctx, 'no borrowing happened', w / 2, h * 0.48 + 32, { size: 13.5, color: SOFT, alpha: p2, font: 'Inter, sans-serif', weight: 600 });
    }
  },
};

/* ============================================================
   2 · NEAR BASE — two numbers hugging 100
   ============================================================ */

const nearBaseScene = {
  make(tech) {
    const square = tech.id === 'yavadunam';
    if (square) { const a = ri(92, 98); return { a, b: a, base: 100, square }; }
    if (tech.id === 'subbase-50') {
      let a, b;
      do { a = ri(46, 49); b = ri(46, 49); } while ((a + b) % 2 !== 0);
      return { a, b, base: 50, square: false, half: true };
    }
    const a = ri(92, 98); let b = ri(92, 98);
    return { a, b, base: 100, square: false };
  },
  captions(s) {
    const d1 = s.base - s.a, d2 = s.base - s.b;
    const left = s.a - d2, right = d1 * d2;
    if (s.half) return [
      `<strong>${s.a} × ${s.b}</strong>. Both lean on <strong>50</strong> — a working base, because 50 is half of 100.`,
      `<em>Cross</em>, exactly as with any base: ${s.a} − ${d2} = <strong>${left}</strong>.`,
      `The base is <strong>half</strong> of 100 — so the cross halves too: ${left} ÷ 2 = <strong>${left / 2}</strong> hundreds. <em>Ānurūpyeṇa — proportionately.</em>`,
      `Multiply the gaps: ${d1} × ${d2} = <strong>${pad(right, 2)}</strong>.`,
      `<strong>${left / 2}${pad(right, 2)} = ${s.a * s.b}</strong>. One sūtra, any base you can build.`,
    ];
    if (s.square) return [
      `<strong>${s.a}²</strong>. The number hangs <strong>${d1}</strong> below its base. That little gap is the deficiency.`,
      `<em>Lessen it by that very amount:</em> ${s.a} − ${d1} = <strong>${left}</strong>. There is your left part.`,
      `<em>…and set up the square of the deficiency:</em> ${d1}² = <strong>${pad(right, 2)}</strong>.`,
      `<strong>${left}${pad(right, 2)}</strong> — a whole square, from one small gap.`,
    ];
    return [
      `<strong>${s.a} × ${s.b}</strong>. Both hang just below <strong>100</strong> — short by <strong>${d1}</strong> and <strong>${d2}</strong>.`,
      `<em>Cross!</em> Take either gap from the <strong>other</strong> number: ${s.a} − ${d2} = <strong>${left}</strong>. (Try ${s.b} − ${d1} — same!)`,
      `Now multiply just the <strong>gaps</strong>: ${d1} × ${d2} = <strong>${pad(right, 2)}</strong>.`,
      `<strong>${left}${pad(right, 2)}</strong>. The big multiplication never happened — only the shadows multiplied.`,
    ];
  },
  draw(g, s, bf, t) {
    const { ctx, w, h } = g;
    const d1 = s.base - s.a, d2 = s.base - s.b;
    const left = s.a - d2, right = d1 * d2;
    const baseY = h * 0.16;
    const scale = h * 0.028;
    const bob = Math.sin(t * 1.4) * 2.5;

    // base rail
    ctx.save();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(w * 0.08, baseY); ctx.lineTo(w * 0.92, baseY); ctx.stroke();
    ctx.restore();
    txt(ctx, `base ${s.base}`, w * 0.91, baseY - 18, { size: 15, color: GOLD, align: 'right' });

    const tw = 120, th = 78;
    const ax = s.square ? w * 0.5 : w * 0.31, bx = w * 0.69;
    const ay = baseY + d1 * scale + 14 + bob, by = baseY + d2 * scale + 14 + bob;

    function hang(x, y, num, def, show) {
      if (!show) return;
      ctx.save();
      ctx.strokeStyle = LOTUS;
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, baseY + 4); ctx.lineTo(x, y - 4); ctx.stroke();
      ctx.restore();
      txt(ctx, `−${def}`, x + 20, (baseY + y) / 2, { size: 17, color: LOTUS, align: 'left', weight: 800 });
      tile(ctx, x - tw / 2, y, tw, th, {});
      txt(ctx, String(num), x, y + th / 2 + 1, { size: 38 });
    }
    hang(ax, ay, s.a, d1, true);
    if (!s.square) hang(bx, by, s.b, d2, true);

    // beat 1: cross arrows + left part (for base 50, the raw cross first)
    const p1 = seg(bf, 1);
    const pHalf = s.half ? seg(bf, 2) : 1;     // extra halving beat
    const off = s.half ? 1 : 0;                // later beats shift down by one
    if (p1 > 0) {
      if (!s.square) {
        arrow(ctx, bx - 30, by + th - 6, ax + 36, ay + th + 30, { alpha: Math.min(p1 * 2, 1), color: ROYAL, curve: 0.25 });
        arrow(ctx, ax + 30, ay + th - 6, bx - 36, by + th + 30, { alpha: Math.min(p1 * 2, 1) * 0.35, color: ROYAL, curve: -0.25 });
      } else {
        arrow(ctx, ax + 26, baseY + (ay - baseY) / 2, ax + 70, ay + th + 26, { alpha: Math.min(p1 * 2, 1), color: ROYAL, curve: -0.3 });
      }
      const lx = w * 0.3, ly = h * 0.74;
      const showHalf = s.half && pHalf > 0.5;
      const shown = showHalf ? left / 2 : left;
      tile(ctx, lx - 76, ly, 152, 76, { fill: showHalf ? '#fff7e8' : '#f4f1ff', edge: showHalf ? '#eccd92' : '#cdc4ef', alpha: p1, pop: back(p1) });
      txt(ctx, String(shown), lx, ly + 39, { size: 40, color: showHalf ? SAFFRON_D : ROYAL, alpha: p1 });
      txt(ctx,
        showHalf ? `${left} ÷ 2` : (s.square ? `${s.a} − ${d1}` : `${s.a} − ${d2}`),
        lx, ly - 18, { size: 13.5, color: SOFT, alpha: p1, font: 'Inter, sans-serif', weight: 600 });
      if (s.half && pHalf > 0 && pHalf <= 0.5) {
        txt(ctx, '÷ 2', lx + 96, ly + 39, { size: 22, color: SAFFRON_D, alpha: pHalf * 2 });
      }
    }
    // gap product beat
    const p2 = seg(bf, 2 + off);
    if (p2 > 0) {
      const rx = w * 0.7, ry = h * 0.74;
      // the gap rectangle visual
      const rw = Math.max(d1 * 9, 14), rh = Math.max(d2 * 9, 14);
      ctx.save();
      ctx.globalAlpha = p2;
      ctx.fillStyle = 'rgba(236, 72, 153, 0.12)';
      ctx.strokeStyle = LOTUS;
      ctx.lineWidth = 2;
      rr(ctx, rx - 76 - rw - 16, ry + (76 - rh) / 2, rw, rh, 6);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      txt(ctx, `${d1}×${d2}`, rx - 76 - rw / 2 - 16, ry + (76 - rh) / 2 - 14, { size: 13, color: LOTUS, alpha: p2, weight: 800 });
      tile(ctx, rx - 76, ry, 152, 76, { fill: '#fdf0f7', edge: '#f3c3dd', alpha: p2, pop: back(p2) });
      txt(ctx, pad(right, 2), rx, ry + 39, { size: 40, color: '#c02670', alpha: p2 });
    }
    // join beat
    const p3 = seg(bf, 3 + off);
    if (p3 > 0) {
      const leftShown = s.half ? left / 2 : left;
      txt(ctx, `${leftShown}`, w / 2 - 54, h * 0.52, { size: 46, color: s.half ? SAFFRON_D : ROYAL, alpha: p3 });
      txt(ctx, `${pad(right, 2)}`, w / 2 + 50, h * 0.52, { size: 46, color: '#c02670', alpha: p3 });
      txt(ctx, `= ${s.a * s.b}`, w / 2, h * 0.52 + 46, { size: 22, color: SOFT, alpha: p3 });
    }
  },
};

/* ============================================================
   5 · ŪRDHVA — vertically and crosswise, the universal loom
   ============================================================ */

const urdhvaScene = {
  make() {
    let a, b;
    do { a = ri(12, 49); b = ri(12, 49); } while (
      (a % 10) * (b % 10) > 9 ||
      Math.floor(a / 10) * (b % 10) + (a % 10) * Math.floor(b / 10) > 9);
    return { a, b };
  },
  captions(s) {
    const [a1, a0] = [Math.floor(s.a / 10), s.a % 10];
    const [b1, b0] = [Math.floor(s.b / 10), s.b % 10];
    return [
      `<strong>${s.a} × ${s.b}</strong> — the general method. Two numbers, stacked; three movements.`,
      `<em>Vertical, right:</em> ${a0} × ${b0} = <strong>${a0 * b0}</strong>. The units talk to each other.`,
      `<em>Crosswise, both ways:</em> (${a1}×${b0}) + (${a0}×${b1}) = <strong>${a1 * b0 + a0 * b1}</strong>. The X is the heart of the loom.`,
      `<em>Vertical, left:</em> ${a1} × ${b1} = <strong>${a1 * b1}</strong> — and the three parts stack into <strong>${s.a * s.b}</strong>.`,
    ];
  },
  draw(g, s, bf, t) {
    const { ctx, w, h } = g;
    const [a1, a0] = [Math.floor(s.a / 10), s.a % 10];
    const [b1, b0] = [Math.floor(s.b / 10), s.b % 10];
    const tw = 76, gapX = 64;
    const cxL = w / 2 - gapX, cxR = w / 2 + gapX;
    const yA = h * 0.2, yB = h * 0.52;
    const bob = Math.sin(t * 1.4) * 2.5;

    // digit tiles, two rows
    for (const [d, x, y] of [[a1, cxL, yA], [a0, cxR, yA], [b1, cxL, yB], [b0, cxR, yB]]) {
      tile(ctx, x - tw / 2, y + bob, tw, tw, {});
      txt(ctx, String(d), x, y + tw / 2 + bob + 1, { size: 40 });
    }
    txt(ctx, `${s.a} × ${s.b}`, w * 0.13, h * 0.36, { size: 24, color: SOFT });

    const yTop = yA + tw + bob, yBot = yB + bob;
    const results = [];
    // beat 1: vertical right
    const p1 = seg(bf, 1);
    if (p1 > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(p1 * 2, 1);
      ctx.strokeStyle = PEACOCK; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cxR, yTop - tw - 8); ctx.lineTo(cxR, yBot + tw + 8); ctx.stroke();
      ctx.restore();
      results.push({ v: a0 * b0, color: PEACOCK, fill: '#effbf8', edge: '#bfe3dd', p: p1 });
    }
    // beat 2: the cross
    const p2 = seg(bf, 2);
    if (p2 > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(p2 * 2, 1);
      ctx.strokeStyle = LOTUS; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cxL, yTop - 6); ctx.lineTo(cxR, yBot - tw + 6 + tw); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cxR, yTop - 6); ctx.lineTo(cxL, yBot + tw - 6); ctx.stroke();
      ctx.restore();
      results.push({ v: a1 * b0 + a0 * b1, color: '#c02670', fill: '#fdf0f7', edge: '#f3c3dd', p: p2 });
    }
    // beat 3: vertical left + stack
    const p3 = seg(bf, 3);
    if (p3 > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(p3 * 2, 1);
      ctx.strokeStyle = ROYAL; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cxL, yTop - tw - 8); ctx.lineTo(cxL, yBot + tw + 8); ctx.stroke();
      ctx.restore();
      results.push({ v: a1 * b1, color: ROYAL, fill: '#f4f1ff', edge: '#cdc4ef', p: p3 });
    }
    // results rail on the right, newest pops in
    const railX = w * 0.84;
    results.forEach((r, i) => {
      const ry = h * 0.18 + i * 86;
      tile(ctx, railX - 58, ry, 116, 64, { fill: r.fill, edge: r.edge, alpha: Math.min(r.p * 1.6, 1), pop: back(Math.min(r.p * 1.4, 1)) });
      txt(ctx, String(r.v), railX, ry + 33, { size: 32, color: r.color, alpha: Math.min(r.p * 1.6, 1) });
    });
    if (p3 > 0.55) {
      const a3 = (p3 - 0.55) / 0.45;
      txt(ctx, `= ${s.a * s.b}`, railX, h * 0.18 + 3 * 86 + 16, { size: 30, color: SAFFRON_D, alpha: a3 });
    }
  },
};

/* ============================================================
   6 · BEEJANK — the number folds to its seed
   ============================================================ */

const beejankScene = {
  make() { return { n: ri(1200, 9899) }; },
  control: {
    min: 12, max: 99,
    get: s => Math.floor(s.n / 100),
    set: (s, v) => { s.n = v * 100 + (s.n % 100); },
  },
  captions(s) {
    const ds = digitsOf(s.n);
    const s1 = ds.reduce((x, y) => x + y, 0);
    const fold2 = s1 > 9;
    const final = fold2 ? digitsOf(s1).reduce((x, y) => x + y, 0) : s1;
    return [
      `<strong>${s.n}</strong>. Every number hides a single-digit seed — its <strong>Beejank</strong>.`,
      `The digits <em>fold together</em>: ${ds.join(' + ')} = <strong>${s1}</strong>.`,
      fold2
        ? `Still two digits — fold once more: ${digitsOf(s1).join(' + ')} = <strong>${final}</strong>.`
        : `Already a single digit — the folding is done.`,
      `Beejank(${s.n}) = <strong>${final}</strong>. Seeds survive arithmetic — multiply two numbers and their seeds multiply too. That is the nine-check.`,
    ];
  },
  draw(g, s, bf, t) {
    const { ctx, w, h } = g;
    const ds = digitsOf(s.n);
    const s1 = ds.reduce((x, y) => x + y, 0);
    const final = s1 > 9 ? digitsOf(s1).reduce((x, y) => x + y, 0) : s1;
    const tw = 70, gap = 16;
    const x0 = w / 2 - (ds.length * tw + (ds.length - 1) * gap) / 2;
    const yN = h * 0.2;
    const bob = Math.sin(t * 1.4) * 2.5;

    const p1 = seg(bf, 1);
    // digits drift toward the centre as they fold
    ds.forEach((d, i) => {
      const x = x0 + i * (tw + gap);
      const cx = w / 2 - tw / 2;
      const fx = x + (cx - x) * easeOut(p1) * 0.92;
      tile(ctx, fx, yN + bob, tw, tw, { alpha: 1 - p1 * 0.55 });
      txt(ctx, String(d), fx + tw / 2, yN + tw / 2 + bob + 1, { size: 36, alpha: 1 - p1 * 0.45 });
    });
    if (p1 > 0.4) {
      const a = (p1 - 0.4) / 0.6;
      tile(ctx, w / 2 - 62, h * 0.46, 124, 76, { fill: '#effbf8', edge: '#bfe3dd', alpha: a, pop: back(a) });
      txt(ctx, String(s1), w / 2, h * 0.46 + 39, { size: 40, color: PEACOCK_D, alpha: a });
      txt(ctx, ds.join(' + '), w / 2, h * 0.46 - 18, { size: 14, color: SOFT, alpha: a, font: 'Inter, sans-serif', weight: 600 });
    }
    const p2 = seg(bf, 2);
    if (p2 > 0 && s1 > 9) {
      const a = Math.min(p2 * 1.5, 1);
      arrow(ctx, w / 2 + 40, h * 0.46 + 80, w / 2 + 10, h * 0.78 - 8, { alpha: a, color: SAFFRON, curve: 0.2 });
      tile(ctx, w / 2 - 52, h * 0.78, 104, 70, { fill: '#fff7e8', edge: '#eccd92', alpha: a, pop: back(a) });
      txt(ctx, String(final), w / 2, h * 0.78 + 36, { size: 38, color: SAFFRON_D, alpha: a });
      txt(ctx, digitsOf(s1).join(' + '), w / 2 + 96, h * 0.78 + 36, { size: 14, color: SOFT, alpha: a, font: 'Inter, sans-serif', weight: 600, align: 'left' });
    }
    const p3 = seg(bf, 3);
    if (p3 > 0) {
      txt(ctx, `Beejank = ${final}`, w * 0.82, h * 0.32, { size: 28, color: SAFFRON_D, alpha: p3 });
      txt(ctx, 'the seed digit', w * 0.82, h * 0.32 + 30, { size: 13, color: SOFT, alpha: p3, font: 'Inter, sans-serif', weight: 600 });
    }
  },
};

/* ============================================================
   3 · ELEVEN — neighbours shake hands
   ============================================================ */

const elevenScene = {
  make() { return { a: ri(25, 89) }; },
  control: {
    min: 12, max: 98,
    get: s => s.a,
    set: (s, v) => { s.a = v; },
  },
  captions(s) {
    const ds = digitsOf(s.a);
    const mid = ds[0] + ds[1];
    const carry = mid > 9;
    return [
      `<strong>${s.a} × 11</strong>. We are about to multiply — without multiplying.`,
      `The digits <strong>slide apart</strong>, opening a doorway between the neighbours…`,
      `…and the doorway fills with their <strong>handshake</strong>: ${ds[0]} + ${ds[1]} = <strong>${mid}</strong>${carry ? ' — too big for one tile, so the ten sparks left as a carry!' : '.'}`,
      `<strong>${s.a} × 11 = ${s.a * 11}</strong>. The ends stayed. The middle is a handshake.`,
    ];
  },
  draw(g, s, bf, t) {
    const { ctx, w, h } = g;
    const ds = digitsOf(s.a);
    const mid = ds[0] + ds[1];
    const carry = mid > 9;
    const ans = digitsOf(s.a * 11);
    const tw = 84;
    const yC = h * 0.4;
    const bob = Math.sin(t * 1.5) * 3;

    txt(ctx, `${s.a} × 11`, w / 2, h * 0.1, { size: 22, color: SOFT });

    const spread = easeOut(seg(bf, 1));
    const off = 10 + spread * 78;
    const xs = [w / 2 - off - tw / 2, w / 2 + off - tw / 2];
    ds.forEach((d, i) => {
      tile(ctx, xs[i], yC + bob, tw, tw, {});
      txt(ctx, String(d), xs[i] + tw / 2, yC + tw / 2 + bob + 1, { size: 46 });
    });

    // beat 2: handshake bubble drops in
    const p2 = seg(bf, 2);
    if (p2 > 0) {
      const e = back(Math.min(p2 * 1.4, 1));
      const by = yC - 90 + e * 90;
      const r = 36;
      ctx.save();
      ctx.globalAlpha = Math.min(p2 * 2, 1);
      ctx.fillStyle = '#f4f1ff';
      ctx.strokeStyle = ROYAL;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(w / 2, by + tw / 2 + bob, r, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      txt(ctx, String(mid), w / 2, by + tw / 2 + bob + 1, { size: 31, color: ROYAL, alpha: Math.min(p2 * 2, 1) });
      txt(ctx, `${ds[0]} + ${ds[1]}`, w / 2, by + tw / 2 + bob - 56, { size: 14.5, color: SOFT, alpha: p2, weight: 700 });
      if (carry && p2 > 0.5) {
        const cp = (p2 - 0.5) / 0.5;
        arrow(ctx, w / 2 - 28, by + tw / 2 + bob - 16, xs[0] + tw / 2 + 14, yC + bob - 14, { alpha: cp, color: SAFFRON, curve: 0.3 });
        txt(ctx, '✦ carry 1', (w / 2 + xs[0]) / 2, yC + bob - 44, { size: 14, color: SAFFRON_D, alpha: cp, weight: 800 });
      }
    }
    // beat 3: answer assembles
    const p3 = seg(bf, 3);
    if (p3 > 0) {
      const aw = ans.length * 64;
      const ax0 = w / 2 - aw / 2;
      ans.forEach((d, i) => {
        const dp = clamp(p3 * ans.length - i * 0.4, 0, 1);
        if (dp <= 0) return;
        tile(ctx, ax0 + i * 64, h * 0.76 - 28, 54, 62, { fill: '#fff7e8', edge: '#eccd92', alpha: dp, pop: back(dp) });
        txt(ctx, String(d), ax0 + i * 64 + 27, h * 0.76 + 4, { size: 32, color: SAFFRON_D, alpha: dp });
      });
      txt(ctx, '=', ax0 - 34, h * 0.76 + 3, { size: 28, color: SOFT, alpha: p3 });
    }
  },
};

/* ============================================================
   4 · AREA MODEL — the square that rearranges itself
   ============================================================ */

const areaModelScene = {
  make(tech) {
    if (tech.id === 'antyayor') {
      const p = ri(2, 7);
      let d = ri(1, 9); if (d === 5) d = 3;
      return { mode: 'antyayor', p, d1: d, d2: 10 - d };
    }
    return { mode: 'square5', h: ri(3, 7) };
  },
  control: {
    min: 2, max: 9,
    get: s => (s.mode === 'square5' ? s.h : s.p),
    set: (s, v) => { if (s.mode === 'square5') s.h = v; else s.p = v; },
  },
  captions(s) {
    if (s.mode === 'square5') {
      const n = s.h * 10 + 5;
      return [
        `<strong>${n}²</strong> — a real square, ${n} by ${n}. Now watch it rearrange itself.`,
        `Slice the thin <strong>5-strip</strong> off the right side…`,
        `…and lay it along the bottom. A perfect <strong>${s.h * 10} × ${(s.h + 1) * 10}</strong> rectangle appears — that is <strong>${s.h} × ${s.h + 1}</strong> hundreds — plus one tiny <strong>5 × 5</strong> corner.`,
        `<strong>${s.h * (s.h + 1)}</strong> then <strong>25</strong> → <strong>${n * n}</strong>. “One more than the one before” is geometry you can hold.`,
      ];
    }
    const a = s.p * 10 + s.d1, b = s.p * 10 + s.d2;
    return [
      `<strong>${a} × ${b}</strong> — same start <strong>${s.p}</strong>, and the last digits <strong>${s.d1} + ${s.d2} = 10</strong>.`,
      `Split the rectangle at the tens line…`,
      `…the two strips fuse into one full <strong>ten-band</strong>, making <strong>${s.p} × ${s.p + 1}</strong> hundreds — and a small <strong>${s.d1} × ${s.d2}</strong> corner remains.`,
      `<strong>${s.p * (s.p + 1)}</strong> then <strong>${pad(s.d1 * s.d2, 2)}</strong> → <strong>${a * b}</strong>.`,
    ];
  },
  draw(g, s, bf, t) {
    const { ctx, w, h } = g;
    const isSq = s.mode === 'square5';
    const head = isSq ? s.h : s.p;
    const dA = isSq ? 5 : s.d1, dB = isSq ? 5 : s.d2;
    const A = head * 10 + dA, B = head * 10 + dB;
    const unit = Math.min((w * 0.46) / (head * 10 + 12), (h * 0.66) / (head * 10 + 12));
    const W0 = head * 10 * unit, hA = dA * unit, hB = dB * unit;
    const x0 = w * 0.3 - (W0 + hA) / 2;
    const y0 = h * 0.12;
    const slide = easeOut(seg(bf, 1));
    const place = easeOut(seg(bf, 2));

    ctx.save();
    // main block
    ctx.fillStyle = 'rgba(245, 158, 11, 0.13)';
    ctx.strokeStyle = SAFFRON_D;
    ctx.lineWidth = 2.4;
    rr(ctx, x0, y0, W0, B * unit, 6); ctx.fill(); ctx.stroke();
    // moving strip
    if (place < 1) {
      ctx.globalAlpha = 1 - place;
      ctx.fillStyle = 'rgba(14, 148, 136, 0.16)';
      ctx.strokeStyle = PEACOCK;
      rr(ctx, x0 + W0 + slide * 20, y0 - slide * 6, hA, head * 10 * unit, 6);
      ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (place > 0) {
      ctx.globalAlpha = place;
      ctx.fillStyle = 'rgba(14, 148, 136, 0.16)';
      ctx.strokeStyle = PEACOCK;
      rr(ctx, x0, y0 + B * unit + 14, W0 * place, hA, 6);
      ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // corner
    ctx.fillStyle = 'rgba(236, 72, 153, 0.16)';
    ctx.strokeStyle = LOTUS;
    rr(ctx, x0 + W0 + 16, y0 + B * unit + 14 - hB, hA, hB, 6);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    txt(ctx, isSq ? `${A}²` : `${A} × ${B}`, w * 0.79, h * 0.16, { size: 32, color: INK });
    txt(ctx, `${head * 10}`, x0 + W0 / 2, y0 - 16, { size: 15, color: SOFT, weight: 700 });
    txt(ctx, `${B}`, x0 - 20, y0 + (B * unit) / 2, { size: 15, color: SOFT, weight: 700 });
    txt(ctx, `${dA}×${dB}`, x0 + W0 + 16 + hA / 2, y0 + B * unit + 14 - hB / 2, { size: 13, color: LOTUS, weight: 800 });

    const p2 = seg(bf, 2);
    if (p2 > 0.5) {
      const a2 = (p2 - 0.5) / 0.5;
      txt(ctx, `${head} × ${head + 1}`, x0 + W0 / 2, y0 + (B * unit) / 2 - 12, { size: 26, color: SAFFRON_D, alpha: a2 });
      txt(ctx, 'hundreds', x0 + W0 / 2, y0 + (B * unit) / 2 + 16, { size: 13, color: SOFT, alpha: a2, weight: 600 });
    }
    const p3 = seg(bf, 3);
    if (p3 > 0) {
      txt(ctx, `${head * (head + 1)}`, w * 0.74, h * 0.42, { size: 46, color: SAFFRON_D, alpha: p3 });
      txt(ctx, pad(dA * dB, 2), w * 0.86, h * 0.42, { size: 46, color: '#c02670', alpha: p3 });
      txt(ctx, `= ${A * B}`, w * 0.79, h * 0.42 + 44, { size: 21, color: SOFT, alpha: p3 });
    }
  },
};

/* ============================================================
   Theater framework — autoplay · scrub · manipulate
   ============================================================ */


/* ============================================================
   UNIVERSAL WALKTHROUGH — any technique, simulated from its own
   step data. Bespoke scenes override; this guarantees coverage.
   ============================================================ */

const STEP_COLORS = [
  { c: PEACOCK_D, f: '#effbf8', e: '#bfe3dd' },
  { c: ROYAL, f: '#f4f1ff', e: '#cdc4ef' },
  { c: '#c02670', f: '#fdf0f7', e: '#f3c3dd' },
  { c: SAFFRON_D, f: '#fff7e8', e: '#eccd92' },
  { c: '#1d4ed8', f: '#eff4ff', e: '#c3d3f3' },
];

const walkthroughScene = {
  make(tech) {
    return { p: tech.gen(Math.random() < 0.6 ? 1 : 2), tech };
  },
  captions(s) {
    return [
      `<strong>${s.p.text}</strong>${s.p.sub ? ' — ' + s.p.sub : ''}. Watch the method unfold, one move at a time.`,
      ...s.p.steps.map(st => `<strong>${st.label}.</strong>`),
    ];
  },
  draw(g, s, bf, t) {
    const { ctx, w, h } = g;
    const steps = s.p.steps;
    const bob = Math.sin(t * 1.4) * 2.5;
    tile(ctx, w / 2 - 160, 16 + bob, 320, 60, { fill: '#fff' });
    txt(ctx, s.p.text + ' = ?', w / 2, 47 + bob, { size: 28 });
    const rowH = Math.min(58, (h - 104) / steps.length);
    const fontSize = rowH > 50 ? 21 : rowH > 42 ? 18 : 15;
    steps.forEach((st, i) => {
      const p = seg(bf, i + 1);
      if (p <= 0) return;
      const e = back(Math.min(p * 1.3, 1));
      const y = 96 + i * rowH;
      const col = STEP_COLORS[i % STEP_COLORS.length];
      const x = w * 0.08 + (1 - e) * 40;
      const a = Math.min(p * 1.6, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = col.f;
      ctx.strokeStyle = col.c;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y + rowH / 2 - 4, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      txt(ctx, String(i + 1), x, y + rowH / 2 - 3, { size: 13, color: col.c, alpha: a, weight: 800 });
      txt(ctx, st.label, x + 26, y + rowH / 2 - 14, { size: 11.5, color: SOFT, alpha: a, align: 'left', font: 'Inter, sans-serif', weight: 700 });
      txt(ctx, String(st.value), x + 26, y + rowH / 2 + 9, { size: fontSize, color: i === steps.length - 1 ? SAFFRON_D : INK, alpha: a, align: 'left' });
    });
  },
};

const SCENES = {
  complement: complementScene,
  nearbase: nearBaseScene,
  eleven: elevenScene,
  areamodel: areaModelScene,
  urdhva: urdhvaScene,
  beejank: beejankScene,
};

const BEAT_MS = 2700;

export function mountScene(container, tech) {
  const scene = SCENES[tech.scene] || walkthroughScene;

  let state = scene.make(tech);
  let captions = scene.captions(state);
  let beat = 0, bf = 0;            // beat float follows beat
  let playing = true, beatStart = performance.now();
  let raf = 0, dead = false;

  const cv = el('canvas', { class: 'sim-stage', 'aria-label': 'Animated visualization' });
  cv.style.background = 'linear-gradient(165deg, #fffdf8, #faf3e3)';
  const stepChip = el('div', { class: 'step-chip' }, 'Step 1');
  const caption = el('div', { class: 'sim-caption' });
  const dots = el('div', { class: 'beat-dots', role: 'tablist' });
  const prevBtn = el('button', { class: 'btn small ghosty', 'aria-label': 'previous step', onclick: () => goBeat(beat - 1, false) }, '◀');
  const nextBtn = el('button', { class: 'btn small royal', 'aria-label': 'next step', onclick: () => goBeat(beat + 1, false) }, '▶');
  const playBtn = el('button', { class: 'btn small ghosty', onclick: togglePlay, 'aria-label': 'pause or play' }, '⏸');
  const replayBtn = el('button', { class: 'btn small ghosty', onclick: () => goBeat(0, true) }, '↻ Replay');
  const shuffleBtn = el('button', { class: 'btn small peacock', onclick: shuffle }, '✦ New number');

  let ctl = null;
  if (scene.control) {
    const numDisp = el('span', { class: 'num-display' }, String(scene.control.get(state)));
    const bump = (dir) => {
      const v = clamp(scene.control.get(state) + dir, scene.control.min, scene.control.max);
      scene.control.set(state, v);
      numDisp.textContent = String(scene.control.get(state));
      captions = scene.captions(state);
      goBeat(Math.min(beat, captions.length - 1), false);
      renderCaption();
    };
    ctl = el('div', { class: 'sim-number-ctl' },
      el('button', { class: 'stepper', onclick: () => bump(-1), 'aria-label': 'smaller number' }, '−'),
      numDisp,
      el('button', { class: 'stepper', onclick: () => bump(1), 'aria-label': 'bigger number' }, '+'));
    ctl._numDisp = numDisp;
  }

  const controls = el('div', { class: 'sim-controls' }, prevBtn, playBtn, dots, nextBtn, replayBtn, shuffleBtn, ctl);
  container.append(cv, stepChip, caption, controls);

  const ctx = cv.getContext('2d');
  const g = { ctx, w: 0, h: 0 };

  function resize() {
    const rect = cv.getBoundingClientRect();
    if (rect.width === 0) { requestAnimationFrame(resize); return; }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    g.w = rect.width; g.h = Math.round(Math.min(rect.width * 0.54, 480));
    cv.style.height = g.h + 'px';
    cv.width = g.w * dpr; cv.height = g.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  requestAnimationFrame(resize);

  function renderDots() {
    dots.replaceChildren(...captions.map((_, i) =>
      el('button', {
        class: `beat-dot ${i < beat ? 'done' : ''} ${i === beat ? 'now' : ''}`,
        'aria-label': `beat ${i + 1}`,
        onclick: () => goBeat(i, false),
      })));
  }
  function renderCaption() {
    caption.innerHTML = captions[beat];
    stepChip.textContent = `Step ${beat + 1} of ${captions.length}`;
    prevBtn.disabled = beat === 0;
    nextBtn.disabled = beat === captions.length - 1;
    renderDots();
  }
  function goBeat(i, restart) {
    beat = clamp(i, 0, captions.length - 1);
    if (restart) bf = 0;
    beatStart = performance.now();
    playing = true;
    playBtn.textContent = '⏸';
    renderCaption();
  }
  function togglePlay() {
    playing = !playing;
    playBtn.textContent = playing ? '⏸' : '▶';
    beatStart = performance.now();
  }
  function shuffle() {
    state = scene.make(tech);
    captions = scene.captions(state);
    if (ctl) ctl._numDisp.textContent = String(scene.control.get(state));
    goBeat(0, true);
  }

  renderCaption();

  function loop(now) {
    if (dead) return;
    const t = now / 1000;
    // autoplay: advance beat clock
    if (playing && now - beatStart > BEAT_MS && beat < captions.length - 1) {
      beat++; beatStart = now; renderCaption();
    }
    if (playing && beat === captions.length - 1 && now - beatStart > BEAT_MS) {
      playing = false; playBtn.textContent = '▶';
      window.dispatchEvent(new CustomEvent('vsm:simdone'));
    }
    // bf travels from `beat` to `beat + 1` across the beat's duration,
    // so elements gated by seg(bf, k) animate DURING beat k — in sync
    // with their caption.
    const within = playing ? clamp((now - beatStart) / (BEAT_MS * 0.6), 0, 1) : 1;
    const want = beat + within;
    bf += (want - bf) * 0.16;
    if (g.w > 0) {
      ctx.clearRect(0, 0, g.w, g.h);
      scene.draw(g, state, bf, t);
    }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    destroy() { dead = true; cancelAnimationFrame(raf); window.removeEventListener('resize', resize); },
  };
}
