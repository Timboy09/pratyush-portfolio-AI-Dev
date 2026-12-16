# Video analysis → how this site applies it

**Source:** "I Let Antigravity Build My Website… Holy Sh*t" by Jack Roberts (20:38).
**Method:** frames sampled every 15 s and reviewed by eye, plus a full audio+video pass by Gemini 3.5 Flash. The Gemini breakdown is reproduced below, unedited.
**Caveat:** model-written summaries can misname tools (for example, "HappyWan" is Gemini's transcription and is unverified).

## How we applied the 5 levels to this portfolio

| Level in the video | What it means | What we did here |
|---|---|---|
| 1. Purpose + references | Decide the conversion goal before any code; collect award-level references | Goal: get Pratyush hired as a founding Applied AI Engineer and make visitors *talk to* Kirdaar. References: 1970s hand-painted Bollywood billboards and Saul Bass posters → art direction **Bombay Poster Noir** |
| 2. Design Loop + storyboard | 1 builder + 3 critics; generate a consistent frame/character sheet before building | 4 character portraits from one shared style prompt (Nano Banana 3 via Ekly), then an ensemble billboard using those 4 as **reference images** for face consistency. See `STORYBOARD.md` |
| 3. Hero first | Build and lock only the hero; review it live | Hero built alone, screenshotted, critiqued (lettering layer bug, scroll-cue overlap, mobile legibility), fixed, then frozen |
| 4. One prompt per section | Section-by-section build joined by scroll transitions | One module per section (`showing.js`, `booth.js`, `machine.js`, `factory.js`) with native CSS scroll-driven animations |
| 5. The film | AI video from character sheets | Replaced with something stronger for an AI-engineer portfolio: **live** chat, memory, voice and an AI judge running on real models |

Where we went further than the video: real backend functionality (streaming LLM, tier-3 memory, TTS, LLM-as-judge, a character generator), a server-side key, rate limiting, accessibility (pause control, reduced motion, keyboard and screen-reader support) and progressive enhancement.

---

## Gemini's breakdown of the video

Here is a technical breakdown of Jack Roberts' video on building web experiences using **Google Antigravity**, **Gemini 4 Neon**, **Claude**, and **Higgsfield**.

---

### 1. Overview Summary
Jack Roberts presents a 5-level framework to move beyond generic, "AI-cloned" landing pages by pairing Google's **Antigravity** development environment (using **Gemini 4 Neon** and **Claude Opus/Sonnet**) with visual/video generation tools (**Higgsfield** and **HappyWan**). By using a multi-agent critique process ("Design Loop"), dictating prompts via **Glaido**, installing CLI integrations directly into the developer environment, and locking in the hero section before building subsequent sections, he demonstrates how to construct hyper-custom, scroll-driven web experiences featuring animated narrative sequences, interactive product configurators, and embedded AI-generated video films.

---

### 2. Timestamped Chapter List

| Timestamp | Section / Topic |
| :--- | :--- |
| **00:00** | Introduction: The problem with AI web design & the Gemini/Claude hybrid solution |
| **01:24** | **Level 1: References & Purpose** (Defining site goals, gathering inspiration) |
| **03:12** | **The Design Loop Skill & Dictation** (Using Glaido and Multi-Agent Critics) |
| **05:07** | **Level 2: Storyboarding & Higgsfield CLI** (Generating consistent asset sheets) |
| **07:12** | **Level 3: The Hero Section First** (Locking down the first 60 seconds) |
| **09:35** | **The Motion Engine: HappyWan Model** (Scroll-stopping video generation) |
| **10:26** | **Level 4: The Rest** (Building section-by-section with 1 prompt per section) |
| **11:35** | **Model Orchestration & Claude CLI Integration** (Bypassing rate limits) |
| **12:45** | **Full Showcase**: *CENIZA* (Mezcal) & *The Resonance Edition* (Headphones) |
| **15:32** | **Level 5: The Film** (Generating video commercials from character sheets) |
| **16:28** | Conclusion & AI Community Course Overview |

---

### 3. Step-by-Step Technical Workflow

#### Level 1: Intent & References
1. **Define Purpose First**: Decide exact conversion goals (e.g., e-commerce pre-order vs. brand narrative) before writing code.
2. **Reference Harvesting**: Take screenshots/recordings of award-winning websites from sources like **Mobbin**, **Refero.design**, and **X (Twitter)**.
3. **Drop Inspiration into Antigravity**: Feed reference screenshots directly into Antigravity's vision model.

#### Level 2: Design Loop & Storyboarding
1. **Design Loop Skill**: A custom meta-prompt/skill where Antigravity acts as **1 Builder and 3 Critics**. The agents debate, score visual traits (grid alignment, typography, ambient lighting, motion physics), and iterate until all 3 critics agree on quality criteria.
2. **Hands-Free Dictation**: Use **Glaido** (150 WPM speech-to-text) to dictate rich design instructions directly into the Antigravity prompt bar.
   * *Spoken Prompt Example:* 
     > *"Hey there, I would like you to use the Design Loop skill attached to basically make a version of this website that looks different using Glaido, the speech-to-text service that I'm using right now to dictate this message. Do it in our own brand style, our own brand colours and use the skill."*
3. **Install Video/Image CLI inside Antigravity**:
   * Command run: `npm i -g @higgsfield/cli`
   * Authentication: `higgsfield auth login`
   * Skills installation: `npx skills add higgsfield-ai-skills`
4. **Generate Frame Sheets / Character Sheets**: Programmatically command Higgsfield through Antigravity to build consistent multi-angle product shots and character grids.
5. **Frame Selection**: Select specific generated frames ("Keep" or "Skip") to lock in the aesthetic board.

#### Level 3: Hero Section Only (The 60-Second Rule)
1. **Scope Restriction**: Instruct Antigravity to write code *only* for the Hero section first.
   * *Spoken Prompt Example:*
     > *"Hey there, based on the storyboard and based on the entire brief that I've given you, I would like you to go ahead now and build me the hero section only for these two websites..."*
2. **Local Preview & Review**: Inspect the hero section live at `127.0.0.1:5173`. Check lighting effects, parallax tilt, mouse-tracking hover depth, and canvas boundaries.
3. **Refine Hero Before Moving On**: Apply tweaks (e.g., *"Title smaller; More sky; Slow down fall"*).

#### Level 4: Section-by-Section Build
1. **Map Story Beats**: Break the page into discrete sections (e.g., *Hook $\rightarrow$ Story $\rightarrow$ Product $\rightarrow$ Configurator*).
2. **Single-Prompt Construction**: Write one focused prompt per section.
3. **Unified Scroll Transitions**: Connect independent sections using scroll-driven animations (e.g., seamless object fall-through transitions from frame to frame).

#### Level 5: Video Film Generation & Deployment
1. **Video Prompting**: Use character sheets to build 20–30 second promotional films via Higgsfield's **HappyWan** model.
   * *Spoken Prompt Example:*
     > *"Hey there, I want you to use the existing character sheets. And then I want you to use the HappyWan model to basically build out a storyboard for a 20 to 30 second video. And I want you to create like a snapshot image for each of the five seconds..."*
2. **Embed & Deploy**: Insert video loops and canvas components directly into the HTML/React structure.

---

### 4. Tools, Models, and Services Matrix

| Tool / Model | Type / Integration | Technical Purpose in Video |
| :--- | :--- | :--- |
| **Antigravity** | Agentic IDE / AI Workspace | Primary orchestrator for coding, managing files, executing terminal commands, and rendering web previews. |
| **Gemini 4 Neon (High)** | LLM / Multi-modal AI | Primary orchestrator and reasoning engine inside Antigravity for rapid design iteration and layout synthesis. |
| **Claude Opus 5.5 / Sonnet 5.5** | LLM | High-reasoning code logic generation and UI component structuring inside Antigravity. |
| **Claude CLI** | Terminal Tool | Bypasses standard in-app rate limits by linking Antigravity directly to local Claude CLI credentials. |
| **Higgsfield** | Image & Video API / CLI | Programmatically generates consistent concept art, character sheets, and video assets via CLI integration. |
| **HappyWan** | Video Generation Model | Generates high-fidelity, cinematic video motion assets at lower token/credit costs. |
| **Glaido** | Desktop App | High-speed (150 WPM) voice dictation tool used to stream detailed prompt strings into AI input fields. |
| **Refero.design & Mobbin** | Web Design Databases | Sources of award-winning UI/UX layouts, motion references, and design system inspiration. |

---

### 5. Advanced Design & Technical Web Techniques

#### *The Resonance Edition* (Cantor One Headphones Site)
* **Classical-Modern Fusion**: Merges classical Renaissance oil paintings with floating, high-tech consumer electronics.
* **Scroll-Scrubbed Particle & Object Falling**: As the user scrolls, the headphones fall through atmospheric layers from classical sky to an astronomer's desk, down into a tavern, and onto a still-life table.
* **Dynamic Material & Lighting Configurator**: Selecting variant swatches (*Ink, Bone, Oxblood, Verdigris*) changes:
  1. The headphone colorway.
  2. The background ambient lighting glow.
  3. The floating botanical elements (*Lemons $\rightarrow$ Pears $\rightarrow$ Pomegranates $\rightarrow$ Figs*).
* **Parallax Mouse Tracking**: Foreground drapery and floating paper sheets tilt dynamically in response to mouse movement.

#### *CENIZA* (Mezcal Site)
* **Interactive Age Gate**: Stylized modal ("Tizón guards the fire. Are you old enough to drink?") with comic-book hover state responses.
* **Interactive Fluid Canvas**: Custom liquid pouring interaction ("Hold to pour") filling a traditional drinking vessel with purple-tinged spirit.
* **Interactive Aging Timeline Slider**: Dragging an age slider (0 to 14 months) smoothly morphs the bottle label, liquid hue (*Joven $\rightarrow$ Reposado $\rightarrow$ Añejo*), and background line-art textures.
* **Comic Panel Micro-Animations**: Sequential comic frames reveal narrative text in speech bubble/caption overlays upon reaching specific scroll thresholds.

---

### 6. Referenced Websites and Awards

1. **The Noctturno Experience (Santoni Spirits)**
   * *Awards*: Awwwards Site of the Day
   * *Style*: High-contrast comic-book illustration style, interactive product selection, dark fantasy aesthetic.
2. **Shopify: The Renaissance Edition (Winter '26)**
   * *Awards*: Webby Award Winner – Best Home Page
   * *Style*: Classical Renaissance artwork overlaid with modern typography, neon accents, and interactive card UI elements.
3. **Exoplan AI Energy Planner**
   * Dark-mode productivity landing page used as the base reference site during the Glaido redesign test.

---

### 7. Key Principles, Tips, and Warnings

* **The "NPC Prompting" Warning**: Prompting generic requests like *"Give me a good website"* leads to generic "SaaS Purple" templates. Use specific reference images and structural briefs.
* **The Hero-First Rule**: Never attempt to generate an entire multi-section website in one go. Lock down the hero section visual identity first to prevent burning tokens on unwanted design directions.
* **One Prompt Per Section**: When extending the site, scope work strictly to single section prompts to maintain control over layout hierarchy.
* **Dictation Efficiency**: Using voice dictation allows for richer descriptions, finer nuance, and longer prompts without typing fatigue.
* **Local CLI Fallback Trick**: If built-in AI credits run low within Antigravity, pass terminal execution instructions to run models via local CLI tools directly on your computer.

---

### 8. Observed Limitations & Workarounds

* **AI Code Standardisation**: Out-of-the-box LLMs tend to generate identical generic layouts (white backgrounds, purple buttons, standard grid cards).
  * *Workaround*: Implemented the "Design Loop" multi-critic skill and forced strict image reference style matching.
* **Token & Credit Rate Limits**: Extensive code generation across multiple models quickly exhausts workspace credit quotas.
  * *Workaround*: Integrated Claude CLI directly into the local terminal inside Antigravity to utilize personal local API keys.
* **Asset Inconsistency**: Standard image prompts create disconnected, mismatched visual elements.
  * *Workaround*: Generated multi-character grids and product character sheets using Higgsfield to anchor visual features before generating individual section assets.