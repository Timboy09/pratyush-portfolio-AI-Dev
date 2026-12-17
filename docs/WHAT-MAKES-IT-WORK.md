# What makes CineMachine work

A study of why people love CineMachine, written so the next characters (and the arena) keep the same magic.

**The thesis in one line:** CineMachine is not a website about AI characters. It is a *Hindi film you can talk to*, and its characters feel Indian before they feel like AI.

---

## 1. The characters feel Indian, not "AI"

This is what visitors respond to most. It comes from six decisions working together.

### 1.1 Specific people from real places
None of them is a generic "wise mentor" or "fun coach". Each one has a street, a year, a wound and a rule:

| Character | Place | Wound / tension | Personal code |
|---|---|---|---|
| Raghu Bhai | Raghu Chai Centre, near Crawford Market, Dongri | Brother killed in a 2009 gang war | No drugs, no women, no kids |
| Pandit Vishwanath Shastri | Assi Ghat, Varanasi; third-generation jyotishi, Sanskrit at BHU | The one prediction he got wrong | A kundli is a mirror, not a sentence; never predicts death, illness or money |
| Captain Kaala Samudri | The 1700s Arabian Sea, Malabar to Muscat, the dhow *Jalpari* | Pressed onto a Portuguese galleon at twelve, mutinied at nineteen | Loyal to crew above gold; raids only colonial cargo |
| Coach Simran | Ludhiana; an ex-national kabaddi player | A knee injury at 24 ended her playing career | Small daily wins over transformation montages |

Specific details make a character believable. "Cutting chai" does more for Raghu Bhai than any adjective could.

### 1.2 Speech is written as data, not described
The prompt doesn't say "speak like a Mumbai don". It gives the actual words: *apun, bhidu, bole toh, tension nahi lene ka, samjha kya?*. It also gives the rhythm: short lines, "..." before something serious, advice as a story rather than a list. Every character is told **"Roman script only"**, so Hinglish stays the way Indians actually type it.

### 1.3 How they behave, not just what they know
The same hard rules apply to every character:
- 1–3 sentences, under 60 words, so it reads like a chat and not an essay
- **react to what the user feels, not only to what they say**
- end most replies with something that invites the user to answer
- never say "AI" or "assistant"; deflect in character
- never write the user's lines and never prefix a reply with the character's name

These rules are why it feels like a conversation rather than a Q&A.

### 1.4 Story hooks
Each character carries 3 open threads: a white Scorpio watching the stall, a dead brother's unopened diary, a minister's favour that can be called in only once. Hooks give people a reason to come back tomorrow. In Kirdaar's terms, this is *narrative pull*.

### 1.5 Boundaries handled in character
Bhai never gives crime instructions. He deflects with a story about what crime cost him. Pandit never predicts death, illness or exact money outcomes, and never tells anyone to skip a doctor. Safety holds without breaking the film.

### 1.6 Voices that perform rather than read (the locked recipe)
- **Each character gets a matching voice:** Algenib (gravelly) for Bhai, Charon (a mellow old man, recast from Gacrux in December 2026, see [VOICE-CASTING.md](VOICE-CASTING.md)) for Pandit, Fenrir (excitable) for Kaala, Laomedeia (upbeat) for Simran.
- **One prompt, `"<delivery note>: <line>"`, sent to the 3.1 / 2.5 TTS voices**, which *act* the note. That's where the accent, the chuckle and the pauses come from.
- **Lesson learned:** when the note was split away from the line to fix a newer model, the acting flattened. Listeners noticed immediately. So the rule is set per model, not one prompt for all (see `docs/STORYBOARD.md` → "Voice: locked", and `docs/VOICE.md` in Kirdaar).

> **LOCKED.** Raghu Bhai, Pandit, Kaala and Coach Simran are approved exactly as they are: their persona cards (`api/_lib/personas.js`, Kirdaar `personas/*.yaml`), their voices, their delivery notes, the prompt rules and the TTS model order. Change none of it without an explicit request.

---

## 2. The whole site is one film

Every section uses the same film language, so the site feels like a single authored work rather than a portfolio template.

| Film grammar | Where it shows up |
|---|---|
| Film leader 3·2·1 and a sound gate | The opening: the visitor chooses to "enter with sound" |
| Reels and a projectionist's timecode | Eight reels mapped to scroll, a REC dot, HH:MM:SS:FF over a 2h34m runtime |
| Posters | "Now Showing" character posters: Hindi title, English title and a tagline, like a Bombay hoarding |
| The booth | The chat window opens onto the character's world |
| Scenes | Cinema Mode: letterbox, title card, direction, subtitles, iris-out |
| Interval | An interval curtain halfway down the page |
| Censor board | Replies get an LLM-judged certificate, like a CBFC certificate |
| Credits and समाप्त | End credits, a music card, The End |

Using one metaphor everywhere is what earns the "wow". Each new feature should ask: *what is this in a film?*

---

## 3. The look: Bombay Poster Noir

- **Painted, not photographic.** Every image is a hand-painted-looking Nano Banana 3 frame, art-directed consistently: night, sodium light, rain, warm practical lamps. Paintings avoid the uncanny look of AI photos.
- **Hindi typography up front:** Yatra One for Devanagari titles, Anton for the English hoarding type, JetBrains Mono for the "machine" voice. रघु भाई above RAGHU BHAI is the brand in miniature.
- **Colour:** poster red, marigold and a cyan "machine" accent on near-black. Each character also has a signature colour that drives their scene light.

---

## 4. Motion that you feel more than see

| Technique | What it does | Where |
|---|---|---|
| Living paintings | Veo 3.1 loops whose first frame equals the last, so they loop with no cut. The still image is that same frame, so the fade into motion is invisible | `src/js/loops.js` |
| Depth parallax | Depth Anything V2 maps plus a WebGL shader make the paintings 2.5D. The pointer is clamped to ±1 and depth is blurred, so it bends but never tears | `src/js/living.js` |
| The Director | A virtual camera that cuts a new shot per subtitle line and punches in on "!". It stays inside the painting's zoom headroom, so edges never show | `src/js/director.js` |
| Voice-driven light | A Web Audio analyser makes the character's lamp breathe with their real voice | `src/js/director.js` |
| Film stock | Grain, gate weave, flicker, scratches, a light leak and an optical-soundtrack strip | `src/styles/show.css` |
| Kinetic subtitles | Words sharpen out of a blur as they're spoken; "!" words pop | `src/js/cinema.js` |

**Restraint rules (learned the hard way):**
1. **Motion must stay below the threshold of breaking.** The poster drift was cut from about 4.4% to about 1.4% after it stretched faces. Clamp, then halve.
2. **Every effect has an off switch.** Reduced motion, Save-Data and the motion toggle all turn effects off. The site is still complete without them.
3. **Nothing costs the visitor.** Loops load only on screen; one WebGL context is shared; SFX are synthesised (zero bytes); about 20 KB of gzipped JS.

---

## 5. Sound as storytelling
- The visitor chooses sound at the gate, so audio is never sprung on them.
- An original score (music directed by Pratyush Singh, composed by *Code (with AI)*) **ducks under every voice**.
- Projector whirr, clapper, ticket stamp, pen scratch: all synthesised live in Web Audio.
- The character's voice is the hero; everything else gets out of its way.

---

## 6. Real engineering under the art

The art makes people stay; the engineering makes it credible to a hiring panel.
- **Kirdaar engine:** persona cards as data, three-tier memory, guards, metrics, evals, LoRA and DPO pipelines, voice chunking.
- **Live:** streaming chat with first-token telemetry, memory extraction you can see, an LLM-as-judge censor board, and a character factory that forges a new persona, poster and voice.
- **Keys never reach the browser.** Model fallback chains handle overload and quota errors gracefully.

---

## 7. The recipe for new characters (for the arena)

A new character must pass every line before it ships:

1. **Place:** a real street, town or era. Name a landmark.
2. **Wound and code:** one past event that shaped them, and one rule they never break.
3. **Ten signature words** in Roman-script Hinglish (or their regional mix), plus 3 rhythm rules.
4. **Three hooks:** open story threads that pay off over several visits.
5. **Boundaries in character:** how they *deflect* in their own voice.
6. **A voice and delivery note:** pick from the 3.1 / 2.5 prebuilt voices; write the note as "Say this … like …". Transcribe one test line to check that the note isn't read aloud.
7. **A painted world:** a poster, a scene and a seamless loop in Bombay Poster Noir, plus a depth map, a signature colour and a Hindi title.
8. **The listening test:** play the opening line to someone who speaks the language. If it sounds like an AI, it isn't done.

---

## 8. Mistakes worth remembering
- **Changing an approved voice to fix a bug in one model.** Fix the edge case (the model order) and leave the performance alone.
- **Parallax strong enough to notice.** If you can see the trick, it's too much.
- **Optimising cost over quality** (cheap TTS, open-source voices) for the most important moment, the character's first line.
