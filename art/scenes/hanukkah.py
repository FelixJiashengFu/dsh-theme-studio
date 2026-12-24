import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(8)
reset(SPP, W, H)
cam = camera((0, -13.2, 2.35), (0, 0, 2.18), 50, 0.20, 13.2)
# --- blue hour beyond the glass: snow, hills, and small lights falling out of focus
sky, u, v = sky_canvas(
    [(0, (0.72, 0.80, 0.96)), (0.40, (0.82, 0.87, 0.98)), (0.60, (0.70, 0.80, 0.97)), (1, (0.42, 0.60, 0.92))]
    if DAY
    else [
        (0, (0.12, 0.22, 0.46)),
        (0.36, (0.105, 0.20, 0.44)),
        (0.60, (0.035, 0.080, 0.24)),
        (1, (0.010, 0.026, 0.100)),
    ]
)
for k, (yb, amp, c) in enumerate(
    [
        (0.44, 0.16, (0.62, 0.72, 0.90) if DAY else (0.055, 0.105, 0.25)),
        (0.36, 0.12, (0.74, 0.82, 0.95) if DAY else (0.085, 0.15, 0.32)),
        (0.25, 0.10, (0.90, 0.94, 1.0) if DAY else (0.15, 0.24, 0.45)),
    ]
):
    e = yb + amp * (fbm(u * 2.6 + k * 7, u * 0, 6 + k, 4) - 0.5)
    a = np.clip((e - v) * 120, 0, 1)[..., None]
    sky[:] = sky * (1 - a) + a * np.array(c)
for _ in range(74):
    x, y = rng.uniform(0, 1), 0.22 + 0.17 * rng.random()
    add_glow(
        sky,
        u,
        v,
        x,
        y,
        0.0042 + 0.003 * rng.random(),
        (1.0, 0.60, 0.26) if rng.random() < 0.8 else (0.7, 0.85, 1.0),
        5 if not DAY else 2.4,
        power=2,
    )
if not DAY:
    add_stars(sky, rng, 260, 0.5, 0.22)
backdrop(sky, cam, 40)
SILVER = (
    lambda m: m.done(
        (lambda b: (m.put(b.inputs['Normal'], m.bump(m.noise(22, 5), 0.10, 0.01)), b)[1])(
            m.bsdf((0.86, 0.90, 0.98), m.math('ADD', 0.13, m.math('MULTIPLY', m.noise(6, 5), 0.16)), Metallic=1.0)
        )
    )
)(Mat('silver'))
GOLD = gilt()
if DAY:
    SILVER, GOLD = gilt('leaf', 0.16, (1.0, 0.62, 0.22), 0.06), SILVER
# --- window: slim painted muntins with snow resting on them
FRAME = one(lambda m: m.bsdf((0.86, 0.89, 0.95) if DAY else (0.070, 0.105, 0.20), 0.5), 'frame')
SN = one(lambda m: m.bsdf((0.92, 0.95, 1.0), 0.7, Subsurface_Weight=0.3, Subsurface_Scale=0.05), 'sn')


def bar(x0, x1, z0, z1, y=2.2, d=0.10, mat=FRAME):
    y = y - 0.03 * (x1 - x0 > 5)
    d = d + 0.01 * (x1 - x0 > 5)
    V = [(x, y_, z) for z in (z0, z1) for x, y_ in ((x0, y - d), (x1, y - d), (x1, y + d), (x0, y + d))]
    o = obj(
        'bar',
        mesh(
            'bar', V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], mat, False
        ),
    )
    b = o.modifiers.new('b', 'BEVEL')
    b.width = 0.02
    b.segments = 3


for x in (-4.95, -1.65, 1.65, 4.95):
    bar(x - 0.055, x + 0.055, -0.2, 8)
for z in (1.05, 3.95, 6.85):
    bar(-9, 9, z - 0.05, z + 0.05)
    xs = np.linspace(-9, 9, 700)
    hgt = (
        0.045
        + 0.075 * fbm(xs * 1.4, xs * 0 + z, 5, 4)
        + 0.10 * np.exp(-((np.abs(((xs + 1.65) % 3.3) - 0) / 0.22) ** 1.2))
        + 0.10 * np.exp(-((np.abs(3.3 - ((xs + 1.65) % 3.3)) / 0.22) ** 1.2))
    )
    sheet(
        'snow',
        [np.concatenate([np.stack([xs, z + 0.05 + hgt], -1), [[9, z + 0.04], [-9, z + 0.04]]])],
        SN,
        2.42,
        0.09,
        0.02,
    )
# --- sill of pale marble
m = Mat('marble')
n = m.noise(0.9, 9, rough=0.7)
vein = m.math(
    'POWER', m.math('SUBTRACT', 1.0, m.math('ABSOLUTE', m.math('SUBTRACT', m.math('MULTIPLY', n, 2.0), 1.0))), 14.0
)
MARBLE = m.done(
    m.bsdf(
        m.mixc(
            vein,
            (0.80, 0.84, 0.92) if DAY else (0.050, 0.070, 0.125),
            (0.56, 0.62, 0.76) if DAY else (0.20, 0.26, 0.40),
        ),
        0.10,
        Coat_Weight=0.5,
        Coat_Roughness=0.03,
    )
)
obj('sill', mesh('sill', [(-14, -7, 0), (14, -7, 0), (14, 2.4, 0), (-14, 2.4, 0)], [(0, 1, 2, 3)], MARBLE, False))
# --- nine lights: eight at one height, the shamash raised
zc = 2.92
for k in range(1, 5):
    R = k * 0.58
    a = np.linspace(np.pi, TAU, 90)
    P = np.stack([R * np.cos(a), np.zeros(90), zc - 0.34 + R * 0.92 * np.sin(a)], -1)
    P = np.concatenate([[(-R, 0, zc - 0.02)], P, [(R, 0, zc - 0.02)]])
    tube(P, SILVER, 0.052, res=6)
    for q in (np.pi * 1.25, np.pi * 1.75):
        lathe(
            [(0, -0.10), (0.055, -0.09), (0.095, -0.03), (0.095, 0.03), (0.055, 0.09), (0, 0.10)],
            GOLD,
            (R * np.cos(q), 0, zc - 0.34 + R * 0.92 * np.sin(q)),
            1.0,
            32,
            r=(0, np.pi / 2 + (q - np.pi * 1.5) * 0.92 + np.pi / 2 * 0, 0),
            dense=4,
        )
lathe(
    [
        (1.05, 0),
        (1.06, 0.05),
        (0.98, 0.10),
        (0.80, 0.13),
        (0.44, 0.24),
        (0.22, 0.40),
        (0.13, 0.52),
        (0.18, 0.60),
        (0.20, 0.66),
        (0.12, 0.74),
        (0.085, 0.90),
        (0, 0.905),
    ],
    SILVER,
    segs=96,
)
for z in (1.02, 1.55, 2.08, 2.60):
    lathe(
        [(0.055, -0.14), (0.09, -0.09), (0.15, -0.02), (0.15, 0.02), (0.09, 0.09), (0.055, 0.14)],
        GOLD,
        (0, 0, z),
        dense=4,
    )
tube([(0, 0, 0.7), (0, 0, 3.35)], SILVER, 0.060, res=6)
WAX = wax('wax', (0.90, 0.94, 1.0), inner=0.7)
WAX2 = wax('wax2', (0.34, 0.52, 0.92), inner=0.55)
for i in range(9):
    x = (i - 4) * 0.58
    top = zc + (0.40 if i == 4 else 0)
    lathe(
        [
            (0.045, -0.14),
            (0.06, -0.10),
            (0.13, -0.02),
            (0.175, 0.06),
            (0.18, 0.10),
            (0.15, 0.10),
            (0.12, 0.04),
            (0, 0.03),
        ],
        SILVER,
        (x, 0, top),
        dense=4,
        segs=48,
    )
    lathe([(0.10, 0.0), (0.13, 0.015), (0.10, 0.03)], GOLD, (x, 0, top - 0.12), dense=3)
    candle(x, 0, top + 0.03, 0.74, 0.062, WAX if i % 2 == 0 else WAX2, 0.30, 7)
# --- a silver dreidel and a few gilt coins
e = link(bpy.data.objects.new('d', None))
e.location = (2.95, -1.75, 0.43)
e.rotation_euler = (0.0, 0.62, 0.5)
s = 0.26
V = [(a * s, b * s, z) for z in (0.30, -0.12) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(0, 0, -0.52)]
o = obj(
    'dr',
    mesh(
        'dr',
        V,
        [
            (0, 1, 2, 3),
            (0, 4, 5, 1),
            (1, 5, 6, 2),
            (2, 6, 7, 3),
            (3, 7, 4, 0),
            (4, 8, 5),
            (5, 8, 6),
            (6, 8, 7),
            (7, 8, 4),
        ],
        SILVER,
        False,
    ),
)
bv = o.modifiers.new('b', 'BEVEL')
bv.width = 0.035
bv.segments = 4
o.parent = e
o = lathe([(0, 0.28), (0.045, 0.30), (0.04, 0.56), (0.055, 0.62), (0, 0.64)], GOLD, dense=3)
o.parent = e
for x, y, z, rx in [
    (-3.0, -1.7, 0.03, 0),
    (-3.42, -1.45, 0.03, 0),
    (-3.18, -1.95, 0.075, 0.12),
    (-2.62, -2.05, 0.03, 0),
]:
    lathe(
        [
            (0, -0.022),
            (0.22, -0.022),
            (0.235, -0.01),
            (0.235, 0.01),
            (0.22, 0.022),
            (0.19, 0.022),
            (0.185, 0.012),
            (0, 0.012),
        ],
        GOLD,
        (x, y, z),
        dense=0,
        segs=64,
        r=(rx, 0, 0),
    )
FL = one(lambda m: m.mix(0.5, m.bsdf((1, 1, 1), 0.6), m.emit((0.75, 0.86, 1.0), 1.0 if DAY else 0.30)), 'fl')
y = rng.uniform(3, 26, 900)
cloud_points(
    np.stack([rng.uniform(-0.55, 0.55, 900) * (y + 11), y, rng.uniform(-0.5, 7 + 0 * y, 900) * (1 + y * 0.03)], -1),
    rng.uniform(0.012, 0.030, 900) * (1 + y * 0.05),
    FL,
)
area((-6, -7, 7), (0, 0, 2), (0.86, 0.92, 1.0), 520 if DAY else 150, 3)
area((6, -5, 4), (0, 0, 2), (0.70, 0.82, 1.0), 220 if DAY else 90, 3)
area((0, 1.8, 7.5), (0, 0, 2.5), (0.60, 0.78, 1.0), 200 if DAY else 130, 4)
world((0.62, 0.70, 0.86) if DAY else (0.020, 0.034, 0.080), 1.0)
finish_scene(OUT)
