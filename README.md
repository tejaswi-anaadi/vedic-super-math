# Vedic Super Math (VSM)

A Gaṇita universe of Bhāratīya mental-math techniques.
**Anaadi iGurukulam · Anaadi Innovation Labs**

A playable Gaṇita Loka — warm ivory courtyard, kolam dot-grids, a haṁsa
guide, chunky Duolingo-grade juice with Brilliant-grade clarity — teaching
Vedic mathematics through one repeatable loop per technique
(full design rationale: see **SPEC.md**):

> **Understand** → **See it live** (numbers as physical objects on a canvas)
> → **Practise** (scaffolding that fades as accuracy grows)
> → **Arena** (timed sprints, streaks, and a personal-best ghost to race)

No build step, no dependencies, no backend. Pure ES modules + localStorage.

---

## Run it

```bash
cd vedic-super-math
python3 serve.py            # no-cache static server on :8732
# open http://localhost:8732
```

or double-click `Start VSM.command` (macOS).

## The Arcade (front door)

Open the app and you land in an arcade: every technique is a level — see the
trick, pop the right bubbles, zap the fake answers, then type answers to untie
the boss, *Granthi the Knot*. Stars, coins, combos, FEVER mode, power-ups, a
daily chest, collectible sūtra cards and an endless **Saṅgama Rush**. The
learning path (lessons, simulations, practice, games, race) is one tab away
at `#/learn`. Details: **REDESIGN.md §8**.

## v8 — the "Prasāda" redesign

The interface was rebuilt for clarity and motivation — same realms, techniques
and five-step loop, new navigation, visual system and rewards (daily goal,
streak, achievements, levels, step tracking). The audit and the full list of
changes are in **REDESIGN.md**. The v7 build is tagged `v7-final`.

## What's inside (content, unchanged since v7)

Twenty-three techniques, sequenced by cognitive complexity across six realms (Number Sense → Patterns → Base Magic → The Loom → Division → Cubes & Roots), fully playable through the whole loop, each procedurally
generated across four difficulty bands:

| Technique | Governing sūtra |
|---|---|
| The Complement (to 10/100/1000 + base subtraction) | Nikhilaṁ Navataścaramaṁ Daśataḥ |
| Multiplication near a base (below/above/1000/across) | Nikhilaṁ Navataścaramaṁ Daśataḥ |
| The Eleven Pattern (×11) | Antyayoreva (per Anaadi lesson text; also derivable via Ūrdhva) |
| Squares ending in 5 | Ekādhikena Pūrveṇa |
| Multiplying by all-nines (×99/999/9999) | Ekanyūnena Pūrveṇa |
| Last digits make ten, same start | Antyayordaśake’pi (sub-sūtra) |
| Squaring near a base | Yāvadūnaṁ Tāvadūnīkṛtya Vargaṁ ca Yojayet (sub-sūtra) |
| The Working Base (sub-base 50) | Ānurūpyeṇa (sub-sūtra) |
| Vertically & Crosswise (general 2×2) | Ūrdhva-tiryagbhyām |
| Beejank — the Nine-Check | abhyāsa skill (source books Ch. “Digit Sums, Casting out 9s”) |
| Left-to-Right Addition | abhyāsa skill (source books’ opening chapters) |
| The Twelve Pattern (×12) | Sopāntyadvayamantyam (“ultimate & twice the penultimate”) |
| Duplex Squares (any square) | Ūrdhva-tiryagbhyām (“Squares Using Duplex Method”) |
| Division by Nine / Ninety-Nine | Nikhilaṁ division (source books’ Division chapters) |
| Transpose & Divide (÷11/12/13) | Parāvartya Yojayet |
| Cubes Near a Base | Yāvadūnam (“squaring, cubing”) |
| Square Roots at Sight | source books Ch. “Squaring and Square Roots” |
| Cube Roots at Sight | source books’ cubes & cube-roots chapters |
| Subtraction by Completion | Pūraṇāpūraṇābhyām |
| Multiply by 5, 25 & 50 | abhyāsa skill (doubling & halving) |
| The Teens (×13–19) | Ūrdhva-tiryagbhyām (special case) |
| Squaring Near Fifty | Yāvadūnam (working base 50) |
| General Cubing (any 2-digit) | Ānurūpyeṇa |

Plus: the **journey path** home (one unbroken kolam thread through realm
bands), **autoplaying beat-based simulations** with scrubber + live number
remixing, **waves-of-five practice** with mālā beads and golden problems,
the **Saṅgama Arena** (ghost racing on twin swan lanes, combo flames,
mudrā-seal results), **Daily Sādhanā** (12 mixed problems, day-streak lamp),
rangoli-burst celebrations and XP that flies to the topbar, XP ranks
(Aṅkura → Ācārya), adaptive scaffolding, multiple learner profiles, the
**Sūtra Kośa** (all 16 sūtras + 13 sub-sūtras), and synthesized sound.

v3 adds the **Adaptive Learning Intelligence** layer (SPEC.md §11): every
generator ships *misconception traps* so wrong answers get named, targeted
feedback; hesitation time, hint usage and careless-vs-conceptual errors are
tracked; retention decays on a spacing curve (due-for-review badges on the
path, sādhanā picks by surviving strength); the **Darpaṇa** mirror card on
the Journey page turns it all into one-sentence coaching. Plus **Smṛti
Match** (memory-pairs mode), a crafted SVG icon system + new logo, and a
`roundRect` polyfill (Safari < 16 showed blank simulation canvases).

v7 is **BODHA BOARD** — a from-scratch UI/UX language unlike every prior
state: graph-paper bone background with drifting math glyphs, ink borders
and hard offset shadows, flat vivid color, sticker-tile energy, Bricolage
Grotesque type, a scrolling **sūtra ticker**, folder-tab modes, flat
problem-sky headers, and a restructured home (a **continue card** for
one-tap re-entry + every technique as a sticker on labelled realm
shelves). Two themes: Bodha (day board) and Rātri (chalkboard night).
State 3 (the liquid build) is frozen at `../vedic-super-math-state3`.

v6 was the **Saritā liquid redesign** (reference-inspired): animated
pink→violet→blue gradient mesh sky with drifting formula glyphs, frosted-glass
cards/pills/numpad (backdrop-blur with Safari prefixes), floating glass
topbar + **bottom dock** (Path · Arena · 🪔 Sādhanā · Kośa · Journey),
glowing gradient path-gems with star badges, and **gradient problem-sky
headers** in practice and arena (white numerals on the technique's hue).
State 2 (the v5 Śveta build) is frozen at `../vedic-super-math-state2`.
Themes: Saritā (default) · Śveta · Uṣas · Nīla · Kesar — all adapted to the
glass system. Also fixed: self-referential `--warm-bg`-family variables that
had silently disabled warm tints in the default theme since v4.

v5 adds **State 1 backup** (`../vedic-super-math-state1` + .zip — the v4
Dawn build, restorable anytime), a **theme engine with four complete looks**
(Śveta gallery-minimal · Uṣas dawn courtyard · Nīla midnight loka · Kesar
festival — switch from the topbar palette pill or Journey → Look & Feel),
**eight Indic avatar medallions**, **duotone icons**, **daily quests**
("Today's Three" on the home path, auto-claiming XP), a visible **combo
multiplier** in practice, and two more games: **Sopāna** (the climb) and
**Yantra** (the mandala lock) — six games per technique.

v4 adds the **Play arcade** — four games per technique, all fed by the same
generators: **Dhārā** (the falling stream — answer before the card touches
the water), **Vega** (true-or-false at speed), **Truṭi** (the error hunt —
find the false equations), **Smṛti** (memory pairs). The mode bar is one
clean line: Understand · Simulation · Practise · Play · Race. Every
technique without a bespoke scene gets the **universal walkthrough
simulation** (animated, scrubbable, generated from its own steps).

## Adding a new technique = data, not code

Append one object to `js/data/techniques.js`:

```js
{
  id: 'my-technique',
  order: 8,
  title: '…', subtitle: '…',
  sutraId: 'one of js/data/sutras.js',   // never invent — verify in the books
  color: '#…',
  scene: 'complement' | 'nearbase' | 'eleven' | 'areamodel',  // or add a scene
  blurb: '…',
  bands: [ { label, target /* seconds */ } × 4 ],
  learn: [ { h, p: [html…], worked?, why? } … ],
  gen(band) {
    // must return a problem GUARANTEED to fit the technique at this band:
    return { text, sub, answer, steps: [{label, value}…], canvas, ops: {std, vedic} };
  },
}
```

The journey path lays nodes out automatically by `order` (adjust realm
boundaries in `js/views/home.js` → `REALMS`). Everything else — practice,
scaffolding, mastery, arena, ghosts, daily mixing — picks it up automatically.

## Sanskrit fidelity

- The sūtra registry (`js/data/sutras.js`) was verified against the project
  source books: *Fundamental and Vedic Mathematics* (Sixteen Sutras /
  Thirteen Sub-Sutras tables) and *Vedic Mathematics Fun* (Appendix C–D,
  derived from Bharati Krsna Tirthaji).
- The PDFs print names without diacritics; IAST/Devanāgarī here are the
  standard scholarly forms of those same names. Two OCR slips in the source
  tables are flagged in-app (Kośa view): “Antyayoteva” → *Antyayoreva*,
  “Taradunikrtya” → *Tāvadūnīkṛtya*.
- ×11 carries an in-app note that the books present it under “vertically and
  crosswise” as its simplest special case.

## Dev utilities

- `/dev-test.html` — property-tests every generator (23 techniques × 4 bands ×
  800 problems): answers verified independently, technique constraints
  asserted, steps must end in the answer.
- `/dev-flow.html` — end-to-end smoke test driving the real practice UI and
  arena.
- `/dev-arcade.html` — a bot plays a full arcade level through the real UI and
  checks stars, coins, sūtra card and recorded attempts (`ARCADE_ALL_PASS`).
- `/dev-sound.html` — sound board for the Indian soundscape (`?analyse=1` checks levels).
- `/dev-seed.html` — seeds a demo learner (asks before overwriting data).

## Structure

```
index.html            shell
SPEC.md               full product & experience blueprint (v2 redesign)
css/main.css          "Dawn Courtyard" design system (ivory · kolam · chunky press)
js/main.js            router · topbar · first-run gate · daily sādhanā
js/data/sutras.js     canonical sūtra registry (the one source of truth)
js/data/techniques.js technique data: generators + steps + learn content
js/engine/state.js    profiles · mastery · xp · streaks (localStorage)
js/engine/motion.js   springs · staggers · count-ups · rangoli bursts · XP flight
js/engine/audio.js    synthesized chimes
js/ui/hamsa.js        the haṁsa guide (SVG, three poses)
js/canvas/cosmos.js   ambient kolam dot-field + mandala arcs
js/canvas/scenes.js   the Simulation Theater (beat-based, autoplay, scrubbable)
js/views/…            journey path · technique · practice · arena · kośa · profile
```
