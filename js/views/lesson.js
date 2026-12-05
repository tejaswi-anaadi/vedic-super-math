/**
 * The lesson player — "Understand" as something you do, not something you read.
 * One screen at a time: a short idea, then a move for you to make, with
 * feedback the moment you make it. Built from data by engine/lesson.js.
 */

import { el } from '../engine/util.js';
import { rangoliBurst, rangoliRain, shake } from '../engine/motion.js';
import { chimeCorrect, chimeWrong, chimeLevel } from '../engine/audio.js';
import { hamsaSVG } from '../ui/hamsa.js';
import { icon } from '../ui/icons.js';
import { buildLesson, questionFor, shuffle } from '../engine/lesson.js';

const PRAISE = ['Yes!', 'Exactly.', 'Spot on.', 'That’s it.', 'Lovely.', 'Right again.'];
const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];
const put = (host, ...nodes) => host.append(...nodes.filter(n => n !== null && n !== undefined));
const sameNum = (a, b) => /^\d+$/.test(String(a).trim()) && Number(a) === Number(b);

export function mountLesson(container, { tech, onFinish, goTab }) {
  const screens = buildLesson(tech);
  let idx = 0;
  let cleanup = null;
  const score = { first: 0, total: 0 };
  let finished = null;

  const segs = el('div', { class: 'ls-segs', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(screens.length) });
  const count = el('span', { class: 'ls-count' });
  const stage = el('div', { class: 'ls-stage' });
  const backBtn = el('button', { class: 'btn ghost', onclick: () => go(idx - 1) }, el('span', { class: 'icon btn-ico', html: icon('arrowLeft') }), 'Back');
  const nextBtn = el('button', { class: 'btn primary large', onclick: () => go(idx + 1) });
  const foot = el('div', { class: 'ls-foot' }, backBtn, nextBtn);
  const wrap = el('div', { class: 'lesson-player view-enter', style: `--tc:${tech.color};` },
    el('div', { class: 'ls-top' }, segs, count), stage, foot);
  container.append(wrap);

  const visited = new Set();

  function setNext(label, enabled = true) {
    nextBtn.replaceChildren(label, el('span', { class: 'icon btn-ico', html: icon('arrowRight') }));
    nextBtn.disabled = !enabled;
    if (enabled) nextBtn.classList.add('ready'); else nextBtn.classList.remove('ready');
  }
  const unlock = (label = 'Continue') => { visited.add(idx); setNext(label, true); paintSegs(); };

  function paintSegs() {
    segs.replaceChildren(...screens.map((_, i) => el('i', { class: i < idx || (i === idx && visited.has(i)) ? 'on' : i === idx ? 'now' : '' })));
    segs.setAttribute('aria-valuenow', String(idx + 1));
    count.textContent = `${idx + 1} / ${screens.length}`;
  }

  function go(i) {
    if (i < 0 || i >= screens.length) return;
    if (cleanup) { cleanup(); cleanup = null; }
    idx = i;
    backBtn.style.visibility = idx === 0 ? 'hidden' : 'visible';
    foot.style.display = '';
    const s = screens[idx];
    const card = el('section', { class: `ls-card ls-${s.type} pop-in` });
    stage.replaceChildren(card);
    setNext('Continue', visited.has(idx));
    paintSegs();
    cleanup = RENDER[s.type](card, s) || null;
    const top = wrap.getBoundingClientRect().top + window.scrollY - 76;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'instant' });
  }

  /* ---------- shared pieces ---------- */
  const coach = (text, pose = 'idle') => el('div', { class: 'ls-coach' },
    el('span', { class: 'ls-swan', html: hamsaSVG({ size: 58, pose }) }),
    el('div', { class: 'ls-bubble', html: text }));

  const board = (problem, small = false) => el('div', { class: `ls-problem ${small ? 'small' : ''}` },
    el('div', { class: 'ls-problem-text' }, problem.text),
    problem.sub ? el('div', { class: 'ls-problem-sub' }, problem.sub) : null);

  function feedback(host, ok, html) {
    host.querySelector('.ls-fb')?.remove();
    const fb = el('div', { class: `ls-fb ${ok ? 'good' : 'bad'} pop-in`, role: 'status' },
      el('span', { class: 'icon', html: icon(ok ? 'check' : 'bulb') }), el('span', { html }));
    host.append(fb);
    return fb;
  }
  function burstAt(node) {
    const r = node.getBoundingClientRect();
    rangoliBurst(r.left + r.width / 2, r.top + r.height / 2, { count: 14, power: 0.8 });
  }
  function mark(first) { score.total++; if (first) score.first++; }

  /** number entry: a field, a Check button, Enter to submit */
  function numberEntry({ onSubmit, placeholder = '?' }) {
    const input = el('input', { class: 'ls-input', type: 'text', inputmode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', placeholder, 'aria-label': 'your answer' });
    const btn = el('button', { class: 'btn brand', onclick: submit }, 'Check');
    function submit() { const v = input.value.trim(); if (v) onSubmit(v, input); }
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submit(); } });
    input.addEventListener('input', () => { input.value = input.value.replace(/[^\d]/g, '').slice(0, 9); });
    const row = el('div', { class: 'ls-entry' }, input, btn);
    row.focusInput = () => { try { input.focus({ preventScroll: true }); } catch { /* no focus */ } };
    return row;
  }

  const stepRow = (n, label) => {
    const val = el('div', { class: 'ls-step-val' });
    const row = el('div', { class: 'ls-step rise-in' },
      el('span', { class: 'ls-step-n' }, String(n)),
      el('div', { class: 'ls-step-body' }, el('div', { class: 'ls-step-label' }, label), val));
    row.val = val;
    return row;
  };
  const filled = (q, step) => {
    if (q.kind === 'input' || q.kind === 'choice') {
      return [q.lead ? `${q.lead} ` : '', el('b', { class: 'hl' }, q.answer), q.tail ? ` ${q.tail}` : ''];
    }
    return [el('b', {}, step.value)];
  };

  /* ---------- screens ---------- */
  const RENDER = {
    hook(card, s) {
      const p = s.problem;
      const reveal = el('div', { class: 'ls-reveal' });
      const ask = el('div', { class: 'ls-choices two' },
        el('button', { class: 'ls-choice', onclick: () => show(true) }, 'I think so'),
        el('button', { class: 'ls-choice', onclick: () => show(false) }, 'Not yet!'));
      put(card,
        el('div', { class: 'eyebrow' }, 'The challenge'),
        board(p),
        coach('Could you do this <b>in your head</b>, in a few seconds?', 'think'),
        ask, reveal,
        tech.sutraNote ? el('p', { class: 'ls-note' }, tech.sutraNote) : null);

      function show(confident) {
        ask.remove();
        const ops = p.ops;
        reveal.replaceChildren(
          coach(confident ? 'Good — then let me show you a way that makes it <b>effortless</b>.' : 'You will in a few minutes. Watch how little there is to do.', 'celebrate'),
          ops && ops.std > ops.vedic ? el('div', { class: 'ls-ops' },
            opsBar('The school way', ops.std, ops.std, false),
            opsBar('This way', ops.vedic, ops.std, true)) : null,
          el('p', { class: 'ls-blurb' }, tech.blurb));
        unlock('Show me how');
      }
      if (visited.has(idx)) show(true);
    },

    idea(card, s) {
      const { panel } = s;
      const lines = (panel.worked || []).map(html => el('div', { class: 'ls-line', html }));
      const timers = [];
      const play = () => {
        timers.forEach(clearTimeout); timers.length = 0;
        lines.forEach((l, i) => {
          l.classList.remove('in');
          timers.push(setTimeout(() => l.classList.add('in'), 350 + i * 750));
        });
        timers.push(setTimeout(() => unlock(), 350 + lines.length * 750));
      };
      const why = panel.why ? el('div', { class: 'ls-why' }) : null;
      if (why) {
        const bodyEl = el('div', { class: 'ls-why-body' }, panel.why);
        const btn = el('button', {
          class: 'ls-why-btn', 'aria-expanded': 'false',
          onclick: () => { const open = why.classList.toggle('open'); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); },
        }, el('span', { class: 'icon', html: icon('bulb') }), 'Why does it work? Peek at the algebra', el('span', { class: 'icon chev', html: icon('chevDown') }));
        why.append(btn, bodyEl);
      }
      put(card,
        el('div', { class: 'eyebrow' }, `Idea ${s.k + 1} of ${tech.learn.length}`),
        el('h3', {}, panel.h),
        ...panel.p.map(p => el('p', { class: 'ls-p', html: p })),
        lines.length ? el('div', { class: 'ls-worked' }, lines,
          el('button', { class: 'ls-replay', onclick: play, title: 'Replay' }, el('span', { class: 'icon', html: icon('refresh') }), 'Replay')) : null,
        why);
      if (lines.length) play(); else unlock();
      return () => timers.forEach(clearTimeout);
    },

    guided(card, s) {
      const p = s.problem, steps = p.steps || [];
      const ladder = el('div', { class: 'ls-ladder' });
      const dock = el('div', { class: 'ls-dock' });
      put(card,
        el('div', { class: 'eyebrow' }, 'Together'),
        coach('Let’s solve one together. I’ll name the move — <b>you make it</b>.'),
        board(p, true), ladder, dock);
      let i = 0;
      let timer = null;

      function ask() {
        dock.replaceChildren();
        if (i >= steps.length) {
          dock.append(el('div', { class: 'ls-fb good pop-in' }, el('span', { class: 'icon', html: icon('check') }),
            el('span', { html: `<b>${p.text} = ${p.answer}</b> — and you made every move.` })));
          burstAt(ladder); chimeLevel();
          unlock();
          return;
        }
        const step = steps[i], q = questionFor(step, p, i === steps.length - 1);
        const row = stepRow(i + 1, step.label);
        row.classList.add('active');
        ladder.append(row);
        let tries = 0;

        const settle = (first, shown = false) => {
          mark(first);
          row.classList.remove('active'); row.classList.add('done'); if (shown) row.classList.add('shown');
          row.val.replaceChildren(...filled(q, step));
          row.val.classList.add('stamp');
          if (!shown) { chimeCorrect(); }
          i++;
          timer = setTimeout(ask, shown ? 900 : 480);
        };
        const miss = (host, hint) => {
          tries++; chimeWrong(); shake(row, 5);
          if (tries >= 2) { feedback(dock, false, `It’s <b>${q.answer}</b>. Look at how the move reads, then carry on.`); dock.querySelectorAll('button,input').forEach(b => { b.disabled = true; }); timer = setTimeout(() => settle(false, true), 1300); }
          else feedback(dock, false, hint || `Not quite. The move is: <b>${step.label}</b>. Try once more.`);
        };

        if (q.kind === 'reveal') {
          row.val.replaceChildren(el('b', {}, step.value));
          row.classList.add('done');
          dock.append(el('button', { class: 'btn brand', onclick: () => { i++; ask(); } }, 'Got it'));
          return;
        }
        if (q.kind === 'input') {
          row.val.replaceChildren(q.lead ? `${q.lead} ` : '', el('span', { class: 'ls-blank' }, '?'));
          const entry = numberEntry({
            onSubmit: (v, input) => {
              if (sameNum(v, q.answer)) return settle(tries === 0);
              const trap = q.final ? (p.traps || []).find(t => sameNum(v, t.v)) : null;
              input.value = ''; miss(dock, trap ? trap.why : null);
            },
          });
          dock.append(entry);
          if (i > 0) entry.focusInput();
          return;
        }
        // choice / pick
        if (q.kind === 'choice') row.val.replaceChildren(q.lead ? `${q.lead} ` : '', el('span', { class: 'ls-blank' }, '?'));
        else row.val.replaceChildren(el('span', { class: 'ls-blank wide' }, 'which one?'));
        dock.append(el('div', { class: `ls-choices ${q.kind === 'pick' ? 'stack' : ''}` },
          q.options.map(o => el('button', {
            class: 'ls-choice', onclick: (e) => {
              if (o === q.answer) return settle(tries === 0);
              e.currentTarget.classList.add('wrong'); e.currentTarget.disabled = true; miss(dock);
            },
          }, o))));
      }
      ask();
      return () => clearTimeout(timer);
    },

    order(card, s) {
      const { problem, labels } = s;
      const slots = el('div', { class: 'ls-slots' });
      const pool = el('div', { class: 'ls-pool' });
      const dock = el('div', { class: 'ls-dock' });
      put(card,
        el('div', { class: 'eyebrow' }, 'Put it in order'),
        coach('Here are the moves, shuffled. <b>Tap them in the order</b> you would make them.', 'think'),
        board(problem, true), slots, pool, dock);
      let placed = [];
      let tries = 0, solved = false;
      let order = shuffle(labels);
      if (order.every((l, i) => l === labels[i])) order = order.reverse();

      function paint() {
        slots.replaceChildren(...labels.map((_, i) => {
          const l = placed[i];
          return el('button', {
            class: `ls-slot ${l ? 'full' : ''} ${solved ? 'done' : ''}`, disabled: l && !solved ? null : '',
            onclick: () => { placed = placed.filter(x => x !== l); paint(); },
          }, el('span', { class: 'ls-step-n' }, String(i + 1)), el('span', {}, l || 'tap a move below'));
        }));
        pool.replaceChildren(...order.filter(l => !placed.includes(l)).map(l =>
          el('button', { class: 'ls-chip pop-in', onclick: () => { placed.push(l); paint(); } }, l)));
        dock.querySelector('.btn')?.remove();
        if (!solved && placed.length === labels.length) dock.prepend(el('button', { class: 'btn brand', onclick: check }, 'Check the order'));
      }
      function check() {
        const ok = placed.every((l, i) => l === labels[i]);
        if (ok) {
          solved = true; mark(tries === 0); chimeCorrect(); burstAt(slots); paint();
          feedback(dock, true, `${praise()} That is the whole method, in order.`);
          unlock();
          return;
        }
        tries++; chimeWrong(); shake(slots, 5);
        if (tries >= 2) {
          solved = true; mark(false); placed = labels.slice(); paint();
          feedback(dock, false, 'Here is the order. Read it top to bottom once — it will stick.');
          unlock();
        } else {
          placed = placed.filter((l, i) => l === labels[i] && placed.slice(0, i).every((x, k) => x === labels[k]));
          paint();
          feedback(dock, false, 'Not quite — I kept the ones that were right from the top. Try the rest again.');
        }
      }
      paint();
      if (visited.has(idx)) { solved = true; placed = labels.slice(); paint(); }
    },

    spot(card, s) {
      const p = s.problem;
      const names = shuffle(['Asha', 'Bala', 'Charu', 'Dev']);
      const options = shuffle([{ v: p.answer, ok: true }, ...p.traps.slice(0, 2).map(t => ({ v: t.v, why: t.why }))]);
      const dock = el('div', { class: 'ls-dock' });
      let tries = 0, solved = false;
      put(card,
        el('div', { class: 'eyebrow' }, 'Spot the slip'),
        coach('Three friends tried this one. Only <b>one is right</b> — who?', 'think'),
        board(p, true),
        el('div', { class: 'ls-choices stack' }, options.map((o, i) => el('button', {
          class: 'ls-choice named', onclick: (e) => {
            if (solved) return;
            const b = e.currentTarget;
            if (o.ok) {
              solved = true; mark(tries === 0); b.classList.add('right'); chimeCorrect(); burstAt(b);
              const slips = options.filter(x => !x.ok).map(x => `<li><b>${x.v}</b> — ${x.why}</li>`).join('');
              feedback(dock, true, `${praise()} <b>${p.answer}</b> is right. The other two are slips worth knowing:<ul>${slips}</ul>`);
              unlock();
            } else {
              tries++; b.classList.add('wrong'); b.disabled = true; chimeWrong(); shake(b, 5);
              feedback(dock, false, `That one has a slip. ${o.why}`);
            }
          },
        }, el('span', { class: 'who' }, names[i]), el('span', { class: 'val' }, o.v)))),
        dock);
    },

    solo(card, s) {
      const p = s.problem, steps = p.steps || [];
      const ladder = el('div', { class: 'ls-ladder' });
      const dock = el('div', { class: 'ls-dock' });
      let shown = 0, tries = 0, solved = false;
      const hintBtn = el('button', { class: 'btn ghost small', onclick: hint }, el('span', { class: 'icon btn-ico', html: icon('bulb') }), 'Give me a hint');
      function hint() {
        if (shown >= steps.length - 1) return;
        const st = steps[shown];
        const row = stepRow(shown + 1, st.label);
        row.classList.add('done', 'shown'); row.val.replaceChildren(el('b', {}, st.value));
        ladder.append(row); shown++;
        if (shown >= steps.length - 1) hintBtn.disabled = true;
      }
      const numeric = /^\d+$/.test(p.answer);
      const finish = (first) => {
        solved = true; mark(first); chimeLevel(); burstAt(card);
        entry.querySelectorAll('button,input').forEach(b => { b.disabled = true; }); hintBtn.disabled = true;
        feedback(dock, true, `${praise()} <b>${p.text} = ${p.answer}</b>${shown ? '' : ' — with no hints at all'}.`);
        unlock('Finish lesson');
      };
      const entry = numeric ? numberEntry({
        onSubmit: (v, input) => {
          if (solved) return;
          if (sameNum(v, p.answer)) return finish(tries === 0 && shown === 0);
          tries++; chimeWrong(); shake(input, 5); input.value = '';
          const trap = (p.traps || []).find(t => sameNum(v, t.v));
          if (tries >= 3) { while (shown < steps.length - 1) hint(); feedback(dock, false, `Follow the moves above — they lead to <b>${p.answer}</b>. Type it in to finish.`); }
          else feedback(dock, false, trap ? trap.why : 'Not yet. Take a hint if you like — there is no penalty.');
        },
      }) : el('div', { class: 'ls-entry' }, el('button', { class: 'btn brand', onclick: () => { while (shown < steps.length - 1) hint(); finish(false); } }, 'Show the moves'));
      put(card,
        el('div', { class: 'eyebrow' }, 'Your turn'),
        coach('Now one <b>all by yourself</b>. Do it in your head if you can.', 'idle'),
        board(p), ladder, entry, el('div', { class: 'ls-hint-row' }, hintBtn), dock);
      if (visited.has(idx)) { solved = true; entry.querySelectorAll('button,input').forEach(b => { b.disabled = true; }); hintBtn.disabled = true; }
    },

    done(card) {
      foot.style.display = 'none';
      if (!finished) { finished = onFinish({ ...score }) || { xp: 0 }; rangoliRain({ bursts: 5 }); chimeLevel(); }
      const recap = tech.learn[0].worked;
      put(card,
        el('div', { class: 'ls-done-swan', html: hamsaSVG({ size: 96, pose: 'celebrate' }) }),
        el('h2', {}, 'Lesson complete'),
        el('p', { class: 'ls-p' }, `You understand ${tech.title}. Now make it fast.`),
        el('div', { class: 'ls-done-stats' },
          el('div', { class: 'ls-stat' }, el('b', {}, `${score.first}/${score.total}`), el('span', {}, 'right first time')),
          el('div', { class: 'ls-stat xp' }, el('b', {}, finished.xp ? `+${finished.xp}` : '✓'), el('span', {}, finished.xp ? 'XP earned' : 'revised'))),
        recap ? el('div', { class: 'ls-worked recap' }, el('div', { class: 'ls-recap-lbl' }, 'Remember'), recap.map(html => el('div', { class: 'ls-line in', html }))) : null,
        el('div', { class: 'ls-done-cta' },
          el('button', { class: 'btn primary large', onclick: () => goTab('canvas') }, 'Watch it move', el('span', { class: 'icon btn-ico', html: icon('arrowRight') })),
          el('button', { class: 'btn ghost', onclick: () => goTab('practice') }, 'Skip to practice')));
    },
  };

  function opsBar(label, n, max, good) {
    const fill = el('i', { style: 'width:0%;' });
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${Math.max(8, Math.round((n / max) * 100))}%`; }));
    return el('div', { class: `ls-ops-row ${good ? 'good' : ''}` },
      el('span', { class: 'lbl' }, label), el('span', { class: 'track' }, fill), el('span', { class: 'n' }, `${n} ${n === 1 ? 'move' : 'moves'}`));
  }

  const onKey = (e) => {
    if (e.key !== 'Enter' || e.defaultPrevented) return;
    if (e.target && /^(BUTTON|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (!nextBtn.disabled && foot.style.display !== 'none') { e.preventDefault(); go(idx + 1); }
  };
  window.addEventListener('keydown', onKey);

  go(0);
  return { destroy() { if (cleanup) cleanup(); window.removeEventListener('keydown', onKey); } };
}
