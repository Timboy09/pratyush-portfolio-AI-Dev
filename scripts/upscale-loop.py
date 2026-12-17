"""Upscale a painted loop to 2560x1440 for the full-screen scene player. Free, CPU only.

  python3 scripts/upscale-loop.py kaala            # writes public/loops/kaala-hd.{mp4,webm,webp}

Needs: ffmpeg, `pip install ncnn numpy pillow`, and the Real-ESRGAN ncnn models
(models/ from realesrgan-ncnn-vulkan-20220424-ubuntu.zip, github.com/xinntao/Real-ESRGAN releases v0.2.5.0)
in $ESRGAN_MODELS. Uses realesr-animevideov3-x2 (made for video: fast, steady between frames),
mixed 50/50 with a Lanczos resize so the painted texture stays and the model's inked look does not take over.
About 4-5 s a frame on 4 CPUs: ~15 min for an 8 s loop. Every frame is treated the same way, so a loop whose
first and last frames match still wraps without a cut.
"""
import os, sys, subprocess, tempfile, numpy as np, ncnn
from contextlib import nullcontext
from PIL import Image

NAME = sys.argv[1]
MIX = float(os.environ.get('MIX', '0.5'))
ROOT = os.path.join(os.path.dirname(__file__), '..', 'public', 'loops')
MODEL = os.path.join(os.environ['ESRGAN_MODELS'], 'realesr-animevideov3-x2')
S, T, P = 2, 320, 12

net = ncnn.Net(); net.opt.use_vulkan_compute = False; net.opt.num_threads = os.cpu_count()
net.load_param(MODEL + '.param'); net.load_model(MODEL + '.bin')

def upscale(im):
  img = np.asarray(im).astype(np.float32) / 255.; H, W, _ = img.shape
  out = np.zeros((H*S, W*S, 3), np.float32)
  for y in range(0, H, T):  # tiles with a 12 px overlap, so there are no seams between tiles
    for x in range(0, W, T):
      y0, x0, y1, x1 = max(y-P, 0), max(x-P, 0), min(y+T+P, H), min(x+T+P, W)
      tile = np.ascontiguousarray(img[y0:y1, x0:x1].transpose(2, 0, 1))
      ex = net.create_extractor(); ex.input('data', ncnn.Mat(tile).clone())  # clone: ncnn.Mat only borrows numpy's buffer
      o = np.array(ex.extract('output')[1]).transpose(1, 2, 0)
      oy, ox, h, w = (y-y0)*S, (x-x0)*S, (min(y+T, H)-y)*S, (min(x+T, W)-x)*S
      out[y*S:y*S+h, x*S:x*S+w] = o[oy:oy+h, ox:ox+w]
  base = np.asarray(im.resize((W*S, H*S), Image.LANCZOS)).astype(np.float32) / 255.
  return Image.fromarray(((base*(1-MIX) + out.clip(0, 1)*MIX) * 255 + .5).clip(0, 255).astype(np.uint8))

ff = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
with (tempfile.TemporaryDirectory() if 'FRAMES' not in os.environ else nullcontext(os.environ['FRAMES'])) as tmp:  # FRAMES=dir keeps them for checks
  src, dst = os.path.join(tmp, 'src'), os.path.join(tmp, 'dst'); os.makedirs(src, exist_ok=True); os.makedirs(dst, exist_ok=True)
  ff('-i', os.path.join(ROOT, f'{NAME}.mp4'), '-vsync', '0', os.path.join(src, '%04d.png'))
  files = sorted(os.listdir(src))
  for i, f in enumerate(files):
    upscale(Image.open(os.path.join(src, f)).convert('RGB')).save(os.path.join(dst, f), compress_level=1)
    print(f'\r{NAME}: frame {i+1}/{len(files)}', end='', flush=True)
  print()
  frames = ['-framerate', '24', '-i', os.path.join(dst, '%04d.png')]
  ff(*frames, '-c:v', 'libx264', '-preset', 'slow', '-crf', os.environ.get('CRF', '30'), '-profile:v', 'high',
     '-level', '5.1', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', os.path.join(ROOT, f'{NAME}-hd.mp4'))
  ff(*frames, '-c:v', 'libvpx-vp9', '-crf', os.environ.get('VP9_CRF', '46'), '-b:v', '0', '-row-mt', '1',
     '-cpu-used', '2', '-pix_fmt', 'yuv420p', '-an', os.path.join(ROOT, f'{NAME}-hd.webm'))
  # the still under the player is the HD cut's own first frame, so the fade into motion stays invisible
  Image.open(os.path.join(dst, files[0])).save(os.path.join(ROOT, f'{NAME}-hd.webp'), quality=78, method=6)
print('wrote', *(f'{NAME}-hd.{e}' for e in ('mp4', 'webm', 'webp')))
