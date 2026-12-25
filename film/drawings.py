"""The reusable paper-cut drawings. Each is pure code: curves and palette colours."""
import math
import cairo
from config import C1, C2, C3, C4, C5, C6, mix

HAZE = mix(C5, C4, 0.30)


def fog(depth):
    return 1 - math.exp(-depth / 30)


def poly(ctx, pts):
    if len(pts) > 2:
        ctx.move_to(*pts[0])
        for p in pts[1:]:
            ctx.line_to(*p)
        ctx.close_path()


def linear(x0, y0, x1, y1, stops):
    g = cairo.LinearGradient(x0, y0, x1, y1)
    for o, c, *a in stops:
        g.add_color_stop_rgba(o, *c, a[0] if a else 1)
    return g


def radial(x, y, r, stops):
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    for o, c, *a in stops:
        g.add_color_stop_rgba(o, *c, a[0] if a else 1)
    return g


# ---------------------------------------------------------------- tree
def make_tree(rng, x, z, radius):
    """Random but repeatable description of one tree (world units)."""
    clumps = []
    for i_clump in range(13):
        r = rng.uniform(1.0, 2.1)
        n = 15
        shape = [((r * (1 if i % 2 else .80) * rng.uniform(.88, 1.1)) * math.cos(2 * math.pi * i / n),
                  (r * .72 * (1 if i % 2 else .80) * rng.uniform(.88, 1.1)) * math.sin(2 * math.pi * i / n))
                 for i in range(n)]
        cx, cy = rng.uniform(-3.2, 3.2), rng.uniform(6.0, 12.5)
        if i_clump < 2:                       # always hide the top of the trunk
            cx, cy = rng.uniform(-.4, .4), 12.2 + i_clump * .9
        clumps.append((cx, cy, shape, rng.random(), r))
    clumps.sort(key=lambda c: -c[1])
    return dict(kind="tree", x=x, z=z, r=radius, lean=rng.uniform(-.5, .5),
                clumps=clumps, bark=[(rng.uniform(-.8, .8), rng.uniform(.2, 5), rng.uniform(.5, 1.8),
                                      rng.uniform(-.06, .06)) for _ in range(20)],
                branches=[(rng.uniform(3.2, 7), rng.choice([-1, 1]), rng.uniform(1.4, 2.8)) for _ in range(4)],
                moss=rng.random() < .55, hue=rng.random())


def draw_tree(ctx, t, sx, sy, s, depth, alpha, sun_x):
    f = fog(depth)
    r, H = t["r"], 13
    lit = 1 if sun_x > sx else -1             # which edge faces the sun
    dark, mid = mix(mix(C1, C2, .18), HAZE, f), mix(mix(C1, C2, .75), HAZE, f)
    rim = mix(C4, HAZE, f * .6)
    ctx.save()
    ctx.translate(sx, sy)
    ctx.scale(s, -s)                          # work in world units, y up
    ctx.push_group() if alpha < 1 else None

    def trunk():
        L = t["lean"]
        ctx.move_to(-r * 2.1, -.05)
        ctx.curve_to(-r * 1.2, .12, -r * 1.02, .5, -r, 1.5)
        ctx.line_to(L - r * .55, H)
        ctx.line_to(L + r * .55, H)
        ctx.line_to(r, 1.5)
        ctx.curve_to(r * 1.02, .5, r * 1.25, .14, r * 2.0, -.05)
        ctx.curve_to(r * 1.1, .10, r * .8, .06, r * .5, -.09)
        ctx.curve_to(r * .2, .07, -r * .2, .07, -r * .6, -.10)
        ctx.curve_to(-r * .9, .06, -r * 1.3, .06, -r * 2.1, -.05)
        ctx.close_path()

    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgb(*dark)
    for y, side, length in t["branches"]:
        bx = t["lean"] * y / H
        ctx.set_line_width(r * .32)
        ctx.move_to(bx, y)
        ctx.curve_to(bx + side * length * .4, y + .1, bx + side * length * .7, y + .5, bx + side * length, y + 1.4)
        ctx.stroke()
    trunk()
    ctx.set_source(linear(-r * lit, 0, r * lit, 0, [(0, dark), (.55, mix(dark, mid, .6)), (1, mid)]))
    ctx.fill_preserve()
    ctx.save()
    ctx.clip()
    if depth < 30:
        ctx.set_line_width(max(.035 * r / .5, .8 / s))
        for i, (bx, y, ln, w) in enumerate(t["bark"]):
            ctx.set_source_rgba(*(dark if i % 3 else mix(mid, rim, .25)), .75)
            ctx.move_to(bx * r, y)
            ctx.curve_to(bx * r + w, y + ln * .3, bx * r - w, y + ln * .6, bx * r + w, y + ln)
            ctx.stroke()
    if t["moss"]:
        ctx.set_source(linear(0, 0, 0, 1.7, [(0, mix(C6, HAZE, f), .95), (.5, mix(C6, HAZE, f), .5), (1, C6, 0)]))
        ctx.rectangle(-r * 2.2, -.2, r * 4.4, 2)
        ctx.fill()
    # sunlight catching the edge
    trunk()
    ctx.set_line_width(r * .22)
    ctx.set_source(linear(r * .55 * lit, 0, r * 1.1 * lit, 0, [(0, rim, 0), (1, rim, .95)]))
    ctx.stroke()
    ctx.restore()
    for cx, cy, shape, h, cr in t["clumps"]:
        base = mix(C3, C4, h * .75) if t["hue"] < .72 else mix(C6, C4, h * .55)
        base = mix(mix(base, C2, .22), HAZE, f * .92)
        x0 = cx + t["lean"] * cy / H
        poly(ctx, [(x0 + a, cy + b) for a, b in shape])
        ctx.set_source_rgb(*mix(base, C1, .16 * (1 - f)))
        ctx.fill()
        poly(ctx, [(x0 + a * .74 + lit * cr * .12, cy + b * .74 - cr * .08) for a, b in shape])
        ctx.set_source_rgb(*mix(base, C4, .24))
        ctx.fill()
    if alpha < 1:
        ctx.pop_group_to_source()
        ctx.paint_with_alpha(alpha)
    ctx.restore()


# ---------------------------------------------------------------- leaf
LEAF = [(0, -1), (.28, -.55), (.62, -.62), (.52, -.2), (.95, .05), (.45, .28), (.42, .62),
        (.1, .45), (0, 1.15), (-.1, .45), (-.42, .62), (-.45, .28), (-.95, .05), (-.52, -.2),
        (-.62, -.62), (-.28, -.55)]


def leaf_colour(h):
    return mix(C2, C3, h * 2) if h < .4 else mix(C3, C4, (h - .4) / .6)


def draw_leaf(ctx, x, y, size, rot, flip, colour, vein=True):
    """flip (-1..1) squashes the leaf so it seems to tumble in 3D."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(size * (abs(flip) * .9 + .1), size)
    poly(ctx, LEAF)
    ctx.set_source_rgb(*(colour if flip > 0 else mix(colour, C2, .3)))
    ctx.fill()
    if vein and size > 7:
        ctx.set_line_width(.07)
        ctx.set_source_rgba(*C2, .6)
        for a in ((0, -.8), (.6, 0), (-.6, 0)):
            ctx.move_to(0, .9)
            ctx.line_to(*a)
        ctx.stroke()
    ctx.restore()


# ---------------------------------------------------------------- small plants
def draw_fern(ctx, sx, sy, s, depth, size, seed):
    c = mix(mix(C6, C1, .25), HAZE, fog(depth))
    hi = mix(mix(C6, C4, .45), HAZE, fog(depth))
    ctx.save()
    ctx.translate(sx, sy)
    ctx.scale(s * size, -s * size)
    for i in range(9):
        a = (i - 4) * .3 + .1 * math.sin(seed + i * 2)
        tx, ty = math.sin(a), math.cos(a) * (.75 + .25 * math.sin(seed * 3 + i))
        ctx.move_to(-.05, -.03)
        ctx.curve_to(tx * .2 - .05, ty * .6, tx * .6, ty * .95, tx, ty)
        ctx.curve_to(tx * .6 + .06, ty * .75, tx * .2 + .08, ty * .5, .05, -.03)
        ctx.set_source_rgb(*(hi if i % 3 == 1 else c))
        ctx.fill()
    ctx.restore()


def draw_mushroom(ctx, sx, sy, s, depth, size):
    f = fog(depth)
    ctx.save()
    ctx.translate(sx, sy)
    ctx.scale(s * size, -s * size)
    ctx.rectangle(-.13, -.05, .26, .75)
    ctx.set_source_rgb(*mix(mix(C5, C2, .15), HAZE, f))
    ctx.fill()
    ctx.move_to(-.6, .6)
    ctx.curve_to(-.5, 1.25, .5, 1.25, .6, .6)
    ctx.curve_to(.3, .5, -.3, .5, -.6, .6)
    ctx.set_source_rgb(*mix(C3, HAZE, f))
    ctx.fill()
    ctx.set_source_rgb(*mix(C5, HAZE, f))
    for x, y, r in ((-.25, .8, .07), (.05, .95, .09), (.3, .75, .06)):
        ctx.arc(x, y, r, 0, 7)
        ctx.fill()
    ctx.restore()


def draw_log(ctx, x0, x1, y, r, depth):
    """Fallen trunk across the path, in screen pixels. Links shot 2 to shot 3."""
    f = fog(depth)
    ctx.rectangle(x0, y - r * 2, x1 - x0, r * 2)
    ctx.set_source(linear(0, y - 2 * r, 0, y, [(0, mix(C4, HAZE, f)), (.12, mix(C6, HAZE, f)),
                   (.35, mix(C2, HAZE, f)), (1, mix(C1, HAZE, f))]))
    ctx.fill()
    ctx.set_line_width(max(1, r * .06))
    ctx.set_source_rgba(*C1, .45)
    for i in range(5):
        yy = y - r * (.3 + i * .28)
        ctx.move_to(x0 + r * i, yy)
        ctx.line_to(x1 - r * (5 - i) * .7, yy + r * .05)
        ctx.stroke()
    ctx.save()
    ctx.translate(x0, y - r)
    ctx.scale(.45, 1)
    for k, c in ((1, C2), (.82, mix(C5, C2, .25)), (.55, mix(C5, C2, .45)), (.3, mix(C5, C2, .25))):
        ctx.arc(0, 0, r * k, 0, 7)
        ctx.set_source_rgb(*mix(c, HAZE, f))
        ctx.fill()
    ctx.restore()


# ---------------------------------------------------------------- hero: paws and acorn
def draw_paw(ctx, x, y, side, spread):
    """One furry forearm coming from the bottom corner. side: -1 left, 1 right."""
    fur, lightfur, shade = mix(C2, C3, .42), mix(C3, C4, .45), mix(C2, C1, .45)
    ax, ay = 640 + side * 400, 940                      # elbow, below the frame
    ang = math.atan2(y - ay, x - ax) + math.pi / 2
    length = math.hypot(x - ax, y - ay)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ang)
    ctx.scale(side, 1)                                  # mirrored; -x is inside
    # forearm with a zigzag fur edge
    left, right, n = [], [], 13
    for i in range(n + 1):
        k = i / n
        w = 37 + 45 * k
        tuft = 7 if i % 2 else 0
        left.append((-w - tuft, 18 + k * length))
        right.append((w + tuft, 18 + k * length))
    poly(ctx, left + right[::-1])
    ctx.set_source(linear(-70, 0, 70, 0, [(0, lightfur), (.3, fur), (1, shade)]))
    ctx.fill()
    ctx.set_line_width(3)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for i in range(26):
        fx = -30 + (i * 37 % 62)
        fy = 45 + i * 13
        ctx.set_source_rgba(*(lightfur if i % 2 else shade), .55)
        ctx.move_to(fx, fy)
        ctx.line_to(fx + 3, fy + 17)
        ctx.stroke()
    # four toes with claws, outer ones first
    for a, ln in ((-1.5, 38), (1.5, 38), (-.5, 53), (.5, 53)):
        ctx.save()
        ctx.translate(a * 21, 4)
        ctx.rotate(a * .20 * spread)
        ctx.move_to(-6, -ln + 4)
        ctx.curve_to(-6, -ln - 12, 0, -ln - 20, 3, -ln - 26)
        ctx.curve_to(7, -ln - 14, 7, -ln - 6, 6, -ln + 4)
        ctx.set_source_rgb(*C1)
        ctx.fill()
        ctx.set_line_width(25)
        ctx.set_source_rgb(*shade)
        ctx.move_to(0, 6)
        ctx.line_to(0, -ln + 9)
        ctx.stroke()
        ctx.set_line_width(20)
        ctx.set_source_rgb(*mix(fur, C3, .25))
        ctx.move_to(-1, 6)
        ctx.line_to(-1, -ln + 9)
        ctx.stroke()
        ctx.set_line_width(5)
        ctx.set_source_rgba(*lightfur, .8)
        ctx.move_to(-5, -5)
        ctx.line_to(-5, -ln + 9)
        ctx.stroke()
        ctx.restore()
    ctx.save()
    ctx.scale(1, .82)
    ctx.arc(0, 22, 45, 0, 7)
    ctx.restore()
    ctx.set_source(radial(-14, 2, 66, [(0, mix(fur, C4, .35)), (.55, fur), (1, mix(fur, shade, .6))]))
    ctx.fill()
    ctx.restore()


def draw_acorn(ctx, x, y, size, rot):
    """Acorn lying sideways: cap on the left, nut on the right."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(size, size)
    ctx.move_to(-.25, -.62)                              # nut
    ctx.curve_to(.45, -.70, .95, -.42, 1.12, -.08)
    ctx.curve_to(1.2, -.05, 1.27, -.03, 1.29, 0)
    ctx.curve_to(1.27, .03, 1.2, .05, 1.12, .08)
    ctx.curve_to(.95, .42, .45, .70, -.25, .62)
    ctx.close_path()
    ctx.set_source(linear(0, -.68, 0, .66, [(0, mix(C4, C3, .25)), (.3, mix(C3, C2, .4)), (.75, C2), (1, mix(C2, C1, .6))]))
    ctx.fill()
    ctx.set_line_width(.025)
    ctx.set_source_rgba(*C1, .22)
    for k in (-.3, 0, .3):
        ctx.move_to(-.1, k * 1.4)
        ctx.curve_to(.5, k * 1.4, .9, k * .7, 1.1, k * .2)
        ctx.stroke()
    ctx.set_line_width(.09)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgba(*C5, .85)
    ctx.move_to(.2, -.44)
    ctx.curve_to(.45, -.44, .62, -.36, .74, -.27)
    ctx.stroke()
    ctx.set_line_width(.15)                              # stem
    ctx.set_source_rgb(*mix(C2, C1, .5))
    ctx.move_to(-.8, 0)
    ctx.curve_to(-.95, 0, -1.02, -.06, -1.08, -.16)
    ctx.stroke()
    ctx.move_to(-.02, -.70)                              # cap
    ctx.curve_to(-.6, -.86, -.92, -.4, -.92, 0)
    ctx.curve_to(-.92, .4, -.6, .86, -.02, .70)
    ctx.curve_to(.10, .3, .10, -.3, -.02, -.70)
    ctx.set_source(linear(0, -.8, 0, .8, [(0, mix(C2, C4, .55)), (.4, C2), (1, C1)]))
    ctx.fill_preserve()
    ctx.save()
    ctx.clip()
    ctx.set_line_width(.035)
    ctx.set_source_rgba(*C1, .55)
    for i in range(-8, 12):                              # cross-hatched scales
        for d in (-1, 1):
            ctx.move_to(-1 + i * .2, -.9 * d)
            ctx.line_to(-1 + i * .2 + .9, .9 * d)
    ctx.stroke()
    ctx.restore()
    ctx.restore()
