"""The Story's soundtrack: an original desi beat at 96 BPM (15 film frames a beat), every sound synthesised here,
plus the characters' own voices.   python beat.py ASSETS OUT.wav"""
import sys, subprocess, re, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
src = open(__file__.rsplit('/', 1)[0] + '/mix.py').read(); LEN = 47.5            # borrow the effects kit from the film's mix
kit = src[:src.index('# 1 the look')].replace('SR * 39.5', f'SR * {LEN}'); exec(compile(kit, 'mix.py', 'exec'), globals())
A, OUT = sys.argv[1:3]; mu, low = np.zeros((N, 2)), np.zeros((N, 2)); S16 = 3.75       # a sixteenth, in frames
midi = lambda n: 440 * 2 ** ((n - 69) / 12)
def pluck(f, d=.5, bright=.5, buzz=0.):                                          # Karplus-Strong string: tumbi and tanpura
    n = int(SR / f); b = rng.uniform(-1, 1, n); b = np.convolve(b, np.ones(3) / 3, 'same') * (1 - bright) + b * bright; L = int(d * SR); x = np.zeros(L); x[:n] = b
    a = np.zeros(n + 2); a[0] = 1; g = .996 if d < 1 else .9985; a[n] = -g * .5; a[n + 1] = -g * .5; y = lfilter([1], a, x)
    if buzz: y = np.tanh(y * (1 + buzz * 6)) * .8
    y *= np.minimum(1, (L - np.arange(L)) / (.03 * SR)); return y / (abs(y).max() + 1e-9)
def tumbi(n, d=.3): y = pluck(midi(n), d, .9) + .4 * pluck(midi(n) * 1.004, d, .9); y = bp(np.tanh(y * 2.2), 380, 7500); return y / abs(y).max()
def kick(): t = T(.42); return np.tanh((np.sin(2 * np.pi * (46 * t + 120 * (1 - np.exp(-t * 34)) / 34)) * np.exp(-t * 8) + np.exp(-t * 400) * .5) * 2.2)
def bass(n, d, to=None): t = T(d); f = midi(n) * np.ones_like(t) if to is None else midi(n) * 2 ** ((to - n) / 12 * np.clip((t - d * .45) / .12, 0, 1)); y = np.sin(2 * np.pi * np.cumsum(f) / SR); y = np.tanh(y * 2.6) * .8 + .15 * np.tanh(6 * y); return y * np.minimum(1, t * 200) * np.clip((d - t) * 24, 0, 1) * np.exp(-t * .9)
def clap(): t = T(.32); e = sum(np.exp(-np.maximum(t - k, 0) * 150) * (t >= k) for k in (0, .011, .021)) * .6 + np.exp(-t * 16); return bp(noise(.32), 750, 6500) * e[:, None]
def hat(o=0): d = .3 if o else .06; t = T(d); return bp(noise(d), 7500) * np.exp(-t * (13 if o else 75))[:, None]
def dha(): t = T(.5); return np.tanh((np.sin(2 * np.pi * (78 * t + 60 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * 9) + np.sin(2 * np.pi * 340 * t) * np.exp(-t * 60) * .5) * 1.8) + (bp(noise(.5), 300, 2500)[:, 0] * np.exp(-t * 70) * .8)
def tak(v=1.): t = T(.16); return (np.sin(2 * np.pi * 465 * t) + .6 * np.sin(2 * np.pi * 742 * t)) * np.exp(-t * 48) * .7 + bp(noise(.16), 1800, 9000)[:, 0] * np.exp(-t * 85) * 1.3 * v
def brass(ns, d=.42): t = T(d); y = sum(((midi(n) * (1 + .004 * j) * t) % 1) * 2 - 1 for n in ns for j in (-1, 0, 1)); y = bp(np.column_stack([y, np.roll(y, 90)]), 130, 3400) * (np.minimum(1, t * 70) * np.exp(-t * 4.5) * np.clip((d - t) * 30, 0, 1))[:, None]; return verb(np.tanh(y * .28), .25)
K, C, H, HO, DH = kick(), clap(), hat(), hat(1), dha(); st = lambda bar, s: bar * 60 + s * S16
D = 74                                                                           # D, with the flat second and raised third that make it desi
RIFF = [(0, 0), (2, 0), (3, 4), (4, 0), (6, 1), (7, 0), (8, 5), (10, 4), (11, 1), (12, 0), (14, -2), (15, 0)]
RIFF2 = [(0, 0), (2, 0), (3, 4), (4, 0), (6, 1), (7, 0), (8, 7), (9, 5), (10, 4), (12, 5), (13, 4), (14, 1), (15, 0)]
TB = {n: tumbi(D + n) for n in (-2, 0, 1, 4, 5, 7)}
def riff(b, g=.5, lp=None, r=None):
    for s, n in (r or (RIFF2 if b % 2 else RIFF)): x = TB[n]; put(bp(x, None, lp) if lp else x, st(b, s), g * (1 if s % 4 == 0 else .75), .12, mu)
def drums(b, full=1., fill=False):
    for s in (0, 6, 10): put(K, st(b, s), .95 * full, 0, low)
    for s in (4, 12): put(C, st(b, s), .8 * full, 0, mu)
    for s in range(16):
        put(H, st(b, s), (.34 if s % 2 == 0 else .2) * full, .25 if s % 4 else -.2, mu)
        if s in (14,): [put(H, st(b, s + k / 3), .25 * full, .3, mu) for k in (1, 2, 4, 5)]
    put(HO, st(b, 7), .2 * full, .3, mu)
def dhol(b, g=.8, fill=False):
    for s in ((0, 3, 6, 10, 12) if not fill else (0, 3, 6, 8, 9, 10, 12, 13, 14, 15)): put(DH, st(b, s), g * .8, -.15, mu)
    for s in ((2, 4, 5, 8, 11, 14, 15) if not fill else (2, 4, 5, 7, 11, 13, 14, 15, 15.5)): put(tak(), st(b, s), g * .55 * (1 if s % 4 == 0 else .7), .2, mu)
def sub(b, pat=((0, 26, .55, None), (6, 26, .3, None), (10, 27, .5, 26))):
    for s, n, d, to in pat: put(bass(n + 12, d, to), st(b, s), .62, 0, low)
def stab(b, ss=(0,), ns=(50, 57, 62, 66)):
    for s in ss: put(brass(ns), st(b, s), .75, 0, mu)
def tanpura(f, bars, g=.3):
    for k in range(int(bars * 4)):
        n = (57, 62, 62, 50)[k % 4]; x = bp(pluck(midi(n), 2.4, .5, .5), 110, 4200); put(verb(x, .35), f + k * 15, g * (.8 if k % 4 else 1), (-.3, .1, .3, 0)[k % 4], mu)

# bar 0: the tease. Riff heard through a wall, then Coach calls it
riff(0, .5, 1500); put(boom(1.4, 90, 32, .6), 0, .8)
for f in (15, 30): put(bp(boom(.5, 64, 44, 0), None, 150), f, .7)
put(riser(1.2), 28, .75); [put(tak(), 45 + k * 1.875, .25 + .05 * k, 0, mu) for k in range(6)]
# bars 1-4: the drop
for b in (1, 2, 3, 4): drums(b); sub(b); riff(b, .55 if b < 3 else .38); dhol(b, .85 if b < 3 else .55, b == 2); stab(b, (0, 10) if b % 2 else (0,))
put(boom(2.6, 110, 28, 1.1), 60, 1.2); put(boom(1.4, 100, 34, .6), 120, .7); put(thunder(3), 225, .8)
for f in (120, 135, 150, 165): put(whoosh(.3, 500, 7000, .8), f - 5, .55, (-.6, .6)[f // 15 % 2])
# bars 5-7: the chat rides a lighter groove
for b in (5, 6): drums(b, .8); sub(b); riff(b, .24, 4200); dhol(b, .32)
drums(7, .8); sub(7); riff(7, .42); dhol(7, .6, True)
# bar 8: ask him. Everything thins out and the tape stops
riff(8, .3, 2200, RIFF[:8]); [put(H, st(8, s), .22, 0, mu) for s in range(0, 11)]; put(K, 480, .8, 0, low); put(K, 495, .7, 0, low); put(riser(1.5), 494, .7)
# bars 9-12: the room goes quiet
tanpura(540, 3.6, .2); t = T(9.6); pad = sum(np.sin(2 * np.pi * midi(n) * t + i) for i, n in enumerate((38, 45, 50))); put(np.column_stack([pad, pad]) * (np.clip(t, 0, 1) * np.clip((9.6 - t) * 2, 0, 1))[:, None], 546, .035, 0, mu)
[put(bp(boom(.5, 60, 42, 0), None, 140), f, .38) for f in (576, 581, 636, 641, 696, 701)]; put(riser(1.3), 748, 1.)
# bars 13-16: the second drop, bigger
for b in (13, 14, 15, 16): drums(b, 1.05); sub(b); riff(b, .55); dhol(b, .9, b in (14, 16)); stab(b, (0, 6, 10) if b % 2 else (0, 10), (50, 57, 62, 66) if b % 2 else (51, 58, 63, 67))
put(boom(2.6, 110, 28, 1.1), 780, 1.2)
# bars 17-18: the street, and the last word
drums(17); sub(17); riff(17, .4); dhol(17, .6); stab(17, (0,)); drums(18, .6); sub(18, ((0, 26, .6, None), (6, 26, .3, None))); riff(18, .3, None, RIFF[:7]); put(boom(3, 105, 27, 1), 1020, 1.1); put(boom(2.2, 100, 28, .9), 1125, .9); stab(18, (12,))
# picture effects
for i, f in enumerate((0, 8, 16, 22)): put(whoosh(.28, 500, 7000, .75), f - 4, .5, (-.6, .6)[i % 2]); put(boom(.6, 130 + 12 * i, 50, .8), f, .4)
put(whoosh(.7, 250, 7000, .8), 47, .8)
for f in (180, 225, 285, 300, 420, 480, 870, 960, 1020): put(whoosh(.55, 300, 7000, .7), f - 9, .7)
for f in range(304, 344, 2): put(tick(2400 + 1200 * rng.random()), f, .24, -.15)
for f, a in ((345, .8), (515, .8), (791, .8), (906, .8)): put(tick(1500) * 2, f, a); put(bell(880, .5), f, .06)
for f in range(483, 509, 2): put(tick(2400 + 1200 * rng.random()), f, .3, -.15)
for i, f in enumerate((435, 450, 465)): put(bell((587.3, 739.99, 880)[i]), f, .14); put(paper(.4), f - 6, .6, (-.5, .5, 0)[i]); put(whoosh(.4, 600, 6000, .7), f - 9, .4)
put(whoosh(.9, 200, 6000, .85), 552, .9); put(boom(1.8, 62, 28, .05), 570, .7); put(boom(2.4, 62, 28, .05), 572 + 7.2 * 24, .8)
put(paper(.6), 800, .7); put(whoosh(.4, 300, 5000, .9), 816, .8); put(boom(2.2, 120, 30, 1.3), 825, 1.2); put(bp(noise(.4), 200, 1600) * np.exp(-T(.4) * 22)[:, None], 825, 1.)
for f in range(873, 902, 2): put(tick(2400 + 1200 * rng.random()), f, .28, .1)
put(whoosh(.6, 300, 7000, .7), 924, .8); put(boom(1.2, 90, 40, .6), 930, .6)
for i in range(6): put(boom(.35, 170 + i * 22, 80 + i * 8, .7), 967.5 + i * 7.5, .4, (-.5, .5)[i % 2]); put(paper(.2), 966 + i * 7.5, .4)

def voice(x, f, peak):
    x = bp(x, 75); n = int(.012 * SR); x[:n] *= np.linspace(0, 1, n)[:, None]; m = int(.05 * SR); x[-m:] *= np.linspace(1, 0, m)[:, None]; x = np.tanh(x / abs(x).max() * 1.6) / np.tanh(1.6) * peak; put(verb(x, .08), f, 1, 0, vo)
find = lambda n: subprocess.run(['find', PUB, '-name', n], capture_output=True, text=True).stdout.split()[0]
chal = load(find('coach-3a023e3925.mp3'), .24, 1.12); voice(chal, 38, .8); voice(chal, 1000, .5)
voice(load(find('pandit-8c21bf5393.mp3'), 0, 1.45), 184, .72); voice(load(find('kaala-715eb2d573.mp3'), .29, 2.42), 229, .76)
voice(load(A + '/bhai-l1.flac'), 572, .82); voice(load(A + '/bhai-l2.flac'), 1041, .8)

tt = np.arange(N) / SR * 24; e = np.sqrt(np.maximum(fftconvolve((vo ** 2).mean(1), np.ones(3600) / 3600, 'same'), 0)); d = 1 - .55 * np.clip(e / .12, 0, 1)
pump = np.ones(N)                                                                 # the beat breathes: music dips under every kick
for b in list(range(1, 8)) + list(range(13, 19)):
    for s in (0, 6, 10): i = int(st(b, s) / 24 * SR); q = np.arange(int(.22 * SR)); q = q[: max(0, N - i)]; pump[i:i + len(q)] = np.minimum(pump[i:i + len(q)], .55 + .45 * (q / (.22 * SR)))
hush = np.interp(tt, [55.5, 56.5, 59.6, 60, 521, 527, 538, 540, 775.5, 776.5, 779.6, 780, 1128, 1139], [1, .0, .0, 1, 1, .12, .1, 1, 1, 0, 0, 1, 1, 0])
mix = ((mu * pump[:, None] * .9 + low * .52 + fx * .46) * (d * hush)[:, None]) + vo * .95; mix = np.tanh(mix * .95) / .95
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'pcm_s24le', OUT], stdin=subprocess.PIPE); p.communicate(mix.astype(np.float32).tobytes())
db = lambda x: 10 * np.log10((x ** 2).mean() + 1e-9)
for a, b in zip((0, 60, 180, 300, 420, 480, 540, 780, 870, 960, 1020), (60, 180, 300, 420, 480, 540, 780, 870, 960, 1020, 1140)):
    q = slice(int(a / 24 * SR), int(b / 24 * SR)); print(f'{a:4}-{b:4} music {db(mu[q] * .9):6.1f} low {db(low[q] * .52):6.1f} fx {db(fx[q] * .46):6.1f} voice {db(vo[q] * .95):6.1f} mix {db(mix[q]):6.1f}')
