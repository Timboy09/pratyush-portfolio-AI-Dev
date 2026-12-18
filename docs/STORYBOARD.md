# Storyboard: Nano Banana 3 (via Ekly)

All art was generated with **Nano Banana 3** (`gemini-nano-banana-3`) on Ekly at 2K, at about 2.4 credits per image.
Total spend: **5 images ≈ 12.4 credits** (4 portraits + 1 ensemble with 4 reference images at 0.1 credit each).

## Shared style block (art direction lock)
Every prompt ends with the same block, so the set reads as one campaign:

> Style: thick gouache and oil brushwork on canvas, film-noir chiaroscuro, rain-soaked Bombay night palette of inky indigo and black with vermilion red, marigold yellow and neon magenta rim light, visible brush strokes, subtle halftone print grain. No text, no letters, no logos, no watermark.

No text is ever baked into the images. All typography is real HTML, so it stays crisp, translatable and accessible.

| Asset | Aspect | Subject | Ekly generation |
|---|---|---|---|
| `public/art/bhai.webp` | 3:4 | Raghu Bhai at his chai stall, white SUV in the rain | 08670347-8bfd-45d8-82a8-c1f0671a41fe |
| `public/art/pandit.webp` | 3:4 | Pandit Shastri with kundli on the Varanasi ghats | 437a2583-cf89-4ee0-8f3b-1a7df61cc8a6 |
| `public/art/kaala.webp` | 3:4 | Captain Kaala on the dhow, Portuguese frigate behind | 0b222c3c-8247-4139-90af-816e41154192 |
| `public/art/coach.webp` | 3:4 | Coach Simran in a floodlit stadium, stopwatch raised | b04bacff-aba2-4bab-b4ab-68968784361c |
| `public/art/ensemble.webp`, `public/og.png` | 21:9 | Multi-star billboard, using the 4 portraits as references | 0c206381-3e54-4c0a-a9bd-2dbd5eea42cd |

**Post-processing:** cropped the painted canvas border, then exported WebP at 900px and 480px (about 50–190 KB each, down from about 3.2 MB JPEGs).

## Act two: worlds, rooms and the finale (21:9, 2K)
These seven paintings turn the site into a film. Each character got a "world" plate that sits behind the Booth and fills Cinema Mode. The three set pieces stage the Machine, the Factory and the finale. The portraits were passed as reference images, so each face stays the same person.

| Asset | Used in | Ekly generation |
|---|---|---|
| `public/art/scene-bhai.webp` | Booth world, Cinema Mode | b90fe1b2-113f-48ee-9ae6-7d47adcffbe9 |
| `public/art/scene-pandit.webp` | Booth world, Cinema Mode | a8c401db-7ad1-478e-a814-563f30dbc4f0 |
| `public/art/scene-kaala.webp` | Booth world, Cinema Mode | da0ecdef-82d6-4a60-8e6d-6d3b2b5e0840 |
| `public/art/scene-coach.webp` | Booth world, Cinema Mode | 1caf3bd8-d89c-429a-b624-148837aa7f39 |
| `public/art/machine.webp` | The Machine (projection room) | 266325dc-a26b-4209-8c01-eeab12625750 |
| `public/art/factory.webp` | Character Factory (blank billboard canvas; the heading is HTML lettered onto it) | 0e509343-4357-4b9d-ab17-bb6ebf6a5bf8 |
| `public/art/finale.webp` | The End (the marquee reads CINEMACHINE) | 63cfc2b4-67d1-477a-a274-702bb47791ae |

The finale is the only image with text in it, because the marquee is the joke. Every other heading is real HTML.

**Score.** `public/audio/score.mp3` is a 3-minute instrumental: noir tabla, sarangi and strings, made with **Lyria 3.5** (generation ea529aca-2997-4a28-a3a1-2d32f8a520a5). It was loudness-normalised to −18 LUFS and encoded at 80 kbps (1.8 MB). The music only plays if the visitor picks "Enter with sound", and it ducks under character voices. All other sound effects (projector, clapper, ticket tear, rubber stamp, pen, brush) are synthesised live with the Web Audio API, so they add no downloads.

**Spend for act two:** 7 images ≈ 17.4 credits + 4.4 credits for the score.

## Act three: living paintings
The paintings now move, in two ways.

**1. Painted loops (Veo 3.1 Lite, 8 s, 1080p, no audio).** Each loop starts from the painting; Veo's clips do not end exactly where they start, so each was later given a 1 s moving crossfade back into its opening (`scripts/seamless-loop.py`) and wraps with no visible jump. Each painting was first cropped to 16:9 around the character. The prompts lock the camera and keep the motion small: steam, rain, lamp flicker, a blink, a sip. Encoded to H.264 (1280 and 720 wide) with VP9 WebM fallbacks; a still of the first frame sits underneath, so the cross-fade into motion is invisible.

| Loop | Used in | Ekly generation |
|---|---|---|
| `public/loops/bhai.*` | Booth world, Cinema Mode, depth demo | 162dda2d-d727-45ef-bc48-3a7e8874bf06 |
| `public/loops/pandit.*` | Booth world, Cinema Mode | 65cfbbeb-16ed-4c04-afb8-8554d2da4ba5 |
| `public/loops/kaala.*` | Booth world, Cinema Mode | c106d283-5bd2-419e-ad08-3a4e0ea091da |
| `public/loops/coach.*` | Booth world, Cinema Mode | 87aac414-4a3f-4f12-9fda-c9db54006c9d |
| `public/loops/machine.*` | The Machine header | bc4d13fa-8449-4eb6-9dc5-194de725c425 |
| `public/loops/finale.*` | The End | 983c442c-ccfe-456c-96c5-47069cf8d703 |

**2. Depth parallax (Depth Anything V2 small, ONNX, run offline).** Every still painting has a grayscale depth map in `public/depth/` (near = white, 4–10 KB each). `src/js/living.js` runs one shared WebGL context. For each visible painting it solves `q = uv + off · (depth(q) − focus)` by fixed-point iteration, so foreground edges don't smear. It then copies the result into that painting's own canvas. `data-focus` sets the plane that stays still; on the Factory it is the blank canvas, so the HTML lettering stays painted on.

### The Machine, frame by frame (4:3, 1K)
| Frame | Stage | Ekly generation |
|---|---|---|
| `01-persona` | Persona cards: a screenwriter's desk and corkboard | 9e501ac3-501c-4e2b-8362-7daa032b7a7c |
| `02-memory` | Three-tier memory: the film archive | a46a7ee7-9776-47e0-b352-b323a0b1a0d7 |
| `03-stream` | Streaming + guards: film racing through the gate | a925a7cf-cf72-4bdb-9e9f-cf7d4da64b1e |
| `04-censor` | Evals: the censor board | 44ee9bbf-7f8a-45a4-acc6-a1f1d25a85e4 |
| `05-rehearsal` | Synthetic data → SFT: the rehearsal room | 07a3aeb5-3ffa-4da3-94c6-508321d32bc6 |
| `06-editor` | On-policy DPO: the editor comparing two takes | f442e930-34b1-4401-b868-11c972664acd |
| `07-booths` | Self-hosted serving: a row of projectors, one booth | e1d31612-ca70-4424-abed-7eeb7879bfeb |
| `08-boxoffice` | Engagement metrics + A/B: the box office | 22f8789e-2bcd-4f2b-9a72-684d86a1ee38 |
| `09-dubbing` | Voice: the dubbing studio | b1a52ebd-c135-40b1-8c16-498af7d40793 |

**Spend for act three:** 6 loops × 11 = 66 credits, plus 9 frames × 1.73 ≈ 15.6 credits, so **81.6 credits** in total. Depth estimation ran locally at no cost.

## Next frames worth generating
- A painted portrait for each Factory character (the `/api/poster` endpoint is ready; set `ENABLE_IMAGES=1` once your Gemini project has billing)
- A 5-second looping "rain on the billboard" video for the hero (Ekly video models), as a poster-frame-first enhancement

## Voice: locked

The character voices are approved as they are. Leave them alone unless asked to change them.

- **Prompt:** `"<voiceStyle>: <line>"`, sent live to Gemini TTS (`api/_lib/gemini.js`, `speak()`).
- **Model order:** `gemini-3.1-flash-tts-preview`, then `gemini-2.5-flash-preview-tts`, then `gemini-3.8-flash-lite-tts`. The first two perform the style. The 3.8 Lite voice reads the style aloud, so it stays last and gets the note separated from the line.
- **Per-character voices and styles:** `api/_lib/personas.js`.
- **Known-good state:** commit `c5359c1`, Vercel deployment `dpl_5Sx8gaQpdZb9yJBfcaueQSBhh6P1`. If the voice ever regresses, roll back to these.

## New Faces: six screen tests (Nano Banana 3 via Ekly, 2K)

Separate from the locked cast and its night-only style lock. Same gouache/oil hand and one vermilion accent, but **the light changes per character**, because the iconic-scenes study showed brightness follows mood.

Each character has four paintings: a **poster** (3:4, resting face), a **world** (21:9, the setup wide), a **tender** close-up (16:9, painted over the visitor's shoulder) and a **peak** (16:9, the gesture). The world, tender and peak frames used the poster as a face reference.

| Character | Rasa | Light | poster | world | tender | peak |
|---|---|---|---|---|---|---|
| Noor Mirza, Lucknow | love | golden hour | `65eac144` | `a34e1454` | `740cec8f` | `48bbd970` |
| Agnelo D'Souza, Goa | laughter | morning | `25db1b7b` | `eceb1849` | `6bec0dd4` | `410f003b` |
| Kamakshi Paati, Madurai | compassion | dawn | `8b554034` | `f5eb3dc5` | `8217afa6` | `30f8980b` |
| Moni-di, Kolkata | fear | midnight fog | `39bc2d47` | `2a294df4` | `5204c0c2` | `cdccc35d` |
| Thakur Bhairon Singh, Thar | fury | white noon | `d6d55870` | `251cf20d` | `ad45a7cd` | `ad7d2fa8` |
| Kunjiraman Asan, Kerala | wonder | oil lamp | `79be6902` | `ca04b6d5` | `9d8a6991` | `2fc0701d` |

(First 8 characters of each Ekly generation ID.) 24 images × about 2.5 credits ≈ **60 credits**. The painted cream border Nano Banana adds was trimmed locally, and depth maps were made locally with Depth Anything V2 (no cost).
Files: `public/new-faces/art/{id}-{poster,world,tender,peak}.webp` (+ `-sm`), depth in `public/new-faces/depth/`.
