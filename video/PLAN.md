# CineMachine product film: build plan

**For the executor (Antigravity or Claude Code).** Read this file, `cues.json` and `reference/storyboard.jpg`, and watch `reference/timing-reel.mp4` with sound before writing code. Build the phases in order and stop at each gate.

| | |
|---|---|
| Length | 36.5 s: 876 frames at 24 fps |
| Masters | 1920×1080 (16:9), then 1080×1920 (9:16) |
| Look | Bombay Poster Noir, the same as the site |
| Sound | Original score, four character voices, sound effects. No narrator. |
| Cost | 0 Ekly credits. One free-tier voice take. |
| Build with | Remotion 4.0.551, Three.js, custom GLSL, FFmpeg |

![Storyboard](reference/storyboard.jpg)

## 1. The idea

> **"Bhai mera naam yaad hai?"** ("Bhai, do you remember my name?")

The film opens on that question and leaves it unanswered. For 20 seconds we meet the cast and see a frightened young man tell Raghu Bhai his name. Then the room goes quiet, and Bhai answers.

Most AI demos list features. This one makes the viewer wait for a single line, because memory is what sets the product apart. Every other feature is placed around that moment.

**The conversation is real.** The live product produced Bhai's reply, the memory notes, the certificate and the Factory poster. They are saved word for word in `fixtures/arjun.json`. Never rewrite them.

## 2. Timeline

Cuts fall on the score's beat (0.3724 s). The score runs unbroken from 24.143 s, so its big hit at 30.101 s lands exactly on the title.

| # | Shot | Frames | Time | What it sells | On-screen text |
|---|---|---|---|---|---|
| 1 | Hook | 0–72 | 0:00.0 | The question | Bhai mera naam yaad hai? |
| 2 | Eyes | 72–143 | 0:03.0 | Painted characters, alive | none |
| 3 | **Title** | 143–215 | 0:06.0 | The brand | बोलती तस्वीरें · CINEMACHINE · The talkies that talk back |
| 4 | Cast hall | 215–358 | 0:09.0 | Four characters, own voices | Each name, plus their line |
| 5 | Memory | 358–465 | 0:14.9 | Long-term memory | HE REMEMBERS. |
| 6 | **Payoff** | 465–644 | 0:19.4 | Cinema Mode, voice, recall | Word-by-word subtitle, plus English |
| 7 | Censor Board | 644–697 | 0:26.8 | AI quality judging | PUT ANY LINE ON TRIAL. |
| 8 | Factory | 697–769 | 0:29.0 | Create your own | One line in ▸ a Goan grandma… |
| 9 | End card | 769–876 | 0:32.0 | Call to action | GO ON. TALK TO THEM. · cinemachine.vercel.app |

## 3. Shot by shot

**1. Hook.** Near black, one faint warm pool of light. The question types on in the user's cream bubble over 30 frames, with key ticks. English line fades in at f34. Red typing dots pulse at lower left from f46: someone is about to answer. At f66 everything cuts to black for 6 frames.
*Must read with the sound off: this is the frame that stops the scroll.*

**2. Eyes.** Four widescreen strips of eyes slam in from alternating sides, one every two beats (f72, 90, 108, 126): Bhai, Pandit, Kaala, Coach. Each arrives with 8 frames of motion blur, then drifts using its depth map. On the last 5 frames the strips fly apart and a projector beam burns through the gap.

**3. Title.** Hard cut on the hit at f143. `hero-hd.mp4` plays with real rain. CINE lands at f143, MACHINE at f147, each scaling 1.35 → 1 in 5 frames with a 4-frame camera shake. The Hindi title draws on like a neon tube from f152. The tagline tracks in from f165. Slow 3% push for the rest of the shot.

**4. Cast hall (Three.js).** A dark cinema corridor with four painted posters in lightbox frames and a wet, reflective floor. One continuous camera move, left to right: **Coach → Pandit → Kaala → Bhai**. Each poster lights up in its own colour as its character speaks, and its depth map makes the figure lean out of the frame.
- Kaala's light is a lightning strike on the hit at f286.
- Bhai's poster lights last, at f338, and **he says nothing**. The camera pushes into his poster until it fills the screen. That push is the cut to shot 5.

**5. Memory.** The real booth screen (`screen-1.png`) floats in perspective over Bhai's blurred stall. Arjun's message is highlighted: *"Bhai mera naam Arjun hai, Pune se aaya hoon…"*. Three phrases glow, lift off the glass and fold into yellow notes: *Name is Arjun*, *Lives in Pune*, *Has an interview tomorrow* (f385, 403, 421). HE REMEMBERS. lands at f439.
*Do not show `screen-2.png` here. It gives away Bhai's answer.*

**6. Payoff.** Everything stops. Black bars close to 2.35:1 and the score drops by 12 dB. `bhai-hd.mp4`, one slow push-in, no cuts, no graphics except the subtitle.
- Bhai speaks from f480. Words light up as he says them, and **Arjun** turns gold.
- "chhap" (*printed*) lands on the hit at f552, with one soft pulse of light from the bulb.
- Keep 10 frames of silence on his face after the last word.
*This is the shot to protect. If time runs short, cut from any other shot.*

**7. Censor Board.** The certificate drops onto the judges' table, stars tick on fast, and the red **U** stamp slams at f670 with ink spray and a shake. Hide the certificate's own small stamp behind the big one.

**8. Factory.** The idea types into the bar in 26 frames. On f725 a paint-stroke wipe reveals the finished poster on the canvas. For the last 24 frames, the six New Faces posters fan out behind it.

**9. End card.** `finale.mp4` in the rain, with the marquee sign flickering on. Headline, URL, then the credit. Over it, Bhai again from f785: *"Tu tension mat le, tera bhai yahi hai."* The URL is on screen for at least 75 frames. Music fades over the last 1.5 s.

## 4. How to build it

```text
video/
  PLAN.md  cues.json            the plan, and every cut, hit and voice cue
  fixtures/arjun.json           the real recorded conversation
  capture/capture.cjs           real UI at 3x, zero API calls (works today)
  reference/                    storyboard, frames, timing reel, style-frame code, audio mix
  package.json  src/            you create these
    Root.tsx  Film.tsx          compositions Film-16x9 and Film-9x16
    shots/01-Hook.tsx … 09-End.tsx
    lib/DepthPainting.tsx  lib/Grade.tsx  lib/type.tsx  lib/cues.ts
```

- **Timing** comes only from `cues.json`. No hard-coded cut frames inside shots.
- **All motion** comes from `useCurrentFrame()`. No CSS animation, `useFrame`, `Date.now()` or `Math.random()`; use Remotion's `random(seed)`.
- **DepthPainting** ports the shader in `src/js/living.js` to a Three.js material, with a virtual camera path in place of the pointer.
- **Grade** is one shared grain, vignette and warm-highlight pass, so all nine shots look like one film.
- **Type**: Anton, Yatra One, Rozha One, Space Grotesk and JetBrains Mono, from `public/playbook/fonts/`.
- **Motion blur** only on the eye slams, the hall whip and the poster fan (`@remotion/motion-blur`).

`reference/style-frames.tsx` already produces all nine frames. Start from it: it is a layout reference, not finished code. It expects the captured UI, the fonts, the four portraits, `factory.webp` and `04-censor.webp` in `public/`, plus one still from each loop at 2.2 s named `f-<loop>.jpg`.

**Why not WebGPU?** WebGL already does everything here, and WebGPU would tie rendering to a machine with a suitable GPU. **Why not Ekly?** Every shot already has art. Generating more risks changing the characters' faces.

### Tested in the cloud container on 24 Dec 2026

| Finding | What to do |
|---|---|
| Three.js and 2560×1440 loops both render in headless Chrome | Use `--gl=angle` |
| `<Video>` with `noise()` and `vignette()` from `@remotion/effects` rendered **black** (cause not traced) | Use our own Grade layer |
| Fonts fall back to Times if not awaited | Load with `FontFace` behind `delayRender` |
| 1440p loop shots render at roughly 1 frame a second on 4 CPU cores | Preview at `--scale=0.5`; expect about 15–30 min per full master |
| Loops are 24 fps | Keep the film at 24 fps, or they stutter |
| `finale.mp4` and `machine.mp4` exist only at 1280×720 | Keep the finale behind type and grade; upscale it with `scripts/upscale-loop.py` only if it looks soft |

In the cloud container add `--browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`. On your own computer, leave it out.

## 5. Sound

1. **Score:** `score.mp3` from 24.143 s. One continuous take, no edits.
2. **Voices:** in and out points are in `cues.json`. The score ducks under each one.
3. **Bhai's new line** is the only thing to record. Use `speak()` from `api/_lib/gemini.js` with Bhai's persona, exactly as `scripts/studio-takes.mjs` does, on `gemini-3.1-flash-tts-preview` only. His voice is locked: if that model is out of quota, wait for the next day rather than switch.
   - Text: *Arre Arjun, tera naam aur tera kal ka interview, dono mere dimaag mein chhap gaye hain. Tu tension mat le, tera bhai yahi hai.*
   - The first sentence must fit in 6.3 s. If it runs long, record again; do not speed it up.
4. **Effects:** key ticks, projector start, slam, thunder, paper lift, stamp, brush, marquee buzz. Synthesise them from the recipes in `src/js/sound.js`.
5. **Master:** −14 LUFS, peak no higher than −1 dBTP. `reference/audio-mix.txt` holds the working FFmpeg mix for the score and the three existing voices.

## 6. Phases and gates

| Phase | Build | Gate |
|---|---|---|
| 1 | Project, fonts, cues, Grade; run the capture; record Bhai's line | Pratyush approves Bhai's line |
| 2 | Shots 3, 4 and 6, the hardest three | Pratyush approves these at half resolution |
| 3 | Shots 1, 2, 5, 7, 8, 9 and the transitions | Full half-resolution cut |
| 4 | Sound effects and the final mix | Watch once with sound, once muted |
| 5 | 16:9 master, then the 9:16 version, thumbnail and `.srt` subtitles | Checks below pass |

**9:16 is a re-layout, not a crop.** Type stacks at the top and characters sit in the middle, with the bottom 20% clear for app buttons. In shot 2 the strips stack taller; in shot 4 the camera sees one poster at a time.

## 7. Done means

- [ ] 876 frames, 24 fps, H.264 `yuv420p`, `+faststart`, under 40 MB
- [ ] −14 ±0.5 LUFS, peak ≤ −1 dBTP
- [ ] One frame from every shot, plus the frames on each side of all eight cuts, opened and looked at
- [ ] No black or repeated frames other than the planned blackout at f66–71
- [ ] Every line understood on phone speakers; the story still works muted
- [ ] All text inside the safe area; smallest text at least 40 px on the 1080p master (the style frames' tagline is 32 px, so enlarge it; only the credit line may stay at 28 px)
- [ ] The same frame rendered twice is identical

## 8. Rules

- **Say only what is true.** Quotes come verbatim from the fixtures. No user counts, speed claims or "remembers forever": memory is kept on the visitor's device.
- **Never show the "first token" badge from a replay.** The capture script hides it, because a replay has no real delay.
- **Do not change** any character's face, voice or wording, or any site file, while building the film.
- No API keys in code, logs or commits.
- Do not add the film to the website or post it anywhere until Pratyush has approved the final cut.
- Remotion is free for individuals and very small companies. Check its licence before using it for client work.
