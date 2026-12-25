"""SHOT 2 - THE RUN. Starts 4.0 s, lasts 6.0 s. Fast dolly, 3 bounds per second."""
import math
import cairo
import numpy as np
from config import (WIDTH, HEIGHT, SEED, SHOTS, BOUNDS_PER_SECOND as BPS,
                    C1, C2, C3, C4, C5, C6, mix)
from camera import Camera, NEAR
import drawings as d

LENGTH = SHOTS[2][2]
SPEED = 10.0            # world units per second at full run
VIEW = 62.0             # how far we can see
LOG_Z = 66.0            # the log of shot 3 comes into view at the end
SUN_YAW = 0.10
SHADOW = (-.62, -1.0)   # direction that shadows fall on the ground
rng = np.random.default_rng(SEED)


def path_x(z):
    return 1.6 * math.sin(z * .16) + .9 * math.sin(z * .07 + 1)


def travelled(t):
    """Distance at time t: quick acceleration, then steady run."""
    return SPEED * (t - .35 * (1 - math.exp(-t / .5)))


def camera_at(t):
    z = travelled(t)
    hop = math.sin(math.pi * ((t * BPS) % 1))           # 0 on landing, 1 in the air
    sway = math.sin(math.pi * BPS * t)
    slope = (path_x(z + 4) - path_x(z + 1)) / 3
    turn = path_x(z + 5) - 2 * path_x(z + 2) + path_x(z - 1)
    return Camera(path_x(z) + .10 * sway, .62 + .26 * hop, z, yaw=math.atan(slope) * .85,
                  pitch=16 * math.cos(2 * math.pi * BPS * t), roll=.016 * sway + turn * .045)


# ---- build the forest once, from the fixed seed ----
def _build():
    trees, plants, z = [], [], 1.5
    while z < LOG_Z + VIEW:
        for side in (-1, 1):
            gap = rng.uniform(1.7, 3.4) if rng.random() < .55 else rng.uniform(3.4, 7)
            r = rng.uniform(.28, .62)
            trees.append(d.make_tree(rng, path_x(z) + side * (gap + r), z + rng.uniform(-.8, .8), r))
            if rng.random() < .8:
                trees.append(d.make_tree(rng, path_x(z) + side * rng.uniform(8, 26), z + rng.uniform(-1, 1),
                                         rng.uniform(.35, .75)))
        z += rng.uniform(2.0, 3.2)
    trees = [t for t in trees if not (abs(t["z"] - LOG_Z) < 1.5 and abs(t["x"] - path_x(LOG_Z)) < 6)]
    for _ in range(420):
        z = rng.uniform(1, LOG_Z + VIEW)
        x = path_x(z) + rng.choice([-1, 1]) * (1.35 + rng.exponential(2.2))
        kind = "mushroom" if rng.random() < .16 else "fern"
        size = rng.uniform(.16, .34) if kind == "mushroom" else rng.uniform(.3, .75)
        plants.append(dict(kind=kind, x=x, z=z, size=size, seed=rng.uniform(0, 9)))
    n = 6500
    gz = rng.uniform(0, LOG_Z + 32, n)
    gx = np.array([path_x(v) for v in gz]) + rng.normal(0, 3.4, n)
    ground = list(zip(gx, gz, rng.uniform(.05, .125, n), rng.uniform(0, 6.3, n), rng.random(n)))
    falling = []
    for _ in range(620):
        z = rng.uniform(1, LOG_Z + 26)
        falling.append(dict(kind="leaf", x0=path_x(z) + rng.normal(0, 3.2), z0=z, y0=rng.uniform(0, 5),
                            size=rng.uniform(.06, .12), v=rng.uniform(.5, 1.0), p=rng.uniform(0, 6.3),
                            spin=rng.uniform(2, 6), h=rng.uniform(.25, 1)))
    # leaves kicked up from each landing
    kicked = []
    for b in range(int(LENGTH * BPS) + 1):
        t0 = b / BPS
        for _ in range(9):
            z = travelled(t0) + rng.uniform(1.3, 2.4)
            kicked.append(dict(t0=t0, x=path_x(z) + rng.normal(0, .5), z=z, vx=rng.normal(0, 1.3),
                               vy=rng.uniform(1.4, 3.0), vz=rng.uniform(4, 9), size=rng.uniform(.045, .085),
                               p=rng.uniform(0, 6.3), h=rng.random()))
    return trees, plants, ground, falling, kicked


TREES, PLANTS, GROUND, FALLING, KICKED = _build()
HILLS = [[(rng.uniform(.5, 1), rng.uniform(.6, 1.4)) for _ in range(140)] for _ in range(3)]
RAYS = [(rng.uniform(-2.9, .1), rng.uniform(.03, .10), rng.uniform(.4, 1), rng.uniform(0, 6)) for _ in range(15)]


def _sky(ctx, cam, sun_x):
    h = cam.horizon
    ctx.set_source(d.linear(0, h - 420, 0, h + 20, [(0, mix(C4, C3, .30)), (.45, mix(C4, C5, .45)), (1, C5)]))
    ctx.paint()
    ctx.set_source(d.radial(sun_x, h - 70, 520, [(0, mix(C5, (1, 1, 1), .55)), (.10, C5), (.35, C5, .6), (1, C4, 0)]))
    ctx.paint()
    # three layers of far-away forest that only slide as we turn
    for i, layer in enumerate(HILLS):
        col = mix(mix(C3, C6, .35 + .1 * i), d.HAZE, .80 - i * .13)
        step = 46 + 12 * i
        x = -cam.yaw * cam.focal * 1.0 - len(layer) * step / 2 + WIDTH / 2
        ctx.set_source_rgb(*col)
        for a, b in layer:
            if -150 < x < WIDTH + 150:
                r, top = 34 * b + 8 * i, (150 - 32 * i) * a
                ctx.arc(x, h - top, r, 0, 7)
                ctx.arc(x + r * .7, h - top * .65, r * .9, 0, 7)
                ctx.fill()
                ctx.rectangle(x - r * .9, h - top * .62, r * 2.2, top * .62 + 40)
                ctx.fill()
            x += step


def _ground(ctx, cam):
    h = cam.horizon
    ctx.rectangle(-300, h, WIDTH + 600, HEIGHT + 400)
    ctx.set_source(d.linear(0, h, 0, HEIGHT + 60, [(0, mix(mix(C3, C6, .5), d.HAZE, .58)), (.10, mix(C3, d.HAZE, .42)),
                   (.38, mix(C3, C2, .38)), (1, mix(C2, C1, .22))]))
    ctx.fill()
    zs = [cam.z + v for v in (0, .5, 1, 1.5, 2, 2.6, 3.3, 4, 5, 6, 7.5, 9, 11, 13, 16, 20, 25, 31, 38, 46, 56)]
    for width, col, a in ((1.35, C2, .30), (1.05, mix(C4, C2, .38), .55), (.60, mix(C4, C5, .2), .28)):
        left = [(path_x(z) - width - .16 * math.sin(z * 2.3), z) for z in zs]
        right = [(path_x(z) + width + .16 * math.sin(z * 1.9 + 1), z) for z in zs]
        d.poly(ctx, cam.ground_poly(left + right[::-1]))
        ctx.set_source_rgba(*col, a)
        ctx.fill()
    for x, z, size, rot, hue in GROUND:
        vx, dep = cam.view(x, z)
        if not NEAR + .15 < dep < 30 or abs(vx) > dep * 1.25 + .5:
            continue
        sx, sy = cam.screen(vx, 0, dep)
        s = cam.focal * size / dep
        ctx.save()
        ctx.translate(sx, sy)
        ctx.scale(1, min(.75, .15 + cam.y / dep))       # lies flat on the ground
        d.draw_leaf(ctx, 0, 0, s, rot, 1, mix(mix(d.leaf_colour(hue), C2, .15), d.HAZE, d.fog(dep)), s > 14)
        ctx.restore()
    # long tree shadows falling toward us: running through them flickers the light
    for t in TREES:
        if -2 < t["z"] - cam.z < 44:
            r, n = t["r"], 15
            x1, z1 = t["x"] + SHADOW[0] * n, t["z"] + SHADOW[1] * n
            pts = cam.ground_poly([(t["x"] - r, t["z"]), (t["x"] + r, t["z"]), (x1 + r * 1.3, z1), (x1 - r * 1.3, z1)])
            if len(pts) > 2:
                d.poly(ctx, pts)
                ctx.set_source_rgba(*C1, .30 * (1 - d.fog(max(0, t["z"] - cam.z))))
                ctx.fill()


def _uprights(ctx, cam, t, sun_x):
    items = []
    for o in TREES + PLANTS:
        vx, dep = cam.view(o["x"], o["z"])
        margin = 4.5 if o["kind"] == "tree" else 1
        if NEAR + .25 < dep < (VIEW if o["kind"] == "tree" else 34) and abs(vx) < dep * 1.15 + margin:
            items.append((dep, vx, 0, o))
    for o in FALLING:
        y = (o["y0"] - o["v"] * t) % 5
        x = o["x0"] + .35 * math.sin(t * 1.7 + o["p"])
        vx, dep = cam.view(x, o["z0"])
        if .7 < dep < 26 and abs(vx) < dep * 1.15:
            items.append((dep, vx, y, o))
    for o in KICKED:
        a = t - o["t0"]
        if 0 < a < 1:
            y = o["vy"] * a - 2.6 * a * a
            vx, dep = cam.view(o["x"] + o["vx"] * a, o["z"] + o["vz"] * a)
            if y > 0 and dep > .6:
                items.append((dep, vx, y, dict(kind="leaf", size=o["size"], p=o["p"], spin=11, h=o["h"])))
    vx, dep = cam.view(path_x(LOG_Z), LOG_Z)
    if .5 < dep < VIEW:
        items.append((dep, vx, 0, dict(kind="log")))
    items.sort(key=lambda i: -i[0])
    for dep, vx, y, o in items:
        sx, sy = cam.screen(vx, y, dep)
        s, k = cam.focal / dep, o["kind"]
        if k == "tree":
            d.draw_tree(ctx, o, sx, sy, s, dep, min(1, (VIEW - dep) / 12), sun_x)
        elif k == "fern":
            d.draw_fern(ctx, sx, sy, s, dep, o["size"], o["seed"])
        elif k == "mushroom":
            d.draw_mushroom(ctx, sx, sy, s, dep, o["size"])
        elif k == "log":
            d.draw_log(ctx, sx - 3.4 * s, sx + 4.2 * s, sy, .42 * s, dep)
        else:
            d.draw_leaf(ctx, sx, sy, o["size"] * s, o["p"] + t * o["spin"] * .5, math.sin(t * o["spin"] + o["p"]),
                        mix(d.leaf_colour(o["h"]), d.HAZE, d.fog(dep) * .8))


def _light(ctx, cam, t, sun_x):
    sy = cam.horizon - 70
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_SCREEN)
    ctx.set_source(d.radial(sun_x, sy, 640, [(0, C5, .55), (.18, C4, .24), (.55, C3, .05), (1, C3, 0)]))
    ctx.paint()
    for a, w, power, ph in RAYS:
        k = power * (.6 + .4 * math.sin(t * 1.3 + ph)) * .17
        d.poly(ctx, [(sun_x, sy)] + [(sun_x + 1500 * math.cos(b), sy - 1500 * math.sin(-b)) for b in (a - w, a + w)])
        ctx.set_source(d.radial(sun_x, sy, 900, [(0, C5, k), (1, C4, 0)]))
        ctx.fill()
    ctx.restore()


def _smooth(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


def _paw_position(phase, side):
    """phase 0 = landing. Push back out of frame, then reach forward again."""
    p = phase % 1
    if p < .42:                                         # on the ground, sliding under us
        k = p / .42
        return 640 + side * (225 + 70 * k), 560 + 330 * k ** 1.25
    k = (p - .42) / .58                                 # in the air, reaching
    return 640 + side * (295 - 70 * _smooth(k)), 890 - 380 * _smooth(k * 1.25) + 50 * _smooth(k * 5 - 4)


def draw(ctx, t):
    """Draw the shot at local time t (seconds from the start of the shot)."""
    cam = camera_at(t)
    sun_x = WIDTH / 2 + cam.focal * math.tan(SUN_YAW - cam.yaw)
    ctx.save()
    ctx.translate(WIDTH / 2, HEIGHT / 2)
    ctx.rotate(cam.roll)
    ctx.scale(1.04, 1.04)
    ctx.translate(-WIDTH / 2, -HEIGHT / 2)
    _sky(ctx, cam, sun_x)
    _ground(ctx, cam)
    _uprights(ctx, cam, t, sun_x)
    _light(ctx, cam, t, sun_x)
    ctx.restore()
    for side, lag in ((1, .07), (-1, 0)):
        x, y = _paw_position(t * BPS - lag, side)
        d.draw_paw(ctx, x, y, side, 1.5 if (t * BPS - lag) % 1 < .3 else .8)
    beat = t * BPS * 2 * math.pi
    d.draw_acorn(ctx, 632 + 5 * math.sin(beat / 2), 672 + 9 * math.cos(beat - .7), 112, -.13 + .035 * math.sin(beat - .4))
    ctx.set_source(d.radial(WIDTH / 2, HEIGHT / 2, 830, [(0, C1, 0), (.62, C1, 0), (1, C1, .62)]))
    ctx.paint()


# ---- facts the sound needs, so picture and audio always match ----
def footfalls():
    return [b / BPS for b in range(int(LENGTH * BPS))]


def passes():
    """(time, pan -1..1, strength) each time a near trunk whips past."""
    out = []
    for tr in TREES:
        for i in range(int(LENGTH * 48)):
            if travelled(i / 48) >= tr["z"]:
                dx = tr["x"] - path_x(tr["z"])
                if abs(dx) < 4:
                    out.append((i / 48, math.copysign(.8, dx), 1.6 / abs(dx)))
                break
    return out
