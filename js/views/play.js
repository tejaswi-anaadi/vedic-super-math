/**
 * Play — the games arcade. Four elegant games, all fed by the same
 * problem generators, so every technique is playable every way:
 *
 *   Dhārā  — the falling stream (answer before the card lands)
 *   Vega   — true or false, at speed
 *   Truṭi  — the error hunt (find the false equations)
 *   Smṛti  — memory pairs (problem ↔ answer)
 */

import { el, ri, choice, clamp } from '../engine/util.js';
import { rangoliBurst, rangoliRain, countUp, stagger, shake } from '../engine/motion.js';
import { addXp, persist, techRecord } from '../engine/state.js';
import { chimeCorrect, chimeWrong, chimeLevel, tickArena } from '../engine/audio.js';
import { icon } from '../ui/icons.js';
import { mountMatch } from './match.js';
import { ORDERED } from '../data/realms.js';

const GAMES = [
  { id: 'dhara', ico: 'comet', title: 'Dhārā', tag: 'the falling stream', desc: 'Problems drift down like leaves. Answer before they touch the water — the stream quickens.' },
  { id: 'sopana', ico: 'steps', title: 'Sopāna', tag: 'the climb', desc: 'Twelve steps to the summit. Right climbs, wrong slips. Ninety seconds of nerve.' },
  { id: 'yantra', ico: 'yantra', title: 'Yantra', tag: 'the mandala lock', desc: 'Three rings, three answers. Rotate them into alignment and the yantra blooms.' },
  { id: 'vega', ico: 'check', title: 'Vega', tag: 'true or false, fast', desc: 'An equation flashes. Is it true? 45 seconds, arrow keys, no mercy.' },
  { id: 'truti', ico: 'eye', title: 'Truṭi', tag: 'the error hunt', desc: 'Six worked answers — some are lies. Find every false one. Beejank eyes help.' },
  { id: 'smriti', ico: 'cards', title: 'Smṛti', tag: 'memory pairs', desc: 'Flip and match each problem to its answer. Pure recall, zero pressure.' },
];

export function mountPlay(container, { tech, profile }) {
  let sub = null;
  const wrap = el('div', { class: 'play-wrap view-enter' });
  container.append(wrap);

  function hub() {
    if (sub) { sub.destroy?.(); sub = null; }
    const grid = el('div', { class: 'play-grid' },
      ...GAMES.map(g => el('button', { class: 'play-card', onclick: () => open(g.id) },
        el('span', { class: 'play-ico icon', html: icon(g.ico) }),
        el('span', { class: 'play-title' }, g.title),
        el('span', { class: 'play-tag' }, g.tag),
        el('span', { class: 'play-desc' }, g.desc))));
    const lvl = ORDERED.findIndex(t => t.id === tech.id) + 1;
    const arcade = el('button', { class: 'arcade-cta', style: `--tc:${tech.color};`, onclick: () => { location.hash = `#/arcade/play/${tech.id}`; } },
      el('span', { class: 'arcade-cta-tag' }, `ARCADE · LEVEL ${lvl}`),
      el('b', {}, 'Play it as an arcade level'),
      el('span', { class: 'arcade-cta-sub' }, 'Bubble pop, zap, then a boss fight — stars, coins and a sūtra card.'),
      el('span', { class: 'arcade-cta-go' }, '▶'));
    wrap.replaceChildren(
      arcade,
      el('p', { class: 'play-intro' }, `Or pick one of six quick games for ${tech.title}. Every game earns XP.`),
      grid);
    stagger([...grid.children], { step: 70 });
  }

  function open(id) {
    wrap.replaceChildren(el('button', { class: 'backlink', onclick: hub }, el('span', { class: 'icon', html: icon('arrowLeft') }), 'All games'));
    const stage = el('div', {});
    wrap.append(stage);
    if (id === 'smriti') sub = mountMatch(stage, { tech, profile });
    if (id === 'dhara') sub = dhara(stage, { tech, profile });
    if (id === 'sopana') sub = sopana(stage, { tech, profile });
    if (id === 'yantra') sub = yantra(stage, { tech, profile });
    if (id === 'vega') sub = vega(stage, { tech, profile });
    if (id === 'truti') sub = truti(stage, { tech, profile });
  }

  hub();
  return { destroy() { if (sub) sub.destroy?.(); } };
}

/* ---------------- shared bits ---------------- */

function endCard(stage, { title, lines, xp, onAgain, perfect = false }) {
  window.dispatchEvent(new CustomEvent('vsm:gamedone'));
  if (perfect) rangoliRain({ bursts: 4 });
  chimeLevel();
  const xpEl = el('span', { class: 'big-num' }, '0');
  stage.replaceChildren(el('div', { class: 'card wave-break pop-in' },
    el('h3', {}, title),
    el('div', { class: 'big-num', style: 'margin:6px 0;' }, '+', xpEl, el('span', { class: 'muted', style: 'font-size:16px;font-family:var(--font-ui);font-weight:600;' }, ' XP')),
    ...lines.map(l => el('div', { class: 'tiny muted' }, l)),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn primary', onclick: onAgain }, 'Play again'))));
  countUp(xpEl, xp, { ms: 600 });
}

/** wrong-but-plausible value for an equation (trap first, perturbation else) */
function plausibleWrong(p) {
  if (p.traps && p.traps.length) return choice(p.traps).v;
  const a = Number(p.answer);
  const tweaks = [a + 10, a - 10, a + 100, a - 100, a + 1, a - 1].filter(x => x > 0 && String(x) !== p.answer);
  return String(choice(tweaks));
}

/* ============================================================
   DHĀRĀ — the falling stream
   ============================================================ */

function dhara(stage, { tech, profile }) {
  let dead = false, raf = 0, spawnTimer = 0;
  const rec = techRecord(profile, tech.id);
  const band = clamp(rec.maxBand, 1, 2);

  function start() {
    let score = 0, lamps = 3, elapsed = 0, last = performance.now();
    let fallMs = 11000, spawnMs = 5200;
    const cards = []; // {el, p, born}
    const scoreEl = el('span', { style: 'font-family:var(--font-play);font-weight:800;font-size:24px;' }, '0');
    const livesHTML = (n) => Array.from({ length: 3 }, (_, i) => `<span class="icon ${i < n ? '' : 'off'}">${icon('flameFill')}</span>`).join('');
    const lampsEl = el('span', { class: 'lives', 'aria-label': 'lives', html: livesHTML(3) });
    const arena = el('div', { class: 'dhara-arena' });
    const water = el('div', { class: 'dhara-water' });
    arena.append(water);
    const input = el('input', {
      class: 'answer-input dhara-input', type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'answer',
      placeholder: 'type · enter',
    });
    stage.replaceChildren(
      el('div', { class: 'arena-hud' },
        el('div', {}, scoreEl, el('span', { class: 'muted tiny', style: 'font-weight:700;' }, ' caught')),
        el('div', { class: 'tiny muted', style: 'font-weight:700;' }, tech.title),
        lampsEl),
      arena,
      el('div', { class: 'answer-row', style: 'margin-top:14px;' }, input));
    input.focus();

    function spawn() {
      const p = tech.gen(band);
      const card = el('div', { class: 'dhara-card' }, p.text);
      card.style.left = `${ri(8, 72)}%`;
      arena.append(card);
      cards.push({ el: card, p, y: -12 });
    }
    spawn();

    function submit() {
      const v = input.value.trim();
      if (!v) return;
      const hit = cards.filter(c => c.p.answer === v).sort((a, b) => b.y - a.y)[0];
      if (hit) {
        score++;
        scoreEl.textContent = String(score);
        chimeCorrect();
        const r = hit.el.getBoundingClientRect();
        rangoliBurst(r.left + r.width / 2, r.top + r.height / 2, { count: 14, power: 0.8 });
        hit.el.remove();
        cards.splice(cards.indexOf(hit), 1);
      } else {
        chimeWrong();
        input.classList.add('wrong');
        setTimeout(() => input.classList.remove('wrong'), 380);
      }
      input.value = '';
    }
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    input.addEventListener('input', () => { input.value = input.value.replace(/[^\d]/g, ''); });

    function loop(now) {
      if (dead) return;
      const dt = now - last; last = now;
      elapsed += dt;
      // difficulty ramp
      fallMs = Math.max(6200, 11000 - elapsed / 18);
      spawnMs = Math.max(2600, 5200 - elapsed / 24);
      spawnTimer += dt;
      if (spawnTimer > spawnMs && cards.length < 4) { spawnTimer = 0; spawn(); }
      const ah = arena.clientHeight;
      for (const c of [...cards]) {
        c.y += (dt / fallMs) * 100;
        c.el.style.top = `${c.y}%`;
        if (c.y >= 86) {
          cards.splice(cards.indexOf(c), 1);
          c.el.classList.add('drown');
          setTimeout(() => c.el.remove(), 500);
          lamps--;
          lampsEl.innerHTML = livesHTML(Math.max(lamps, 0));
          shake(arena);
          chimeWrong();
          if (lamps <= 0) { finish(); return; }
        }
      }
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    function finish() {
      cancelAnimationFrame(raf);
      const xp = score * 6;
      addXp(profile, xp); persist();
      endCard(stage, {
        title: score >= 12 ? 'The stream bows to you' : 'The stream rolls on',
        lines: [`${score} caught before the water · ${Math.round(elapsed / 1000)}s survived`],
        xp, onAgain: start, perfect: score >= 12,
      });
    }
  }
  start();
  return { destroy() { dead = true; cancelAnimationFrame(raf); } };
}

/* ============================================================
   VEGA — true or false, at speed
   ============================================================ */

function vega(stage, { tech, profile }) {
  let dead = false, timer = 0;
  const rec = techRecord(profile, tech.id);
  const band = clamp(rec.maxBand, 1, 2);
  const DURATION = 45000;

  function start() {
    let score = 0, streak = 0, best = 0, wrongs = 0;
    let current = null;
    const t0 = performance.now();
    const timerEl = el('div', { class: 'arena-timer' }, '45.0');
    const scoreEl = el('span', { style: 'font-family:var(--font-play);font-weight:800;font-size:24px;' }, '0');
    const streakEl = el('div', { class: 'combo-flame' }, '');
    const eq = el('div', { class: 'problem-text', style: 'font-size:clamp(30px,5.5vw,46px);' });
    const trueBtn = el('button', { class: 'btn peacock', style: 'min-width:130px;', onclick: () => judge(true) }, 'True');
    const falseBtn = el('button', { class: 'btn', style: 'min-width:130px;background:var(--bad-soft);color:var(--bad-ink);border-color:var(--bad);box-shadow:0 3px 0 var(--bad);', onclick: () => judge(false) }, 'False');
    stage.replaceChildren(
      el('div', { class: 'arena-hud' }, timerEl,
        el('div', {}, scoreEl, el('span', { class: 'muted tiny', style: 'font-weight:700;' }, ' judged')), streakEl),
      el('div', { class: 'card problem-card' }, eq,
        el('div', { class: 'tiny muted', style: 'margin-top:8px;' }, '← false · true →'),
        el('div', { style: 'display:flex;gap:14px;justify-content:center;margin-top:22px;' }, falseBtn, trueBtn)));

    function next() {
      const p = tech.gen(band);
      const truth = Math.random() < 0.5;
      current = { p, truth, shown: truth ? p.answer : plausibleWrong(p) };
      eq.innerHTML = `${p.text} <span class="q">=</span> ${current.shown}`;
    }
    next();

    function judge(saidTrue) {
      if (dead || !current) return;
      const right = saidTrue === current.truth;
      if (right) {
        score++; streak++; best = Math.max(best, streak);
        chimeCorrect();
        scoreEl.textContent = String(score);
      } else {
        wrongs++; streak = 0;
        chimeWrong();
        shake(eq.closest('.card'));
      }
      streakEl.innerHTML = streak >= 2 ? `${icon('flameFill')}${streak}×` : '';
      next();
    }

    function onKey(e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); judge(true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); judge(false); }
    }
    window.addEventListener('keydown', onKey);

    timer = setInterval(() => {
      if (dead) { clearInterval(timer); window.removeEventListener('keydown', onKey); return; }
      const left = DURATION - (performance.now() - t0);
      timerEl.textContent = (Math.max(left, 0) / 1000).toFixed(1);
      if (left <= 8000) timerEl.classList.add('low');
      if (left <= 0) {
        clearInterval(timer);
        window.removeEventListener('keydown', onKey);
        const xp = score * 4 + best * 2;
        addXp(profile, xp); persist();
        endCard(stage, {
          title: wrongs === 0 && score > 8 ? 'A flawless eye!' : 'Sharp eyes',
          lines: [`${score} judged true-or-false · best streak ${best}× · ${wrongs} slips`],
          xp, onAgain: start, perfect: wrongs === 0 && score > 8,
        });
      }
    }, 100);
  }
  start();
  return { destroy() { dead = true; if (timer) clearInterval(timer); } };
}

/* ============================================================
   TRUṬI — the error hunt
   ============================================================ */

function truti(stage, { tech, profile }) {
  let dead = false;
  const rec = techRecord(profile, tech.id);
  const band = clamp(rec.maxBand, 1, 2);

  function start(round = 1, totalXp = 0) {
    const COUNT = 6;
    const falseCount = ri(2, 3);
    const falseIdx = new Set();
    while (falseIdx.size < falseCount) falseIdx.add(ri(0, COUNT - 1));
    const seen = new Set();
    const items = [];
    let guard = 0;
    while (items.length < COUNT && guard++ < 200) {
      const p = tech.gen(band);
      if (seen.has(p.text)) continue;
      seen.add(p.text);
      const isFalse = falseIdx.has(items.length);
      items.push({ p, isFalse, shown: isFalse ? plausibleWrong(p) : p.answer, marked: false });
    }
    const grid = el('div', { class: 'truti-grid' });
    const cards = items.map((it, i) => {
      const c = el('button', { class: 'truti-card', onclick: () => { if (dead) return; it.marked = !it.marked; c.classList.toggle('marked', it.marked); } },
        el('span', { class: 'truti-eq' }, `${it.p.text} = ${it.shown}`),
        el('span', { class: 'truti-flag icon', html: icon('eye') }));
      return c;
    });
    grid.append(...cards);
    stage.replaceChildren(
      el('div', { class: 'practice-meta' },
        el('div', { class: 'tiny muted', style: 'font-weight:700;' }, `round ${round} of 3 — mark every FALSE equation (${falseCount} hide here)`),
        el('button', { class: 'btn small primary', onclick: reveal }, 'Reveal')),
      grid);
    stagger(cards, { step: 60 });

    function reveal() {
      let right = 0;
      items.forEach((it, i) => {
        const c = cards[i];
        c.disabled = true;
        if (it.isFalse) {
          c.classList.add(it.marked ? 'caught' : 'missed');
          if (it.marked) right++;
          c.querySelector('.truti-eq').textContent = `${it.p.text} = ${it.p.answer}`;
        } else if (it.marked) {
          c.classList.add('falsealarm');
        } else {
          right++;
        }
      });
      const xp = Math.max(0, right * 5 - 5);
      const perfect = right === COUNT;
      if (perfect) { chimeLevel(); rangoliBurst(window.innerWidth / 2, window.innerHeight * 0.4, { count: 24, power: 1.1 }); }
      else chimeCorrect();
      setTimeout(() => {
        if (dead) return;
        if (round < 3) start(round + 1, totalXp + xp);
        else {
          const grand = totalXp + xp;
          addXp(profile, grand); persist();
          endCard(stage, {
            title: 'The hunt is over',
            lines: ['Three rounds of error-hunting complete — checking is a superpower.'],
            xp: grand, onAgain: () => start(1, 0), perfect,
          });
        }
      }, 2200);
    }
  }
  start();
  return { destroy() { dead = true; } };
}

/* ============================================================
   SOPĀNA — the climb. Right rises, wrong slips.
   ============================================================ */

function sopana(stage, { tech, profile }) {
  let dead = false, timer = 0;
  const rec = techRecord(profile, tech.id);
  const band = clamp(rec.maxBand, 1, 2);
  const TOP = 12, DURATION = 90000;

  function start() {
    let step = 0, answered = 0, t0 = performance.now();
    let problem = tech.gen(band);

    const track = el('div', { class: 'sopana-track' });
    const stepEls = [];
    for (let i = 0; i < TOP; i++) {
      const s = el('div', { class: 'sopana-step' });
      const frac = i / (TOP - 1);
      s.style.bottom = `${8 + frac * 78}%`;
      s.style.left = `${12 + frac * 56}%`;
      s.style.width = `${22 - frac * 8}%`;
      track.append(s);
      stepEls.push(s);
    }
    const climber = el('div', { class: 'sopana-climber', html: hamsaMini() });
    track.append(climber, el('span', { class: 'sopana-flag' }, '⛳'));

    const timerEl = el('div', { class: 'arena-timer' }, '90.0');
    const stepLbl = el('span', { style: 'font-family:var(--font-play);font-weight:800;font-size:22px;' }, '0');
    const probText = el('div', { class: 'problem-text', style: 'font-size:clamp(28px,5vw,42px);' });
    const input = el('input', { class: 'answer-input', type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'answer' });
    stage.replaceChildren(
      el('div', { class: 'arena-hud' }, timerEl,
        el('div', {}, stepLbl, el('span', { class: 'muted tiny', style: 'font-weight:700;' }, ` / ${TOP} steps`)),
        el('div', { class: 'tiny muted', style: 'font-weight:700;' }, tech.title)),
      track,
      el('div', { class: 'card problem-card', style: 'padding-top:22px;' }, probText,
        el('div', { class: 'answer-row' }, input)));
    input.focus();

    function place() {
      const frac = Math.max(step - 1, 0) / (TOP - 1);
      climber.style.bottom = `${10 + (step / TOP) * 76}%`;
      climber.style.left = `${14 + (step / TOP) * 54}%`;
      stepEls.forEach((s, i) => s.classList.toggle('lit', i < step));
      stepLbl.textContent = String(step);
    }
    function show() { probText.innerHTML = `${problem.text} <span class="q">= ?</span>`; input.value = ''; input.className = 'answer-input'; input.readOnly = false; input.focus(); }
    place(); show();

    function submit() {
      if (!input.value.trim() || dead) return;
      answered++;
      if (input.value.trim() === problem.answer) {
        step++;
        chimeCorrect();
        const r = climber.getBoundingClientRect();
        rangoliBurst(r.left + 27, r.top + 10, { count: 10, power: 0.6 });
        if (step >= TOP) { finish(true); return; }
      } else {
        step = Math.max(0, step - 1);
        chimeWrong();
        shake(track);
      }
      place();
      problem = tech.gen(band);
      show();
    }
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    input.addEventListener('input', () => { input.value = input.value.replace(/[^\d]/g, ''); });

    timer = setInterval(() => {
      if (dead) { clearInterval(timer); return; }
      const left = DURATION - (performance.now() - t0);
      timerEl.textContent = (Math.max(left, 0) / 1000).toFixed(1);
      if (left <= 15000) timerEl.classList.add('low');
      if (left <= 0) finish(false);
    }, 100);

    function finish(summit) {
      clearInterval(timer);
      const secs = Math.round((performance.now() - t0) / 1000);
      const xp = step * 5 + (summit ? Math.max(0, 90 - secs) : 0);
      addXp(profile, xp); persist();
      endCard(stage, {
        title: summit ? 'The summit! 🪔' : `${step} steps high`,
        lines: [summit ? `Climbed in ${secs}s — the time you saved became xp.` : 'The mountain keeps the rest for next time.'],
        xp, onAgain: start, perfect: summit,
      });
    }
  }
  start();
  return { destroy() { dead = true; if (timer) clearInterval(timer); } };
}

function hamsaMini() {
  return `<svg viewBox="0 0 100 80" width="54" height="44"><path d="M26 52 Q30 38 44 36 Q66 33 74 44 Q80 52 70 58 Q54 64 38 60 Q28 58 26 52Z" fill="#fff" stroke="#33275b" stroke-width="3"/><path d="M32 36 Q24 20 34 14 Q44 10 45 20 L41 27" fill="none" stroke="#33275b" stroke-width="3" stroke-linecap="round"/><path d="M42 19 L52 22 L42 26Z" fill="#f59e0b" stroke="#33275b" stroke-width="2"/><circle cx="39" cy="20" r="2" fill="#33275b"/></svg>`;
}

/* ============================================================
   YANTRA — the mandala lock. Rotate the rings into truth.
   ============================================================ */

function yantra(stage, { tech, profile }) {
  let dead = false;
  const rec = techRecord(profile, tech.id);
  const band = clamp(rec.maxBand, 1, 2);
  const RING_COLORS = ['#0e9488', '#6d5bd0', '#ec4899'];

  function start(round = 1, totalXp = 0, totalTries = 0) {
    // three problems with distinct answers
    const probs = [];
    const seen = new Set();
    let guard = 0;
    while (probs.length < 3 && guard++ < 200) {
      const p = tech.gen(band);
      if (seen.has(p.answer)) continue;
      seen.add(p.answer);
      probs.push(p);
    }
    // each ring: 4 values (1 correct + 3 decoys), random start rotation
    const rings = probs.map((p, ri_) => {
      const vals = [p.answer];
      let g = 0;
      while (vals.length < 4 && g++ < 80) {
        // decoys: traps from any of the three problems, else nearby numbers
        const w = g % 2 === 0
          ? plausibleWrong(probs[Math.floor(Math.random() * 3)])
          : String(Number(p.answer) + ri(2, 60) * (Math.random() < 0.5 ? -1 : 1));
        if (Number(w) > 0 && !vals.includes(w) && !probs.some(pp => pp.answer === w)) vals.push(w);
      }
      while (vals.length < 4) vals.push(String(Number(p.answer) + vals.length * 7 + 3));
      // shuffle
      for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [vals[i], vals[j]] = [vals[j], vals[i]]; }
      return { vals, rot: ri(0, 3), correctIdx: vals.indexOf(p.answer) };
    });

    let tries = 0;
    const sizes = [320, 232, 144];
    const ringEls = rings.map((r, i) => {
      const d = sizes[i];
      const ring = el('div', { class: 'yantra-ring', 'aria-label': `ring ${i + 1}` });
      ring.style.width = ring.style.height = `${d}px`;
      ring.style.left = ring.style.top = `${(320 - d) / 2}px`;
      ring.style.borderColor = RING_COLORS[i] + '88';
      r.vals.forEach((v, k) => {
        const ang = k * 90;
        const slot = el('span', { class: 'slot' }, v);
        slot.style.left = `${50 + 50 * Math.sin(ang * Math.PI / 180)}%`;
        slot.style.top = `${50 - 50 * Math.cos(ang * Math.PI / 180)}%`;
        slot.style.color = RING_COLORS[i];
        ring.append(slot);
      });
      ring.addEventListener('click', () => {
        if (dead) return;
        r.rot = (r.rot + 1) % 4;
        ring.style.transform = `rotate(${r.rot * 90}deg)`;
        [...ring.children].forEach(ch => { ch.style.transform = `translate(-50%,-50%) rotate(${-r.rot * 90}deg)`; });
        tickArena();
      });
      ring.style.transform = `rotate(${r.rot * 90}deg)`;
      [...ring.children].forEach(ch => { ch.style.transform = `translate(-50%,-50%) rotate(${-r.rot * 90}deg)`; });
      return ring;
    });

    const unlock = el('button', { class: 'yantra-center', onclick: check }, 'OPEN');
    const ringsWrap = el('div', { class: 'yantra-rings' },
      el('span', { class: 'yantra-keyline' }, '▼'), ...ringEls, unlock);

    stage.replaceChildren(el('div', { class: 'yantra-stage view-enter' },
      el('div', { class: 'tiny muted', style: 'font-weight:700;' }, `round ${round} of 3 — turn each ring until its TRUE answer sits under the ▼`),
      el('div', { class: 'yantra-problems' },
        ...probs.map((p, i) => el('span', { class: 'yantra-problem' },
          el('span', { class: 'dotc', style: `background:${RING_COLORS[i]};` }), `${p.text} = ?`))),
      ringsWrap));

    function check() {
      if (dead) return;
      tries++;
      // value at top (k such that (k*90 + rot*90) % 360 === 0  → k = (4 - rot) % 4)
      const allRight = rings.every(r => ((4 - r.rot) % 4) === r.correctIdx);
      if (allRight) {
        chimeLevel();
        const rect = ringsWrap.getBoundingClientRect();
        rangoliBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, { count: 30, power: 1.2 });
        const xp = Math.max(15, 60 - (tries - 1) * 15);
        setTimeout(() => {
          if (dead) return;
          if (round < 3) start(round + 1, totalXp + xp, totalTries + tries);
          else {
            const grand = totalXp + xp;
            addXp(profile, grand); persist();
            endCard(stage, {
              title: 'The yantra blooms',
              lines: [`Three locks opened in ${totalTries + tries} attempts.`],
              xp: grand, onAgain: () => start(1, 0, 0), perfect: totalTries + tries === 3,
            });
          }
        }, 900);
      } else {
        chimeWrong();
        shake(ringsWrap);
      }
    }
  }
  start();
  return { destroy() { dead = true; } };
}
