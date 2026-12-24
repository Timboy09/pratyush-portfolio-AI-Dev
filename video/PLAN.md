# CineMachine product films: how they are made

Two cuts, both rendered from code in this folder:

- **The film:** 1920×1080, 39.5 seconds, 948 frames.
- **The Instagram Story:** 1080×1920, 47.5 seconds, 1,140 frames. [Its own section is below](#the-instagram-story).

![Storyboard](reference/storyboard.jpg)

## The idea

> **"Bhai mera naam yaad hai?"** ("Bhai, do you remember my name?")

The film opens on that question and leaves it hanging. We meet the cast, and see a nervous young man tell Raghu Bhai his name. Then the room goes quiet, and Bhai answers. Most AI demos list features; this one makes you wait for a single line, because memory is what sets the product apart.

**The conversation is real.** The live product produced Bhai's reply, the memory notes, the certificate and the Factory poster. They are saved word for word in `fixtures/arjun.json`.

## Shots

| # | Shot | Frames | What it sells | What moves |
|---|---|---|---|---|
| 1 | Hook | 0–72 | The question | Bhai's eyes, relit by a passing bulb; the question lights his face as it types |
| 2 | Eyes | 72–143 | Painted characters, alive | A rush at the projector lens, then four pairs of eyes slam in |
| 3 | Title | 143–215 | The brand | Crane shot out of the hero painting; solid letters fly in from behind the lens |
| 4 | Hall | 215–358 | Four characters, own voices | A rainy hall of neon frames; each person steps out of their painting and speaks |
| 5 | Memory | 358–465 | Long-term memory | Phrases lift off the real chat screen, curl into notes and fly to Bhai |
| 6 | **Payoff** | 465–715 | Voice, recall, Cinema Mode | One unbroken push into his face. His eyes come up as he says the name |
| 7 | Censor Board | 715–769 | AI quality judging | The real certificate falls out of the dark; the stamp lands |
| 8 | Factory | 769–841 | Create your own | One typed line becomes a painted poster, then six New Faces fan out |
| 9 | End | 841–948 | Call to action | The four outside the theatre, in the rain. The address is up for three seconds |

`cues.json` lists every cut, hit and voice cue for reference. The working values are in `src/shots.js` and `mix.py`. Reading order for the code: `engine.js` (camera and look), `kit.js` (paintings, letters, weather), `shots.js` (the film), `story.js` (the Story).

## How it gets its depth

| What you see | How |
|---|---|
| People standing in front of their paintings | Each portrait is split into a cut-out and a repainted background, set apart in 3D |
| Light moving across painted skin | A depth map and a surface map per painting, lit by up to four moving lamps |
| Focus blur, motion blur and smooth edges | Every frame averages 8 to 24 sub-frames, each from a slightly different moment and point on the lens (`src/engine.js`) |
| Solid lettering | Anton's outlines extruded into 3D geometry |
| Rain, dust, sparks, smoke, projector beam, wet floor | Shaders in `src/kit.js`, all lit by the same lamps |
| Film look | Bloom, light streaks, soft highlight roll-off, lens fringing and grain |

Every frame depends only on its number, so any part can be rendered alone or again.

## Sound

`mix.py` lays the score as one continuous take, the characters' own voices, and effects made from noise and sine waves (nothing to license). Music sinks and almost disappears while Bhai speaks. `master.sh` applies one fixed gain and a limiter, so the loud parts stay loud next to the quiet ones.

Bhai's line uses his locked voice and model. Never re-record it with a different one.

## The Instagram Story

![Story frames](reference/story.jpg)

A separate film, not a crop: faster, cut to a beat, and mostly the app itself, running on a solid 3D phone.

| Frames | Scene | What it shows |
|---|---|---|
| 0–60 | Hook | Four pairs of eyes. "POV: the painting texts back." |
| 60–180 | The drop | The phone lands on the first bass hit, the home page scrolls, the cast climbs out of the screen |
| 180–300 | Hall | Pandit Ji and Captain Kaala speak in their own voices |
| 300–420 | Chat | The real first message and Bhai's reply, close enough to read |
| 420–480 | Memory | The app's own notes fly out: "He writes it down." |
| 480–570 | The question | "Now ask him." The beat drops out and the camera falls into Cinema Mode |
| 570–780 | **Payoff** | Bhai answers with the name and the interview |
| 780–870 | Censor Board | A tap, and the certificate bursts out of the glass |
| 870–960 | Factory | One typed line, one finished poster |
| 960–1020 | New Faces | Six characters, one on every half beat |
| 1020–1140 | End | "Tell Bhai your name." and the address |

- **Music** (`beat.py`): an original track with tumbi riff, dhol, 808 bass, claps and brass. At 96 BPM a beat is exactly 15 frames, so every cut lands on the grid. It stops dead for Bhai's answer.
- **App footage** (`capture/phone.cjs`): the real site at phone size, photographed frame by frame with replayed replies. The three suggestion chips, the speed badge and pop-up toasts are hidden, as are the empty Factory fields that the saved recording has no text for.
- **Safe area:** headlines stay between about 180 and 1,750 pixels from the top. Put Instagram's link sticker over the red address pill.

## Render it

Needs Node 20+, FFmpeg, Playwright with Chromium, and Python 3 with `numpy` and `scipy`.

```bash
npm install
```
```bash
node render.mjs still 45 180 300 --h 540 --samples 6
```
```bash
node render.mjs film --samples 8 --out picture.mp4
```
```bash
python mix.py assets raw.wav && sh master.sh raw.wav sound.wav
```
```bash
ffmpeg -i picture.mp4 -i sound.wav -c:v copy -c:a aac -b:a 320k -movflags +faststart cinemachine-film.mp4
```

For the Story, record the app first (the site must be running on port 4173; see the top of the script), then add `--film story`:

```bash
node capture/phone.cjs assets/app
```
```bash
node render.mjs film --film story --samples 6 --out story.mp4
```
```bash
python beat.py assets raw.wav && sh master.sh raw.wav story.wav
```

Without a graphics card, on 4 CPU cores, the whole film takes about 40 minutes when split into three parallel parts with `--from` and `--to`.

`capture/capture.cjs` photographs the real app at 3× with every API call replayed from the fixture.

## Rules

- **Say only what is true.** Quotes come verbatim from the fixtures. No user counts, speed claims or "remembers forever": memory is kept on the visitor's device.
- **Never show the "first token" badge from a replay.** A replay has no real delay.
- **Do not change** any character's face, voice or wording.
- No API keys in code, logs or commits.
- Do not add either film to the website or post it anywhere until Pratyush has approved the final cut.

