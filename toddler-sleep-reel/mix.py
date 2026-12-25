"""Score, foley and voice for 'Same Steps, Every Night' → out/mix.wav (48 kHz stereo).
Everything is synthesized here (music box, felt piano, celesta, pad); the voice is Kokoro."""
import json, os, sys
import numpy as np, soundfile as sf, soxr

LIB = os.environ['LIB']; sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, click, clack, whoosh, thump, ding, rumble, compress, limit, add

HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json')))
DUR = E['dur']; N = int(DUR * SR) + SR
music = np.zeros((N, 2)); fx = np.zeros((N, 2)); vox = np.zeros((N, 2))
rng = np.random.default_rng(5)

def hz(n):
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

# ── score: a lullaby in G major, 3/4 at 66 bpm ────────────────────────────────
B = 60 / 66
# busy opening: a ticking music-box ostinato, a little too fast
for i in range(14):
    t = 0.3 + i * .3
    if t < 4.5: note(music, musicbox, ['B5', 'D6', 'A5', 'D6'][i % 4], t, .28, .3 if i % 2 else -.3)
# tablet section: two restless notes under the bleeps
for t, n in [(5.0, 'E3'), (6.8, 'D3'), (8.6, 'C3')]: note(music, piano, n, t, .5, -.2)
# the lullaby (melody on the music box, waltz bass on felt piano)
MEL = [('D5', 2), ('B4', 1), ('G4', 2), ('D5', 1), ('C5', 2), ('A4', 1), ('F#4', 3),
       ('E5', 2), ('C5', 1), ('A4', 2), ('C5', 1), ('B4', 2), ('A4', 1), ('G4', 3)]
BASS = ['G2', 'G2', 'D2', 'D2', 'C2', 'D2', 'G2', 'G2']
def lullaby(t0, t1, v=1.0, inst=None, bass=True):
    inst = inst or musicbox
    t = t0; i = 0
    while t < t1 - .2:
        n, b = MEL[i % len(MEL)]; note(music, inst, n, t, .7 * v, .15); t += b * B; i += 1
    bar = 0; t = t0
    while bass and t < t1 - .2:
        r = BASS[bar % len(BASS)]; note(music, piano, r, t, .55 * v, -.25)
        up = r[:-1] + str(int(r[-1]) + 1)
        third = {'G': 'B', 'D': 'F#', 'C': 'E'}[r[0]] + str(int(r[-1]) + 1)
        note(music, piano, up, t + B, .28 * v, -.1); note(music, piano, third, t + 2 * B, .28 * v, -.1)
        t += 3 * B; bar += 1
lullaby(9.95, 17.5, 1.0)
add(music, pad([hz('G3'), hz('B3'), hz('D4')], 7.8, .5), 9.9, 1.0)
# after the lamp dims: celesta, softer, slower
lullaby(18.2, 23.7, .7, celesta)
add(music, pad([hz('G3'), hz('D4')], 5.8, .6, a=1.2, r=1.8), 18.0, 1.0)
# 23.8–25.5: near silence (night room tone)
lullaby(25.6, 30.6, .5, musicbox, bass=False)
add(music, pad([hz('C3'), hz('G3'), hz('E4')], 5.0, .5), 25.6, 1.0)
# arrival on "Same steps": G major, long ring-out
for i, n in enumerate(['G1', 'D2', 'G2', 'B2', 'D3', 'G3', 'B3', 'D4']): note(music, piano, n, 32.0 + i * .035, .75 if i < 3 else .55, -.3 + .08 * i, d=7.5)
note(music, celesta, 'G5', 32.05, .7, .2); note(music, celesta, 'D6', 33.0, .45, .3); note(music, musicbox, 'B5', 34.5, .5, .1)
add(music, pad([hz('G2'), hz('D3'), hz('B3'), hz('G4')], 8.0, .9, a=.8, r=4.0), 31.9, 1.0)
fade = np.ones(N); s0 = int(37.5 * SR); fade[s0:] = np.linspace(1, 0, N - s0) ** 1.5; music *= fade[:, None]

# ── foley from the picture's events ───────────────────────────────────────────
def shimmer(d=.9, v=1.0):
    tt = t_(d); f = 1800 + 2600 * tt / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * .25 * v
def paper(d=.5, v=1.0):
    x = bp(noise(d), 900, 5200) * (np.abs(lp(noise(d), 30)) * 3 + .2); return norm(x) * np.sin(np.pi * t_(d) / d) * v
def padlen(*xs):
    n = max(len(x) for x in xs); return [np.pad(x, (0, n - len(x))) for x in xs]
def step(v=1.0): a, b = padlen(thump(1, 90) * .8, lp(noise(.08), 1500) * env_exp(.08, .01) * .4); return norm(a + b) * v
def blip(f, v=1.0):
    d = .09; tt = t_(d); x = np.sign(np.sin(2 * np.pi * f * tt)) * .4 + np.sin(2 * np.pi * f * tt) * .6
    return lp(x, 3000) * env_exp(d, .03) * v
SCALE = ['D6', 'B5', 'A5', 'G5', 'E5', 'D5', 'B4', 'A4', 'G4']
for ev in E['ev']:
    t, k = ev['t'], ev['type']
    if k == 'bed_ext':
        d = ev['d']; tt = t_(d); x = lp(brown(d), 380) * .5
        x += sum(np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 26 * tt) > .2) * (np.sin(2 * np.pi * .9 * tt + p) > .6) * .05 for p in (0, 2.1))
        add(fx, x * np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .8), t, .22)
    elif k == 'tv':   # muffled chatter of a busy evening behind the windows
        d = ev['d']; tt = t_(d); x = bp(noise(d), 300, 1800) * (np.abs(lp(noise(d), 6)) * 6)
        add(fx, norm(x) * np.minimum(1, tt / .5) * np.minimum(1, (d - tt) / .8), t, .05)
    elif k == 'whoosh': add(fx, whoosh(.7, .6), t, .4)
    elif k == 'tablet':
        d = ev['d']; tl = 0.0
        while tl < d:
            add(fx, blip(rng.choice([880, 1175, 1320, 1568, 990]), .8), t + tl, .16, .25); tl += rng.choice([.14, .21, .28, .42])
    elif k == 'creak':
        d = .22; tt = t_(d); f = 260 + 80 * np.sin(2 * np.pi * 9 * tt)
        add(fx, bp(np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * noise(d), 200, 1400) * np.sin(np.pi * tt / d) * .6, t, .18, .2)
    elif k == 'steps':
        for j in range(ev['n']): add(fx, step(1.0), t + j * ev['d'] / ev['n'], .35, .3)
    elif k == 'drop': add(fx, thump(1, 160), t, .3, .2)
    elif k == 'sit': add(fx, thump(1, 75), t, .35, .3); add(fx, lp(paper(.4), 1800), t, .2, .3)
    elif k == 'card': add(fx, paper(.25, 1.0), t - .2, .3, -.4 + .25 * ev['i']); note(music, musicbox, ['G5', 'B5', 'D6', 'G6'][ev['i']], t, .45, -.4 + .25 * ev['i'])
    elif k == 'page': add(fx, paper(.35, 1.0), t, .35, .2)
    elif k == 'dim': add(fx, click(.45, .45), t, .35, -.4)
    elif k == 'away': add(fx, whoosh(.4, .4), t, .3, .3); add(fx, thump(1, 120), t + .5, .2, .4)
    elif k == 'cloth': add(fx, lp(paper(.8, 1.0), 1600), t, .3)
    elif k == 'blanket': add(fx, lp(paper(.9, 1.0), 2400), t, .38, .1)
    elif k == 'stand': add(fx, lp(paper(.4, 1.0), 1500), t, .25, .3)
    elif k == 'kiss': add(fx, shimmer(.7, .5), t, .25)
    elif k == 'door': add(fx, lp(noise(.5), 900) * np.sin(np.pi * t_(.5) / .5) * .5, t, .3, .4); add(fx, clack(.5, .8), t + .78, .4, .4)
    elif k == 'night_in':
        d = ev['d']; tt = t_(d); x = lp(brown(d), 250) * .4
        x += sum(np.sin(2 * np.pi * 4600 * tt) * (np.sin(2 * np.pi * 30 * tt) > .3) * (np.sin(2 * np.pi * .7 * tt + p) > .7) * .04 for p in (0, 2.6))
        add(fx, x * np.minimum(1, tt / 1.0) * np.minimum(1, (d - tt) / 1.0), t, .25)
    elif k == 'winoff':
        i = ev['i']; add(fx, click(.35, .15), t, .08, -.5 + ((i * 7) % 11) / 10)
        if i % 2 == 0: note(music, musicbox, SCALE[(i // 2) % len(SCALE)], t, .3, -.5 + ((i * 7) % 11) / 10)
    elif k == 'strip': add(fx, paper(.9, 1.0), t, .38)
    elif k == 'seal': add(fx, thump(1, 95), t, .5); add(fx, clack(.45, .7), t, .3)
# room tone under the interior
d = 26.0; tt = t_(d); add(fx, lp(brown(d), 250) * .35 * np.clip(np.minimum(tt, d - tt), 0, 1), 4.4, .18)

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
