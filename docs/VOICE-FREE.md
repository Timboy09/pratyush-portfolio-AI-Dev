# Keeping the voices free

The problem, the options researched, what shipped, and what is still open. December 2026.

## 1. The problem

The primary voice model, `gemini-3.1-flash-tts-preview`, allows **10 lines per day per project on the free tier**. Two things made that worse:

- Every line was generated live for every visitor with `no-store`. That included the fixed ones: openings and the three-shot Screen Test scenes.
- When the 10 ran out, the chain fell to 2.5 Flash TTS, then 3.8 Lite. Each renders the *same* voice name differently, so the characters seemed to change voice during the day. Once all three were spent, they went silent (HTTP 429).

## 2. Options researched

| Option | Cost | Same 30 Gemini voices? | Delivery direction | Daily limit found | Verdict |
|---|---|---|---|---|---|
| **Gemini Live API, native audio**, used as a "voice actor" | **Free tier** | **Yes**, prebuilt voices | Yes, in the system instruction | **No cap hit in 45+ lines a day; 4 visitors at once worked** | ✅ **Chosen** for dynamic lines |
| **Studio takes**: record fixed lines once, serve as static files | **Free** (static hosting) | Yes | Yes | None: no API call | ✅ **Chosen** for fixed lines |
| Gemini TTS models (3.1, 2.5, 3.8, 3.8 Lite) | Free tier | Yes | Yes | ~10 a day each, and each model sounds different | Kept only as a fallback |
| Google Cloud TTS, Chirp 3 HD | 1M characters a month free, then $30 per 1M | Same star names | ❌ No style prompt (pace and pauses only) | Monthly | Needs a billing account and card; loses character direction |
| Cloud TTS "Gemini-TTS" | Paid per token; no free tier shown | Yes | Yes | n/a | ❌ Costs money |
| Kokoro.js, running in the visitor's browser | Free, unlimited | ❌ Different voices | ❌ | None | ~80 MB download; Roman-script Hinglish is read as English |
| Indic Parler-TTS (AI4Bharat, open source) | Free weights | ❌ | Yes, text descriptions | n/a | Needs a GPU host; free CPU Spaces are too slow |
| Browser `speechSynthesis` | Free | ❌ | ❌ | None | Robotic and different on every device |
| Edge "Read Aloud" endpoint | "Free" | ❌ | ❌ | n/a | ❌ Unofficial use; terms-of-service risk |
| Several Google projects to multiply the quota | Free | Yes | Yes | ×N | ❌ Circumvents rate limits; not acceptable |
| ElevenLabs or Sarvam free credits | Free trial | ❌ | Partly | Small monthly or one-off | ❌ Runs out; different voices |

## 3. What shipped

**1. Studio takes (`public/voice/`, `src/js/studio.json`)**
- 14 fixed lines are recorded once: the six New Faces openings, the six Screen Test scenes, Pandit's opening and Coach's opening.
- Bhai's and Kaala's openings are recorded on their locked model (`gemini-3.1-flash-tts-preview`) when its daily quota allows; until then they speak through the API as before.
- Every Live take was checked against its own transcript (word ratio 0.9–1.12). Long scenes that stopped halfway were recorded shot by shot and joined.
- `getVoice()` plays the studio take when one exists. In a browser test with the API blocked, the scenes played with **0** calls to `/api/voice`.
- If a line in `nf-data.js` changes, its take no longer matches and the site falls back to live voice until the take is re-recorded.

**2. Live engine (`api/_lib/live.js`)**
- Cards marked `engine: 'live'` (the six New Faces and Pandit) speak through `gemini-2.5-flash-native-audio-preview-12-2025`, with `gemini-3.1-flash-live-preview` as backup and then the old TTS chain.
- The system instruction makes the model a booth actor: perform the line word for word, then stop, in the card's voice direction.
- A duration check rejects cut-off or improvised takes. `gemini-4-live` is excluded because it rewrote one of Moni's lines.

**3. Locked cast never goes silent (`api/voice.js`)**
- Bhai, Kaala and Coach keep the locked TTS chain first, with the same voices, delivery and model order.
- Only when that chain fails (usually the free daily quota), the line is performed by the Live engine with the **same voice name and direction**. The response header `x-voice-engine` says which path spoke: `tts`, `live` or `live-fallback`.

**4. Re-recording takes (`scripts/studio-takes.mjs`)**

```bash
GEMINI_API_KEY=... node scripts/studio-takes.mjs          # record any missing take
GEMINI_API_KEY=... node scripts/studio-takes.mjs --prune  # also delete takes no longer used
```

- A take's file name hashes engine, voice, direction and text, so changing any of them makes a new take. Lines already recorded are skipped.
- Live cards record on the Live models; locked cards record only on `gemini-3.1-flash-tts-preview`, never a substitute.
- After recording: `npm run build`, commit `public/voice/` and `src/js/studio.json`.

**Measured on this project, free tier:**

| Model | First audio | Full line | Word for word |
|---|---|---|---|
| 2.5 native audio | 2–5 s | 11–16 s | 27/27 takes |
| 3.1 Flash Live | ~0.7 s | 7–11 s | 16/16 takes |

## 4. Open decisions

1. ~~**Bhai, Kaala, Coach.**~~ Decided: both studio takes on the locked model and the Live fallback (see 3 and 4 above).
2. ~~**Reply latency.**~~ Shipped, see section 6.
3. **Streaming.** The Live API sends audio as it speaks. Streaming it to the browser would bring first sound down to about 1–3 s, instead of waiting for the whole line.

## 5. Risks

- **Sessions at once.** Measured on this project: about **7 Live sessions at once per model**; the 8th is refused with a quota error, every time. A reply uses at most 3, so two visitors can be voiced at the same moment on one model. A refused line moves straight to the backup Live model, then to the TTS chain.

- Google doesn't publish per-model free-tier numbers. It points to the limits shown in AI Studio, so the Live allowance could change. The fallback chain covers that.
- The Live models are previews, so the model IDs live in `LIVE_MODELS` and can be changed without code.
- Free-tier traffic may be used by Google to improve its products. That was already true for the current setup.

## 6. Faster replies (shipped)

**1. Sentence groups recorded at once (`api/_lib/live.js`)**
- A reply is split into up to 3 groups of whole sentences, each 12 words or more. A short question sent alone was sometimes *answered* instead of read, so fragments are never sent alone.
- All groups record at the same time on the same model, so the voice stays one performance. They are joined with 0.3 s pauses. Measured: the joins match the natural pauses between sentences, and loudness stays within 3 dB.
- Each group is checked against its own transcript (0.75–1.3 of the words) and its length. A group that fails is retried once. If the model is full, the whole line moves to the next model, all within a 42 s budget.

| Reply | Before (one take) | Now (groups) |
|---|---|---|
| Pandit, 59 words | 29 s | 16–22 s |
| Moni, 38 words | ~16 s | 12–13 s |
| 3 visitors at once | — | 24–27 s |

**2. Recorded before the click (`src/js/voice.js`)**
- Live cards (Pandit, New Faces) start recording a reply as soon as its text lands. A teal dot appears on 🔊 when the take is in. In the browser test, clicking Hear played sound in **0 ms**.
- The locked cast is never pre-recorded: their TTS quota is spent only on lines someone asks to hear.
- While a line is recording or playing, the button shows a small level meter ("In the booth" / "Playing"). It is still when the visitor prefers reduced motion.

**3. The wait, played as a film set (`src/js/slate.js`)**
- **In the chat:** while a reply's voice records, a small slate sits under it: clapper, `SC 2 · TK 1`, a blinking REC and a running timecode (MM:SS:FF at 24 fps). When the take lands, the clapper shuts, the slate reads **Print it ✓**, then folds into the ready dot. A failed take reads `NG · try Hear again`.
- **In the scene player:** if the voice isn't in after the title card, a full slate drops in under the name (Prod. CineMachine, scene, take, artist, director Pratyush Singh, date, timecode). The status line runs the set call: *Roll sound… Speed… Camera rolling… Mark it*. When the take lands: **Action!**, the clap, and the scene rolls. If the take is already in, none of this shows and nothing is delayed.
- The slate's clock carries on through re-renders, because each take remembers when it started recording. It is decorative (`aria-hidden`); the button and the status line carry the real state.
- With reduced motion: no clapper movement or blinking, and the clock ticks once a second.

## Sources

- Rate limits, Gemini API: https://ai.google.dev/gemini-api/docs/rate-limits
- Forum, gemini-3.1-flash-tts-preview limits: https://discuss.ai.google.dev/t/what-are-the-rpd-rpm-and-tpm-limits-for-gemini-3-1-flash-tts-preview-per-tier/141793
- Forum, TTS free quota reduced: https://discuss.ai.google.dev/t/ai-studio-generate-speech-gemini-tts-11-3/198051
- Free tier overview, including Live models: https://www.aifreeapi.com/en/posts/google-gemini-api-free-tier
- Cloud TTS pricing: https://cloud.google.com/text-to-speech/pricing
- Chirp 3 HD voices: https://docs.cloud.google.com/text-to-speech/docs/chirp3-hd
- Cloud TTS free tier by voice: https://dev.to/just_a_side_project/i-checked-googles-own-billing-console-so-you-dont-have-to-the-real-text-to-speech-free-tier-2l0m
- Kokoro.js: https://npmjs.com/package/kokoro-js
- Indic Parler-TTS: https://huggingface.co/ai4bharat/indic-parler-tts
- Vercel Blob limits: https://vercel.com/docs/vercel-blob/usage-and-pricing
