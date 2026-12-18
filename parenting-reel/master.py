"""Loudness master to −14 LUFS (measured with ffmpeg's ebur128), peak-limited to about −1.5 dBFS.
Used instead of core/render/mux.sh because this machine has ffmpeg 6, which mux.sh refuses."""
import os, re, subprocess, sys
import numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import limit

src, dst = sys.argv[1], sys.argv[2]
def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr)[-1])
x, sr = sf.read(src, dtype='float64')
for _ in range(3):
    sf.write(dst, x.astype(np.float32), sr, subtype='FLOAT')
    L = lufs(dst); g = 10 ** ((-14 - L) / 20)
    if abs(L + 14) < .3: break
    x = x * g; x = np.stack([limit(x[:, 0], .84), limit(x[:, 1], .84)], 1)
sf.write(dst, x.astype(np.float32), sr, subtype='FLOAT')
print(f'master: {lufs(dst):.1f} LUFS, peak {20 * np.log10(np.abs(x).max()):.1f} dBFS')
