# Loop upscale: sharper full-screen scenes, at no cost

The four character loops are 1280×720. In the full-screen scene player a 1920 px screen stretches them 1.5×, a Retina
laptop about 2.3× and a phone held upright about 3.5×. All four now have a 2560×1440 cut, served only where it shows.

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

## Measured (all four locked characters)
Sharpness is as seen on a 2560 screen. "Wrap" is the step from the last frame back to the first; it is the source's own
and the upscale leaves it unchanged.

| Loop | Today (H.264) | HD H.264 | HD WebM | Sharpness today → HD | Wrap today → HD | Worst 16 px block (median) |
|---|---|---|---|---|---|---|
| Bhai | 1.9 MB | 3.1 MB | 2.8 MB | 566 → 1054 (+86%) | 9.8 → 10.0 | 27 (23) |
| Pandit | 1.3 MB | 2.1 MB | 1.9 MB | 533 → 969 (+82%) | 7.3 → 7.2 | 22 (17) |
| Kaala | 3.3 MB | 5.0 MB | 5.0 MB | 406 → 685 (+69%) | 16.1 → 16.4 | 21 (16) |
| Coach | 1.2 MB | 2.0 MB | 1.5 MB | 455 → 835 (+84%) | 7.3 → 7.3 | 23 (21) |

Every frame was checked in 16 px blocks against its source frame; a damaged block reads ~100. The worst ones are
sharpened detail (wave crests, a chai glass), and the frame edges differ no more than the middle. In still areas about
2% of pixels move more than 4 levels in the streamed file: codec grain (the upscaler alone adds 0.2–0.4%). A temporal
denoise at encode gained nothing worth its softening.

An early run had a bug: `ncnn.Mat` borrows the numpy buffer, which could be freed before the model read it, leaving
garbage tiles in some frames. The script now clones the tile (`ncnn.Mat(tile).clone()`), and every shipped frame was
rendered after the fix.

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

## To add another loop
```
ESRGAN_MODELS=/path/to/models python3 scripts/upscale-loop.py <name>
```
Set `FRAMES=/some/dir` to keep the frames for checking. Then add the name to `HD` in `src/js/loops.js`.
