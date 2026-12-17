# Voice casting: New Faces + Pandit

What this is: how the six New Faces and Pandit Shastri were re-voiced in December 2026, why each voice was chosen, and what the tests showed. Bhai, Kaala and Coach were not touched.

## 1. What the reference taught us

From a frame-by-frame listen to the Netflix India "Most Iconic Scenes" reel (notes in [STUDY-ICONIC-SCENES.md](STUDY-ICONIC-SCENES.md)):

1. **Hindi carries the feeling, English carries the nouns.** English words land crisp and Indian; the emotion sits in the Hindi or regional words.
2. **One physical signature per voice.** A breath before a name, a catch in the throat, a stretched vowel, a chuckle. Audiences remember the signature, not the sentence.
3. **Quiet is the power move.** The key line drops in volume after a pause.
4. **Texture follows age and body.** Elders sound dry or gravelly, young women bright, heroes husky. A voice that is the wrong age breaks belief faster than a wrong accent.
5. **Pace changes inside a scene.** Brisk setup, slow turn, punch.
6. **Region lives in the vowels**, not in caricature.
7. **Short lines.** Setup, pause, punch.

So every delivery note now names five things: **age and body, texture, accent, dynamics, and one signature move.**

## 2. Method

- **One line per character**, taken from their scene, spoken by four candidate voices plus the old voice and old note (the baseline).
- **Same engine for every take:** Gemini 3.8 Flash TTS with a separate `delivery` field, run through Ekly. 35 takes cost about 4 credits in total.
- **Blind ranking:** all takes for a character are shuffled and sent together to a Gemini audio model. It is asked what gender, age and accent it hears, writes down the exact words spoken, scores fit and memorability, and ranks the takes. Pitch (median F0 and range) was measured locally for each take.
- **Kept apart from the locked voices:** no new face uses Algenib, Fenrir or Laomedeia.

## 3. Results

| Character | Before | Heard as (before) | After | Heard as (after) | Fit before → after |
|---|---|---|---|---|---|
| **Pandit** | Gacrux | (Gacrux is listed as a *female* voice; it only passes as an old man when pushed) | **Charon** | male, 65, Banarasi Hindi | 8 → **9** |
| **Moni-di** | Achernar, "low, hushed, spooky" | 40s, "too theatrical and spooky"; earlier read as *whispering, American accent* | **Pulcherrima**, brisk conductor | female, 30s, **strong Bengali** | 5 → **9** |
| **Paati** | Sulafat, "seventy-year-old… husky" | "middle-aged, generic Indian"; earlier read as *a child* | Sulafat, **aged, trembling, rounded Tamil vowels** | elderly, authentic Tamil | 3 → **9** |
| **Bhairon** | Alnilam, "deep, proud, commanding" | middle-aged, "forced Rajasthani" | Alnilam, **dry, gravelly, long pauses** | elderly, authentic Rajasthani | 5 → **9** |
| **Asan** | Iapetus | 40s, neutral Indian, no Malayali | **Enceladus**, resonant + breathy | 60s, Malayali | 4 → **9** |
| **Noor** | Despina | 20s, soft Hindi | **Callirrhoe**, teasing, soft laugh | 20s, **Lucknowi Urdu-Hindi** | 8 → **9** |
| **D'Souza** | Puck, jolly Goan uncle | 60s, Goan | **unchanged**: the original note won its own audition | | 9 |

Pitch tells the same story. With the new notes, Bhairon dropped from 127 Hz to 103 Hz, the weight of an old man. Moni moved from a breathy whisper to a firm 166 Hz with Bengali vowels. Pandit sits at 107 Hz with a 23-semitone range; that range is the chuckle.

## 4. Personality and Hinglish

The cards ([`api/_lib/newfaces.js`](../api/_lib/newfaces.js)) now carry three optional fields, which the shared prompt renderer shows only for cards that have them:

- **`personality`**: who they are when nobody is watching. Moni, for example, is bossy on duty and quietly a poet about the night city.
- **`hinglish`**: their own mix. Noor uses Lucknowi Urdu and always says "aap". D'Souza speaks Goan English with Konkani and Portuguese words. Paati uses Tamil-English "-aa?" tags. Moni speaks Bengali-shaped Hindi. Bhairon speaks village Rajasthani. Asan uses Malayali English.
  - Each mix comes with a list of **banned textbook words**. For Bhairon: pyaas, never *mrigtrishna*; himmat, never *saahas*.
  - Each card also allows only one or two signature words per reply.
- **`samples`**: lines in their voice, for tone only.

A blind A/B test of old cards against new cards, two prompts per character, was judged by `gemini-3-flash-preview`. **The new cards won 18 of 18 comparisons**, on naturalness, personality and Hinglish. Moni lost on the first try, because her lines used Mumbai slang and ghost clichés. After the fix she won all three.

The locked four's prompts are byte-for-byte the same as before.

## 5. Findings to act on

1. **The live voice model allows 10 lines a day on the free tier.** `gemini-3.1-flash-tts-preview`, the first model in production's voice chain, has a limit of 10 requests per day per project. After that, lines fall back to 2.5 Flash TTS and then 3.8 Lite. Those models render the *same* voice name differently, which is part of why voices can seem to change character over a day. **Fixed for free (Dec 2026):** studio takes for fixed lines, and the Live API engine for the New Faces and Pandit. See [VOICE-FREE.md](VOICE-FREE.md).
2. **Some TTS models read a long "Say this as…" prefix aloud.** On 3.8 Flash TTS, a long note in the `style: line` shape was *spoken*, which made a 9-second line run 23 seconds. Production is safe from this in two ways:
   - The 3.8 models get the note in labelled "DIRECTOR'S NOTES" form (`api/_lib/gemini.js`).
   - Every new note keeps the proven shape: it starts with "Say this", has no character name, and is 150–170 characters long.
3. **Judge models have small free quotas too.** 3 Flash and 3.5 Flash allow 20 calls a day each. Final rankings used 3.1 Flash Lite as the judge; it is less sharp, but its picks match the pitch evidence.

## 6. Next

- **Re-listen once 3.1 TTS quota resets:** the audition engine (3.8 Flash) is not the live primary (3.1). The casting is about timbre, age and accent, which carry over, but the first live lines should be checked by ear.
- **Optional:** per-character native-script words for TTS, such as Bengali "উঠে পড়ুন". In one test they were pronounced better than the Latin spelling.
