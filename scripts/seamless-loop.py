"""Make a painted loop restart without a jump. Free, CPU only, a minute or two per loop.

  python3 scripts/seamless-loop.py bhai                       # 1280 cut, -sm cut, WebM twins and the still
  HD_FRAMES=/dir/with/0001.png... python3 scripts/seamless-loop.py bhai   # also the 2560 -hd cut, from its lossless frames

The Veo loops do not end where they start: the step from the last frame back to the first is 3-11x an ordinary
frame step, so every ~8 s the painting snaps (Pandit's slow drift most of all). This is a moving crossfade over
N frames (default 24 = 1 s): the clip now starts at frame N, and its last N frames dissolve into frames 0..N-1,
which flow on into frame N, so motion never stops and the wrap is an ordinary step. The clip is N frames shorter,
and the still under the video is regenerated, since the first frame is now frame N.

It rewrites the loop's files in place. Point SRC at a copy of the untouched originals, so a second run never crossfades twice.
"""
import os, sys, subprocess, tempfile, numpy as np
from PIL import Image

NAME = sys.argv[1]
N = int(os.environ.get('XFADE', '24'))
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'loops')
P = lambda f: os.path.join(ROOT, f)


def decode(path):
  info = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                         '-of', 'csv=p=0', path], capture_output=True, text=True, check=True).stdout.split(',')
  w, h = int(info[0]), int(info[1])
  raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                       capture_output=True, check=True).stdout
  return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


def seamless(F):
  T = len(F)
  if T < 3 * N: sys.exit(f'{NAME}: {T} frames is too short for a {N}-frame crossfade')
  out = list(F[N:T - N])
  for m in range(N):
    a = (m + 1) / (N + 1)
    out.append(((1 - a) * F[T - N + m].astype(np.float32) + a * F[m].astype(np.float32) + .5).clip(0, 255).astype(np.uint8))
  return np.stack(out)


def encode(G, jobs, still=None, still_q=82):
  h, w = G.shape[1:3]
  with tempfile.NamedTemporaryFile(suffix='.rgb') as raw:
    raw.write(G.tobytes()); raw.flush()
    src = ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-framerate', '24', '-i', raw.name]
    for out, args in jobs:
      subprocess.run(['ffmpeg', '-v', 'error', '-y', *src, *args, '-pix_fmt', 'yuv420p', '-an', P(out)], check=True)
      print(f'  {out:18} {os.path.getsize(P(out)) / 1e6:5.2f} MB')
  if still:
    Image.fromarray(G[0]).save(P(still), quality=still_q, method=6)
    print(f'  {still:18} {os.path.getsize(P(still)) / 1e6:5.2f} MB')


# mbtree=0 + no-fast-pskip=1: by default x264 starves the final frames (nothing later references them) and skips the tiny
# per-frame changes of a slow dissolve, so the decoded tail lags its target and the jump comes back at the restart.
# On Pandit this halves the restart step that survives encoding (0.71 vs 1.57 at 1/8 scale; the ordinary step is ~0.15).
x264 = lambda crf, level: ['-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-x264-params', 'mbtree=0:no-fast-pskip=1',
                           '-profile:v', 'high', '-level', level, '-movflags', '+faststart']
vp9 = lambda crf: ['-c:v', 'libvpx-vp9', '-crf', str(crf), '-b:v', '0', '-row-mt', '1', '-cpu-used', '2']
sm = ['-vf', 'scale=720:406:flags=lanczos']

print(f'{NAME}: crossfading {N} frames')
G = seamless(decode(os.path.join(os.environ.get('SRC', ROOT), f'{NAME}.mp4')))  # SRC=dir of untouched originals
# the originals were CRF 27 / 28; a notch better here so the second encode keeps the detail (sharpness within ~5%)
# busy loops (Kaala's sea) need more bits to keep their detail: CRF=23 CRF_SM=24
encode(G, [(f'{NAME}.mp4', x264(int(os.environ.get('CRF', 26)), '4.0')), (f'{NAME}.webm', vp9(34)),
           (f'{NAME}-sm.mp4', sm + x264(int(os.environ.get('CRF_SM', 27)), '3.1')), (f'{NAME}-sm.webm', sm + vp9(36))], still=f'{NAME}.webp', still_q=78)

if os.environ.get('HD_FRAMES'):
  d = os.environ['HD_FRAMES']
  files = sorted(f for f in os.listdir(d) if f.endswith('.png'))
  H = np.stack([np.asarray(Image.open(os.path.join(d, f)).convert('RGB')) for f in files])
  encode(seamless(H), [(f'{NAME}-hd.mp4', x264(30, '5.1')), (f'{NAME}-hd.webm', vp9(46))], still=f'{NAME}-hd.webp', still_q=78)
