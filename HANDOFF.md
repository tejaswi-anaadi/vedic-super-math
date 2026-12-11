# Vedic Super Math (VSM) — Developer Handoff

**Anaadi iGurukulam · Anaadi Innovation Labs**
A playable web app teaching Bhāratīya / Vedic mental-math techniques.

This document is everything a new developer needs to run, understand, extend,
and deploy the project. Read it top to bottom once.

---

## 1. TL;DR — run it in 30 seconds

There is **no build step and no dependencies**. It's plain HTML + CSS +
JavaScript (ES modules). You only need a static file server because browsers
block ES-module imports from `file://`.

```bash
cd vedic-super-math
python3 serve.py                   # :8732, sends no-cache so edits always show
#  (any static server works: python3 -m http.server 8732, npx serve, …)
# open http://localhost:8732
```

Alternatives: `npx serve`, VS Code "Live Server" extension, `php -S`, nginx,
or drag the folder onto Netlify Drop / Cloudflare Pages. On macOS you can also
double-click `Start VSM.command`.

**Requirements:** just a modern browser (Chrome, Edge, Safari 15+, Firefox).
A `roundRect` polyfill is included for Safari < 16.

---

## 2. What the app is

The learner explores a board of **techniques**. Each technique runs through one
repeatable loop:

> **Understand** (comic-style lesson) → **Simulation** (animated step-by-step)
> → **Practise** (adaptive waves) → **Play** (6-game arcade) → **Race** (timed arena)

23 techniques are implemented across 6 realms (Number Sense → Patterns → Base
Magic → The Loom → Division → Cubes & Roots). Problems are **procedurally
generated** so practice is endless; an adaptive "mirror" tracks accuracy,
speed, hesitation, error type, and retention. All progress is stored per-browser
in `localStorage` — there is **no backend and no accounts**.

---

## 3. Project structure

```
index.html              app shell (loads fonts + css + js/main.js)
css/main.css            the entire design system (v8 "Prasāda" — see REDESIGN.md)
serve.py                tiny static server (port arg or $PORT; sends no-cache)
Start VSM.command       macOS double-click launcher

js/
  main.js               boot · router (hash-based) · app shell (sidebar / tab bar / top bar)
                          · welcome screen · reward toasts
  data/
    sutras.js           ★ canonical registry: 16 sūtras + 13 sub-sūtras
                          (Devanāgarī, IAST, meanings) — the fidelity source of truth
    techniques.js       ★ all 23 techniques as DATA: each = generator + steps
                          + misconception traps + learn panels + sūtra mapping
    realms.js           the six realms (units) and which techniques each holds
  engine/
    state.js            profiles · mastery · XP (grantXp) · daily goal · streak
                          · per-technique step tracking · retention (localStorage)
    rewards.js          course statistics + the 18 achievements (all derived)
    lesson.js           builds an interactive lesson for any technique from its data
    insight.js          Adaptive Learning Intelligence (error classifier + coach)
    quests.js           daily "Today's Three" quests
    motion.js           springs, count-ups, rangoli particle bursts, XP flight
    audio.js            app sounds (santoor/tabla/bansuri via nada.js)
    nada.js             the Indian instrument synthesizer (no audio assets)
    util.js             el() DOM helper, RNG, roundRect polyfill
  canvas/
    scenes.js           the Simulation theater: 6 bespoke scenes + a universal
                          animated "walkthrough" fallback that works for any technique
    cosmos.js           ambient background (drifting math glyphs)
  ui/
    icons.js            inline SVG icon set + logo
    widgets.js          progress ring, star row, step pips
    hamsa.js            the haṁsa (swan) guide character, SVG
    avatars.js          8 geometric avatar medallions
  views/
    home.js             Learn: continue card · today (goal/streak/quests) · realm path
    technique.js        technique page: breadcrumb · hero · five-step tabs
    lesson.js           the lesson player ("Understand"): step-by-step, interactive
    practice.js         adaptive practice (waves of 5, fading scaffolds, traps)
    arena.js            60-second timed race vs a personal-best "ghost"
    play.js             6-game arcade (Dhārā, Sopāna, Yantra, Vega, Truṭi, Smṛti)
    match.js            memory-pairs game
    kosha.js            Library (Sūtra Kośa), searchable
    profile.js          Progress: overview · achievements · skills · settings

dev-test.html           property-tests every generator (23 × 4 bands × 800 problems)
dev-flow.html           end-to-end smoke test driving the real practice + arena UI
dev-seed.html           seeds a demo learner (use ?to=#/route&theme=bodha)

SPEC.md                 full product & experience blueprint (design rationale)
README.md               feature changelog across design iterations
```

The two files marked ★ are where 95% of content work happens.

---

## 4. The core architecture: technique-as-data

**One engine renders any technique.** To add a technique you write ONE data
object in `js/data/techniques.js` — no engine code changes. Shape:

```js
{
  id: 'my-technique',
  order: 24,                       // position in the sequence (renumber if inserting)
  title: 'My Technique',
  subtitle: 'one-line hook',
  sutraId: 'nikhilam',             // an id from sutras.js, or null for a supporting skill
  sutraNote: 'optional attribution nuance',
  color: '#ffb703',
  scene: 'steps',                  // a bespoke scene key, or anything → universal walkthrough
  blurb: 'short teaser',
  bands: [ {label,target}, {…}, {…}, {…} ],   // 4 difficulty bands; target = seconds
  learn: [ { h, p:[html…], worked?, why? }, … ],   // lesson panels
  gen(band) {
    // MUST return a problem guaranteed to fit the technique at this band:
    return {
      text: '87 × 99',             // what the learner sees
      sub: 'optional subtitle',
      answer: '8613',              // the single checked answer (string)
      steps: [ {label, value}, … ],// step-by-step solution (drives the sim + scaffold)
      traps: [ {v:'wrong', why:'named misconception'}, … ],  // for adaptive feedback + games
      canvas: {…},                 // optional data for a bespoke scene
      ops: { std: 8, vedic: 2 },   // "school steps vs this way" comparison
    };
  },
}
```

Then, if you inserted (not appended), renumber `order:` fields and adjust realm
boundaries in `js/views/home.js` → `REALMS` (each `after: N` places a realm
label before the (N+1)th technique in sorted order).

> v8 note: realm boundaries now live in `js/data/realms.js` (`from:` = index of
> the realm's first technique in the sorted list).

**Always add `traps`** — precomputed wrong answers a specific misconception
produces. They power the named in-problem feedback, the Vega/Truṭi games, and
the Darpaṇa mirror.

---

## 5. HARD RULE — Sanskrit fidelity (read this)

The sūtra/sub-sūtra names, IAST, Devanāgarī, meanings, and **which technique
each governs must be correct**, with the source books as the reference. Never
invent a sūtra or attach a technique to the wrong one. If unsure, mark
`sutraId: null` (renders as "abhyāsa — supporting skill") rather than guessing.

**Current audit state (2026-06):**
- All mappings were re-audited against the Anaadi lesson document
  (`reference-books/Vedic Mathematics (Anaadi lesson doc).docx`).
- Recent corrections: **×11 → Antyayoreva** (was Ūrdhva), **×12 →
  Sopāntyadvayamantyam** (was Ūrdhva).
- Deliberately unattributed (owner's decision): Left-to-Right Addition,
  Multiply-by-5/25/50, Beejank, Square Roots, Cube Roots.
- **PENDING:** a full re-audit against Bharati Krishna Tirtha's *original*
  "Vedic Mathematics" book (Swamiji's text) once it is provided. Treat that
  book as the final authority when it arrives.

Two known OCR slips in source tables are already flagged in-app (Kośa view):
"Antyayoteva"→*Antyayoreva*, "Taradunikrtya"→*Tāvadūnīkṛtya*.

---

## 6. Verification harness (use before every commit)

- **`/dev-test.html`** — opens, runs, prints `ALL_PASS 23 techniques × 4 bands
  × 800`. It independently recomputes each generated answer and asserts every
  technique's structural constraints. If you touch any generator, this must
  stay green.
- **`/dev-flow.html`** — drives the real practice + arena UI headlessly and
  prints `E2E_ALL_PASS`.
- **`/dev-arcade.html`** — a bot plays one full arcade level (bubble pop →
  zap → boss) through the real UI, checks stars/coins/card/attempts, then
  opens the Rush and the card album. Prints `ARCADE_ALL_PASS` (~1 minute;
  keep the tab visible, background tabs throttle animations).
- **`/dev-seed.html?to=#/t/eleven&theme=bodha`** — seeds a demo learner and
  jumps to any route/theme, so you can see populated states instantly.

There are no unit-test frameworks or CI configured — these three HTML pages
are the test suite. (A good first infra task: wire them into a headless-Chrome
CI script.)

---

## 7. Themes & the design-state backups

Two live themes: **Light** (id `bodha`) and **Dark** (id `ratri`) — toggle via the
sun/moon button in the top bar or Progress → Settings; stored on the profile.

The current design is v9 (the Bodha Board look on the v8 structure, with
interactive lessons) on the `redesign/world-class-ux` branch;
`master` still holds v7 "Bodha Board". **REDESIGN.md** documents the audit and
every change.

The project has been through several complete visual redesigns. Each prior
look is frozen as a standalone, restorable copy in `design-states/`:
- `state1` — "Dawn Courtyard" (warm, chunky)
- `state2` — "Śveta" (gallery-minimal) + others
- `state3` — "Saritā" (liquid gradient glass)

To restore one, unzip it and serve that folder instead. They're kept as design
reference and rollback points.

---

## 8. Data & privacy

- All learner data lives in `localStorage` under the key `vsm.v1` (profiles,
  mastery, XP, streaks, arena ghosts, quests, and — since v8 — daily goal,
  per-day XP log, lesson steps, lifetime counters and badge unlock times).
  Per-browser, per-device.
- No network calls, no analytics, no third-party scripts except Google Fonts.
- Clearing browser storage resets a device. There is no cross-device sync yet
  (a natural future feature — would need a backend).

---

## 9. Deployment

Because it's static, deploy anywhere:
- **Netlify Drop / Cloudflare Pages / GitHub Pages** — drag-drop or push the
  `vedic-super-math` folder; you get an `https://…` URL. Zero config.
- **Own host (e.g. vsm.anaadi.org)** — upload the folder contents to the web
  root. No server runtime needed.
- Only caveat: must be served over HTTP(S), not opened as a local file.

---

## 10. Known limitations / suggested next steps

- **Simulations:** 6 techniques have rich bespoke "physical number" canvas
  scenes; the other 17 use the universal animated step-walkthrough. Building
  bespoke scenes for the Cubes / Division / Roots families is the highest-value
  next content task.
- **More PDF content not yet added:** Nikhilaṁ "flag" division (÷8, ÷88, ÷102,
  sub-base ÷72/÷512), and recurring-decimals / auxiliary-fractions / osculation
  divisibility (these appear only as sūtra titles in the current corpus — need
  the fuller source to implement faithfully).
- **No accounts / no sync / no teacher dashboard** — all future backend work.
- **Sūtra re-audit** pending Swamiji's original book (see §5).

---

## 11. Reference books (in `reference-books/`)

Source material for the mathematics and the Sanskrit fidelity. Extracted plain
text of each is easy to regenerate with `pypdf` / a docx unzip if needed.

| File | Role |
|---|---|
| Vedic Mathematics (Anaadi lesson doc).docx | **Anaadi's own curriculum** — the working reference for technique→sūtra mapping |
| FUNDAMENTALANDVEDICMATHEMATICS.pdf | 16 sūtras / 13 sub-sūtras tables |
| Vedic Mathematics Fun.pdf | Appendix C–D sūtra applications |
| Advanced Vedic Mathematics.pdf | deeper methods (algebraic + arithmetic) |
| Vedic Mathematics Made Easy.pdf | worked methods |
| VedicMathematicsMannual27_11_2015.pdf | division / duplex / roots detail |
| Vedic Mathematics for Schools Book 2.pdf | Glover/Singhvi school text (Motilal Banarsidass) |

**Copyright note:** several of these are published, copyrighted textbooks.
They are included here as **internal reference material** for building this
educational product. Do not redistribute or republish them; do not ship their
text verbatim inside the app. The app's lesson prose is original, written to
teach the same methods.

**Still to come:** Bharati Krishna Tirtha's original *Vedic Mathematics*
(Swamiji's book) — when provided, it becomes the top authority for the §5
sūtra re-audit.
