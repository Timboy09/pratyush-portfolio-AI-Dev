# CineMachine

**Live AI characters that remember you, talk back and stay in character**, presented like a 1970s Bombay film billboard. A film by Pratyush Singh (developer, designer, applied AI engineer), running on his open-source [Kirdaar](https://github.com/Timboy09/Kirdaar) engine.

**Live:** https://pratyush-portfolio-ai-dev.vercel.app

![Share card](public/og.jpg)

## What's on screen
| Section | What it shows | Live? |
|---|---|---|
| **Hero billboard** | Hand-lettered poster type, procedural Bombay skyline, canvas rain, neon, parallax | – |
| **Now Showing** | 4 painted character posters (Nano Banana 3) on a scroll-pinned rail | – |
| **Live Booth** | Streaming chat with the Kirdaar characters, first-token telemetry, tier-3 **memory** panel, 🔊 **voice** per character, 🎙 speech input | ✅ |
| **Censor Board** | Any reply → LLM-as-judge with anchored rubrics → a film-censor certificate | ✅ |
| **The Machine** | The engineering stack: persona cards → memory → guards → evals → SFT → DPO → vLLM → metrics → voice | – |
| **Character Factory** | One line of idea → persona card + generated poster + voice → chat with them | ✅ |

## Stack
- **Frontend:** Vite, vanilla JS, CSS scroll-driven animations (with `@supports` and static fallbacks), self-hosted fonts (Anton, Yatra One, Rozha One, Space Grotesk, JetBrains Mono)
- **Backend:** Vercel Functions (`/api/*`, Web `Request`/`Response`), Gemini 3.1 Flash-Lite (chat and JSON), Gemini TTS, model fallback chains, per-IP rate limits
- **Engine:** prompts and rubrics ported from [Kirdaar](https://github.com/Timboy09/Kirdaar), my open-source character engine
- **Art:** Nano Banana 3 via Ekly, one locked style prompt, reference-image consistency (see `docs/STORYBOARD.md`)

## Accessibility and performance
Pause-motion control (WCAG 2.2.2), `prefers-reduced-motion` respected, no flashing above 3 per second, keyboard-operable, `aria-live` chat log, model output rendered as text only (never as HTML), lazy-loaded responsive WebP art, about 12 KB of gzipped JS.

## Run it
See [`docs/DEPLOY.md`](docs/DEPLOY.md). The method behind the design is in [`docs/VIDEO_ANALYSIS.md`](docs/VIDEO_ANALYSIS.md).
