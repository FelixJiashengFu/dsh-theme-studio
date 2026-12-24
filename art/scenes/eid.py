import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(9)
reset(SPP, W, H)
cam = camera((0, -15, 1.75), (0, 0, 3.05), 38, 0.9, 11.6)
AIR = (0.86, 0.60, 0.48) if DAY else (0.018, 0.060, 0.078)
# --- sky with a slim crescent
sky, u, v = sky_canvas(
    [(0, (1.0, 0.62, 0.42)), (0.36, (1.0, 0.66, 0.50)), (0.55, (0.78, 0.66, 0.66)), (1, (0.30, 0.50, 0.62))]
    if DAY
    else [
        (0, (0.10, 0.20, 0.21)),
        (0.34, (0.060, 0.145, 0.165)),
        (0.60, (0.014, 0.050, 0.075)),
        (1, (0.004, 0.014, 0.028)),
    ]
)
if not DAY:
    add_stars(sky, rng, 1500, 0.36, 0.13)
cx, cy, R = 0.655, 0.745, 0.118
X, Y = (u - cx) * 16 / 9, v - cy
d1 = np.hypot(X, Y)
d2 = np.hypot(X + 0.043, Y - 0.026)
add_glow(sky, u, v, cx, cy, 0.17, (1.0, 0.80, 0.50), 0.10 if DAY else 0.20)
al = (np.clip((R - d1) * 500, 0, 1) * np.clip((d2 - R * 0.90) * 500, 0, 1))[..., None]
sky = (
    sky * (1 - al)
    + al
    * np.array([1.15, 1.02, 0.86] if DAY else [1.05, 0.84, 0.52])
    * (0.82 + 0.36 * fbm(u * 60, v * 34, 4, 5))[..., None]
)
backdrop(sky, cam, 120)


# --- dunes: long wind-combed ridges
def dune(x, y):
    w = x * 0.16 + 0.9 * np.sin(y * 0.09 + 1.3) + y * 0.035
    s = w - np.floor(w)
    up, dn = (np.clip(s, 0, 1) / 0.68) ** 1.5, (np.clip(1 - s, 0, 1) / 0.32) ** 1.1
    h = np.clip(0.5 + 0.5 * (dn - up) / 0.16, 0, 1)
    crest = dn * (1 - h) + up * h - 0.16 * h * (1 - h)
    return (
        -0.55
        + 1.15 * crest * (0.55 + 0.6 * vnoise(x * 0.06, y * 0.06, 4))
        + 0.013 * np.sin((x * 0.8 + y * 2.4) * 2.6 + 3 * fbm(x * 0.3, y * 0.3, 3, 3)) * np.clip(1.15 - crest, 0, 1)
        + np.clip((y - 6) / 40, 0, 1) * 1.0
        - np.clip(1 - np.abs(x) / 9, 0, 1) * 0.35
    )


m = Mat('sand')
b = m.bsdf(
    (
        m.mixc(m.noise(0.35, 4), (0.80, 0.47, 0.28), (0.92, 0.60, 0.38))
        if DAY
        else m.mixc(m.noise(0.35, 4), (0.36, 0.25, 0.17), (0.50, 0.36, 0.24))
    ),
    0.88,
    Specular_IOR_Level=0.2,
)
m.put(b.inputs['Normal'], m.bump(m.noise(60, 4), 0.25, 0.01))
SAND = m.done(m.fog(b, AIR, 0.020, 12))
grid('dunes', -40, 40, -14, 60, 1300 if W > 1200 else 560, 1200 if W > 1200 else 520, dune, SAND)
# --- the mosque, far off
m = Mat('stone')
STONE = m.done(m.fog(m.bsdf((0.92, 0.80, 0.70) if DAY else (0.34, 0.44, 0.46), 0.8), AIR, 0.020, 12))
GOLD = gilt()
WIN = None


def lattice():
    """Pierced screens in the arches: a diamond lattice against a warm hall."""
    m = Mat('win')
    p = m.n('SeparateXYZ', Vector=m.n('NewGeometry').outputs['Position'])
    x, z = p.outputs['X'], p.outputs['Z']
    bars = [
        m.math('ABSOLUTE', m.math('SINE', m.math('MULTIPLY', m.math(op, x, z), 17.0))) for op in ('ADD', 'SUBTRACT')
    ]
    line = m.math('MULTIPLY', m.math('SUBTRACT', m.math('MAXIMUM', *bars), 0.90), 14.0, clamp=True)
    up = m.math('MULTIPLY', m.math('SUBTRACT', z, 0.1), 0.55, clamp=True)
    hall = (
        m.mixc(up, (0.66, 0.36, 0.15), (0.24, 0.125, 0.065)) if DAY else m.mixc(up, (4.6, 2.5, 0.85), (2.6, 1.15, 0.30))
    )
    return m.done(m.emit(m.mixc(line, hall, (0.88, 0.66, 0.44) if DAY else (0.40, 0.16, 0.045)), 1.0))


WIN = lattice()


def dome(x, y, z, r, k=1.0):
    lathe(
        [
            (r * 1.02, 0),
            (r * 1.10, r * 0.30),
            (r * 1.02, r * 0.72),
            (r * 0.70, r * 1.16),
            (r * 0.26, r * 1.44),
            (0.02, r * 1.66),
        ],
        STONE,
        (x, y, z),
    )
    lathe(
        [
            (0.0, 0),
            (0.05 * r, 0.02 * r),
            (0.09 * r, 0.10 * r),
            (0.03 * r, 0.18 * r),
            (0.06 * r, 0.26 * r),
            (0.012 * r, 0.34 * r),
            (0, 0.52 * r),
        ],
        GOLD,
        (x, y, z + r * 1.62),
        dense=3,
    )


def block(x, y, z, sx, sy, sz):
    V = [(x + a * sx, y + b_ * sy, z + c * sz) for c in (0, 1) for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    obj('b', mesh('b', V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], STONE, False))


def arch(x, y, z, w, h):
    t = np.linspace(0, np.pi, 24)
    L = np.concatenate(
        [[[x + w, z]], np.stack([x + w * np.cos(t), z + h * 0.55 + h * 0.45 * np.sin(t) ** 0.8], -1), [[x - w, z]]]
    )
    sheet('arch', [L], WIN, y, 0.01, 0)
    wire(L, GOLD, y - 0.02, 0.014 if w > 0.12 else 0.008)


def minaret(x, y, h, r=0.32):
    lathe(
        [
            (r * 1.3, 0),
            (r * 1.3, 0.5),
            (r, 0.6),
            (r * 0.92, h * 0.62),
            (r * 1.5, h * 0.64),
            (r * 1.5, h * 0.665),
            (r * 0.74, h * 0.67),
            (r * 0.70, h * 0.84),
            (r * 1.15, h * 0.85),
            (r * 1.15, h * 0.868),
            (r * 0.55, h * 0.875),
            (r * 0.60, h * 0.91),
            (r * 0.34, h * 0.965),
            (0.01, h * 1.02),
        ],
        STONE,
        (x, y, -0.4),
        dense=0,
    )


mx, my = -1.1, 30
block(mx, my, -1, 4.6, 3, 3.6)
block(mx - 5.6, my + 0.4, -1, 1.7, 2.4, 2.9)
block(mx + 5.6, my + 0.4, -1, 1.7, 2.4, 2.9)
lathe([(2.35, 0), (2.35, 0.9), (2.2, 0.95)], STONE, (mx, my, 2.6), dense=0)
dome(mx, my, 3.45, 2.15)
[dome(mx + q, my - 0.8, 2.6, 0.85) for q in (-3.4, 3.4)]
[dome(mx + q, my, 1.9, 0.95) for q in (-5.6, 5.6)]
[minaret(mx + q, my - 2.2, h) for q, h in ((-7.6, 8.6), (7.6, 8.6), (-4.5, 7.4), (4.5, 7.4))]
arch(mx, my - 3.03, -0.2, 0.85, 2.3)
[arch(mx + q, my - 3.03, -0.1, 0.38, 1.35) for q in (-3.3, -2.15, 2.15, 3.3)]
[arch(mx + q, my - 2.03, -0.1, 0.32, 1.1) for q in (-6.4, -5.6, -4.8, 4.8, 5.6, 6.4)]
[arch(mx + np.sin(a) * 2.36, my - np.cos(a) * 2.36, 2.85, 0.13, 0.42) for a in np.linspace(-1.1, 1.1, 7)]
# --- pierced brass lanterns
BRASS = gilt('brass', 0.22, (0.95, 0.56, 0.20))


def star8(cx, cz, r, k=0.62):
    a = np.linspace(0, TAU, 16, endpoint=False) + np.pi / 8
    q = np.where(np.arange(16) % 2, 1, k) * r
    return np.stack([cx + q * np.cos(a), cz + q * np.sin(a)], -1)


def diamond(cx, cz, r):
    return np.array([(cx + r, cz), (cx, cz + r), (cx - r, cz), (cx, cz - r)])


def fanous(x, y, z, k, spin=0.2, watts=70, hang=False):
    e = link(bpy.data.objects.new('e', None))
    e.location = (x, y, z)
    e.scale = (k,) * 3
    e.rotation_euler = (0, 0, spin)
    hw = 0.286
    for s in range(6):
        w0, w1 = hw * 0.80, hw
        z0, z1 = 0.30, 1.42
        frame = np.array(
            [
                (-w0, z0),
                (w0, z0),
                (w1, z0 + 0.28),
                (w1, z1 - 0.16),
                (w0, z1),
                (-w0, z1),
                (-w1, z1 - 0.16),
                (-w1, z0 + 0.28),
            ]
        )
        holes = []
        for j in range(5):
            for i in (-1, 0, 1):
                if j in (0, 4) and i:
                    continue
                holes.append(star8(i * 0.172, 0.455 + j * 0.202, 0.078))
        for j in range(4):
            for i in (-0.5, 0.5):
                holes.append(diamond(i * 0.172, 0.556 + j * 0.202, 0.036))
        o = sheet('panel', [frame] + holes, BRASS, -hw * np.sqrt(3), 0.008, 0.004)
        o.parent = bpy.data.objects.new('s', None)
        link(o.parent)
        o.parent.parent = e
        o.parent.rotation_euler = (0, 0, s * np.pi / 3)
        a = (s + 0.5) * np.pi / 3
        c, q = np.cos(a), np.sin(a)
        t = tube(
            [(c * R_, q * R_, z_) for R_, z_ in [(0.49, 0.28), (0.578, 0.58), (0.578, 1.26), (0.49, 1.44)]],
            BRASS,
            0.020,
        )
        t.parent = e
    for prof in (
        [
            (0, 0),
            (0.44, 0),
            (0.50, 0.05),
            (0.46, 0.10),
            (0.36, 0.16),
            (0.42, 0.23),
            (0.54, 0.30),
            (0.52, 0.33),
            (0, 0.33),
        ],
        [
            (0.56, 1.40),
            (0.58, 1.44),
            (0.50, 1.48),
            (0.46, 1.56),
            (0.50, 1.70),
            (0.44, 1.90),
            (0.24, 2.08),
            (0.09, 2.20),
            (0.07, 2.28),
            (0.12, 2.34),
            (0.07, 2.41),
            (0.02, 2.46),
            (0, 2.47),
        ],
    ):
        o = lathe(prof, BRASS, dense=4, segs=72)
        o.parent = e
    r = tube(
        [(0.11 * np.cos(a), 0, 2.56 + 0.11 * np.sin(a)) for a in np.linspace(0, TAU, 40, endpoint=False)],
        BRASS,
        0.016,
        True,
    )
    r.parent = e
    if hang:
        t = tube([(0, 0, 2.66), (0, 0, 14)], BRASS, 0.010)
        t.parent = e
    flame((x, y, z + 0.62 * k), 0.30 * k, 0)
    point((x, y, z + 0.84 * k), (1.0, 0.55, 0.20), watts * k * k, 0.012)


gz = lambda x, y: float(dune(np.array([float(x)]), np.array([float(y)]))[0])
fanous(-4.75, -1.2, gz(-4.75, -1.2) - 0.04, 1.12, 0.25, 330 if not DAY else 90)
fanous(-2.95, -2.3, gz(-2.95, -2.3) - 0.03, 0.62, 0.6, 330 if not DAY else 90)
fanous(5.75, -0.6, 3.55, 0.74, 0.1, 60, True)
fanous(4.35, 1.8, 5.05, 0.52, 0.5, 60, True)
if DAY:
    sun((0.55, 0.62, -0.30), (1.0, 0.66, 0.42), 3.6, 0.02)
    world((0.46, 0.50, 0.62), 1.0)
else:
    sun((-0.72, 0.20, -0.42), (0.50, 0.74, 1.0), 0.95, 0.03)
    world((0.016, 0.042, 0.058), 1.0)
finish_scene(OUT)
