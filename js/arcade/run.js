/**
 * THE RUN — one arcade level (or the endless Saṅgama Rush).
 *
 *   Sūtra card slam → the trick, flashed step by step → READY · GO
 *   Round 1  BUBBLE POP  tap the right answer before it floats away
 *   Round 2  ZAP         true or false, lightning fast
 *   Round 3  BOSS        type answers to untie Granthi, the Knot
 *   → results: stars, score, coins, a sūtra card
 *
 * Every problem comes from the technique's own generator; every wrong
 * option is preferably one of its named misconception traps, so the
 * game keeps teaching while it thrills.
 */
import { el, clamp } from '../engine/util.js';
import { recordAttempt, grantXp, markStep, techRecord, persist } from '../engine/state.js';
import { questEvent } from '../engine/quests.js';
import { classifyError } from '../engine/insight.js';
import { getSutra, isSubSutra } from '../data/sutras.js';
import { ORDERED } from '../data/realms.js';
import {
  arcadeOf, saveRun, addCoins, spendCoins, usePower, POWERS, grantCard, levelRec,
  saveRush, rushBest, rushPool, cardKeyOf,
} from './store.js';
import { burst, ring, coinShower, confetti, centerOf, popText, callout, shakeEl, flash, clearFx } from './fx.js';
import * as S from './sfx.js';

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const put = (node, ...kids) => { node.replaceChildren(...kids.flat().filter(k => k !== null && k !== undefined && k !== false)); return node; };
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- wrong answers: traps first, then believable near-misses ---------- */
function nearMisses(ans) {
  const s = String(ans), n = Number(ans);
  const t1 = new Set(), t2 = new Set(), t3 = new Set();
  const ok = (v) => { v = String(v); return v !== s && /^\d+$/.test(v) && !(v.length > 1 && v[0] === '0'); };
  const add = (set, v) => { if (ok(v)) set.add(String(v)); };
  // tier 1 — one digit slipped by one, or two digits swapped (same length)
  for (let i = 0; i < s.length; i++) {
    const d = Number(s[i]);
    if (d < 9) add(t1, s.slice(0, i) + (d + 1) + s.slice(i + 1));
    if (d > 0) add(t1, s.slice(0, i) + (d - 1) + s.slice(i + 1));
  }
  if (s.length >= 2) add(t1, s.slice(0, -2) + s.slice(-1) + s.slice(-2, -1));
  // tier 2 — off by a small amount, same number of digits
  [1, -1, 10, -10, 9, -9, 11, -11, 2, -2].forEach(k => { const v = String(n + k); if (n + k > 0 && v.length === s.length) add(t2, v); });
  // tier 3 — anything else nearby
  [1, -1, 2, -2, 10, -10, 100, -100].forEach(k => n + k > 0 && add(t3, n + k));
  const seen = new Set();
  return [...shuffle([...t1]), ...shuffle([...t2]), ...shuffle([...t3])].filter(v => !seen.has(v) && seen.add(v));
}
function wrongsFor(p, k) {
  const res = [];
  for (const t of shuffle(p.traps || [])) if (t.v !== p.answer && /^\d+$/.test(t.v) && !res.some(r => r.v === t.v)) res.push({ v: t.v, why: t.why });
  for (const v of nearMisses(p.answer)) { if (res.length >= k) break; if (!res.some(r => r.v === v)) res.push({ v, why: null }); }
  return res.slice(0, k);
}
const shownText = (p) => p.text.replace('⟶', '→');

/* ---------- Granthi, the Knot (boss) ---------- */
function knotSVG(loops, color) {
  const g = [];
  for (let i = 0; i < loops; i++) {
    const ang = (i / loops) * 180 + (i % 2 ? 12 : -8);
    const rx = 58 + (i % 3) * 9, ry = 26 + (i % 2) * 10;
    const cx = 100 + Math.cos(i * 2.1) * 9, cy = 104 + Math.sin(i * 1.7) * 8;
    const d = `M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${2 * rx} 0 a ${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
    g.push(`<g class="kloop" style="transform-origin:100px 104px;transform:rotate(${ang}deg)">
      <path d="${d}" pathLength="1" class="k-out"/><path d="${d}" pathLength="1" class="k-in" style="stroke:${color}"/></g>`);
  }
  return `<svg viewBox="0 0 200 200" class="knot-svg" aria-hidden="true">
    <path class="k-thread" d="M 6 104 C 60 70, 140 138, 194 104" pathLength="1"/>
    <g class="k-loops">${g.join('')}</g>
    <g class="k-face">
      <circle cx="100" cy="104" r="34" class="k-core" style="fill:${color}"/>
      <path d="M 78 88 L 94 95" class="k-brow"/><path d="M 122 88 L 106 95" class="k-brow"/>
      <circle cx="88" cy="102" r="8" fill="#fff" stroke="#17121f" stroke-width="3"/><circle cx="112" cy="102" r="8" fill="#fff" stroke="#17121f" stroke-width="3"/>
      <circle cx="90" cy="104" r="3.6" fill="#17121f" class="k-pupil"/><circle cx="110" cy="104" r="3.6" fill="#17121f" class="k-pupil"/>
      <path d="M 86 120 L 92 116 L 98 121 L 104 116 L 110 121 L 115 117" class="k-mouth"/>
    </g></svg>`;
}

const SUTRA_LINE = (tech) => {
  const s = tech.sutraId ? getSutra(tech.sutraId) : null;
  return s ? { deva: s.deva, iast: s.iast, meaning: s.meaning, kind: isSubSutra(tech.sutraId) ? 'Sub-sūtra' : 'Sūtra' } : null;
};

/* ============================================================ */

export function mountRun(root, { profile, tech = null, rush = false, hard = false, onExit, onNext }) {
  const A = arcadeOf(profile);
  let dead = false, paused = false;
  let raf = 0;
  const keyHandlers = new Set();
  const onKey = (e) => { if (dead) return; if (e.key === 'Escape') { togglePause(); return; } if (paused) return; keyHandlers.forEach(h => h(e)); };
  window.addEventListener('keydown', onKey);

  const st = {
    hearts: 3, score: 0, combo: 0, maxCombo: 0, right: 0, total: 0,
    feverUntil: 0, shield: false, slow: 1, split: false, round: '', continued: false,
    bossBeaten: false, wave: 0, startedAt: performance.now(), heartsLost: 0,
  };
  const color = tech ? tech.color : '#ffb703';

  /* ---------- chrome ---------- */
  const heartsEl = el('div', { class: 'ax-hearts', 'aria-label': 'hearts' });
  const scoreEl = el('div', { class: 'ax-score' }, '0');
  const comboEl = el('div', { class: 'ax-combo' });
  const roundEl = el('div', { class: 'ax-round' });
  const shieldBadge = el('div', { class: 'ax-shield-badge', title: 'shield armed' }, '🛡️');
  const powerBtns = {};
  const powerBar = el('div', { class: 'ax-powers' },
    ...POWERS.map(pw => {
      const b = el('button', { class: 'ax-pw', title: `${pw.what} — ${pw.desc}`, onclick: () => activatePower(pw.id) },
        el('span', { class: 'ax-pw-g' }, pw.glyph), el('span', { class: 'ax-pw-n' }, String(A.power[pw.id] || 0)), el('span', { class: 'ax-pw-l' }, pw.what));
      powerBtns[pw.id] = b;
      return b;
    }));
  const exitBtn = el('button', { class: 'ax-exit', 'aria-label': 'pause', onclick: () => togglePause(), html: '<svg viewBox="0 0 20 20" width="16" height="16"><rect x="4" y="3" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="12" y="3" width="4" height="14" rx="1.5" fill="currentColor"/></svg>' });
  const hud = el('div', { class: 'ax-hud' },
    el('div', { class: 'ax-hud-l' }, exitBtn, heartsEl, shieldBadge),
    el('div', { class: 'ax-hud-c' }, roundEl),
    el('div', { class: 'ax-hud-r' }, comboEl, el('div', { class: 'ax-score-wrap' }, el('span', { class: 'ax-score-lbl' }, 'SCORE'), scoreEl)));
  const arena = el('div', { class: 'ax-arena' });
  const bg = el('div', { class: 'ax-bg', 'aria-hidden': 'true' },
    el('div', { class: 'ax-floor' }),
    ...Array.from({ length: 14 }, (_, i) => el('span', { class: 'ax-glyph', style: `left:${(i * 7.3 + 3) % 100}%;animation-delay:${-i * 1.7}s;animation-duration:${14 + (i % 5) * 3}s;font-size:${18 + (i % 4) * 10}px;` },
      ['×', '÷', '√', '+', '=', '१', '२', '३', '९', '∞', '²', '³', '%', '५'][i])));
  const stage = el('div', { class: 'ax-run', style: `--tc:${color};` }, bg, hud, arena, powerBar);
  put(root, stage);

  function renderHearts() {
    heartsEl.innerHTML = [0, 1, 2].map(i => `<span class="ax-heart ${i < st.hearts ? '' : 'lost'}">❤</span>`).join('');
    shieldBadge.classList.toggle('on', st.shield);
  }
  let shownScore = 0, scoreAnim = 0;
  function renderScore() {
    cancelAnimationFrame(scoreAnim);
    const from = shownScore, to = st.score, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 350);
      shownScore = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      scoreEl.textContent = shownScore.toLocaleString();
      if (k < 1) scoreAnim = requestAnimationFrame(step);
    };
    scoreAnim = requestAnimationFrame(step);
    scoreEl.classList.remove('bump'); void scoreEl.offsetWidth; scoreEl.classList.add('bump');
  }
  const mult = () => Math.min(5, 1 + Math.floor(st.combo / 5));
  const fever = () => performance.now() < st.feverUntil;
  function renderCombo() {
    const m = mult();
    comboEl.innerHTML = st.combo >= 2 ? `<b>${st.combo}</b><span>combo</span>${m > 1 ? `<i>×${m}</i>` : ''}` : '';
    comboEl.classList.toggle('hot', m >= 3);
  }
  function renderPowers() {
    POWERS.forEach(pw => {
      const b = powerBtns[pw.id];
      const n = A.power[pw.id] || 0;
      b.querySelector('.ax-pw-n').textContent = String(n);
      const usable = n > 0 && !paused && (
        pw.id === 'shield' ? !st.shield :
        pw.id === 'slow' ? st.slow === 1 && !!st.round && st.round !== 'intro' :
        pw.id === 'split' ? st.round === 'pop' && !st.split : false);
      b.disabled = !usable;
    });
  }
  function activatePower(id) {
    if (!usePower(profile, id)) return;
    const c = centerOf(powerBtns[id]);
    burst(c.x, c.y, { n: 18, power: 0.7 });
    S.sfxUnlock();
    if (id === 'shield') { st.shield = true; callout('SHIELD UP', { cls: 'cool' }); }
    if (id === 'slow') { st.slow = 1.45; stage.classList.add('slowmo'); callout('SLOW-MO', { cls: 'cool' }); }
    if (id === 'split') { st.split = true; callout('50 / 50', { cls: 'cool' }); splitHook?.(); }
    renderHearts(); renderPowers();
  }
  let splitHook = null;

  /* ---------- scoring ---------- */
  function good(node, base = 100, speedFrac = 0) {
    st.combo++; st.right++; st.total++;
    st.maxCombo = Math.max(st.maxCombo, st.combo);
    const m = mult();
    const pts = Math.round((base + Math.round(base * 0.5 * clamp(speedFrac, 0, 1))) * m * (fever() ? 2 : 1));
    st.score += pts;
    const c = node ? centerOf(node) : { x: innerWidth / 2, y: innerHeight / 2 };
    burst(c.x, c.y, { n: 22 + m * 6, power: 0.9 + m * 0.1 });
    ring(c.x, c.y, { color: fever() ? '#ff4fd8' : '#ffd166', r1: 90 + m * 15 });
    popText(c.x, c.y - 30, `+${pts}`, { cls: m >= 3 ? 'big' : '' });
    if (speedFrac > 0.72) setTimeout(() => popText(c.x, c.y - 70, pick(['LIGHTNING!', 'SWIFT!', 'BLAZING!', 'ZOOM!']), { cls: 'word' }), 90);
    S.sfxHit(st.combo);
    if (st.combo % 5 === 0) { S.sfxComboUp(m); callout(`×${m} COMBO`, { cls: 'combo', ms: 900 }); }
    if (st.combo === 15 || (st.combo > 15 && st.combo % 15 === 0)) startFever();
    renderScore(); renderCombo();
  }
  function startFever() {
    st.feverUntil = performance.now() + 9000 * st.slow;
    stage.classList.add('fever');
    S.sfxFever(); flash('#ff4fd8', 260);
    callout('FEVER!', { cls: 'fever', sub: 'double points', ms: 1300 });
    confetti(60);
    setTimeout(() => { if (!fever()) stage.classList.remove('fever'); }, 9100 * st.slow);
  }
  /** returns true if the run is over */
  function bad(node, why = null) {
    st.total++;
    const hadCombo = st.combo;
    st.combo = 0;
    renderCombo();
    if (hadCombo >= 5) { const c = comboEl.getBoundingClientRect(); popText(c.left + c.width / 2, c.bottom + 10, 'combo lost', { cls: 'lost' }); }
    if (st.shield) {
      st.shield = false; renderHearts(); renderPowers();
      callout('BLOCKED!', { cls: 'cool', ms: 800 }); S.sfxBlip();
      if (why) teach(why);
      return false;
    }
    st.hearts--; st.heartsLost++;
    renderHearts();
    const hs = heartsEl.querySelectorAll('.ax-heart');
    const lostH = hs[st.hearts];
    if (lostH) { const c = centerOf(lostH); burst(c.x, c.y, { n: 14, colors: ['#ef476f', '#ff8fab', '#fff'], power: 0.6 }); }
    S.sfxMiss(); flash('#ef476f', 200); shakeEl(stage, 1);
    if (node) node.classList.add('miss');
    if (why) teach(why);
    return st.hearts <= 0;
  }
  const teachEl = el('div', { class: 'ax-teach', role: 'status' });
  stage.append(teachEl);
  let teachT = 0;
  function teach(text, ms = 3200) {
    teachEl.innerHTML = '';
    teachEl.append(el('span', { class: 'ax-teach-tag' }, 'Slip spotted'), el('span', {}, text));
    teachEl.classList.add('on');
    clearTimeout(teachT);
    teachT = setTimeout(() => teachEl.classList.remove('on'), ms);
  }

  /* ---------- pause ---------- */
  let pauseEl = null;
  const pausables = new Set();   // WAAPI animations
  function togglePause() {
    if (dead) return;
    paused = !paused;
    pausables.forEach(a => { try { paused ? a.pause() : a.play(); } catch { /* finished */ } });
    if (paused) S.ambienceStop(); else S.ambienceStart();
    if (paused) {
      pauseEl = el('div', { class: 'ax-overlay' },
        el('div', { class: 'ax-panel pop' },
          el('div', { class: 'ax-panel-title' }, 'PAUSED'),
          el('p', { class: 'ax-panel-sub' }, rush ? 'Take a breath. The rush waits for you.' : 'Take a breath. Granthi waits for you.'),
          el('div', { class: 'ax-btns col' },
            el('button', { class: 'ax-btn go', onclick: () => togglePause() }, '▶ Keep playing'),
            el('button', { class: 'ax-btn', onclick: () => quit() }, 'Quit to arcade'))));
      stage.append(pauseEl);
    } else { pauseEl?.remove(); pauseEl = null; }
    renderPowers();
  }
  function quit() { destroy(); onExit?.(); }

  /** rAF timer that respects pause. Resolves 'timeout' or whatever stop() was called with. */
  function timer(ms, onTick) {
    let elapsed = 0, last = performance.now(), stopVal = null, resolveFn;
    const p = new Promise(r => { resolveFn = r; });
    const tick = (now) => {
      if (dead) return;
      const dt = now - last; last = now;
      if (!paused) elapsed += dt / st.slow;
      if (stopVal !== null) { resolveFn(stopVal); return; }
      onTick?.(Math.min(1, elapsed / ms), elapsed);
      if (elapsed >= ms) { resolveFn('timeout'); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return { done: p, stop: (v) => { stopVal = v; }, elapsed: () => elapsed };
  }

  /* ---------- helpers ---------- */
  const bandFor = (round, i = 0) => {
    if (rush) return clamp(1 + Math.floor(st.wave / 2), 1, 3);
    if (hard) return round === 'boss' ? 4 : 3;
    if (round === 'pop') return i < 4 ? 1 : 2;
    return 2;
  };
  const techFor = () => rush ? pick(rushPool(profile)) : tech;
  const speed = () => rush ? Math.pow(0.9, st.wave) : (hard ? 0.82 : 1);

  function setRound(id, label) {
    st.round = id;
    roundEl.innerHTML = '';
    roundEl.append(label);
    if (id !== 'pop') st.split = false;
    renderPowers();
  }
  async function roundIntro(n, name, tagline, cls) {
    put(arena, );
    S.sfxWhoosh();
    const c = callout(name, { cls: `round ${cls}`, sub: tagline, ms: 1500 });
    c.dataset.n = n;
    await wait(1400);
  }

  /* ============ INTRO: sūtra card + the trick ============ */
  async function intro() {
    st.round = 'intro'; renderPowers();
    const s = SUTRA_LINE(tech);
    const idx = ORDERED.findIndex(t => t.id === tech.id) + 1;
    const ex = tech.gen(2);
    const cont = el('button', { class: 'ax-btn go big pulse' }, 'Show me the trick ▶');
    const card = el('div', { class: 'ax-intro-card slam', style: `--tc:${tech.color};` },
      el('div', { class: 'ax-lvl-tag' }, hard ? `LEVEL ${idx} · HARD` : `LEVEL ${idx}`),
      el('h1', { class: 'ax-intro-title' }, tech.title),
      s ? el('div', { class: 'ax-sutra' },
        el('div', { class: 'ax-sutra-kind' }, s.kind),
        el('div', { class: 'ax-deva' }, s.deva),
        el('div', { class: 'ax-iast' }, s.iast),
        el('div', { class: 'ax-meaning' }, `“${s.meaning}”`))
        : el('div', { class: 'ax-sutra skill' }, el('div', { class: 'ax-sutra-kind' }, 'Abhyāsa · supporting skill'), el('div', { class: 'ax-meaning' }, tech.subtitle || tech.blurb)),
      cont);
    put(arena, el('div', { class: 'ax-center' }, card));
    S.sfxUnlock();   // santoor flourish + bell as the sūtra card lands
    await new Promise(r => { cont.onclick = r; keyHandlers.add(function k(e) { if (e.key === 'Enter' || e.key === ' ') { keyHandlers.delete(k); r(); } }); });
    if (dead) return;
    S.sfxBlip();
    // the trick, flashed one step at a time
    const lines = el('div', { class: 'ax-trick-steps' });
    const go = el('button', { class: 'ax-btn go big', style: 'visibility:hidden' }, 'I’m ready — GO! ⚡');
    const trick = el('div', { class: 'ax-trick pop', style: `--tc:${tech.color};` },
      el('div', { class: 'ax-trick-tag' }, 'THE TRICK'),
      el('div', { class: 'ax-trick-q' }, shownText(ex), ex.sub ? el('small', {}, ex.sub) : null),
      lines, go);
    put(arena, el('div', { class: 'ax-center' }, trick));
    let skip = false;
    const skipper = (e) => { if (e.key === 'Enter' || e.key === ' ') skip = true; };
    keyHandlers.add(skipper);
    trick.addEventListener('click', (e) => { if (e.target !== go) skip = true; });
    for (let i = 0; i < ex.steps.length; i++) {
      const stp = ex.steps[i];
      const last = i === ex.steps.length - 1;
      lines.append(el('div', { class: `ax-step ${last ? 'final' : ''}`, style: `animation-delay:0ms` },
        el('span', { class: 'ax-step-n' }, String(i + 1)),
        el('span', { class: 'ax-step-l' }, stp.label),
        el('b', { class: 'ax-step-v' }, stp.value)));
      S.sfxBlip();
      for (let t = 0; t < 9 && !skip && !dead; t++) await wait(100);
    }
    keyHandlers.delete(skipper);
    go.style.visibility = 'visible';
    go.classList.add('pulse');
    await new Promise(r => { go.onclick = r; keyHandlers.add(function k(e) { if (e.key === 'Enter' || e.key === ' ') { keyHandlers.delete(k); r(); } }); });
    if (dead) return;
    await countdown();
  }
  async function countdown() {
    put(arena, );
    for (const n of ['3', '2', '1']) { if (dead) return; S.sfxCount(false); callout(n, { cls: 'count', ms: 650 }); await wait(620); }
    S.sfxCount(true); callout('GO!', { cls: 'count go', ms: 700 }); flash('#ffd166', 180);
    await wait(450);
  }

  /* ============ ROUND: BUBBLE POP ============ */
  async function roundPop(count) {
    setRound('pop', el('span', {}, el('b', {}, 'BUBBLE POP'), el('span', { class: 'ax-round-n' }, `0 / ${count}`)));
    const qEl = el('div', { class: 'ax-q' });
    const sky = el('div', { class: 'ax-sky' });
    put(arena, el('div', { class: 'ax-pop-wrap' }, qEl, sky));
    for (let i = 0; i < count && !dead; i++) {
      roundEl.querySelector('.ax-round-n').textContent = `${i + 1} / ${count}`;
      const t = techFor();
      const p = t.gen(bandFor('pop', i));
      const wrongs = wrongsFor(p, 3);
      let opts = shuffle([{ v: p.answer, ok: true }, ...wrongs]);
      put(qEl, el('div', { class: 'ax-q-text pop', style: `--tc:${t.color}` }, shownText(p)), p.sub ? el('div', { class: 'ax-q-sub' }, p.sub) : null,
        rush ? el('div', { class: 'ax-q-tech', style: `background:${t.color}` }, t.title) : null);
      const dur = Math.max(2600, (5600 - i * 260) * speed());
      const lanes = opts.length;
      const rise = sky.clientHeight + 150;
      const bubbles = opts.map((o, k) => {
        const b = el('button', { class: 'ax-bubble', style: `left:${6 + ((k + 0.5) / lanes) * 88}%;--h:${(k * 83 + i * 37) % 360};`, 'aria-label': `answer ${o.v}` },
          el('span', { class: 'ax-bubble-key' }, String(k + 1)), el('span', { class: 'ax-bubble-v' }, o.v));
        b._o = o;
        sky.append(b);
        const a = b.animate([{ transform: 'translate(-50%, 0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%, -12%) scale(1)', opacity: 1, offset: 0.08 }, { transform: `translate(-50%, ${-rise}px)`, opacity: 1 }],
          { duration: dur + k * 140, delay: k * 110, easing: 'linear', fill: 'forwards' });
        pausables.add(a);
        b._a = a;
        return b;
      });
      const shownAt = performance.now();
      let lock = false;
      const outcome = await new Promise(resolve => {
        splitHook = () => {
          const ws = bubbles.filter(b => !b._o.ok && !b.classList.contains('gone'));
          ws.slice(0, Math.max(1, Math.ceil(ws.length / 2))).forEach(b => { b.classList.add('gone'); b.disabled = true; const c = centerOf(b); burst(c.x, c.y, { n: 8, power: 0.4, colors: ['#ccc', '#fff'] }); });
        };
        if (st.split) splitHook();
        const choose = (b) => {
          if (lock || dead || paused || b.classList.contains('gone')) return;
          lock = true;
          resolve({ b, ok: b._o.ok, ms: performance.now() - shownAt });
        };
        bubbles.forEach(b => { b.onclick = () => choose(b); });
        const kh = (e) => { const n = Number(e.key); if (n >= 1 && n <= bubbles.length) choose(bubbles[n - 1]); };
        keyHandlers.add(kh);
        const last = bubbles[bubbles.length - 1]._a;
        last.onfinish = () => { if (!lock) { lock = true; resolve({ b: null, ok: false, timeout: true }); } };
        bubbles._kh = kh;
      });
      keyHandlers.delete(bubbles._kh);
      splitHook = null;
      bubbles.forEach(b => { b._a.pause(); pausables.delete(b._a); b.disabled = true; });
      if (dead) return;
      if (outcome.ok) {
        S.sfxPop();
        outcome.b.classList.add('popped');
        good(outcome.b, 100, 1 - outcome.ms / dur);
        bubbles.filter(b => b !== outcome.b).forEach(b => b.classList.add('fade'));
        await wait(380);
      } else {
        const right = bubbles.find(b => b._o.ok);
        right.classList.add('reveal');
        const why = outcome.b?._o.why || null;
        if (outcome.timeout) callout('TOO SLOW', { cls: 'bad small', ms: 700 });
        const over = bad(outcome.b, why);
        bubbles.filter(b => b !== right && b !== outcome.b).forEach(b => b.classList.add('fade'));
        await wait(why ? 1500 : 1000);
        if (over) return 'over';
      }
      put(sky, );
    }
  }

  /* ============ ROUND: ZAP (true / false) ============ */
  async function roundZap(count) {
    setRound('zap', el('span', {}, el('b', {}, 'ZAP!'), el('span', { class: 'ax-round-n' }, `0 / ${count}`)));
    const bar = el('div', { class: 'ax-tbar' }, el('i'));
    const cardHost = el('div', { class: 'ax-zap-host' });
    const noBtn = el('button', { class: 'ax-zap-btn no' }, el('span', {}, '✗'), el('small', {}, 'FALSE  ←'));
    const yesBtn = el('button', { class: 'ax-zap-btn yes' }, el('span', {}, '✓'), el('small', {}, '→  TRUE'));
    put(arena, el('div', { class: 'ax-zap' }, bar, cardHost, el('div', { class: 'ax-zap-btns' }, noBtn, yesBtn)));
    for (let i = 0; i < count && !dead; i++) {
      roundEl.querySelector('.ax-round-n').textContent = `${i + 1} / ${count}`;
      const t = techFor();
      const p = t.gen(bandFor('zap', i));
      const truth = Math.random() < 0.5;
      const w = truth ? null : wrongsFor(p, 1)[0];
      const shown = truth ? p.answer : w.v;
      const card = el('div', { class: 'ax-zap-card in', style: `--tc:${t.color}` },
        rush ? el('div', { class: 'ax-q-tech', style: `background:${t.color}` }, t.title) : null,
        el('div', { class: 'ax-zap-eq' }, shownText(p), el('span', { class: 'eq' }, ' = '), el('b', {}, shown)),
        p.sub ? el('div', { class: 'ax-q-sub' }, p.sub) : null);
      card._truth = truth;   // read by dev-arcade.html's bot
      put(cardHost, card);
      const ms = Math.max(1700, 3400 * speed() - i * 70);
      const tm = timer(ms, (k) => { bar.firstChild.style.transform = `scaleX(${1 - k})`; bar.classList.toggle('low', k > 0.7); });
      const judge = (v) => { if (!paused) tm.stop(v); };
      noBtn.onclick = () => judge('false'); yesBtn.onclick = () => judge('true');
      const kh = (e) => { if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'f') judge('false'); if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'j') judge('true'); };
      keyHandlers.add(kh);
      const res = await tm.done;
      keyHandlers.delete(kh);
      if (dead) return;
      const ok = res !== 'timeout' && (res === 'true') === truth;
      card.classList.remove('in');
      card.classList.add(res === 'true' ? 'out-r' : res === 'false' ? 'out-l' : 'out-d');
      const btn = res === 'true' ? yesBtn : noBtn;
      if (ok) { good(card, 80, 1 - tm.elapsed() / ms); btn.classList.add('flash-ok'); setTimeout(() => btn.classList.remove('flash-ok'), 300); await wait(260); }
      else {
        const why = !truth && w?.why ? w.why : truth ? `It was true: ${shownText(p)} = ${p.answer}.` : `Careful — ${shownText(p)} = ${p.answer}, not ${shown}.`;
        if (res === 'timeout') callout('TOO SLOW', { cls: 'bad small', ms: 700 });
        if (bad(null, why)) { await wait(1300); return 'over'; }
        await wait(1100);
      }
    }
  }

  /* ============ ROUND: BOSS — Granthi the Knot ============ */
  async function roundBoss(hp, { mini = false } = {}) {
    setRound('boss', el('span', {}, el('b', {}, mini ? 'MINI-BOSS' : 'BOSS FIGHT')));
    const bossColor = rush ? '#8338ec' : color;
    const knot = el('div', { class: 'ax-knot', html: knotSVG(hp, bossColor) });
    const hpBar = el('div', { class: 'ax-hp' }, ...Array.from({ length: hp }, () => el('i')));
    const nameTag = el('div', { class: 'ax-boss-name' }, el('b', {}, 'GRANTHI'), el('span', {}, ' · the Knot of Confusion'));
    const atk = el('div', { class: 'ax-tbar atk' }, el('i'));
    const qEl = el('div', { class: 'ax-boss-q' });
    const disp = el('div', { class: 'ax-display' }, el('span', { class: 'ax-caret' }));
    let typed = '';
    const setTyped = (v) => { typed = v.slice(0, 9); put(disp, document.createTextNode(typed), el('span', { class: 'ax-caret' })); };
    let submit = null;
    const pad = el('div', { class: 'ax-pad' },
      ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎'].map(k => el('button', {
        class: `ax-key ${k === '⏎' ? 'enter' : k === '⌫' ? 'del' : ''}`,
        onclick: () => { if (paused) return; S.sfxTick(); if (k === '⌫') setTyped(typed.slice(0, -1)); else if (k === '⏎') submit?.(); else setTyped(typed + k); },
      }, k)));
    put(arena, el('div', { class: 'ax-boss' },
      el('div', { class: 'ax-boss-top' }, nameTag, hpBar),
      knot, atk, qEl, disp, pad));
    knot.classList.add('enter');
    S.sfxBossLaugh();
    await wait(700);
    let hpLeft = hp;
    const kh = (e) => {
      if (/^\d$/.test(e.key)) { setTyped(typed + e.key); S.sfxTick(); }
      else if (e.key === 'Backspace') setTyped(typed.slice(0, -1));
      else if (e.key === 'Enter') submit?.();
    };
    keyHandlers.add(kh);
    while (hpLeft > 0 && !dead) {
      const t = techFor();
      const band = bandFor('boss');
      const p = t.gen(band);
      setTyped('');
      put(qEl, rush ? el('div', { class: 'ax-q-tech', style: `background:${t.color}` }, t.title) : null,
        el('div', { class: 'ax-q-text pop', style: `--tc:${t.color}` }, shownText(p)), p.sub ? el('div', { class: 'ax-q-sub' }, p.sub) : null);
      qEl._answer = p.answer;   // read by dev-arcade.html's bot
      const ms = Math.max(6500, (hard ? 11000 : 13000) * speed());
      const shownAt = performance.now();
      let firstKey = 0;
      const tm = timer(ms, (k) => { atk.firstChild.style.transform = `scaleX(${1 - k})`; atk.classList.toggle('low', k > 0.72); knot.classList.toggle('angry', k > 0.72); if (!firstKey && typed) firstKey = performance.now() - shownAt; });
      submit = () => { if (typed) tm.stop('submit'); };
      const res = await tm.done;
      submit = null;
      if (dead) return;
      const ms2 = performance.now() - shownAt;
      if (res === 'submit' && typed === p.answer) {
        recordAttempt(profile, t.id, band, true, ms2, st.combo, false, { firstMs: firstKey });
        hpLeft--;
        const loops = knot.querySelectorAll('.kloop');
        const lp = loops[hpLeft];
        if (lp) lp.classList.add('untie');
        hpBar.children[hpLeft]?.classList.add('gone');
        knot.classList.remove('hurt'); void knot.offsetWidth; knot.classList.add('hurt');
        S.sfxBossHit(); shakeEl(stage, 0.6);
        const c = centerOf(knot);
        popText(c.x + 50, c.y - 40, pick(['POW!', 'WHAM!', 'UNTIED!', 'CRACK!', 'SNAP!']), { cls: 'word big' });
        good(knot, 220, 1 - ms2 / ms);
        await wait(380);
      } else {
        const given = res === 'submit' ? typed : null;
        if (given !== null) recordAttempt(profile, t.id, band, false, ms2, 0, false, { error: classifyError(p, given), firstMs: firstKey });
        const trap = given ? (p.traps || []).find(x => x.v === given) : null;
        knot.classList.remove('attack'); void knot.offsetWidth; knot.classList.add('attack');
        S.sfxBossLaugh();
        if (res === 'timeout') callout('KNOT STRIKES!', { cls: 'bad small', ms: 800 });
        // show the right answer + the trick, briefly — the game still teaches
        qEl.append(el('div', { class: 'ax-reveal' }, el('span', {}, 'Answer '), el('b', {}, p.answer),
          el('div', { class: 'ax-reveal-steps' }, ...p.steps.slice(0, 3).map(s => el('div', {}, `${s.label}: `, el('b', {}, s.value))))));
        const over = bad(null, trap ? trap.why : null);
        await wait(2300);
        if (over) { keyHandlers.delete(kh); return 'over'; }
      }
    }
    keyHandlers.delete(kh);
    if (dead) return;
    // defeat — the knot unties into a straight golden thread (a sūtra!)
    st.bossBeaten = true;
    knot.classList.add('defeated');
    S.sfxWin(); flash('#ffd166', 300);
    const c = centerOf(knot);
    burst(c.x, c.y, { n: 70, power: 1.6 }); ring(c.x, c.y, { r1: 260, color: '#ffd166', life: 0.8, w: 16 });
    callout(mini ? 'UNTIED!' : 'K.O.!', { cls: 'ko', sub: mini ? '' : 'the knot becomes a sūtra — a thread', ms: 1600 });
    st.score += mini ? 300 : 1000;
    renderScore();
    await wait(1700);
  }

  /* ============ continue? ============ */
  async function offerContinue() {
    if (st.continued) return false;
    const cost = 60;
    const can = (A.coins || 0) >= cost;
    S.sfxLose();
    return new Promise(resolve => {
      const num = el('div', { class: 'ax-cont-num' }, '9');
      const yes = el('button', { class: 'ax-btn go big', disabled: can ? null : 'true' }, 'Continue · ', el('span', { class: 'ax-coin-ico' }), String(cost));
      const no = el('button', { class: 'ax-btn' }, 'End run');
      const ov = el('div', { class: 'ax-overlay' }, el('div', { class: 'ax-panel pop' },
        el('div', { class: 'ax-panel-title red' }, 'CONTINUE?'), num,
        el('p', { class: 'ax-panel-sub' }, can ? `Spend ${cost} coins to get 2 hearts back. You have ${A.coins}.` : `You need ${cost} coins to continue — you have ${A.coins}.`),
        el('div', { class: 'ax-btns col' }, yes, no)));
      stage.append(ov);
      let n = 9;
      const iv = setInterval(() => { if (paused) return; n--; num.textContent = String(n); num.classList.remove('tick'); void num.offsetWidth; num.classList.add('tick'); S.sfxTick(); if (n <= 0) done(false); }, 1000);
      function done(v) { clearInterval(iv); ov.remove(); resolve(v); }
      yes.onclick = () => {
        if (!spendCoins(profile, cost)) return;
        st.continued = true; st.hearts = 2; renderHearts(); S.sfxCoin(); callout('CONTINUE!', { cls: 'cool' });
        done(true);
      };
      no.onclick = () => done(false);
    });
  }

  /* ============ results ============ */
  async function results() {
    st.round = 'end'; renderPowers();
    stage.classList.add('ended');
    clearTimeout(teachT); teachEl.classList.remove('on');
    stage.classList.remove('fever', 'slowmo');
    const acc = st.total ? st.right / st.total : 0;
    let stars = 0;
    if (!rush && st.bossBeaten) { stars = 1; if (st.heartsLost <= 1 && !st.continued) stars = 2; if (st.heartsLost === 0 && acc >= 0.85) stars = 3; }
    const before = rush ? null : levelRec(profile, tech.id);
    let saved = { newBest: false, newStars: 0, firstClear: false };
    let cardRes = null, newRushBest = false;
    if (rush) newRushBest = saveRush(profile, st.score, st.wave);
    else { saved = saveRun(profile, tech.id, { score: st.score, stars, hard }); cardRes = grantCard(profile, tech, stars); }
    const coins = Math.min(60, Math.floor(st.score / 600)) + stars * 8 + (saved.firstClear ? 20 : 0) + (newRushBest ? 20 : 0) + (rush ? Math.min(40, st.wave * 6) : 0);
    addCoins(profile, coins);
    const xp = rush ? Math.min(60, 10 + st.wave * 8) : st.bossBeaten ? 20 + stars * 10 : 5;
    grantXp(profile, xp);
    if (!rush && st.bossBeaten) markStep(profile, tech.id, 'play');
    questEvent(profile, 'game_play', 1);
    questEvent(profile, 'best_streak', st.maxCombo);
    window.dispatchEvent(new CustomEvent('vsm:gamedone'));
    persist();

    const win = rush ? true : st.bossBeaten;
    const idx = rush ? -1 : ORDERED.findIndex(t => t.id === tech.id);
    const nextT = !rush && idx >= 0 ? ORDERED[idx + 1] : null;
    const starEls = [0, 1, 2].map(() => el('span', { class: 'ax-star' }, '★'));
    const scoreNum = el('div', { class: 'ax-final-score' }, '0');
    const coinNum = el('b', {}, '0');
    const panel = el('div', { class: `ax-results pop ${win ? 'win' : 'lose'}` },
      el('div', { class: 'ax-res-title' }, rush ? 'RUSH OVER' : win ? 'LEVEL CLEAR!' : 'GAME OVER'),
      rush ? el('div', { class: 'ax-res-sub' }, `Reached wave ${st.wave + 1}`) : el('div', { class: 'ax-stars' }, ...starEls),
      el('div', { class: 'ax-res-scorebox' }, el('span', {}, 'SCORE'), scoreNum),
      (rush ? newRushBest : saved.newBest && st.score > 0) ? el('div', { class: 'ax-newbest' }, 'NEW HIGH SCORE!') : null,
      el('div', { class: 'ax-res-stats' },
        el('div', {}, el('b', {}, `${Math.round(acc * 100)}%`), el('span', {}, 'accuracy')),
        el('div', {}, el('b', {}, String(st.maxCombo)), el('span', {}, 'best combo')),
        el('div', { class: 'coin' }, el('b', {}, el('span', { class: 'ax-coin-ico' }), ' +', coinNum), el('span', {}, 'coins')),
        el('div', {}, el('b', {}, `+${xp}`), el('span', {}, 'XP'))),
      !win ? el('p', { class: 'ax-res-tip' }, 'Tip: replay “The trick” at the start, or open the lesson in Learn — then come back and untie that knot.') : null);
    const cardSlot = el('div', { class: 'ax-card-slot' });
    const btns = el('div', { class: 'ax-btns' },
      win && nextT ? el('button', { class: 'ax-btn go big pulse', onclick: () => { destroy(); onNext?.(nextT); } }, `Next level ▶`) : null,
      el('button', { class: `ax-btn ${win && nextT ? '' : 'go big'}`, onclick: () => { destroy(); onNext?.(rush ? 'rush' : tech, { hard }); } }, rush || !win ? '↻ Play again' : '↻ Replay'),
      !rush ? el('button', { class: 'ax-btn', onclick: () => { destroy(); location.hash = `#/t/${tech.id}/learn`; } }, 'Lesson') : null,
      el('button', { class: 'ax-btn', onclick: () => quit() }, 'Arcade'));
    put(arena, el('div', { class: 'ax-center' }, panel, cardSlot, btns));
    // the reveal sequence
    if (win) { S.sfxWin(); confetti(win && stars === 3 ? 180 : 90); } else S.sfxLose();
    await wait(450);
    for (let i = 0; i < stars; i++) {
      if (dead) return;
      starEls[i].classList.add('on');
      const c = centerOf(starEls[i]);
      burst(c.x, c.y, { n: 30, colors: ['#ffd166', '#ffb703', '#fff'], power: 1 });
      ring(c.x, c.y, { color: '#ffd166', r1: 80 });
      S.sfxStar(i);
      await wait(380);
    }
    // score count-up
    const t0 = performance.now();
    await new Promise(r => {
      const step = (now) => { const k = Math.min(1, (now - t0) / 900); scoreNum.textContent = Math.round(st.score * (1 - Math.pow(1 - k, 3))).toLocaleString(); if (k < 1 && !dead) requestAnimationFrame(step); else r(); };
      requestAnimationFrame(step);
    });
    if (dead) return;
    // coins
    if (coins) {
      const c = centerOf(coinNum);
      coinShower(c.x, c.y, Math.min(24, 6 + Math.floor(coins / 4)));
      let n = 0; const iv = setInterval(() => { n = Math.min(coins, n + Math.ceil(coins / 12)); coinNum.textContent = String(n); S.sfxCoin(); if (n >= coins) clearInterval(iv); }, 60);
    }
    // card reveal
    if (cardRes) {
      await wait(700);
      if (dead) return;
      cardSlot.append(cardReveal(tech, cardRes));
      S.sfxUnlock();
      const c = centerOf(cardSlot);
      burst(c.x, c.y, { n: 50, power: 1.3 });
    }
  }

  function cardReveal(t, kind) {
    const s = t.sutraId ? getSutra(t.sutraId) : null;
    return el('div', { class: 'ax-earned' },
      el('div', { class: 'ax-earned-tag' }, kind === 'foil' ? '✦ FOIL CARD UNLOCKED ✦' : 'NEW SŪTRA CARD!'),
      el('div', { class: `sutra-card flip-in ${kind === 'foil' ? 'foil' : ''}`, style: `--tc:${t.color};` },
        el('div', { class: 'sc-kind' }, s ? (isSubSutra(t.sutraId) ? 'Sub-sūtra' : 'Sūtra') : 'Abhyāsa skill'),
        s ? el('div', { class: 'sc-deva' }, s.deva) : el('div', { class: 'sc-deva skill' }, t.title),
        s ? el('div', { class: 'sc-iast' }, s.iast) : null,
        el('div', { class: 'sc-meaning' }, s ? `“${s.meaning}”` : (t.subtitle || ''))));
  }

  /* ============ the flow ============ */
  async function play() {
    renderHearts(); renderCombo(); renderPowers();
    S.ambienceStart();
    if (!rush) {
      await intro(); if (dead) return;
      await roundIntro(1, 'BUBBLE POP', 'tap the right answer before it floats away', 'r1');
      if (await withContinue(() => roundPop(hard ? 8 : 7))) return results();
      if (dead) return;
      st.slow = 1; stage.classList.remove('slowmo');
      await roundIntro(2, 'ZAP!', 'true or false — trust your eye', 'r2');
      if (await withContinue(() => roundZap(hard ? 10 : 8))) return results();
      if (dead) return;
      st.slow = 1; stage.classList.remove('slowmo');
      await roundIntro(3, 'BOSS FIGHT', 'type the answers to untie Granthi', 'r3');
      if (await withContinue(() => roundBoss(hard ? 6 : 5))) return results();
      if (dead) return;
      return results();
    }
    // Saṅgama Rush — endless waves of mixed techniques
    await countdown();
    for (st.wave = 0; !dead; st.wave++) {
      callout(`WAVE ${st.wave + 1}`, { cls: 'round r1', sub: st.wave ? 'faster now…' : 'every technique you’ve cleared', ms: 1300 });
      await wait(1200);
      st.slow = 1; stage.classList.remove('slowmo');
      if (await withContinue(() => roundPop(4))) break;
      if (dead) return;
      if (await withContinue(() => roundZap(5))) break;
      if (dead) return;
      if (await withContinue(() => roundBoss(3, { mini: true }))) break;
      if (dead) return;
      if (st.hearts < 3) { st.hearts++; renderHearts(); callout('+1 ❤', { cls: 'cool', ms: 800 }); }
    }
    if (!dead) results();
  }
  /** runs a round; if it ends the run, offers a continue and resumes. Returns true when the run is over. */
  async function withContinue(fn) {
    for (;;) {
      const r = await fn();
      if (r !== 'over') return false;
      if (dead) return true;
      const cont = await offerContinue();
      if (!cont) return true;
      // continuing restarts the same round fresh
    }
  }

  function destroy() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    S.ambienceStop();
    window.removeEventListener('keydown', onKey);
    pausables.forEach(a => { try { a.cancel(); } catch { /* */ } });
    clearTimeout(teachT);
    clearFx();
  }

  play();
  return { destroy };
}
