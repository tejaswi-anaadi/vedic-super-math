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
