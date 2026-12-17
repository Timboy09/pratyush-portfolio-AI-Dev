# Loop upscale: sharper full-screen scenes, at no cost

The four character loops are 1280×720. In the full-screen scene player a 1920 px screen stretches them 1.5×, a Retina
laptop about 2.3× and a phone held upright about 3.5×. This adds a 2560×1440 cut, served only where it shows.

## Method (free, CPU only)
`scripts/upscale-loop.py <name>`: Real-ESRGAN `realesr-animevideov3-x2` (built for video, steady between frames) via
ncnn on the CPU, **mixed 50/50 with a Lanczos resize**. On its own the model sharpens hard but inks outlines and turns
painted skies wormy; the mix keeps the brushwork. About 4.5 s a frame on 4 CPUs, so ~15 min for one 8 s loop.

| Option weighed | Sharpness* | Cost | Verdict |
|---|---|---|---|
| Today (1280 stretched) | 421 | — | soft |
| Real-ESRGAN video x2, alone | 1402 | free | too stylised |
| **Real-ESRGAN video x2, 50/50 mix** | **723** | **free** | **chosen** |
| Real-ESRGAN x4plus | 1457 | free | 173 s a frame, ~36 h for four loops |
| Topaz Precision 1080p (Ekly) | — | 11.4 credits a loop | only 1.5×, and spends credits |
| Topaz Starlight 1080p (Ekly) | — | 58.3 credits a loop | over budget, redraws faces |

\*Variance of the Laplacian on a 2560×1440 frame (fine edge detail; higher is sharper).

## Kaala pilot: measured
| | Today | HD cut |
|---|---|---|
| Size (H.264, CRF 30) | 3.3 MB | 5.0 MB |
| Size (VP9 WebM, CRF 46) | 4.5 MB | 5.0 MB |
| Sharpness as seen on a 2560 screen | 406 | 685 (+69%) |
| Loop wrap (last → first frame step) | 16.1 | 16.4 (unchanged) |
| Pixels in still areas moving > 4 levels | — | ~1.9% (codec grain; the upscaler alone adds 0.2–0.4%) |

Every frame was checked in 16 px blocks against its source frame: the worst block is 21 levels, in line with sharpened
wave crests (a damaged block reads ~100). A temporal denoise at encode gained nothing worth its softening.

## Who gets it (`src/js/loops.js`)
Only the full-screen scene player (`data-loop-full`), and only when the 1280 cut would be stretched past 1600 device
pixels, and never on data saver or a 2G/3G link. The still under the video is the HD cut's own first frame
(`<name>-hd.webp`), so the fade into motion stays invisible. Homepage cards and the booth keep their current files.

| Screen | Gets |
|---|---|
| 1920×1080 desktop | HD |
| 1366×768 laptop | 1280 cut, as before |
| 1440×900 Retina laptop | HD |
| iPhone 13 | HD |
| data saver | still image only, as before |
| 3G | 1280 cut |

## To add the next loop
```
ESRGAN_MODELS=/path/to/models python3 scripts/upscale-loop.py bhai
```
Then add the name to `HD` in `src/js/loops.js`. Bhai, Pandit and Coach are next.
