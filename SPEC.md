# VEDIC SUPER MATH — Product Specification & Experience Blueprint
### Anaadi iGurukulam · Anaadi Innovation Labs
*Version 2.0 — the Gaṇita Loka redesign*

---

## 0 · The One-Sentence Thesis

**VSM is a playable world in which ancient Indian arithmetic sūtras become
physical, manipulable, racing-heart experiences** — a game universe with the
visual serenity of Monument Valley, the conceptual clarity of Brilliant, the
behavioral pull of Duolingo, and the cultural dignity of a living gurukulam.

Everything below derives from one design axiom:

> **A sūtra is not a trick to memorize. It is a pattern to *inhabit*.**
> Therefore every feature must move the learner along the arc:
> **Watch it → Touch it → Do it → Race it → Own it.**

---

## 1 · Audience, Personas, and the Three Contracts

| Persona | Who | What they need | What hooks them |
|---|---|---|---|
| **Anu, 9** | school kid, plays Roblox | zero reading friction, instant wins, characters, color | streaks, celebration, collecting, "one more level" |
| **Vikram, 23** | bank-exam aspirant | raw speed, measurable progress, no fluff | personal bests, percentile feel, speed graphs, mastery % |
| **Meera, 51** | lifelong learner | calm, depth, the *why*, cultural connection | elegance, proofs, Sanskrit context, daily ritual |

The interface must serve all three **without modes or settings**. The contract:

1. **The Child Contract** — nothing on screen is ever dense, dry, or punishing.
   Failure is bounce-back, not red ink. Everything moves like it's alive.
2. **The Aspirant Contract** — nothing playful ever *costs time*. Celebrations
   are skippable by acting; numbers (speed, accuracy, mastery) are always one
   glance away; keyboard-first always works.
3. **The Elder Contract** — nothing is ever cartoonish, infantilizing, or
   culturally cheap. Devanāgarī is typeset with reverence. The *why it works*
   is always available. Motifs are *indic-mathematical* (kolam, mandala,
   jāli, haṁsa) — never literal festival clip-art.

---

## 2 · Behavioral Psychology — the engineered loops

### 2.1 The Core Loop (minutes) — *Flow Channel Engineering*
Csikszentmihalyi's flow requires challenge ≈ skill + immediate feedback.
- Every problem has a **target time** (per technique × band). The adaptive
  engine holds the learner at ~80–85% success: above → band nudges up,
  support fades; below → scaffolding returns, never as punishment but as the
  guide swan "drawing the diagram again."
- Feedback latency budget: **< 100 ms** from keystroke to response. Juice
  (particles, chime, count-up) runs *after* the next problem is already
  interactive — celebration never blocks play (Aspirant Contract).

### 2.2 The Session Loop (10–20 min) — *Hook Model (Eyal)*
- **Trigger**: Daily Sādhanā lamp (loss-averse streak, one-day grace).
- **Action**: 12 mixed problems, weighted to weakest techniques (interleaving
  + spaced repetition: techniques decay in priority queue when unpracticed).
- **Variable reward**: XP with streak multipliers, surprise "golden problem"
  (rare, 3× XP, glows), post-session insight card ("your ×11 is now 2.1× faster
  than last week").
- **Investment**: the ghost. Every arena run writes your future opponent.
  The learner literally builds the thing that challenges them tomorrow.

### 2.3 The Mastery Loop (weeks) — *Self-Determination Theory*
- **Competence**: per-band mastery bars, star ranks (Abhyāsa → Kauśala →
  Siddhi), speed sparklines, beaten-ghost history.
- **Autonomy**: free roam after the first realm; learner chooses race vs.
  practice vs. explore; bands manually selectable once unlocked.
- **Relatedness**: the haṁsa guide (companion, not teacher); family profiles
  on one device with friendly "household leaderboard" (later: cohorts).

### 2.4 What we deliberately do NOT do
- No lives/hearts. Getting it wrong **never** locks content (anxiety kills
  arithmetic; Vikram practices *because* failure is free).
- No dark-pattern timers outside the Arena, which is explicitly opt-in.
- No purchasable advantage, ever. XP buys identity, not power.

---

## 3 · The World — Gaṇita Loka

### 3.1 Narrative frame (light-touch, skippable, never blocking)
A white **haṁsa** (the swan of discernment — in Indian thought the bird that
can separate milk from water, i.e. *see the essential pattern inside the
mixture*) guides the learner through **Gaṇita Loka**, a landscape of realms
where numbers physically live. Each sūtra is a "thread" (sūtra literally =
thread) that, once mastered, is woven into the learner's **kolam** — a
personal geometric pattern on their profile that grows more intricate as
mastery grows. *Collection mechanic = culturally true metaphor.*

### 3.2 Realms (v2 ships Realm 1–3 path; map shows the horizon)
1. **Ādhāra** (Foundation) — The Complement · Near-Base Multiplication
2. **Gati** (Speed) — Eleven Pattern · Squares ending in 5 · All-Nines
3. **Sūkṣma** (Subtlety) — Last-Digits-Ten · Near-Base Squaring
4. *(future)* **Ūrdhva** — general crosswise multiplication, division
5. *(future)* **Parā** — fractions, recurring decimals, algebraic sūtras

### 3.3 The Map = a winding path (Duolingo's proven spatial metaphor, our skin)
- A vertical **journey path** drawn as a kolam line — a single unbroken curve
  (kolams are traditionally unicursal: *one thread, no breaks* — the perfect
  visual for a learning path).
- Nodes are **gem-like medallions** sitting on the curve: current node
  breathes (scale pulse + halo), completed nodes show their star-tier in
  petals, locked nodes are pearl-white with a soft keyhole mandala.
- The haṁsa perches beside the current node; tapping it gives one
  contextual tip ("87×99? One less, then the complement…").
- Realm transitions are **horizon bands**: background hue shifts (dawn ivory
  → sky teal → dusk saffron) with parallax kolam dot-grids drifting at
  different speeds. Scroll = travel.

---

## 4 · Visual Language

### 4.1 Palette — "Dawn Courtyard" (light, warm, alive)
| Token | Value | Use |
|---|---|---|
| Canvas | `#FBF7EF` warm ivory | app background (paper / courtyard floor) |
| Ink | `#33275B` deep indigo-plum | text — never pure black |
| Saffron | `#F59E0B → #F97316` gradient | primary actions, energy, streaks |
| Peacock | `#0E9488` | success, growth, "complement" family |
| Lotus | `#EC4899` | celebration accents |
| Royal | `#6D5BD0` | wisdom, sūtra text panels |
| Gold leaf | `#C9A227` | mastery, stars, sacred details |
Each technique owns a hue family; its node, banner, sim, and particles all
inherit it (instant wayfinding).

### 4.2 Motifs — *indic-mathematical, never literal*
- **Kolam dot-grid** (pulli) as the universal background texture — literally
  a lattice of points, i.e. *mathematics as decoration*.
- **Mandala arcs** for progress rings; **jāli** (pierced-screen) patterns for
  locked/disabled states; **rangoli radial symmetry** for celebration bursts
  (confetti = colored kolam dots and tiny triangles, falling with physics).
- **The haṁsa** — 30-line geometric SVG swan, elegant not cute; three poses
  (idle float, thinking head-tilt, celebration wing-spread).

### 4.3 Typography
- **Baloo 2** — display & numbers in play surfaces (rounded, warm, friendly —
  and it natively supports **Devanagari**, so the playful voice and the
  Sanskrit voice share one family without tonal whiplash).
- **Inter** — UI text, dense data.
- **Noto Serif Devanagari** — sūtra quotations in the Kośa and technique
  headers (scripture register: serif, spacious, never shrunk below 18px).

### 4.4 Motion Language — "everything settles like a dropped petal"
- **Springs, not linear fades**: entrances overshoot 4–6% and settle
  (cubic-bezier(.34,1.56,.64,1)).
- **Route transitions**: View Transitions API (Chrome) — outgoing view scales
  to 0.98 + fades, incoming rises 12px; 280 ms; fallback = CSS class swap.
- **Stagger**: lists/cards cascade at 40–60 ms intervals; nothing appears
  all-at-once.
- **Number juice**: scores count up; XP flies as golden dots *to* the XP pill
  (the eye learns where progress lives); correct answers burst rangoli
  particles from the input.
- **The press**: every button is physically chunky — 3–4 px colored
  bottom-edge that compresses on :active (Duolingo's tactile signature).
- **Reduced-motion**: `prefers-reduced-motion` collapses all of the above to
  instant opacity — contractual, not optional.

---

## 5 · Screen-by-Screen Specification

### 5.1 First-Run Gate
Ivory card on kolam-dot field; haṁsa descends (1.2s entrance), asks the
learner's name; "Enter Gaṇita Loka" button. Returning devices: profile
medallions with each learner's kolam-in-progress as their avatar.

### 5.2 Home — The Path (default view)
- **Top bar**: haṁsa mini-icon (home), XP pill (gold, count-up live), streak
  lamp 🪔 with day number, sound toggle, profile medallion.
- **Sādhanā banner**: if today's ritual is unlit — saffron call-to-action with
  the three picked techniques as mini-gems; if lit — quiet gold "lamp lit ·
  day N" with tomorrow's hint.
- **The path** (§3.3). Beneath every node: title + sūtra in IAST (11px,
  italic, royal). Saṅgama Arena sits as a torana (gateway arch) at the
  current end of the path.
- **Bottom dock** (mobile-first): Path · Arena · Kośa · Journey.

### 5.3 Technique Page — a "realm chamber"
- **Hero banner** in the technique's hue: huge friendly title, the sūtra
  displayed as an illuminated strip (Devanāgarī + IAST + meaning), mastery
  ring, and the haṁsa holding the technique's "essence glyph."
- **Three big tab-cards** (not thin tabs): **Learn** (book glyph) · **Play
  the Numbers** (hand glyph) · **Practice** (target) · **Race** (lightning).
  Cards show micro-state: "2 of 3 ideas seen", "best 14 in 60s".

### 5.4 Learn — *a guided comic, not an article*
Panels arrive one at a time (Next reveals with spring); each panel ≤ 60
words + one **animated worked example** that plays itself (digits literally
move) on scroll-into-view. Final panel: "why it works" fold-out (algebra in
two lines) + "Show me live →".

### 5.5 Play the Numbers — the Simulation (the soul of the app)
Requirements (these fix v1's failures):
- **Autoplay theater**: scene plays its full story on entry (3–6 beats,
  ~2.5 s/beat) with a **timeline scrubber** (beats as kolam dots); pause,
  replay, prev/next beat. No dead canvas waiting for clicks.
- **Direct manipulation**: drag the number itself (large slider thumb shaped
  as a gem, or ± steppers); the scene re-narrates *live* mid-beat.
- **Physicality**: digits are chunky tiles with weight (squash on landing),
  complements arc out with motion trails, carries spark and *fly* to their
  column, area-model strips slide with shadow and clunk into place.
- **Caption bar**: one sentence per beat, 18px, never paragraphs.
- **"Try one" door**: every scene's last beat morphs the example into an
  actual input field — the sim *becomes* the first practice problem
  (watch→touch→do seam is invisible).

### 5.6 Practice — the dojo
- **Session shape**: problems come in **waves of 5** (a "mālā bead"); after
  each wave, a 2-second breath: wave stats, bead slides onto a string.
  Infinite waves; leave anytime; mālā string shown at top as progress.
- **Scaffold = the guide's drawing**: support levels are *full diagram* →
  *outline on request* → *blank*; transitions framed as the haṁsa stepping
  back ("you lead now").
- **Wrong answer**: tile wobbles (no red flash), correct path replays as a
  6-second mini-sim, then the *same problem returns later in the wave*
  (mastery, not shame).
- **Golden problem**: ~1 in 12, gold shimmer, 3× XP — variable reward.
- Numpad (touch) + full keyboard; Enter always advances.

### 5.7 Arena — the race
- **Pre-screen**: your ghost's medallion ("Yesterday-you: 14"), best streak,
  start button as a torana gate that swings open on the 3-2-1.
- **During**: top = time arc draining around a mandala; center = problem;
  bottom = **race lane**: two kolam-line tracks, you (saffron haṁsa) vs
  ghost (pearl haṁsa), advancing per answer. Streak ≥3 ignites a combo
  flame that grows and tints the screen edge saffron; every +5 streak =
  burst + ×multiplier popup. Wrong = streak shatter (visual only).
- **End**: count-up totals → grade as a **mudrā seal** (per score tiers) →
  if PB: rangoli explosion + "your ghost grew stronger" + ghost medallion
  visibly leveling. One-tap rematch.

### 5.8 Daily Sādhanā — the ritual
12 problems, three weakest techniques interleaved; ends by **lighting the
lamp**: the day's bead joins a visible month-string; streak grace = "the
lamp flickers but does not die" (one missed day forgiven, framed kindly).

### 5.9 Sūtra Kośa — the library
Illuminated-manuscript register: ivory cards, gold rules, Devanāgarī at
22px serif. All 16 + 13 with meanings, applications, OCR-fidelity notes,
and pills linking to playable techniques. This room is deliberately
*quieter* than the rest of the app — reverence by contrast.

### 5.10 Journey (profile)
Rank medallion (Aṅkura→Ācārya) · the learner's **kolam weave** (one motif
per technique, density = mastery — the collectible *is* the progress
visualization) · speed sparkline · mastery bars · arena bests · learner
switcher.

---

## 6 · Game Systems (exact rules)

| System | Rule |
|---|---|
| XP | practice: (8 + 4·band) × streakMult; arena: (10 + 5·band) × streakMult; streakMult = 1 + 0.1·min(streak,10); golden ×3; sādhanā +50 |
| Ranks | XP thresholds: 0/300/900/2k/4k/7.5k/13k/21k → Aṅkura, Abhyāsī, Gaṇaka, Dhīmat, Medhāvī, Gaṇitajña, Sūtradhāra, Ācārya |
| Mastery/band | confidence(≥10 tries) × (0.62·accuracy₁₄ + 0.38·speed-vs-target) |
| Stars | technique mastery ≥30/60/88 → Abhyāsa/Kauśala/Siddhi |
| Band unlock | band mastery ≥72% |
| Support fade | last-8 accuracy <60% full · <88% on-request · else hidden |
| Streak (days) | sādhanā completion; 1-day grace |
| Ghost | per-arena best run stored as timestamped marks; replayed as pace |

---

## 7 · Technical Architecture

- **Zero-build ES modules** (instantly hackable, runs off any static server,
  gurukulam-lab friendly). No framework: the DOM layer is a 40-line `el()`
  helper; state is a typed localStorage store.
- **Technique-as-data**: one object = generator (4 bands, guaranteed-valid
  problems) + step solver + learn panels + scene binding + hue. The engine
  (practice/arena/mastery/ghost/sādhanā) is technique-agnostic. *New PDF →
  new data object → full game support, no engine code.*
- **Scene framework**: beat-based timeline (`beats[]`, each with caption +
  parametric draw), autoplay clock, scrubber UI, DPR-aware canvas,
  spring/ease utilities, particle pool shared across scenes.
- **Motion core**: `motion.js` — springs, staggered mount, count-up, particle
  bursts, XP-flight, View Transitions wrapper with fallback.
- **Persistence**: versioned localStorage (`vsm.v1`), multi-profile, future
  export/import JSON (gurukulam classroom sync later).
- **Testing**: `/dev-test.html` property-tests generators (22k+ problems);
  `/dev-flow.html` drives the real UI end-to-end. Both must pass before ship.

## 8 · Accessibility & Performance budgets
- Touch targets ≥ 44px; full keyboard play; focus rings (gold, 2px).
- Contrast ≥ 4.5:1 for all text on ivory.
- `prefers-reduced-motion` honored globally.
- First meaningful paint < 1.5s on a school Chromebook; canvas scenes at
  60fps on integrated graphics (particle cap 150, single rAF per view).

## 9 · Metrics that matter (later, opt-in, local-first)
D1/D7 sādhanā return · median answer-time per technique trend ·
support-level distribution (are we fading scaffolds?) · arena rematch rate ·
wave completion rate. *No third-party trackers, ever — gurukulam trust.*

## 10 · Roadmap
- **v2 (this build)**: full reskin per this spec — path-world, haṁsa, motion
  core, beat-based sims, dojo waves, arena combo/ghost theater.
- **v2.x**: kolam-weave profile art; golden problems; try-one seam in sims.
- **v3**: Realm 4 (Ūrdhva general multiplication, flag division), classroom
  mode (export/import, teacher dashboard), Hindi/Tamil UI strings.
- **v4**: cohort leagues (weekly, opt-in), printable sādhanā sheets, PWA
  offline install.

---

## 11 · Adaptive Learning Intelligence — the Darpaṇa (mirror)

The portal must *know* the learner better every session. Ten signals, each
with its instrumentation, its storage, and the intervention it drives:

| # | Signal | How it is measured | Where it acts |
|---|---|---|---|
| 1 | **Accuracy** | per-attempt correctness, rolling window of 14 per band | band mastery; scaffold level; band unlock |
| 2 | **Speed** | answer latency vs per-band target time (median of correct) | mastery speed term; arena pacing; "rising speed" praise |
| 3 | **Hint usage** | scaffold "peek" taps logged per attempt (`h` flag) | hint-reliance chip → "one wave with the diagram closed" |
| 4 | **Error patterns** | every wrong answer stored with its classification | feeds 5 & 6; Darpaṇa chips |
| 5 | **Conceptual misunderstanding** | each generator ships **misconception traps** — precomputed wrong answers a known misunderstanding would produce (e.g. 75² → 4925 means "multiplied by itself, not one-more"). A hit names the *exact* wrong belief | instant targeted feedback in-problem; repeated hits (≥2) surface as a named Darpaṇa insight; scaffold returns |
| 6 | **Careless errors** | non-trap wrongs run heuristics: digit transposition, ±1/±2, single-digit slip, dropped digit | "slow the final write-out" coaching; never lowers conceptual mastery judgement |
| 7 | **Hesitation time** | ms from problem shown → first keystroke (`fk`), compared to total time | "trust the opening move" chip when >60% of time passes before typing |
| 8 | **Memory weakness / retention** | exponential decay model: strength = mastery × 0.5^(days/halflife), halflife 4–19 days growing with star tier (spacing effect) | due-for-review badges on the path; Daily Sādhanā picks lowest *surviving strength*, not lowest mastery — true spaced repetition |
| 9 | **Technique confusion** | trap tables are per-technique; cross-technique confusion (applying sūtra A's rule to B's problem) surfaces when B's traps encode A-shaped answers (e.g. nearbase "added the deviations") | named feedback at the moment of confusion; roadmap: full confusion matrix in mixed modes |
| 10 | **Retention over time** | attempt log is timestamped (`t`); strength curve + speed sparkline visible on the Journey page | learner-visible progress narrative; classroom export later |

**Where the learner meets it:**
- **In the problem** — a trap hit replaces generic "wrong" with the named
  misconception, immediately ("You multiplied 7 by ITSELF — Ekādhikena says
  one MORE: 7×8").
- **At the wave break** — one coach note from the mirror, never more.
- **On the Journey page** — the Darpaṇa card: at most 8 chips, ranked
  conceptual → due → careless → hesitation → hints → rising; praise included
  so the mirror is trusted, not feared.
- **On the path** — amber pulse badges where memory is fading.

**Principles:** every insight is *actionable in one sentence*; the system
never shames (careless ≠ stupid, hesitation ≠ slow); praise chips appear at
the same priority pipeline so the mirror reflects strength as faithfully as
weakness; all of it stays local-first (no third-party analytics, ever).

## 12 · v3 additions shipped with this spec
- Techniques 8–10: **The Working Base** (Ānurūpyeṇa, sub-base 50),
  **Vertically & Crosswise** (Ūrdhva-tiryagbhyām general 2×2 with the
  cross-weave scene), **Beejank** (digit-sums & the nine-check — the books'
  traditional answer-verification layer; presented as an abhyāsa skill, not
  attributed to a sūtra).
- **Smṛti Match** — memory-pairs mode on every technique (recognition +
  recall training, the 5th mode card).
- Realm 4 **Ūrdhva · The Loom** on the path.
- Crafted SVG icon system + new logo mark (unicursal kolam stroke + bindu
  in a saffron tile); zero emoji chrome.
- Simulation theater: step counter ("Step 2 of 4"), explicit ◀ ▶ stepping,
  and a `roundRect` polyfill (Safari < 16 rendered blank canvases — the
  root cause of "simulations not visible").

## 13 · v4 — breadth, arcade, one-line modes
- **18 techniques in 6 realms**, sequenced by cognitive complexity:
  Ādhāra (L→R addition, complements, Beejank) → Gati (×11, ×12, …5²,
  last-digits-ten) → Nikhilaṁ (near-base ×, near-base ², working base 50,
  all-nines) → Ūrdhva (general 2×2, duplex squares) → Bhāga (÷9/÷99,
  Parāvartya ÷11/12/13) → Ghana (cubes near base, square roots, cube roots).
- **Play arcade** (one tab, four games, every game × every technique):
  Dhārā falling-stream, Vega true/false sprint, Truṭi error hunt (feeds on
  misconception traps — checking as gameplay), Smṛti pairs.
- **Universal walkthrough simulation**: any technique without a bespoke
  canvas scene renders an animated, beat-scrubbed walkthrough generated
  from its own step data — simulation coverage is 100% by construction.
- Mode bar unified to one segmented line: Understand · Simulation ·
  Practise · Play · Race. New logo (indigo tile, gradient unicursal knot,
  gold bindu). Path gems rebuilt with exactly concentric mastery rings.
