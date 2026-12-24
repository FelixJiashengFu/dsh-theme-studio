import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(328)
reset(SPP, W, H)
cam = camera((0, -10.5, 1.95), (0, 0, 1.38), 48, 0.34, 9.7)
sky, u, v = sky_canvas(
    [(0, (0.90, 0.94, 0.72)), (0.46, (1.0, 0.95, 0.84)), (0.66, (0.90, 0.90, 0.96)), (1, (0.66, 0.78, 0.96))]
    if DAY
    else [
        (0, (0.030, 0.050, 0.060)),
        (0.46, (0.066, 0.060, 0.110)),
        (0.66, (0.030, 0.030, 0.085)),
        (1, (0.009, 0.010, 0.038)),
    ]
)
add_glow(sky, u, v, 0.30, 0.82, 0.36, (1.0, 0.94, 0.76) if DAY else (0.66, 0.68, 1.0), 0.50 if DAY else 0.16)
for _ in range(130):
    add_glow(
        sky,
        u,
        v,
        rng.random(),
        rng.uniform(0.34, 0.95),
        rng.uniform(0.012, 0.032),
        [(1.0, 0.80, 0.86), (1.0, 0.96, 0.80), (0.80, 0.92, 0.78)][rng.integers(3)],
        rng.uniform(0.05, 0.22) * (1 if DAY else 0.8),
        power=8,
    )
if not DAY:
    add_stars(sky, rng, 240, 0.55, 0.06)
backdrop(sky, cam, 40)
gnd = lambda x, y: 0.10 * np.sin(x * 0.7 + 1) * np.cos(y * 0.5) + 0.26 * fbm(x * 0.3, y * 0.3, 4, 3) - 0.13
gz = lambda x, y: float(gnd(np.array([float(x)]), np.array([float(y)]))[0])
m = Mat('soil')
grid(
    'soil',
    -30,
    30,
    -9,
    40,
    160,
    160,
    gnd,
    m.done(m.bsdf((0.045, 0.085, 0.018) if DAY else (0.008, 0.016, 0.010), 0.95)),
)
GR = []
for k in range(6):  # tufts of grass, a few hundred blades each
    b = Build()
    r = np.random.default_rng(k)
    for _ in range(70):
        a, q = r.uniform(0, TAU), 0.34 * np.sqrt(r.random())
        h = r.uniform(0.22, 0.52)
        bend = r.uniform(0.08, 0.26)
        d = r.uniform(0, TAU)
        t = np.linspace(0, 1, 6)
        C = np.stack(
            [q * np.cos(a) + bend * np.cos(d) * t**2, q * np.sin(a) + bend * np.sin(d) * t**2, h * t * (1 - 0.12 * t)],
            -1,
        )
        U = np.array([-np.sin(d), np.cos(d), 0])
        w = 0.0085 * (1 - t**2) + 0.0008
        b.add(np.concatenate([C + U * w[:, None], C - U * w[:, None]]), [(j, j + 1, 7 + j, 6 + j) for j in range(5)])
    GR.append(b.make('tuft', [leafy('gr', (0.055, 0.22, 0.022) if DAY else (0.012, 0.062, 0.026), 0.5, 0.45)]))
EGGS = [
    (-2.75, -0.25, 0.92, 0.10),
    (-1.62, -1.35, 0.64, -0.22),
    (1.35, -1.05, 0.74, 0.20),
    (2.95, -0.35, 0.96, -0.12),
    (0.25, -2.1, 0.52, 0.30),
    (4.35, 0.7, 0.74, 0.2),
    (-4.45, 0.5, 0.74, -0.2),
]
clear = (
    lambda x, y: all((x - a) ** 2 + (y - b_) ** 2 > (k * 0.52) ** 2 for a, b_, k, _ in EGGS)
    and (x + 0.15) ** 2 + (y - 0.35) ** 2 > 0.62
)
for x, y in scatter_flat(
    rng, 1500, (-10, 10, -4.6, 14), 0.24, lambda x, y: abs(x) < 3.6 + (y + 6) * 0.62 and clear(x, y)
):
    obj('g', GR[rng.integers(6)], (x, y, gz(x, y)), (0, 0, rng.uniform(0, 6)), rng.uniform(0.62, 1.0) * (1 + 0.03 * y))
# --- enamel eggs under gilt cloisonné
GOLD = gilt('gold', 0.16, (1.0, 0.62, 0.24))
PEARL = ball(
    one(
        lambda m: m.bsdf((1.0, 0.95, 0.90), 0.12, Coat_Weight=1.0, Subsurface_Weight=0.3, Subsurface_Scale=0.05),
        'pearl',
    ),
    2,
)
BEAD = ball(GOLD, 2)
R_ = lambda s: 0.52 * np.sqrt(np.clip(1 - s * s, 0, 1)) * (1 - 0.17 * s)
Z_ = lambda s: 0.70 * s + 0.04 * s * s


def egg(x, y, k, tilt, c, style, seed):
    m = Mat('en')
    n = m.noise(18, 4)
    b = m.bsdf(
        m.mixc(n, tuple(q * 0.80 for q in c), c),
        0.10,
        Coat_Weight=1.0,
        Coat_Roughness=0.03,
        Subsurface_Weight=0.2,
        Subsurface_Scale=0.05,
    )
    s = np.sin(np.linspace(-np.pi / 2, np.pi / 2, 72))
    e = link(bpy.data.objects.new('e', None))
    e.location = (x, y, gz(x, y) + 0.64 * k + 0.02)
    e.scale = (k,) * 3
    e.rotation_euler = (rng.normal(-0.10, 0.05), tilt, rng.uniform(0, 6))
    o = obj('egg', mesh('egg', *lathe_data(np.stack([R_(s), Z_(s)], -1), 128), m.done(b)), (0, 0, 0))
    o.parent = e
    on = lambda a, s_, off=0.004: np.stack([(R_(s_) + off) * np.cos(a), (R_(s_) + off) * np.sin(a), Z_(s_)], -1)

    def w(a, s_, r=0.006, closed=False):
        t = tube(on(np.asarray(a, float), np.asarray(s_, float)), GOLD, r, closed)
        t.parent = e

    A = np.linspace(0, TAU, 120, endpoint=False)
    for z in (-0.30, 0.30):
        [w(A, np.full(120, z + d), 0.0085, True) for d in (-0.030, 0.030)]
        [
            setattr(obj('p', PEARL, tuple(on(np.array([a]), np.array([z]), 0.006)[0]), scale=0.017), 'parent', e)
            for a in np.linspace(0, TAU, 34, endpoint=False)
        ]
    if style == 0:
        for sg in (-1, 1):
            [
                w(np.linspace(0, TAU / 10 * 3, 40) * sg + j * TAU / 10, np.linspace(-0.27, 0.27, 40), 0.0055)
                for j in range(10)
            ]
        [
            setattr(
                obj(
                    'b',
                    BEAD,
                    tuple(on(np.array([j * TAU / 20 + (i % 2) * TAU / 40 * 0]), np.array([z]), 0.006)[0]),
                    scale=0.012,
                ),
                'parent',
                e,
            )
            for i, z in enumerate((-0.18, 0, 0.18))
            for j in range(20)
        ]
    elif style == 1:
        for j in range(9):
            a0 = j * TAU / 9
            t = np.linspace(0, TAU, 60, endpoint=False)
            [
                w(a0 + 0.30 * q * np.cos(t) * np.abs(np.cos(t)) ** 0.3, 0.245 * q * np.sin(t), 0.0052, True)
                for q in (1, 0.62)
            ]
            o = obj('p', PEARL, tuple(on(np.array([a0]), np.array([0.0]), 0.008)[0]), scale=0.026)
            o.parent = e
            [
                w(a0 + TAU / 18 + d * 0.05 * np.sin(np.linspace(0, np.pi * 2, 30)), np.linspace(-0.25, 0.25, 30), 0.005)
                for d in (-1, 1)
            ]
    else:
        for j in range(8):
            a0 = j * TAU / 8
            for sg in (-1, 1):
                C = curl(0, 0, 0.17, 1.35, -np.pi / 2, sg)
                w(a0 + sg * 0.20 + C[:, 0] / 0.52, C[:, 1] + 0.02 * sg, 0.0055)
            [
                setattr(
                    obj('b', BEAD, tuple(on(np.array([a0 + TAU / 16]), np.array([z]), 0.006)[0]), scale=0.016),
                    'parent',
                    e,
                )
                for z in (-0.16, 0, 0.16)
            ]
    for z0, z1, n_ in ((0.36, 0.92, 10), (-0.36, -0.90, 10)):
        [
            w(np.full(24, j * TAU / n_) + 0.10 * np.sin(np.linspace(0, np.pi, 24)) * sg, np.linspace(z0, z1, 24), 0.005)
            for j in range(n_)
            for sg in (-1, 1)
        ]
    o = obj('top', PEARL, (0, 0, Z_(1.0) + 0.015), scale=0.042)
    o.parent = e
    t = tube([(0.062 * np.cos(a), 0.062 * np.sin(a), Z_(0.985)) for a in A], GOLD, 0.010, True)
    t.parent = e


CO = (
    [
        (0.30, 0.56, 0.86),
        (0.98, 0.62, 0.66),
        (0.62, 0.84, 0.66),
        (0.70, 0.56, 0.90),
        (1.0, 0.86, 0.50),
        (0.98, 0.70, 0.60),
        (0.52, 0.80, 0.84),
    ]
    if DAY
    else [
        (0.060, 0.20, 0.50),
        (0.62, 0.15, 0.26),
        (0.10, 0.40, 0.27),
        (0.27, 0.13, 0.56),
        (0.72, 0.46, 0.12),
        (0.62, 0.24, 0.16),
        (0.08, 0.38, 0.44),
    ]
)
for i, (x, y, k, t) in enumerate(EGGS):
    egg(x, y, k, t, CO[i], i % 3, i)
# --- a porcelain rabbit in the middle of it all
PORC = one(
    lambda m: m.bsdf(
        (0.97, 0.95, 0.93),
        0.10,
        Subsurface_Weight=0.5,
        Subsurface_Radius=(0.4, 0.3, 0.25),
        Subsurface_Scale=0.10,
        Coat_Weight=1.0,
        Coat_Roughness=0.02,
    ),
    'porcelain',
)
o = obj('rabbit', jade_rabbit(PORC), (-0.15, 0.35, gz(-0.15, 0.35) - 0.02), (0, 0, 0.42), 1.02)
t = tube(
    smooth(
        [
            (-0.52, 0, 0.86),
            (-0.44, -0.23, 0.92),
            (-0.22, -0.25, 1.0),
            (-0.10, 0, 1.04),
            (-0.22, 0.25, 1.0),
            (-0.44, 0.23, 0.92),
        ],
        10,
    ),
    GOLD,
    0.026,
    True,
)
t.parent = o
[
    setattr(
        obj(
            'eye',
            ball(one(lambda m: m.bsdf((0.03, 0.02, 0.02), 0.05), 'ey'), 2),
            (-0.565, q * 0.165, 1.20),
            scale=0.030,
        ),
        'parent',
        o,
    )
    for q in (-1, 1)
]
q = obj('bell', BEAD, (-0.555, 0, 0.80), scale=0.055)
q.parent = o


# --- spring flowers: daisies, violets, and blossom drifting down
def fmat(c, name='fl'):
    m = Mat(name)
    return m.done(m.mix(0.4, m.bsdf(c, 0.55), m.n('BsdfTranslucent', Color=c)))


YC = one(lambda m: m.bsdf((1.0, 0.56, 0.04), 0.7), 'yc')
k_ = 1 if DAY else 0.8
FL = [
    flower([(17, 0.5, 0.075, 1.35, 0.06, -0.2, 0), (15, 0.46, 0.07, 1.18, 0.08, -0.2, 0)], (0.15, 0.10, 1, 26), 1).make(
        'daisy', [fmat((1.0, 0.97, 0.92)), YC]
    ),
    flower([(5, 0.5, 0.24, 1.10, 0.22, -0.3, 0)], (0.08, 0.12, 1, 6), 2).make('viola', [fmat((0.42, 0.26, 0.86)), YC]),
    flower([(5, 0.5, 0.26, 1.05, 0.25, -0.35, 0)], (0.09, 0.12, 1, 8), 3).make('prim', [fmat((1.0, 0.84, 0.32)), YC]),
    flower([(6, 0.5, 0.20, 0.95, 0.3, 0.2, 0)], (0.08, 0.14, 1, 6), 4).make('pink', [fmat((1.0, 0.46, 0.60)), YC]),
]
ST = one(lambda m: m.bsdf((0.08, 0.22, 0.05), 0.6), 'st')
for x, y in scatter_flat(rng, 250, (-9, 9, -4.0, 10), 0.34, lambda x, y: abs(x) < 3.4 + (y + 6) * 0.6 and clear(x, y)):
    h = rng.uniform(0.34, 0.66)
    z = gz(x, y)
    dx, dy = rng.normal(0, 0.06, 2)
    tube([(x, y, z), (x + dx, y + dy, z + h)], ST, 0.008, res=1)
    setattr(
        obj(
            'fl',
            FL[rng.choice(4, p=[0.42, 0.2, 0.2, 0.18])],
            (x + dx, y + dy, z + h),
            (rng.normal(0.45, 0.25), rng.normal(0, 0.3), rng.uniform(0, 6)),
            rng.uniform(0.17, 0.28),
        ),
        'rotation_mode',
        'ZYX',
    )
PT = [mesh('pt', *petal_data(1, 0.42, 0.25, 0.1, -0.35, 6, 5), fmat(c)) for c in [(1.0, 0.72, 0.78), (1.0, 0.92, 0.90)]]
[
    obj(
        'pt',
        PT[rng.integers(2)],
        (rng.uniform(-5, 5), rng.uniform(-6, 5), rng.uniform(0.6, 4.2)),
        tuple(rng.uniform(0, 6, 3)),
        rng.uniform(0.05, 0.09),
    )
    for _ in range(60)
]
if not DAY:
    n = 46
    y = rng.uniform(-3, 8, n)
    cloud_points(
        np.stack([rng.uniform(-0.45, 0.45, n) * (y + 11), y, rng.uniform(0.4, 3.2, n)], -1),
        rng.uniform(0.008, 0.016, n),
        one(lambda m: m.emit((1.0, 0.80, 0.36), 18), 'ff'),
    )
sun(
    (0.52, 0.30, -0.62) if DAY else (0.60, 0.36, -0.60),
    (1.0, 0.93, 0.80) if DAY else (0.68, 0.76, 1.0),
    4.0 if DAY else 1.25,
    0.04,
)
area((-5, -7, 5.5), (0, 0, 0.8), (1.0, 0.96, 0.92) if DAY else (0.86, 0.86, 1.0), 260 if DAY else 330, 2.2)
area((3, 6, 5), (0, 0, 1), (1.0, 0.88, 0.76), 260 if DAY else 240, 2.5)
world((0.60, 0.68, 0.74) if DAY else (0.020, 0.024, 0.048), 1.0)
finish_scene(OUT)
