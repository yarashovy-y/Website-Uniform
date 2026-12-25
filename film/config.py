"""Shared numbers for THE LAST ACORN. Every shot reads from here."""
WIDTH, HEIGHT, FPS, DURATION, SEED = 1280, 720, 24, 30, 7

PALETTE = {
    "C1": "#2B1B17",  # Night Bark
    "C2": "#7A4425",  # Chestnut
    "C3": "#D9622B",  # Ember Orange
    "C4": "#F2A93B",  # Golden Leaf
    "C5": "#F6E3BE",  # Misty Cream
    "C6": "#5B6B3A",  # Moss Green
}

# number: (name, start_second, length_seconds)
SHOTS = {
    1: ("find", 0.0, 4.0),
    2: ("run", 4.0, 6.0),
    3: ("log", 10.0, 5.0),
    4: ("shadow", 15.0, 5.0),
    5: ("climb", 20.0, 5.0),
    6: ("hide", 25.0, 5.0),
}

BOUNDS_PER_SECOND = 3   # running rhythm, shared by camera, paws and sound


def _rgb(h):
    return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))


C1, C2, C3, C4, C5, C6 = (_rgb(PALETTE[f"C{i}"]) for i in range(1, 7))


def mix(a, b, t):
    """Blend colour a toward colour b. All in-between tones come from here."""
    return tuple(x + (y - x) * t for x, y in zip(a, b))
