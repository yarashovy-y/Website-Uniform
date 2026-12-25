"""All sound is computed with numpy: no samples, no audio files used as input."""
import wave
import numpy as np
from config import SEED, BOUNDS_PER_SECOND

RATE = 48000


def band_noise(rng, n, low, high):
    """White noise with everything outside low..high Hz softly removed."""
    f = np.fft.rfftfreq(n, 1 / RATE)
    shape = 1 / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4)
    x = np.fft.irfft(np.fft.rfft(rng.normal(0, 1, n)) * shape, n)
    return x / np.abs(x).max()


def add(mix, start, mono, pan=0.0, gain=1.0):
    i = int(start * RATE)
    if i < 0:
        mono, i = mono[-i:], 0
    mono = mono[:max(0, mix.shape[1] - i)]
    for ch, g in enumerate((np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2))):
        mix[ch, i:i + len(mono)] += mono * g * gain


def pluck(freq, length=.45):
    t = np.arange(int(length * RATE)) / RATE
    tone = np.sin(2 * np.pi * freq * t) + .35 * np.sin(4 * np.pi * freq * t) * np.exp(-t * 14)
    return tone * np.exp(-t * 9) * np.minimum(1, t / .003)


def run_soundtrack(seconds, footfalls, passes):
    rng = np.random.default_rng(SEED)
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((2, n))
    for ch in range(2):                                   # wind, different per ear
        out[ch] += band_noise(rng, n, 150, 700) * .16 * (.75 + .25 * np.sin(t * 1.9 + ch))
        out[ch] += band_noise(rng, n, 2500, 7000) * .035 * (.7 + .3 * np.sin(t * 2.7 + ch * 2))
    for i, s in enumerate(footfalls):                     # paws: thump + leaf crunch
        for lag, pan in ((0, -.35), (.07 / BOUNDS_PER_SECOND, .35)):
            k = np.arange(int(.16 * RATE)) / RATE
            thump = np.sin(2 * np.pi * (62 * k + 2.2 * (1 - np.exp(-k * 45)))) * np.exp(-k * 32)
            crunch = band_noise(rng, len(k), 1400, 6500) * np.exp(-k * 38) * (rng.random(len(k)) > .35)
            add(out, s + lag, thump, pan, .40)
            add(out, s + lag, crunch, pan, .20)
    for s, pan, power in passes:                          # trunks whooshing past
        k = np.arange(int(.42 * RATE)) / RATE - .21
        whoosh = band_noise(rng, len(k), 300, 2200) * np.exp(-(k / .075) ** 2)
        add(out, s - .21, whoosh, pan, min(.38, .27 * power))
    # joyful plucked tune in D major pentatonic, one note per half bound
    D = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.26, 739.99]
    tune = [0, 2, 3, 5, 3, 2, 1, 3, 4, 6, 4, 3, 2, 3, 5, 7, 5, 3, 4, 6, 5, 4, 3, 2, 0, 2, 3, 5, 6, 7, 6, 5, 7]
    step = .5 / BOUNDS_PER_SECOND
    for i, note in enumerate(tune):
        add(out, i * step + step, pluck(D[note]), .25 * (-1) ** i, .17 if i % 2 else .12)
    for i, f in enumerate((73.42, 98.0, 110.0, 73.42, 98.0, 110.0)):
        add(out, i * 1.0, pluck(f * 2, .9), 0, .20)
    fade = np.minimum(1, np.minimum(t / .03, (seconds - t) / .06))
    out = np.tanh(out * fade * 1.5)
    return out / np.abs(out).max() * .85


def save_wav(path, stereo):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((stereo.T * 32767).astype("<i2").tobytes())
