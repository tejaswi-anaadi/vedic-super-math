/**
 * Ambient background v3 — the gaṇita drift.
 * Faint mathematical glyphs float slowly upward through the gradient
 * sky (like formulas half-remembered), over a whisper of kolam dots.
 * Ink color follows the active theme.
 */

const GLYPHS = ['√', '∑', 'π', '×', '÷', '+', '−', '=', '²', '³', '∞', '९', '७', '३', '|', '⌐'];

export function startCosmos() {
  const cv = document.getElementById('kolam-field');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  let w = 0, h = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const drifters = Array.from({ length: 26 }, () => ({
    g: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
    x: Math.random(),
    y: Math.random(),
    size: 16 + Math.random() * 42,
    spd: 0.004 + Math.random() * 0.012,     // fraction of height per second
    rot: (Math.random() - 0.5) * 0.6,
    rotSpd: (Math.random() - 0.5) * 0.05,
    alpha: 0.35 + Math.random() * 0.65,
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  const GRID = 52;
  let last = performance.now();

  function draw(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    ctx.clearRect(0, 0, w, h);

    const styles = getComputedStyle(document.documentElement);
    const ink = styles.getPropertyValue('--ink').trim() || '#3a2d66';
    const kolamAlpha = parseFloat(styles.getPropertyValue('--kolam-alpha')) || 0.08;

    // whisper of kolam dots
    ctx.fillStyle = ink;
    for (let gy = GRID / 2; gy < h; gy += GRID) {
      for (let gx = ((gy / GRID) % 2) * GRID / 2 + GRID / 2; gx < w; gx += GRID) {
        ctx.globalAlpha = kolamAlpha * 0.5;
        ctx.beginPath();
        ctx.arc(gx, gy, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // drifting glyphs
    for (const d of drifters) {
      if (!reduced) {
        d.y -= d.spd * dt;
        d.rot += d.rotSpd * dt;
        if (d.y < -0.08) { d.y = 1.08; d.x = Math.random(); d.g = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]; }
      }
      ctx.save();
      ctx.translate(d.x * w, d.y * h);
      ctx.rotate(d.rot);
      ctx.globalAlpha = kolamAlpha * d.alpha;
      ctx.fillStyle = ink;
      ctx.font = `700 ${d.size}px "Baloo 2", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.g, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    if (!reduced) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
