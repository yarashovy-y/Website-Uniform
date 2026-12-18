"""Score, foley and voice for 'Connection Before Correction' → out/mix.wav (48 kHz stereo).
Everything is synthesized here (music box, felt piano, celesta, pad); the voice is Kokoro."""
import json, os, sys
import numpy as np, soundfile as sf, soxr

LIB = os.environ['LIB']; sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, click, clack, whoosh, thump, ding, rumble, compress, limit, add

HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json')))
DUR = E['dur']; N = int(DUR * SR) + SR
music = np.zeros((N, 2)); fx = np.zeros((N, 2)); vox = np.zeros((N, 2))
rng = np.random.default_rng(3)

def hz(n):  # 'A4' → Hz
    names = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
    s = names[n[0]] + (1 if '#' in n else -1 if n[1] == 'b' else 0); o = int(n[-1])
    return 440 * 2 ** ((s + 12 * (o + 1) - 69) / 12)

# ── instruments ───────────────────────────────────────────────────────────────
def musicbox(f, v=1.0):
    d = 2.2; tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * m * tt) * env_exp(d, tau) for m, a, tau in [(1, 1, .9), (2.0, .25, .5), (3.01, .3, .25), (5.43, .12, .12)])
    x += hp(noise(d), 3000) * env_exp(d, .002) * .15
    return x * v * .5

def piano(f, v=1.0, d=3.0):
    tt = t_(d); det = 1 + .0009 * rng.standard_normal()
    x = sum((1 / n ** 1.6) * np.sin(2 * np.pi * f * n * det * tt + rng.random()) * env_exp(d, 2.4 / (1 + .5 * n)) for n in range(1, 7))
    att = np.minimum(1, tt / .008); x = lp(x * att, 2600)
    return x * v * .45

def celesta(f, v=1.0):
    d = 1.8; tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * m * tt) * env_exp(d, tau) for m, a, tau in [(1, 1, .7), (4.0, .2, .12), (2.0, .1, .3)])
    return x * np.minimum(1, tt / .003) * v * .4

def pad(freqs, d, v=1.0, a=1.5, r=2.0):
    tt = t_(d); x = np.zeros(len(tt))
    for f in freqs:
        for dt in (-.004, .004):
            x += np.sin(2 * np.pi * f * (1 + dt) * tt + rng.random() * 6) + .3 * np.sin(2 * np.pi * 2 * f * (1 + dt) * tt)
    e = np.minimum(1, tt / a) * np.minimum(1, np.maximum(0, (d - tt) / r))
    return lp(x, 1400) * e * v * .06

def note(buf, inst, n, t, v=1.0, pan=0.0, **kw): add(buf, inst(hz(n), v, **kw) if kw else inst(hz(n), v), t, 1.0, pan)

# ── score (72 bpm) ────────────────────────────────────────────────────────────
B = 60 / 72
# intro: sparse music box, A minor
for t, n in zip([0.45, 1.28, 2.12, 2.95, 3.78, 4.62], ['A4', 'E5', 'C5', 'B4', 'A4', 'E4']): note(music, musicbox, n, t, .8, .2)
# storm: low drone + slow, uneasy piano bass
add(music, pad([hz('D3'), hz('A3'), hz('F3')], 7.6, 1.0, a=1.8, r=1.6), 5.2, 1.0)
for t, n in [(6.0, 'D2'), (7.67, 'Bb1'), (9.33, 'A1'), (11.0, 'D2')]: note(music, piano, n, t, .9, -.1); note(music, piano, n[:-1] + str(int(n[-1]) + 1), t + .02, .35, .1)
for t, n in [(6.85, 'F4'), (8.5, 'E4'), (10.15, 'C#4'), (11.8, 'D4')]: note(music, musicbox, n, t, .35, .3)
# 12.6–15.0: silence (room tone only)
# turn and payoff: felt piano arpeggios on F | C/E | Dm | Bb | C → F
bars = [(16.35, ['F2', 'C3', 'F3', 'A3', 'C4', 'A3', 'F3', 'C3']), (19.68, ['E2', 'C3', 'G3', 'C4', 'E4', 'C4', 'G3', 'C3']),
        (23.01, ['D2', 'A2', 'D3', 'F3', 'A3', 'F3', 'D3', 'A2']), (26.34, ['Bb1', 'F2', 'Bb2', 'D3', 'F3', 'D3', 'Bb2', 'F2']),
        (29.67, ['C2', 'G2', 'C3', 'E3', 'G3', 'E3', 'C3', 'G2'])]
for t0, ns in bars:
    step = B / 2 if t0 < 29 else (32.0 - 29.67) / 8
    for i, n in enumerate(ns): note(music, piano, n, t0 + i * step, (.75 if i == 0 else .45) * (.8 if t0 < 17 else 1), -.2 + .05 * i)
add(music, pad([hz('F3'), hz('A3'), hz('C4')], 6.8, .6), 16.2, 1.0)
add(music, pad([hz('D3'), hz('F3'), hz('A3'), hz('Bb3')], 9.5, .8), 23.0, 1.0)
# celesta melody over the rebuilt tower
for b, n in [(0, 'A5'), (1, 'C6'), (2, 'A5'), (2.5, 'G5'), (3, 'F5'), (4, 'G5'), (5, 'E5'), (6, 'C5')]: note(music, celesta, n, 26.34 + b * B, .7, .25)
# arrival on "Connection": full F major, long ring-out
for i, n in enumerate(['F1', 'C2', 'F2', 'A2', 'C3', 'F3', 'A3', 'C4']): note(music, piano, n, 32.0 + i * .03, .8 if i < 3 else .6, -.3 + .08 * i, d=7.5)
note(music, celesta, 'F5', 32.05, .8, .2); note(music, celesta, 'C6', 32.9, .5, .3)
add(music, pad([hz('F2'), hz('C3'), hz('A3'), hz('F4')], 8.0, 1.0, a=.8, r=4.0), 31.9, 1.0)
# fade the music to the end
fade = np.ones(N); s0 = int(37.5 * SR); fade[s0:] = np.linspace(1, 0, N - s0) ** 1.5; music *= fade[:, None]

# ── foley from the picture's events ───────────────────────────────────────────
PENTA = ['F5', 'G5', 'A5', 'C6', 'D6', 'F6', 'D6', 'C6']
def shimmer(d=.9, v=1.0):
    tt = t_(d); f = 1800 + 2600 * tt / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * .25 * v
def paper(d=.5, v=1.0):
    x = bp(noise(d), 900, 5200) * (np.abs(lp(noise(d), 30)) * 3 + .2); return norm(x) * np.sin(np.pi * t_(d) / d) * v
def tap(v=1.0):
    a, b = thump(1, 210) * .7, clack(.55, .6); n = max(len(a), len(b))
    return norm(np.pad(a, (0, n - len(a))) + np.pad(b, (0, n - len(b)))) * v
for ev in E['ev']:
    t, k = ev['t'], ev['type']
    if k == 'switch': add(fx, click(.55, .5), t, .5); add(fx, shimmer(1.0, .8), t + .05, .5, .2)
    elif k == 'bed_ext':
        d = ev['d']; tt = t_(d); x = lp(brown(d), 380) * .5
        x += sum(np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 26 * tt) > .2) * (np.sin(2 * np.pi * .9 * tt + p) > .6) * .05 for p in (0, 2.1))
        add(fx, x * np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .8), t, .22)
    elif k == 'window':
        i = ev['i']
        if i == 0: add(fx, ding(.35), t, .35, -.2); add(fx, shimmer(.6, .6), t, .4)
        else: note(music, musicbox, PENTA[(i - 1) % len(PENTA)], t, .32 + .2 * (i / 23), -.4 + .8 * ((i * 7) % 11) / 10)
    elif k == 'whoosh': add(fx, whoosh(.7, .6), t, .4)
    elif k == 'rain':
        d = ev['d']; tt = t_(d); x = bp(noise(d), 1800, 7000) * (.6 + .4 * np.abs(lp(noise(d), 4)) * 4)
        add(fx, x * np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 1.5), t, .07); add(fx, x[::-1] * np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 1.5), t, .05, .5)
    elif k == 'thunder': add(fx, rumble(1.8, 1.0), t, .45)
    elif k == 'shard': add(fx, paper(.18, 1.0), t, .3, .1)
    elif k == 'bounce': add(fx, tap(.6), t, .35, .3)
    elif k == 'dim': add(fx, click(.45, .4), t, .3)
    elif k == 'undim': add(fx, shimmer(.8, .5), t, .35)
    elif k == 'thread': add(fx, ding(.4), t, .3, .1); add(fx, shimmer(.75, .7), t, .3)
    elif k == 'cloth': add(fx, lp(paper(.7, 1.0), 2200), t, .35, -.2)
    elif k == 'knee': add(fx, thump(1, 70), t, .45, -.2)
    elif k == 'cloud_away': add(fx, paper(1.4, 1.0), t, .3, .2); add(fx, whoosh(1.2, .5), t + .3, .25, .3)
    elif k == 'block': add(fx, tap(1.0), t, .55, -.05 + .02 * ev['i'])
    elif k == 'strip': add(fx, paper(.9, 1.0), t, .38)
    elif k == 'seal': add(fx, thump(1, 95), t, .55); add(fx, clack(.45, .7), t, .35)
# room tone under the interior (drops out with the lamp dimming)
d = 25.0; tt = t_(d); rt = lp(brown(d), 250) * .35
g = np.ones(len(tt)); g *= np.clip(np.minimum(tt / 1.0, (d - tt) / 1.0), 0, 1)
add(fx, rt * g, 5.4, .2)

# ── voice ─────────────────────────────────────────────────────────────────────
for ev in E['ev']:
    if ev['type'] != 'voice': continue
    x, sr = sf.read(os.path.join(HERE, 'voice', ev['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = hp(x, 90); x = compress(norm(x, .9), thr=.22, ratio=3.0)
    add(vox, norm(x, .8), ev['t'], 1.0)

# duck music ~6 dB under speech (smoothed envelope of the voice)
from scipy.ndimage import uniform_filter1d, maximum_filter1d
env = uniform_filter1d(maximum_filter1d(np.abs(vox[:, 0]), int(.15 * SR)), int(.25 * SR))
duck = 1 - .5 * np.clip(env / (env.max() + 1e-9) * 3, 0, 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x).sum(1) > 1e-4] ** 2)) if np.any(np.abs(x).sum(1) > 1e-4) else 1
vox *= 10 ** (-18 / 20) / rms(vox)
music *= 10 ** (-27 / 20) / rms(music)
fx *= 10 ** (-31 / 20) / rms(fx)
out = vox + music * duck[:, None] + fx
out = out[:int(DUR * SR)]
out = np.stack([limit(out[:, 0], .9), limit(out[:, 1], .9)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), out.astype(np.float32), SR, subtype='FLOAT')
print('mix.wav', out.shape[0] / SR, 's')
