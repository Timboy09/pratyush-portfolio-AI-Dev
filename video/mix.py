"""Builds the film's soundtrack: Pratyush's score, the characters' own voices, and effects synthesised here from
noise and sine waves (no samples, nothing to license).   python mix.py ASSETS OUT.wav"""
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
A, OUT = sys.argv[1:3]; SR = 48000; N = int(SR * 39.5); PUB = __file__.rsplit('/', 2)[0] + '/public/'
rng = np.random.default_rng(7)
def load(p, a=None, b=None):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
    return x[int((a or 0) * SR):int(b * SR) if b else None].copy()
def bp(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x, axis=0)
    return x
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal((int(d * SR), 2))
fx, vo = np.zeros((N, 2)), np.zeros((N, 2))
def put(x, f, g=1., pan=0., bus=None):
    bus = fx if bus is None else bus; x = np.column_stack([x, x]) if x.ndim == 1 else x
    i = int(f / 24 * SR); s = max(0, -i); i = max(0, i); e = min(N, i + len(x) - s)
    if e > i: bus[i:e] += x[s:s + e - i] * g * np.array([min(1, 1 - pan), min(1, 1 + pan)])
ir = noise(2.6) * np.exp(-T(2.6) * 2.6)[:, None]; ir = bp(ir, 180, 5200); ir /= np.sqrt((ir ** 2).sum(0))
def verb(x, w):
    y = np.column_stack([x, x]) if x.ndim == 1 else x
    return np.pad(y, ((0, len(ir) - 1), (0, 0))) + w * np.column_stack([fftconvolve(y[:, c], ir[:, c]) for c in (0, 1)])
def boom(d=2.2, f0=92, f1=31, crack=.5):              # the hit you feel: falling sine, a body of low noise, a crack on top
    t = T(d); s = np.sin(2 * np.pi * (f1 * t + (f0 - f1) * (1 - np.exp(-t * 9)) / 9)) * np.exp(-t * 2.3)
    n = bp(noise(d), 40, 260) * np.exp(-t * 7)[:, None] * 2.2; c = bp(noise(d), 900, 7000) * np.exp(-t * 26)[:, None] * crack
    return verb(np.tanh((s[:, None] * 1.5 + n + c) * 1.1), .35)
def whoosh(d=.55, lo=300, hi=5000, peak=.6):
    t = T(d) / d; e = np.where(t < peak, (t / peak) ** 2.5, ((1 - t) / (1 - peak)) ** 1.6); x = noise(d); out = np.zeros_like(x); K = 24
    for k in range(K):                                 # the filter opens and closes with the move
        w = np.clip(1 - abs(t * K - k - .5), 0, 1)[:, None]; c = lo * (hi / lo) ** (np.sin(np.pi * min(1, (k + .5) / K / peak * .5 if (k + .5) / K < peak else .5 + ((k + .5) / K - peak) / (1 - peak) * .5)))
        out += bp(x * w, c * .55, min(c * 1.8, 20000))
    pan = np.column_stack([1 - .7 * t, .3 + .7 * t]); return out * e[:, None] * pan
def riser(d=1.6):
    t = T(d); u = t / d; f = 110 * 2 ** (u * 2.6); ph = 2 * np.pi * np.cumsum(f) / SR; s = sum(np.sin(ph * k * (1 + .004 * j)) / k for k in (1, 2, 3) for j in (-1, 1))
    return (bp(noise(d), 1200) * .5 + bp(np.column_stack([s, s]), 150, 6000) * .16) * (u ** 3)[:, None]
def tick(hi=3200): t = T(.05); return bp(noise(.05), 900, hi * 2) * np.exp(-t * 130)[:, None] + (np.sin(2 * np.pi * 240 * t) * np.exp(-t * 90) * .5)[:, None]
def thunder(d=3.4): t = T(d); return bp(noise(d), 500, 6500) * (np.exp(-t * 16) + .4 * np.exp(-(t - .12) ** 2 * 900))[:, None] + bp(noise(d), 28, 170, 3) * ((np.exp(-t * 1.4) * (1 - np.exp(-t * 14))) * (1 + .6 * np.sin(t * 17 + np.sin(t * 7) * 3)))[:, None] * 6
def buzz(d, gate=None):
    t = T(d); s = np.sign(np.sin(2 * np.pi * 100 * t)) * .4 + np.sin(2 * np.pi * 200 * t); s = bp(np.column_stack([s, s]) + noise(d) * .15, 300, 3800); return s * (gate(t) if gate else np.ones_like(t))[:, None]
def paper(d=.4): t = T(d); return bp(noise(d), 1600, 9000) * (np.exp(-t * 9) * (.4 + .6 * (np.sin(t * 90 + 9 * np.sin(t * 31)) > 0)))[:, None]
def bell(f, d=1.6): t = T(d); return verb(sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (3 + 2 * k)) / k for k in (1, 2.01, 3.03)), .5)

# 1 the look
t = T(3.0); drone = np.sin(2 * np.pi * 41 * t) + .6 * np.sin(2 * np.pi * 61.7 * t + np.sin(t * 2)) ; put(np.column_stack([drone, drone]) * (np.clip(t * 6, 0, 1) * np.clip((2.76 - t) * 40, 0, 1))[:, None], 0, .2)
put(bp(noise(3), 60, 380) * np.clip((2.76 - t) * 40, 0, 1)[:, None], 0, .25); put(boom(2.4, 70, 30, .15), 0, .7); put(whoosh(.5, 400, 3000), 3, .5)
for i, ch in enumerate('Bhai mera naam yaad hai?'):
    if ch != ' ': put(tick(2200 + 1500 * rng.random()), 12 + (i + .5) * 28 / 24, .32 + .12 * rng.random(), .25)
for f in (46, 55): put(bp(boom(.5, 64, 44, 0), None, 140), f, .55); put(bp(boom(.5, 58, 40, 0), None, 140), f + 4.2, .4)     # a heartbeat
# 2 the projector
put(tick(5000) * 2, 72, 1); put(boom(1, 110, 45, .8), 72, .5); chat = np.zeros((int(1.1 * SR), 2)); tk = tick(2600)
for k in range(24): i = int(k * .0416 * SR); chat[i:i + len(tk)] += tk[:max(0, len(chat) - i)] * (.6 + .4 * (k % 2))
put(chat, 72, .6); put(riser(1.05), 72, .75)
for i, f in enumerate((96, 105, 114, 123)): put(whoosh(.36, 500, 7000, .75), f - 5, .75, (-.5, .5)[i % 2]); put(boom(.9, 130 + 14 * i, 46, .9), f + 1.5, .62)
put(riser(.8), 124, 1.0)
# 3 the title
put(boom(3.4, 105, 27, 1), 143, 1.25); put(thunder(), 143, .7); put(boom(2, 90, 33, .7), 149, .7); put(whoosh(.7, 300, 6000, .3), 143, .6)
put(buzz(2.5, lambda t: np.where(t < .5, np.sin(t * 60) > .1, 1.) * np.clip((2.4 - t) * 2, 0, 1)), 160, .055); put(tick(6000), 160, .6); put(tick(6000), 167, .6); put(whoosh(1.2, 900, 9000, .5), 166, .28); put(thunder(2.4), 186, .35); put(whoosh(.5), 206, .6)
rain = bp(noise(39.5), 900, 8500); tt = T(39.5) * 24; env = np.interp(tt, [141, 146, 210, 356, 360, 464, 470, 714, 716, 840, 845, 930, 947], [0, .06, .05, .055, 0, 0, .05, .045, 0, 0, .055, .05, 0]); fx += rain * env[:, None]
# 4 the hall
for f, n in ((215, 13), (250, 8), (286, 12)):
    put(boom(1.4, 100, 36, .8), f, .75); put(tick(6000), f + 1, .7); put(buzz(.5, lambda t: np.exp(-t * 6)), f, .09)
    for i in range(n): put(tick(1400), f + 6 + i * .6, .22)
for f in (238, 274, 320): put(whoosh(.75, 250, 6500, .55), f, 1.0)
put(thunder(3.6), 286, 1.0); put(boom(1.6, 84, 34, .4), 337, .6); put(riser(.75), 341, .6); put(whoosh(.7, 250, 7000, .9), 343, .8)
# 5 the notes
put(boom(1, 80, 38, .3), 358, .6)
for i, f in enumerate((385, 401, 417)): put(bell((523.25, 659.25, 783.99)[i]), f - 10, .1); put(paper(.45), f, .5, (-.4, .4, .2)[i]); put(whoosh(.8, 500, 5000, .7), f, .45, (-.3, .5, .3)[i]); put(tick(900) * 1.6, f + 22, .8)
put(whoosh(.6, 400, 6000, .8), 430, .5); put(boom(2.4, 100, 30, .8), 441, .95)
# 6 silence, then him
put(whoosh(.8, 200, 2500, .8), 452, .5); put(boom(1.6, 60, 30, .05), 465, .5); t = T(9.6); room = bp(noise(9.6), 60, 420) * .1 + bp(noise(9.6), 2200, 5200) * .015 * (1 + np.sin(t * .8))[:, None]; put(room * np.minimum(np.clip(t * 2, 0, 1), np.clip((9.6 - t) * 3, 0, 1))[:, None], 465, .9)
put(boom(2.8, 62, 28, .05), 487 + 7.2 * 24, .75); put(riser(1.1), 689, .5)
# 7 the verdict
put(whoosh(.7, 300, 7000, .6), 712, .9); put(paper(.6), 722, .8, .3)
for i in range(5): put(tick(4200), 733 + i * 1.6, .3, .3)
put(whoosh(.35, 300, 5000, .9), 734, .8); put(boom(2.4, 120, 30, 1.3), 742, 1.25); put(bp(noise(.5), 200, 1600) * np.exp(-T(.5) * 22)[:, None], 742, 1.1)
# 8 the factory
put(whoosh(.6, 300, 6000, .5), 765, .8)
for i in range(38): put(tick(2600 + 900 * rng.random()), 773 + i * .5, .2 + .1 * rng.random(), -.1)
t = T(.68); brush = bp(noise(.68), 1100, 6500) * (.25 + .75 * abs(np.sin(np.pi * t / .68 * 5)))[:, None]; put(brush, 792, .75); put(boom(.9, 90, 45, .5), 796, .5)
put(whoosh(.6, 300, 7000, .7), 804, .9)
for i in range(6): put(boom(.35, 170 + i * 22, 80 + i * 8, .7), 817 + i * 1.7, .3, -.6 + i * .24); put(paper(.2), 816 + i * 1.7, .35, -.6 + i * .24)
put(riser(.9), 820, .7)
# 9 the street
put(boom(2, 95, 32, .7), 841, .8); put(buzz(.5, lambda t: (np.sin(t * 52) > .1) * 1.), 841, .1); put(boom(3.6, 105, 27, 1), 858, 1.25); put(whoosh(1.2, 900, 9000, .5), 880, .25); put(thunder(2.6), 900, .4)

# voices
def voice(x, f, peak):
    x = bp(x, 75); n = int(.012 * SR); x[:n] *= np.linspace(0, 1, n)[:, None]; m = int(.05 * SR); x[-m:] *= np.linspace(1, 0, m)[:, None]; x = np.tanh(x / abs(x).max() * 1.5) / np.tanh(1.5) * peak; put(verb(x, .1), f, 1, 0, vo)
find = lambda n: subprocess.run(['find', PUB, '-name', n], capture_output=True, text=True).stdout.split()[0]
voice(load(find('coach-3a023e3925.mp3'), .24, 1.12), 217, .62); voice(load(find('pandit-8c21bf5393.mp3'), 0, 1.45), 252, .62); voice(load(find('kaala-715eb2d573.mp3'), .29, 2.42), 290, .66)
voice(load(A + '/bhai-l1.flac'), 487, .8); voice(load(A + '/bhai-l2.flac'), 860, .74)

# music: full for the ride, gone for the question, almost nothing while he speaks, back with the stamp
m = load(PUB + 'audio/score.mp3', 24.143, 24.143 + 39.5); m = np.pad(m, ((0, max(0, N - len(m))), (0, 0)))[:N]
g = np.interp(tt, [0, 64, 66, 72, 73, 215, 455, 468, 690, 712, 742, 905, 947], [.3, .4, .0, .0, .85, .9, .9, .2, .2, .55, .95, .95, 0]); m *= g[:, None]
low = bp(m, None, 900); k = np.interp(tt, [0, 60, 73, 455, 470, 690, 716], [1, .8, 0, 0, 1, 1, 0])[:, None]; m = m * (1 - k) + low * k * 1.5           # it sinks underwater in the quiet scenes
e = np.sqrt(np.maximum(fftconvolve((vo ** 2).mean(1), np.ones(4800) / 4800, 'same'), 0)); duck = 1 - .5 * np.clip(e / .12, 0, 1); m *= duck[:, None]; fx *= (1 - .3 * np.clip(e / .12, 0, 1))[:, None]
black = np.interp(tt, [65.5, 66.2, 71.6, 72], [1, 0, 0, 1])[:, None]                                                     # five frames of nothing at all
m *= 2.6; fx *= np.interp(tt, [0, 60, 74, 460, 470, 700, 712], [.45, .6, .72, .72, .5, .5, .8])[:, None]; vo *= .82
mix = (m * .8 + fx * .5) * black + vo; mix = np.tanh(mix * .9) / .9; mix[-int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR))[:, None]
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'pcm_s24le', OUT], stdin=subprocess.PIPE); p.communicate(mix.astype(np.float32).tobytes())
if len(sys.argv) > 3:                                  # level of each stem, scene by scene (dBFS)
    cut = [0, 72, 143, 215, 358, 465, 715, 769, 841, 948]; db = lambda x: 10 * np.log10((x ** 2).mean() + 1e-9)
    for a, b in zip(cut, cut[1:]): q = slice(int(a / 24 * SR), int(b / 24 * SR)); print(f'{a:4}-{b:4}  music {db(m[q] * .8):6.1f}  fx {db(fx[q] * .5):6.1f}  voice {db(vo[q]):6.1f}  mix {db(mix[q]):6.1f}  peak {20 * np.log10(abs(mix[q]).max()):5.1f}')
