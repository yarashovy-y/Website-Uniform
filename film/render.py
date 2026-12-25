"""Render one shot to MP4, or one still frame to PNG.

    python render.py --shot 2
    python render.py --shot 2 --still 3.5
"""
import argparse
import importlib
import subprocess
from multiprocessing import Pool
from pathlib import Path
import cairo
import numpy as np
import sound
from config import WIDTH, HEIGHT, FPS, SHOTS, SEED

OUT = Path(__file__).parent / "out"
SHUTTER = 0.5            # fraction of a frame the "film" is exposed
GRAIN = np.random.default_rng(SEED).normal(0, 2.0, (HEIGHT, WIDTH, 1)).astype("f4")


def frame(job):
    """Average several moments inside one frame: real motion blur."""
    shot, t, blur = job
    draw = importlib.import_module(f"shots.shot{shot:02d}").draw
    total = np.zeros((HEIGHT, WIDTH, 3), "f4")
    for i in range(blur):
        surface = cairo.ImageSurface(cairo.FORMAT_RGB24, WIDTH, HEIGHT)
        draw(cairo.Context(surface), t + i / blur * SHUTTER / FPS)
        surface.flush()
        total += np.ndarray((HEIGHT, WIDTH, 4), "u1", surface.get_data())[:, :, :3]
    return np.clip(total / blur + GRAIN + .5, 0, 255).astype("u1").tobytes()   # BGR


def ffmpeg(*args):
    return ["ffmpeg", "-y", "-loglevel", "error", *map(str, args)]


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--shot", type=int, default=2, choices=SHOTS)
    a.add_argument("--still", type=float, help="seconds from the start of the shot")
    a.add_argument("--blur", type=int, default=20, help="samples per frame, 1 = fast draft")
    a = a.parse_args()
    if not (Path(__file__).parent / f"shots/shot{a.shot:02d}.py").exists():
        raise SystemExit(f"Shot {a.shot} is planned but not built yet.")
    OUT.mkdir(exist_ok=True)
    name, _, length = SHOTS[a.shot]
    base = OUT / f"shot{a.shot:02d}_{name}"
    raw = ("-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{WIDTH}x{HEIGHT}", "-r", FPS, "-i", "-")
    if a.still is not None:
        png = f"{base}_{a.still:05.2f}.png"
        subprocess.run(ffmpeg(*raw, "-frames:v", 1, png), input=frame((a.shot, a.still, a.blur)), check=True)
        return print(png)
    mod = importlib.import_module(f"shots.shot{a.shot:02d}")
    wav, mp4, n = f"{base}.wav", f"{base}.mp4", round(length * FPS)
    sound.save_wav(wav, sound.run_soundtrack(length, mod.footfalls(), mod.passes()))
    enc = subprocess.Popen(ffmpeg(*raw, "-i", wav, "-c:v", "libx264", "-crf", 17, "-preset", "slow",
                                  "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                                  "-movflags", "+faststart", mp4), stdin=subprocess.PIPE)
    with Pool() as pool:
        for i, data in enumerate(pool.imap(frame, [(a.shot, i / FPS, a.blur) for i in range(n)])):
            enc.stdin.write(data)
            print(f"\rframe {i + 1}/{n}", end="", flush=True)
    enc.stdin.close()
    if enc.wait():
        raise SystemExit("ffmpeg failed")
    print(f"\n{mp4}")


if __name__ == "__main__":
    main()
