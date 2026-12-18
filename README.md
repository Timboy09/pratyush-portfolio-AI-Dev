# CineMachine

**Live AI characters that remember you, talk back and stay in character**, presented like a 1970s Bombay film billboard. A film by Pratyush Singh (developer, designer, applied AI engineer), running on his open-source [Kirdaar](https://github.com/Timboy09/Kirdaar) engine.

**Live:** https://cinemachine.vercel.app

![Share card](public/og.jpg)

## What's on screen
| Section | What it shows | Live? |
|---|---|---|
| **Opening** | Sound gate (enter with sound or silently), 3·2·1 film leader, original Lyria score + synthesised SFX | – |
| **Hero billboard** | Hand-lettered poster type, procedural Bombay skyline, canvas rain, neon, parallax | – |
| **Now Showing** | 4 painted posters on a scroll-pinned rail, each a **living painting**: WebGL depth parallax from a Depth Anything V2 map | – |
| **Live Booth** | The character's world loops behind the glass (Veo 3.1). Streaming chat with the Kirdaar characters, first-token telemetry, tier-3 **memory** panel, 🔊 **voice** per character, 🎙 speech input | ✅ |
| **Cinema Mode** | 🎬 on any reply: a directed scene over the character's living loop. A virtual camera cuts to a new shot on each line and punches in on exclamations. The light breathes with the character's real voice (Web Audio analyser). Also: rack focus off the title card, grain, gate weave, scratches, a light leak, an optical-soundtrack strip printed from the voice, kinetic word-timed subtitles, and an iris-out to समाप्त | ✅ |
| **Censor Board** | Any reply → LLM-as-judge with anchored rubrics → a film-censor certificate | ✅ |
| **The Machine** | A film strip of 10 painted frames, one per layer: persona cards → memory → guards → evals → SFT → DPO → vLLM → metrics → voice → living paintings (with a painting/depth wipe) | – |
| **Character Factory** | One line of idea → persona card + generated poster + voice → chat with them | ✅ |

### A separate page: [New Faces · the Screen Test](https://cinemachine.vercel.app/new-faces/)
Six new characters, kept apart from the locked main cast and the homepage. Each one is cast for a *rasa* the main cast doesn't play (love, laughter, compassion, fear, fury, wonder), from a different region of India, in a different light. Each has three painted faces (resting, tender, peak) and a scene in three beats: the **Screen Test** player cuts between three paintings on the spoken word, with framing and grade per shot. Each one also has a live booth with memory and voice. The design comes from a frame-by-frame study of iconic Hindi film scenes ([`docs/STUDY-ICONIC-SCENES.md`](docs/STUDY-ICONIC-SCENES.md)) and an audit of the main cast against it ([`docs/AUDIT-LOCKED-FOUR.md`](docs/AUDIT-LOCKED-FOUR.md)).

## Stack
- **Frontend:** Vite, vanilla JS, CSS scroll-driven animations (with `@supports` and static fallbacks), self-hosted fonts (Anton, Yatra One, Rozha One, Space Grotesk, JetBrains Mono)
- **Backend:** Vercel Functions (`/api/*`, Web `Request`/`Response`), Gemini 3.1 Flash-Lite (chat and JSON), Gemini TTS, model fallback chains, per-IP rate limits
- **Engine:** prompts and rubrics ported from [Kirdaar](https://github.com/Timboy09/Kirdaar), my open-source character engine
- **Art:** Nano Banana 3 via Ekly, one locked style prompt, reference-image consistency (see `docs/STORYBOARD.md`)
- **The playbook:** what makes it work, at [/playbook/](https://cinemachine.vercel.app/playbook/) (PDF there too); roadmap in `docs/NEXT.md`
- **Living paintings:** Depth Anything V2 (ONNX, run offline) → depth maps; one shared WebGL renderer does inverse-parallax mapping for every painting; Veo 3.1 loops eased into a seamless wrap with a 1 s moving crossfade (`scripts/seamless-loop.py`), H.264 + VP9, lazy and on-screen only; 2560×1440 Real-ESRGAN cuts for the full-screen scene player (`docs/LOOP-UPSCALE.md`)

## Accessibility and performance
Pause-motion control (WCAG 2.2.2), `prefers-reduced-motion` respected, no flashing above 3 per second, keyboard-operable, `aria-live` chat log, model output rendered as text only (never as HTML), lazy-loaded responsive WebP art, about 20 KB of gzipped JS. Depth maps are 4–10 KB each. Videos load only when on screen and never for reduced motion, data saver or paused motion; those visitors get the still painting.

## Run it
See [`docs/DEPLOY.md`](docs/DEPLOY.md). The method behind the design is in [`docs/VIDEO_ANALYSIS.md`](docs/VIDEO_ANALYSIS.md).
