# Loophole hunt (Dec 2026)

What was found, what was fixed, and what is still open. Each fix has a test in the QA run.

## Fixed

### 1. Anyone could make the characters say anything
`/api/voice` spoke any text, up to 500 characters, in any character's voice, the locked cast included. One `curl` was
enough to get Pandit or Bhai "saying" whatever someone typed, and each call spent the day's small TTS quota.

**Now** every line a character really says is signed on the server: `/api/chat` ends its stream with an HMAC of the
reply (`api/_lib/sign.js`), and `/api/forge` signs a forged character's opening. `/api/voice` speaks only signed lines
(403 otherwise). The key is derived from `GEMINI_API_KEY`, so no new secret has to be configured. A signature is bound to
the speaker: another cast member cannot reuse it, and a forged look-alike of Bhai cannot sign for the real one. Studio
takes (openings, Screen Tests) are static files and need no signature.

Tested: unsigned text, a fake signature and an edited reply are refused; booth replies, New Faces replies and Take 2,
forged openings and forged characters' replies are all voiced; the signature never shows on screen.

### 2. The loops snapped every 8 seconds
The step from each loop's last frame back to its first was 3-11x an ordinary frame step (Pandit's slow drift worst).
Two causes: Veo's clips do not end where they start, and x264 made it worse. In a slow ending its default
look-ahead (mbtree) starves the final frames and skips their tiny changes, so the decoded tail lags behind.

**Now** `scripts/seamless-loop.py` gives every loop a 1 s moving crossfade into its own opening, and encodes with
`mbtree=0:no-fast-pskip=1`. At 1/8 scale (where the snap shows and codec grain does not) the restart step of the
1280 MP4s fell by 55-65%, and the HD cuts improved as much; the small and WebM cuts improved less. Kaala, the worst, now
restarts at 1.4x an ordinary step. What remains on the slow loops is the grain of a fresh keyframe, not a snap. Loops are now 167 frames (7 s); stills were
regenerated from the new first frames; the depth demo keeps its original still (`depth/loop-bhai-art.webp`), so it
still matches its depth map. Sizes are about even (the six homepage MP4s: 12.2 MB before, 12.6 MB now).

The browser itself holds the last frame for about one extra frame when a `<video loop>` restarts. No file can fix that,
and with the snap gone it reads as a breath.

### 3. HD loops had no way out
- **Can this device decode it?** `canPlayType` vouches only for a 1080p-class stream. Now `mediaCapabilities` is asked
  about the exact 2560×1440 file; devices that cannot play it smoothly get the 1280 cut.
- **A failed HD file** left the scene on its still. Now it falls back to the 1280 cut (tested: 1.1 s).
- **A stalled HD file:** Safari and Firefox report no link speed, so a phone on slow data always got HD. Now an HD cut
  that has not started within 6 s hands over to the 1280 cut (tested: 6.7 s). After either, HD stays off for the visit.

### 4. Copy that was no longer true
The site, README and storyboard said the loops' first and last frames were the same painting. They were not; the copy
now says how the wrap is made.

### 5. Visitors lost their place, or got stuck
Found by walking the site as a visitor on six screens (desktop to iPhone SE) and breaking the network on purpose.
Tested in the QA run (`ux/resil.cjs`, 16 checks).

- **A refresh wiped every conversation**, including what the "long-term memory" had learned. Both booths now keep
  each character's conversation and memory on the visitor's own device (`localStorage`). Forged characters are kept
  too, along with the signatures that let their saved lines be voiced after a reload. **Start over** clears one
  character, with a second tap to confirm.
- **New Faces forgot you.** Each turn replaced the memory with that turn's new facts, so a turn with nothing new wiped
  it. Facts now add up, as they do on the main stage. On phones the memory panel was hidden; it now folds out from the
  booth header.
- **A stalled reply hung on "Typing…" forever.** Replies now give up after 30 s without a first word, or 20 s of
  silence, and the message goes back in the box. While a reply streams, **Send becomes Stop**.
- **Errors spoke server.** "Error 500" and "Failed to fetch" now read as what to do: offline, try again, or wait a
  minute. Voice errors too.
- **You couldn't change character while one was typing.** The ticket now switches at once. The reply still lands with
  the character who wrote it, and their ticket gets a dot.
- **Take 2 recorded the same line twice.** New Faces' "Perform it" now reuses the reply's recording (cache keys use
  the spoken form of the line).
- **Small tap targets.** Reply tools were 29 px tall on phones and 18 px on iPad, and some links 12 px. Every control
  is now at least 44 px on touch screens.
- **The Playbook on phones** showed each A4 page shrunk to fit, so its text was 5-9 px. On screens up to 860 px the
  pages now reflow into one column: pictures on top, text at 14-16 px, every grid stacked. Print and desktop keep the
  A4 layout, and the PDF was regenerated from it (with the loop copy corrected).

### 6. Speed, keyboard and the first screen
Measured on a Pixel 7 profile with a 4x slower CPU and throttled networks (`ux/perf.cjs`, `ux/cls.cjs`, `ux/kbd.cjs`).

| | Before | After |
|---|---|---|
| Home, 4G: first paint | 1.88 s | 0.97 s |
| Home, 4G: load | 3.8 s | 1.8 s |
| Home, slow 3G: load / bytes | 14.1 s / 2.4 MB | 9.8 s / 1.6 MB |
| Home: layout shift (CLS) | 0.142 | 0.007 |
| New Faces: layout shift (CLS) | 0.234 | 0.001 |

- **Headings jumped when the display font arrived.** The opening title wrapped in the fallback font, then snapped
  back. Anton and Space Grotesk (the two faces on the first screen) are now served from `/fonts` and preloaded in each
  page's head, and the title never wraps.
- **The booth downloaded all four painted worlds** (about 1 MB) before anyone reached it. Only the world on screen
  loads now; the others load when their character is picked.
- **Keyboard:** the character tickets are one Tab stop, and the arrow keys, Home and End move between characters, as
  tabs should. Text boxes show a clear focus ring.
- **Returning visitors** are greeted on the opening card: "Welcome back. Pandit Shastri remembers where you left off."

## Open (needs your call)

- **Rate limits are per server instance.** `rateLimit()` keeps counts in memory, so a cold start or a second instance
  resets them. Someone determined can still spend the 10-a-day TTS quota by replaying signed lines, and the locked cast
  then falls back to the Live engine for the rest of the day (it never goes silent). The project has no Vercel Firewall
  rules today. Recommended: one rate-limit rule on `/api/*` per IP (for example 30 requests a minute), and a lower one
  on `/api/voice`.
- **Forged characters write their own system prompt.** The Character Factory's card is sent back by the browser, so a
  visitor can steer a forged character freely. Replies stay capped (400 tokens, the hard rules still apply, rate limited),
  so the worst case is a slow free chatbot, but it is the softest spot left.
