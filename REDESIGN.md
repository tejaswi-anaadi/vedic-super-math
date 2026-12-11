# VSM redesign: audit and what changed (v8 structure → v9 look and lessons)

Branch: `redesign/world-class-ux` · previous look (v7 "Bodha Board") is untouched on `master`.

The brief: keep the structure (6 realms · 23 techniques · the five-step loop ·
daily practice · arena · library · profile) but make it easy to navigate,
premium in feel, and properly incentivised (Brilliant / Khan Academy level).

No technique content, generator, sūtra mapping or route was changed.

---

## 1. Audit of v7 — what was getting in the way

| # | Finding | Why it hurt |
|---|---|---|
| 1 | Home showed everything at once: hero, continue card, sādhanā banner, quests, 23 tiles and an arena tile in one scroll | No hierarchy; nothing said "do this next" |
| 2 | Navigation was an icon-only dock and icon-only top pills, with Sanskrit-only names (Kośa, Saṅgama, sādhanā) | New users had to guess what each control did |
| 3 | A scrolling sūtra ticker ran permanently under the top bar | Constant motion competing with content |
| 4 | Technique tiles were equal-weight, rotated stickers | No sense of sequence, of what is done, or what is next |
| 5 | The five modes were five equal tabs with no memory | No signal of which steps were finished or which came next |
| 6 | "Understand" dumped every idea panel into one long page | Wall of text before the learner had done anything |
| 7 | XP and streak existed but were barely surfaced; no daily goal, no level bar, no achievements, no weekly view | Little reason to come back tomorrow |
| 8 | The streak only moved if you did the 12-problem sādhanā | Learners who studied a lesson lost their streak anyway |
| 9 | Profile was one long stack of eight cards (settings mixed with stats) | Hard to find anything |
| 10 | Neo-brutalist styling: 2.5px ink borders, hard offset shadows, rotated cards, emoji as icons | Playful, but reads as a prototype rather than a product |
| 11 | White text on each technique's raw colour (amber, lime…) | Failed contrast on several techniques |
| 12 | Route changes animated the scroll position; avatars shared SVG gradient ids | Small polish bugs (the second made avatars render blank when a hidden copy existed) |

---

## 2. What v8 does about it

### Navigation
- **Labelled navigation everywhere.** Desktop: a left sidebar (Learn · Daily practice · Arena · Library · Progress). Mobile: a five-item tab bar with the same labels.
- Plain-English names first, Sanskrit as flavour (e.g. "Library" with "Sūtra Kośa" as the eyebrow).
- A quiet top bar that always shows **streak** and **XP**, plus theme, sound and avatar.
- Technique pages have a **breadcrumb** (Learn / Realm N · Name). The ticker is gone.

### Learn (home)
- **One primary action:** a "Continue" card that names the technique, the realm, the step you are on (e.g. *Step 3 of 5 · Practise*) and takes you straight there.
- **One "Today" card:** daily-goal ring, streak, the week at a glance, daily practice, and the three quests (folded away on small screens, always open in the desktop right rail).
- **The course as six collapsible realms.** Only the realm you are working in is open. Each technique is a row on a path: status node, title, governing sūtra, stars, and five step-pips. "Up next" and "Review" tags replace hunting.

### Technique page
- The five modes are now a **stepper**: finished steps show a check, the next one is outlined, and opening a technique lands you on your next unfinished step.
- **Understand is paginated** — one idea per screen with a progress bar and Back / Next.
- Every step ends with a clear "next" button (Watch it move → Start practising → Next wave / Race it).

### Incentives (new `engine/rewards.js`, extended `engine/state.js`)
- **Daily XP goal** (30 / 60 / 120 / 200, set in Progress → Settings) with a live ring.
- **Streak now counts any day the goal is reached** (or the daily practice is done) — not only the sādhanā.
- **18 achievements** in bronze / silver / gold with progress bars, unlocked live with a toast.
- **Level progress** always visible (sidebar card, Progress header), level-up celebration.
- **Lesson XP:** finishing Understand and Watch for the first time earns +10 XP each.
- **Per-technique step tracking** (`record.steps`) and **stars** shown on the path.
- **Weekly activity chart**, course mastery %, stars earned / 69, accuracy.
- Lifetime counters (`profile.stats`) feed the achievements; XP is logged per day (`profile.log`).

### Progress (profile)
Four tabs instead of one long page: **Overview** (stats, week chart, achievements preview, coach insights) · **Achievements** · **Skills** (mastery by realm, answer speed, race bests) · **Settings** (daily goal, theme, avatar, sound, learners).

### Library
Search across both lists (diacritics-insensitive), Sūtras / Sub-sūtras toggle, technique chips that jump to the lesson. Data comes straight from `data/sutras.js`.

### Visual system (`css/main.css`, rewritten)
- Indigo for navigation and progress, amber for reward and primary actions.
- 1px borders, soft elevation, 12–24px radii, generous spacing; no rotation, no hard shadows.
- Problem panels are a dark surface with a glow in the technique's colour, so text is always legible.
- Light and dark themes (the old Bodha / Rātri ids are kept, so saved preferences still work).
- Emoji replaced with the icon set; respects `prefers-reduced-motion`.

---

## 3. Compatibility

- Storage key is still `vsm.v1`. Existing learners keep everything; the new fields
  (`goal`, `log`, `stats`, `badges`, `techniques[id].steps`) are added lazily. Steps for
  older profiles are inferred from their practice history, and already-earned badges are
  granted silently on first load rather than as a burst of toasts.
- All routes are unchanged (`#/`, `#/t/:id/:mode`, `#/sandhya`, `#/arena/sangama`, `#/kosha`, `#/profile`), plus `#/profile/:tab`.
- `dev-test.html` → `ALL_PASS 23 techniques × 4 bands × 800`; `dev-flow.html` → `E2E_ALL_PASS`.
- `serve.py` now sends `Cache-Control: no-cache` (plain `python3 -m http.server` lets browsers keep stale ES modules while you edit).

## 4. Deliberately not done

- **Leaderboards / leagues.** They need real accounts and a backend; a simulated one would be dishonest.
- **Locking techniques** behind prerequisites. The path recommends an order but everything stays open, as before.
- **Bespoke simulations, new content** — unchanged from v7 (see HANDOFF §10).

## 5. Going back

```bash
git checkout master        # the v7 Bodha Board, exactly as it was
```

---

## 6. v9 — the Bodha Board look returns, plus interactive lessons

Feedback on v8: the structure was right, but the calm styling lost the fun of
v7. v9 keeps every structural change above and puts the v7 visual language
back on top of it.

### Look
- Graph-paper background, ink outlines, hard offset shadows, turmeric stickers,
  slightly rotated cards — the v7 "Bodha Board" language, applied to the v8 layout.
- The path is sticker **tiles** again (number badge, colour stripe, step pips,
  "Up next" / "Review" / star stickers), grouped inside the six collapsible realms.
- The five steps are **folder tabs** again, now with done / next states.
- The haṁsa is back on the Continue card and coaches every lesson.
- Implemented as one override block at the end of `css/main.css`
  ("VSM v9 — BODHA BOARD, STRUCTURED"); delete that block to get the calm v8 surface back.

### Lessons ("Understand" is now something you do)
`js/engine/lesson.js` builds a lesson for **any** technique from data that
already exists — no new mathematical or Sanskrit content was written:

| Screen | Built from |
|---|---|
| Challenge — a problem, then "school way N moves vs this way M moves" | `gen(band)`, `ops` |
| Idea ×3 — text, worked example revealed line by line, optional "why" | `learn[]` |
| Together — a fresh problem solved one move at a time; you type or pick each result | `gen(1).steps` |
| Put it in order — tap the shuffled moves into sequence | step labels |
| Spot the slip — three answers, one right; wrong ones explain themselves | `traps` |
| Your turn — solve alone, hints on request, slip-specific feedback | `gen(2)`, `steps`, `traps` |
| Complete — recap, first-try score, XP | — |

`js/views/lesson.js` is the player: segmented progress bar, immediate feedback,
two tries before the answer is shown, sound and confetti. Finishing a lesson for
the first time earns 15 XP plus 1 per first-try answer (max 25); replays earn nothing.

Because lessons are generated, a new technique added to `data/techniques.js`
gets a full lesson automatically. Screens that need data a technique lacks
(e.g. no `traps`) are skipped.

---

## 7. Feature audit — is everything from the original (v7) still here? (2026-12)

Compared `v7-final` (the last pre-redesign build) against `main` (v9), feature by feature.

| Original feature | Status in v9 | Where |
|---|---|---|
| 23 techniques in 6 realms, technique-as-data generators, traps, steps | ✅ unchanged (`ALL_PASS 23 × 4 × 800`) | `js/data/techniques.js` |
| Sūtra / sub-sūtra mapping and Devanāgarī (fidelity rule) | ✅ unchanged | `js/data/sutras.js` |
| Five-step loop per technique: Understand · Simulation · Practise · Play · Race | ✅ all five tabs; now shows done/next per step | `views/technique.js` |
| Understand (learn panels + "why it works") | ✅ every panel, worked example and "why" is used, now as an interactive lesson | `engine/lesson.js`, `views/lesson.js` |
| Simulation: 6 bespoke canvas scenes + universal walkthrough for the rest | ✅ unchanged | `canvas/scenes.js` |
| **6-game arcade per technique** — Dhārā, Sopāna, Yantra, Vega, Truṭi, Smṛti | ✅ all six, for all 23 techniques | `views/play.js`, `views/match.js` |
| Adaptive practice: waves of 5, fading scaffold, "peek", golden problems (3× XP), trap-named feedback | ✅ unchanged | `views/practice.js` |
| Arena: 60-second race vs your ghost, combo flame, rematch | ✅ ("Rematch" renamed "Race again") | `views/arena.js` |
| Saṅgama mixed arena | ✅ | `#/arena/sangama` |
| Daily sādhanā (12 problems, 3 weakest, lamp, streak with grace) | ✅ ("Daily practice") | `main.js` |
| Today's three quests | ✅ (now on the Today card) | `engine/quests.js` |
| Darpaṇa adaptive mirror (accuracy, speed, hesitation, error class, retention, review-due) | ✅ | `engine/insight.js`, Progress → Overview |
| Sūtra Kośa library (16 + 13, OCR-slip notes) | ✅ ("Library") | `views/kosha.js` |
| Profiles on one device, avatars, ranks, speed sparkline, arena bests | ✅ (Progress tabs) | `views/profile.js` |
| Haṁsa guide + tips, review-due stickers on the path | ✅ | `views/home.js` |
| Day / night themes, sound toggle, reduced-motion | ✅ | top bar |
| Scrolling sūtra ticker | ⚠️ removed from the top bar in v8 — **restored in the Arcade marquee** | `arcade/hub.js` |
| Ambient "cosmos" drifting-glyph background | ⚠️ not started any more (`startCosmos` is still in the code, unused); the arcade has its own drifting glyphs | `canvas/cosmos.js` |
| Kolam-weave profile art | — was on the SPEC roadmap; v7 never shipped it either | — |

Net: nothing the learner could do in v7 is gone. Two pieces of ambient decoration were dropped in v8; one is back.

---

## 8. The Arcade (branch `arcade`)

The app's front door is now an arcade game (`#/`); the learning path moved to `#/learn` and is unchanged.

- **Hub**: marquee with the sūtra ticker, loot bar (coins · stars · cards), a giant PLAY button for the next level, daily chest, Saṅgama Rush, card album, power-up shop, household high scores, and six worlds = the six realms, with one level per technique.
- **A level** (`#/arcade/play/<id>`, full screen): the sūtra card slams in → *the trick* is flashed step by step from the generator's own steps → **Bubble Pop** (tap the right answer before it floats away) → **Zap** (true/false) → **Boss**: *Granthi, the Knot* — type answers to untie it; when beaten it straightens into a golden thread (sūtra = thread).
- Juice: combo multiplier ×1–×5, FEVER at 15 (double points), score pop-ups, sparks/confetti/coin canvas, screen shake, continue-countdown (60 coins), 3 hearts.
- **It still teaches**: wrong options are the technique's named misconception traps; picking one shows the named slip ("You ADDED the deviations…"); a missed boss question shows the answer and the first steps. Boss answers are recorded as real attempts, so mastery and the Darpaṇa mirror see them.
- Stars: ★ untie the boss · ★★ lose ≤ 1 heart · ★★★ flawless with 85%+ accuracy. 3★ unlocks **Hard** mode (bands 3–4).
- **Sūtra cards**: one per sūtra the game teaches (12) + one per supporting skill (5) = 17; clear a level to win its card, 3★ makes it foil. All text comes from `sutras.js` — nothing invented.
- **Saṅgama Rush** (`#/arcade/rush`): endless waves mixing every cleared technique, getting faster; +1 heart per wave survived; high-score table across the profiles on the device.
- Levels unlock by clearing the previous one **or** by finishing that technique's lesson in Learn, so the arcade never blocks learning.
- Coins only come from playing. No purchases.
- Storage: `profile.arcade` inside the same `vsm.v1` key (backwards compatible).
- Files: `js/arcade/{hub,run,store,fx,sfx}.js`, `css/arcade.css`; test page `dev-arcade.html` → `ARCADE_ALL_PASS`.

### Sound — Nāda, an Indian soundscape (whole app)

No chiptune: every sound in the app is a synthesized Indian instrument (`js/engine/nada.js`, no audio files), tuned to one Sa (C♯) in Rāg Bhūpālī so overlapping sounds stay consonant.

| Moment | Instrument |
|---|---|
| Right answer | santoor — climbs the rāg as the combo grows |
| Wrong answer | a short error buzz: two low notes stepping down, each a slightly clashing pair (0.4 s, no louder than a right answer) |
| Taps, keypad, race clock | tabla "tin" / "ti" |
| 3·2·1 · GO | tabla "na" · "dha" + temple bell |
| Round change, unlocks, cards | santoor run up the rāg (+ bell) |
| Boss hit / boss mocking | tabla "dha" + manjira / sitar meend wobble + bayan gumki |
| Combo, FEVER | santoor arpeggios, tabla roll, ghungroo, manjira |
| Coins, bubbles | ghungroo |
| Stars | temple bells (Sa, Ga, Pa) |
| Level clear / run over | bansuri phrase in Bhūpālī / a gentle falling bansuri phrase |
| Under every level | tanpura drone (Pa–Sa–Sa–Sa), pauses with the game |

`dev-sound.html` is a sound board to audition every sound; `?analyse=1` renders each offline and checks levels (`SOUND_ALL_PASS`).
