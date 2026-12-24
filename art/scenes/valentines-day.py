import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(214)
reset(SPP, W, H)
cam = camera((0, -17, 2.5), (0, 0, 3.75), 38, 1.1, 17)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.70, 0.66)), (0.33, (1.0, 0.74, 0.72)), (0.6, (0.96, 0.70, 0.78)), (1, (0.70, 0.58, 0.82))]
    if DAY
    else [
        (0, (0.23, 0.085, 0.15)),
        (0.33, (0.21, 0.070, 0.15)),
        (0.6, (0.070, 0.026, 0.090)),
        (1, (0.018, 0.010, 0.045)),
    ]
)
if not DAY:
    add_stars(sky, rng, 800, 0.4, 0.09, (1, 0.88, 0.95))
add_glow(sky, u, v, 0.5, 0.56, 0.42, (1.0, 0.62, 0.60), 0.24 if DAY else 0.20)
add_clouds(sky, u, v, (1.0, 0.86, 0.84) if DAY else (0.24, 0.095, 0.16), 8, (2.2, 9), 0.50, 2.0, 0.6, (0.34, 0.95))
backdrop(sky, cam, 200)
AIR = (1.0, 0.76, 0.74) if DAY else (0.20, 0.070, 0.15)
plane(
    water('lake', (0.52, 0.30, 0.34) if DAY else (0.020, 0.007, 0.018), 0.02, 0.018, 0.8, stretch=(0.5, 1.7, 1)),
    -120,
    120,
    -17,
    180,
)
for y, a, base, sd in [(70, 7, 1.0, 3), (46, 4.4, 0.4, 8)]:
    grid(
        'hills',
        -80,
        80,
        y - 8,
        y + 8,
        260,
        40,
        lambda x, yy: -1
        + (base + a * fbm(x * 0.035 + sd, yy * 0.02, sd, 5)) * np.clip(1 - np.abs(yy - y) / 8, 0, 1) ** 0.6,
        (lambda m: m.done(m.fog(m.bsdf((0.40, 0.22, 0.28), 0.9), AIR, 0.022, 14)))(Mat('hill')),
    )
# --- a small island, a trunk that forks into two, and a crown the shape of a heart
isl = (
    lambda x, y: -0.32
    + 0.85 * np.clip(1 - (x / 3.5) ** 2 - ((y) / 2.3) ** 2, 0, 1) ** 0.7
    + 0.05 * fbm(x * 2, y * 2, 3, 4)
)
m = Mat('moss')
b = m.bsdf(
    (
        m.mixc(m.noise(2.4, 6), (0.12, 0.16, 0.055), (0.30, 0.30, 0.12))
        if DAY
        else m.mixc(m.noise(2.4, 6), (0.022, 0.030, 0.018), (0.060, 0.066, 0.034))
    ),
    0.9,
)
m.put(b.inputs['Normal'], m.bump(m.noise(14, 6), 0.6, 0.04))
grid('isle', -3.8, 3.8, -2.6, 2.6, 200, 140, isl, m.done(b))
BARK = one(
    lambda m: (lambda b: (m.put(b.inputs['Normal'], m.bump(m.noise(7, 7), 0.8, 0.05)), b)[1])(
        m.bsdf((0.16, 0.075, 0.070) if DAY else (0.050, 0.020, 0.026), 0.85)
    ),
    'bark',
)
C = np.array([0, 0, 4.55])
S_ = 2.62


def heart_in(p):
    X, Y, Z = p[..., 0] / 1.02, p[..., 1] / 0.62, p[..., 2] * 1.0 + 0.10
    return (X * X + 2.25 * Y * Y * 0.55 + Z * Z - 1) ** 3 - X * X * Z**3 - 0.1125 * Y * Y * Z**3 < 0


tips = []
for dx, k, sd in [(-0.42, 1.0, 1), (0.42, 1.0, 5), (-0.10, 0.9, 9), (0.16, 0.9, 12)]:
    branches(
        np.random.default_rng(sd),
        (dx * 0.12, 0, 0.32),
        (dx, rng.normal(0, 0.1), 1),
        2.0 * k,
        0.17 * k,
        5,
        BARK,
        0.50,
        0.015,
        0.16,
        tips,
        0.72,
    )
tube(smooth([(0, 0, 0.1), (-0.05, 0, 0.55), (0.03, 0, 1.0)], 8, False), BARK, 0.24, taper=np.linspace(1.5, 0.8, 17))


def pet(name, c0, c1):
    m = Mat(name)
    r = m.n('ObjectInfo').outputs['Random']
    q = m.mixc(r, c0, c1)
    return m.done(m.mix(0.45, m.bsdf(q, 0.6), m.n('BsdfTranslucent', Color=q)))


PK = [
    pet('p1', (1.0, 0.40, 0.48), (1.0, 0.72, 0.74)),
    pet('p2', (0.92, 0.14, 0.28), (1.0, 0.44, 0.52)),
    pet('p3', (1.0, 0.80, 0.80), (1.0, 0.92, 0.90)),
]
CORE = one(lambda m: m.bsdf((1.0, 0.60, 0.25), 0.5), 'core')
FM = []
for k in range(9):  # small sprays of blossom, instanced thousands of times
    r = np.random.default_rng(k)
    b = Build()
    f = flower([(5, 0.5, 0.24, 1.12, 0.18, -0.35, 0)], (0.13, 0.10, 1, 6), k)
    fV, fF, fM = np.concatenate(f.V), f.F, f.M
    for _ in range(9):
        q = Vector(r.normal(0, 1, 3) + [0, -0.8, 0.4]).to_track_quat('Z', 'Y').to_matrix()
        s = r.uniform(0.8, 1.15)
        Vq = (fV * s) @ np.array(q).T + r.normal(0, 0.42, 3)
        b.V.append(Vq)
        b.F += [tuple(i + b.n for i in t) for t in fF]
        b.M += fM
        b.n += len(Vq)
    FM.append(b.make('spray', [PK[k % 3 if k < 6 else 0], CORE]))
n = 0
while n < 5200:
    p = rng.uniform(-1.32, 1.32, (4000, 3))
    p[:, 1] *= 0.62
    ok = p[heart_in(p)]
    r_ = ok * 0.84
    edge = ok[~heart_in(ok / 0.84)]
    ok = np.concatenate([edge, ok[: len(edge) // 5]])
    for q in ok[: 5200 - n]:
        w = q * S_ + C
        w[2] = max(w[2], 1.5)
        n += 1
        k = rng.choice(9, p=np.array([0.10, 0.10, 0.06, 0.10, 0.10, 0.06, 0.16, 0.16, 0.16]))
        obj('sp', FM[k], w, tuple(rng.normal(0, 0.5, 3) + [0, 0, rng.uniform(0, 6)]), rng.uniform(0.105, 0.165))
P1 = [mesh('pt', *petal_data(1, 0.42, 0.25, 0.1, -0.35, 6, 5), q) for q in PK]
for _ in range(330):
    x, y = rng.normal(0, 3.2), rng.uniform(-9, 5)
    z = rng.uniform(0.1, 6.5)
    obj(
        'pt',
        P1[rng.integers(3)],
        (x + 1.4 * (6 - z) * 0.22, y, z),
        tuple(rng.uniform(0, 6, 3)),
        rng.uniform(0.045, 0.085),
    )
for _ in range(1500):
    a, r = rng.uniform(0, TAU), 4.6 * np.sqrt(rng.random())
    x, y = r * np.cos(a) * 1.15, r * np.sin(a) * 0.9 - 0.4
    obj(
        'pt',
        P1[rng.integers(3)],
        (x, y, max(0.012, float(isl(np.array([x]), np.array([y]))[0]) + 0.02)),
        (rng.normal(0, 0.25), rng.normal(0, 0.25), rng.uniform(0, 6)),
        rng.uniform(0.055, 0.095),
    )
# --- a white swing for two, a pair of swans
ROPE = one(lambda m: m.bsdf((0.80, 0.70, 0.60), 0.8), 'rope')
WHT = one(lambda m: m.bsdf((0.96, 0.92, 0.90), 0.45, Subsurface_Weight=0.2, Subsurface_Scale=0.04), 'white')
for sx in (-1, 1):
    tube([(sx * 0.42 + 1.55, -0.55, 3.3), (sx * 0.42 + 1.55, -0.55, 1.02)], ROPE, 0.012)
soft(obj('seat', box_mesh(0.52, 0.15, 0, 0.05, WHT), (1.55, -0.55, 1.0)), 0.015)


def swan(x, y, k, f):
    parts = [
        ((0, 0, 0.16), (0.52, 0.27, 0.24)),
        ((-0.36, 0, 0.24), (0.26, 0.10, 0.13), (0, 0.5, 0)),
        ((0.34, 0, 0.16), (0.20, 0.17, 0.19)),
    ]
    b = obj(
        'swan',
        sdf_mesh('sw', parts, WHT, (-0.9, -0.4, -0.12), (0.75, 0.4, 0.6), 80, 0.12),
        (x, y, 0.0),
        (0, 0, 0),
        (k * f, k, k),
    )
    P = smooth(
        [
            (0.42, 0, 0.20),
            (0.60, 0, 0.42),
            (0.56, 0, 0.66),
            (0.40, 0, 0.84),
            (0.44, 0, 1.02),
            (0.60, 0, 1.06),
            (0.70, 0, 0.98),
        ],
        10,
        False,
    )
    t = tube(
        P,
        WHT,
        0.066,
        taper=np.concatenate(
            [np.linspace(1.6, 0.85, 40), np.linspace(0.85, 1.18, 14), np.linspace(1.1, 0.55, len(P) - 54)]
        ),
        res=6,
    )
    t.location = (x, y, 0)
    t.scale = (k * f, k, k)
    q = lathe(
        [(0, 0), (0.036, 0.01), (0.028, 0.07), (0, 0.15)],
        one(lambda m: m.bsdf((0.95, 0.30, 0.06), 0.4), 'beak'),
        (x + 0.70 * k * f, y, 0.98 * k),
        k,
        16,
        r=(0, (2.0 if f > 0 else -2.0), 0),
        dense=3,
    )


swan(-4.55, -2.6, 0.92, 1)
swan(-3.05, -2.75, 0.92, -1)
FF = one(lambda m: m.emit((1.0, 0.62, 0.34), 14 if not DAY else 5), 'ff')
n = 70
cloud_points(
    np.stack([rng.normal(0, 3.2, n), rng.uniform(-6, 3, n), rng.uniform(0.3, 3.6, n)], -1),
    rng.uniform(0.012, 0.022, n),
    FF,
)
sun((-0.62, 0.42, -0.42), (1.0, 0.72, 0.56) if DAY else (0.80, 0.62, 0.92), 3.4 if DAY else 0.75, 0.06)
area((5, -10, 9), (0, 0, 4.5), (1.0, 0.86, 0.84), 900 if DAY else 900, 3)
area((-4, 7, 8), (0, 0, 5), (1.0, 0.56, 0.58), 700 if DAY else 900, 3)
point((0, 0, 3.2), (1.0, 0.52, 0.40), 60 if DAY else 170, 0.5)
world((0.72, 0.54, 0.60) if DAY else (0.050, 0.020, 0.046), 1.0)
finish_scene(OUT)
