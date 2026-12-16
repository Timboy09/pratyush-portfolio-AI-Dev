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

## Next frames worth generating
- A painted portrait for each Factory character (the `/api/poster` endpoint is ready; set `ENABLE_IMAGES=1` once your Gemini project has billing)
- A 5-second looping "rain on the billboard" video for the hero (Ekly video models), as a poster-frame-first enhancement
