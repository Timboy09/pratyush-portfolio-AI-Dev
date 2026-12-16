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

## Next frames worth generating
- A painted portrait for each Factory character (the `/api/poster` endpoint is ready; set `ENABLE_IMAGES=1` once your Gemini project has billing)
- A 5-second looping "rain on the billboard" video for the hero (Ekly video models), as a poster-frame-first enhancement
