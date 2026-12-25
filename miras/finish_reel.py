#!/usr/bin/env python3
"""End a reel with the Miras logo animation (and optionally lay a song under the reel).

  python3 miras/finish_reel.py REEL.mp4 OUT.mp4 [--music SONG --music-start 21 --music-end 61.48]

- The picture dissolves into the logo over the logo's blank first DISSOLVE seconds, so nothing of the logo is lost.
- The logo plays whole, with its own sound at its own level.
- --music: the song is cut from --music-start (seconds into the song), set a little under the logo's loudness,
  and faded out with an equal-power curve that reaches silence at --music-end (a bar line in the song),
  so the music ends under the logo. The reel's own audio (if any) is kept and mixed with it.
Needs ffmpeg/ffprobe, numpy and soundfile.
"""
import argparse, json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(HERE, 'miras-logo-animation.mp4')
SR, DISSOLVE, FADE_IN, FADE_OUT, MUSIC_UNDER_LOGO_DB = 48000, 0.5, 0.25, 3.5, 1.0

def run(*a): return subprocess.run(a, check=True, capture_output=True, text=True)
def dur(f): return float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f).stdout)
def decode(f, ss=0, t=None):
    tmp = tempfile.mktemp(suffix='.wav')
    run('ffmpeg', '-y', '-loglevel', 'error', '-ss', str(ss), *(['-t', str(t)] if t else []), '-i', f, '-vn', '-ar', str(SR), '-ac', '2', tmp)
    x, _ = sf.read(tmp, dtype='float64'); os.remove(tmp); return x
def lufs(x):
    tmp = tempfile.mktemp(suffix='.wav'); sf.write(tmp, x, SR, subtype='FLOAT')
    err = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])

ap = argparse.ArgumentParser()
ap.add_argument('reel'); ap.add_argument('out')
ap.add_argument('--music'); ap.add_argument('--music-start', type=float, default=0.0); ap.add_argument('--music-end', type=float)
a = ap.parse_args()

R, Ld = dur(a.reel), dur(LOGO)
X = R - DISSOLVE                      # logo starts here
T = X + Ld                            # total length
n = int(round(T * SR))
fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]

base = fit(decode(a.reel))
i0, i1 = int(X * SR), int(R * SR)    # duck the reel's own tail across the dissolve
base[i0:i1] *= np.cos(np.linspace(0, np.pi / 2, i1 - i0))[:, None] ** 2
base[i1:] = 0
logo = decode(LOGO)

if a.music:
    end = (a.music_end - a.music_start) if a.music_end else R
    song = fit(decode(a.music, a.music_start, end + 0.1))
    k = int(FADE_IN * SR); song[:k] *= np.sin(np.linspace(0, np.pi / 2, k))[:, None]
    e1 = min(int(end * SR), n); e0 = max(0, e1 - int(FADE_OUT * SR))
    song[e0:e1] *= np.cos(np.linspace(0, np.pi / 2, e1 - e0))[:, None]; song[e1:] = 0
    target = lufs(logo) - MUSIC_UNDER_LOGO_DB
    g = 10 ** ((target - lufs(song[:e0])) / 20)
    base += song * g
    print(f'music: {a.music_start:.2f}s in, silent at reel {end:.2f}s, gain {20*np.log10(g):+.1f} dB')

mix = base.copy(); mix[i0:i0 + len(logo)] += logo[:n - i0]
pk = np.abs(mix).max(); lim = 10 ** (-1.0 / 20)
if pk > lim: mix *= lim / pk; print(f'peak trimmed {20*np.log10(lim/pk):+.1f} dB')
wav = tempfile.mktemp(suffix='.wav'); sf.write(wav, mix, SR, subtype='PCM_24')

vf = (f'[0:v]fps=30,format=yuv420p,setsar=1,settb=1/30[a];[1:v]fps=30,format=yuv420p,setsar=1,settb=1/30[b];'
      f'[a][b]xfade=transition=fade:duration={DISSOLVE}:offset={X}[v]')
run('ffmpeg', '-y', '-loglevel', 'error', '-i', a.reel, '-i', LOGO, '-i', wav, '-filter_complex', vf,
    '-map', '[v]', '-map', '2:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
    '-c:a', 'aac', '-b:a', '192k', '-t', f'{T:.3f}', '-movflags', '+faststart', a.out)
os.remove(wav)
print(f'built {a.out} ({dur(a.out):.2f}s)')
