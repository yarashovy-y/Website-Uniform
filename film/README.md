# The Last Acorn

A 30 second first-person squirrel film made only with code. Every picture is
drawn with pycairo and every sound is computed with numpy.

    pip install -r requirements.txt      # ffmpeg must also be installed
    python render.py --shot 2            # out/shot02_run.mp4
    python render.py --shot 2 --blur 4   # much faster draft
    python render.py --shot 2 --still 3  # one PNG, 3 s into the shot

| File | Job |
|---|---|
| `config.py` | Frame size, palette C1-C6, timing of all 6 shots |
| `camera.py` | Perspective camera |
| `drawings.py` | Tree, leaf, fern, mushroom, log, paws, acorn |
| `shots/shot02.py` | Shot 2: forest layout, camera run, lighting |
| `sound.py` | Wind, paw steps, whooshes, plucked tune |
| `render.py` | Motion blur, grain, MP4 encoding |

Built so far: shot 2 of 6.
