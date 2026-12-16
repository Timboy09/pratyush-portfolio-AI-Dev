# Where to go next

The playbook ([/playbook/](../public/playbook/index.html), PDF alongside) explains why CineMachine works. This page is what it teaches us to do next, ranked by **impact on the thing people love** (characters that feel Indian and alive) divided by effort.

The four characters stay **locked**. Everything below builds *around* them.

---

## The gap the playbook exposes

The playbook's own thesis is *"a character is a place, a wound and a code, plus a hook that pays off later."* Today the "later" never arrives: memory facts live only in page state, so a returning visitor meets a stranger. Bhai's promise of *"kal aana, baat karenge"* is a lie. Fixing that is the single highest-leverage change.

## Tier 1: make the magic last (next 2 weeks)

| # | What | Why (from the playbook) | Effort |
|---|---|---|---|
| 1 | **Persistent memory.** Store extracted facts per character in `localStorage`; send them back on the next visit. Add a visible "भूल जाओ / forget me" control. | Hooks only work if they pay off. Memory is already a judge criterion, but it resets every visit. | S |
| 2 | **Returning-visitor openings.** If memory exists, the character's first line calls back ("Arre, phir aaye? Woh Pune wali job ka kya hua?"). | The cheapest moment of delight on the site: being remembered. | S |
| 3 | **Measure it.** Enable Vercel Web Analytics plus a few custom events: scene played, chat turns per session, return visit, judge score, time to first token. | Kirdaar's results table is still unmeasured. A founding-engineer story needs numbers, not adjectives. | S |
| 4 | **Voice reliability.** Cache synthesised lines (hash of persona + text) in the browser's Cache Storage, and put billing on the Gemini key so the free-tier 429s stop. | Voice is the part people praised most; a silent failure is the worst failure. | S |

## Tier 2: the arena (next month)

| # | What | Why | Effort |
|---|---|---|---|
| 5 | **Casting pipeline as code.** One script turns a character card into the full kit: voice test (synthesise, then transcribe with a second model and fail if it reads its notes aloud), poster, Veo loop, depth map, judge baseline. | The 8-step recipe in the playbook is manual today. The arena needs it repeatable. | M |
| 6 | **Factory characters get the full treatment.** Forged characters currently get text only. Route them through a lighter version of step 5 (voice pick and style line at minimum). | Every character should pass the same bar as the four originals. | M |
| 7 | **The arena itself.** Two characters in one scene (Bhai vs Pandit on fate), the visitor as the third voice, the censor board scoring both. | The thing the user already asked for, and the strongest demo of persona consistency under pressure. | L |

## Tier 3: let it travel

| # | What | Why | Effort |
|---|---|---|---|
| 8 | **Share a scene.** Record the Cinema Mode canvas and voice to a 9:16 clip (MediaRecorder), with the "PS" seal and URL burned in. | Word of mouth is how this has spread so far; give people the artefact. | M |
| 9 | **Kirdaar on PyPI and a hosted demo.** Package the engine; publish the eval harness results. | Ownership is clearer when the engine stands on its own. | M |
| 10 | **Hindi-first accessibility pass.** Devanagari captions toggle, screen-reader labels in both scripts. | "Hindi as a first language, not a translation" should hold for every reader. | S |

## What not to do

- Do not retune the four characters' cards, voices or TTS order (see the voice lock in `STORYBOARD.md`).
- Do not add more motion for its own sake. The playbook's restraint rule: one camera, one light, one sound per beat.
- Do not pre-record voices. It was tried and rejected; live, directed TTS is the soul of it.
