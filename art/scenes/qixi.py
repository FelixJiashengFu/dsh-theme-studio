import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(77)
reset(SPP, W, H)
cam = camera((0, -44, 0.15), (0, 0, 0), 100, 0.55, 46.5)
SILVER = gilt('silver', 0.20, (0.86, 0.90, 1.0))
GOLD = gilt('gold', 0.22, (1.0, 0.66, 0.30))
RIM = GOLD if DAY else SILVER
# --- the river of stars
sky, u, v = sky_canvas(
    (
        [(0, (1.0, 0.84, 0.86)), (0.4, (0.92, 0.82, 0.95)), (1, (0.60, 0.62, 0.92))]
        if DAY
        else [(0, (0.105, 0.070, 0.26)), (0.4, (0.042, 0.038, 0.165)), (1, (0.008, 0.011, 0.060))]
    ),
    2560,
    1440,
)
c = 0.56 + 0.42 * (u - 0.5) + 0.035 * np.sin(u * 5.2)
d = v - c
w = 0.085 + 0.05 * fbm(u * 3, u * 0, 2, 3)
core = np.exp(-((d / w) ** 2))
neb = fbm(u * 7 + 3, v * 7, 4, 8, 0.58)
lane = np.clip(
    1 - np.exp(-(((d + 0.012 * np.sin(u * 14)) / 0.020) ** 2)) * (fbm(u * 9, v * 9, 14, 6) * 1.7 - 0.25), 0, 1
)
g = core * (0.25 + 1.5 * neb**2) * (0.35 + 0.65 * lane)
sky += g[..., None] * (np.array([0.62, 0.55, 0.62]) * 0.55 if DAY else np.array([0.42, 0.34, 0.62])) + (
    core**3 * neb**3 * lane
)[..., None] * (np.array([0.9, 0.4, 0.5]) * 0.7 if DAY else np.array([1.1, 0.55, 0.75]))
n = 26000
x = rng.random(n)
y = 0.56 + 0.42 * (x - 0.5) + 0.035 * np.sin(x * 5.2) + rng.normal(0, 0.075, n)
ok = (y > 0) & (y < 1)
X, Y = (x[ok] * 2559).astype(int), ((1 - y[ok]) * 1439).astype(int)
np.add.at(
    sky, (Y, X), (rng.pareto(2.4, ok.sum()) * (0.12 if not DAY else 0.16) + 0.05)[:, None] * np.array([1.0, 0.92, 1.0])
)
add_stars(sky, rng, 1500 if not DAY else 300, 0.2, 0.10)
for sx, sy, col in [(0.205, 0.775, (0.55, 0.75, 1.0)), (0.795, 0.800, (1.0, 0.74, 0.48))]:  # Vega and Altair
    add_glow(sky, u, v, sx, sy, 0.050, col, 0.55 if DAY else 0.60)
    add_glow(sky, u, v, sx, sy, 0.0065, (1, 1, 1), 5, power=2)
    [
        add_glow(sky, (u - sx) * a + sx, (v - sy) * b + sy, sx, sy, 0.0024, col, 2.0, power=1)
        for a, b in ((0.09, 1.6), (1.6, 0.09))
    ]
backdrop(sky, cam, 54, 1.06)
# --- paper ranges parting to let the bridge through
tones = (
    [
        ((0.70, 0.62, 0.90), (1.0, 0.90, 0.96)),
        ((0.58, 0.50, 0.84), (0.98, 0.84, 0.92)),
        ((0.74, 0.66, 0.92), (1.0, 0.92, 0.97)),
        ((0.90, 0.84, 0.97), (1.0, 0.96, 0.99)),
    ]
    if DAY
    else [
        ((0.115, 0.105, 0.40), (0.36, 0.27, 0.64)),
        ((0.066, 0.064, 0.27), (0.21, 0.17, 0.47)),
        ((0.034, 0.036, 0.16), (0.110, 0.095, 0.30)),
        ((0.012, 0.014, 0.072), (0.045, 0.042, 0.15)),
    ]
)
rows = [
    (
        [
            (-8.6, 1.0, 2.6, 2.4, 1.2),
            (-5.4, 0.15, 2.0, 2.4, 1.35),
            (8.8, 1.1, 2.6, 2.4, 1.2),
            (5.7, 0.25, 2.2, 2.0, 1.35),
            (0, -1.6, 3.4, 3.4, 1.3),
        ],
        -2.4,
        5.0,
    ),
    (
        [
            (-6.15, 0.30, 2.1, 1.9, 0.70),
            (6.15, 0.30, 1.9, 2.1, 0.70),
            (-9.8, -0.3, 2, 2, 1.2),
            (9.8, -0.3, 2, 2, 1.2),
            (-1.8, -2.3, 2.6, 2.2, 1.2),
            (2.2, -2.4, 2.2, 2.6, 1.2),
        ],
        -3.2,
        3.0,
    ),
    (
        [(-7.8, -1.5, 2.8, 3.0, 1.2), (7.6, -1.4, 3.0, 2.8, 1.2), (-2.6, -2.9, 2.6, 3, 1.1), (3.2, -2.8, 3, 2.6, 1.1)],
        -4.0,
        1.0,
    ),
    ([(-9.4, -2.2, 3.4, 3.6, 1.1), (0, -3.7, 3.4, 3.4, 1.1), (9.4, -2.3, 3.6, 3.4, 1.1)], -4.7, -0.8),
]
crests = [
    ridge_sheet(
        sp, base, y, paper(f'p{i}', hi, lo, base - 0.4, max(q[1] for q in sp)), RIM, 5 + i * 6, 0.0125 + 0.002 * i
    )
    for i, ((sp, base, y), (hi, lo)) in enumerate(zip(rows, tones))
]
# --- magpies: a rising arc of wings
A = [
    (-1.0, 0.02),
    (-0.80, 0.13),
    (-0.62, 0.17),
    (-0.42, 0.16),
    (-0.30, 0.34),
    (-0.02, 0.74),
    (0.34, 1.02),
    (0.30, 0.72),
    (0.24, 0.44),
    (0.16, 0.20),
    (0.34, 0.12),
    (0.80, 0.06),
    (1.55, -0.10),
    (1.56, -0.17),
    (0.86, -0.10),
    (0.34, -0.13),
    (-0.05, -0.20),
    (-0.48, -0.16),
    (-0.74, -0.03),
    (-0.88, -0.01),
]
B_ = [
    (-1.0, 0.02),
    (-0.80, 0.13),
    (-0.62, 0.17),
    (-0.30, 0.20),
    (0.05, 0.18),
    (0.34, 0.12),
    (0.80, 0.06),
    (1.55, -0.06),
    (1.56, -0.13),
    (0.86, -0.09),
    (0.40, -0.12),
    (0.42, -0.42),
    (0.36, -0.74),
    (0.10, -0.98),
    (-0.02, -0.66),
    (-0.18, -0.34),
    (-0.34, -0.17),
    (-0.56, -0.14),
    (-0.74, -0.03),
    (-0.88, -0.01),
]
INK = one(
    lambda m: m.bsdf((0.20, 0.15, 0.42) if DAY else (0.060, 0.066, 0.235), 0.30, Coat_Weight=0.6, Coat_Roughness=0.1),
    'ink',
)
PEARL = one(lambda m: m.bsdf((0.98, 0.93, 0.97) if DAY else (0.78, 0.83, 1.0), 0.35, Coat_Weight=0.4), 'pearl')


def bird(x, z, k, a, kind, flip, y):
    P = smooth(A if kind else B_, 7) * [flip, 1]
    P = P[::-1] if flip < 0 else P
    R = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
    T = lambda q: (np.asarray(q) * [1, 1]) @ R.T * k + [x, z]
    sheet('bird', [T(P)], INK, y, 0.012, 0.006)
    wire(T(P), RIM, y - 0.022, 0.0068, True)
    w = smooth([(-0.46, -0.02), (-0.20, 0.06), (0.12, 0.05), (0.22, -0.03), (-0.05, -0.11), (-0.36, -0.10)], 6) * [
        flip,
        1,
    ]
    w = w[::-1] if flip < 0 else w
    sheet('belly', [T(w)], PEARL, y - 0.020, 0.003, 0.003)
    for j in range(3):
        f = np.array(
            [(-0.10 + j * 0.10, 0.20), (0.06 + j * 0.09, 0.46), (0.20 + j * 0.04, 0.72 - j * 0.13)]
            if kind
            else [(-0.10 + j * 0.13, -0.20), (0.00 + j * 0.11, -0.44), (0.10 + j * 0.08, -0.70 + j * 0.12)]
        ) * [flip, 1]
        wire(T(smooth(f, 6, False)), RIM, y - 0.024, 0.0045)


BX = 5.75
zt = lambda x: 0.42 + 1.62 * np.cos(np.clip(x / BX, -1, 1) * np.pi / 2) ** 1.15
zb = lambda x: zt(x) - 0.05 - 0.15 * np.cos(np.clip(x / BX, -1, 1) * np.pi / 2) ** 0.8
xb = np.linspace(-BX, BX, 160)
SPAN = one(
    lambda m: m.mix(
        0.55,
        m.bsdf((1.0, 0.90, 0.92) if DAY else (0.60, 0.56, 0.95), 0.35, Coat_Weight=0.5),
        m.emit((1.0, 0.80, 0.78) if DAY else (0.52, 0.46, 1.0), 0.55 if DAY else 0.42),
    ),
    'span',
)
sheet(
    'span',
    [np.concatenate([np.stack([xb, zt(xb)], -1), np.stack([xb, zb(xb)], -1)[::-1]])[::-1]],
    SPAN,
    2.45,
    0.03,
    0.012,
)
[wire(np.stack([xb, f(xb)], -1), GOLD, 2.40, 0.012) for f in (zt, zb)]
STUD = ball(GOLD, 2)
[
    obj('stud', STUD, (x, 2.39, (zt(x) + zb(x)) / 2), scale=0.018 + 0.010 * (i % 3 == 0))
    for i, x in enumerate(np.linspace(-BX * 0.9, BX * 0.9, 43))
]
# two flocks rise from either side and carry the span on their wings
flock = [
    (1.05, -0.62, 0.30),
    (1.95, -0.50, 0.34),
    (2.85, -0.60, 0.33),
    (3.65, -0.46, 0.34),
    (4.45, -0.62, 0.30),
    (1.55, -1.18, 0.25),
    (2.55, -1.22, 0.28),
    (3.45, -1.16, 0.25),
    (2.15, 0.62, 0.27),
    (3.10, 0.58, 0.30),
    (4.05, 0.62, 0.27),
    (2.75, 1.18, 0.20),
    (3.75, 1.22, 0.20),
    (4.85, 0.72, 0.22),
    (1.75, -1.72, 0.18),
]
for sd in (-1, 1):
    for j, (x, dz, k) in enumerate(flock):
        X = sd * (x + rng.normal(0, 0.06))
        base_ = zb(X) if dz < 0 else zt(X)
        sl = np.arctan2(zt(X + 0.1) - zt(X - 0.1), 0.2)
        bird(
            X,
            base_ + dz + rng.normal(0, 0.04),
            k,
            sl * 0.85 + rng.normal(0, 0.10),
            (j + (sd > 0)) % 2,
            1 if sd > 0 else -1,
            2.15 - 0.10 * (j % 4) + (0.9 if dz > 1 else 0),
        )


# --- the two of them, each on a summit
def cloth(P, mat, y, x, z, k, flip):
    L = smooth(P, 8) * [flip, 1]
    L = L[::-1] if flip < 0 else L
    L = L * k + [x, z]
    sheet('cloth', [L], mat, y, 0.018, 0.009)
    wire(L, GOLD, y - 0.030, 0.0055, True)


ROSE = one(lambda m: m.bsdf((0.95, 0.34, 0.46), 0.5, Subsurface_Weight=0.2, Subsurface_Scale=0.03), 'rose')
BLUE = one(lambda m: m.bsdf((0.16, 0.36, 0.80), 0.5), 'blue')
SKIN = one(lambda m: m.bsdf((1.0, 0.76, 0.64), 0.5, Subsurface_Weight=0.3, Subsurface_Scale=0.03), 'skin')
HAIR = one(lambda m: m.bsdf((0.012, 0.010, 0.022), 0.35), 'hair')
SB = ball(SKIN, 3)
HB = ball(HAIR, 3)


def figure(side):
    girl = side < 0
    x = side * 0.60
    z = float(zt(x)) + 0.01
    k, y, f = 1.06, 2.30, -side
    robe = ROSE if girl else BLUE
    cloth(
        [
            (-0.12, 0.74),
            (-0.06, 0.80),
            (0.06, 0.80),
            (0.13, 0.73),
            (0.15, 0.55),
            (0.20, 0.32),
            (0.30, 0.08),
            (0.42, 0.0),
            (0.10, -0.02),
            (-0.34, 0.0),
            (-0.40, 0.03),
            (-0.27, 0.14),
            (-0.19, 0.36),
            (-0.15, 0.56),
        ],
        robe,
        y,
        x,
        z,
        k,
        f,
    )
    cloth(
        [
            (0.04, 0.74),
            (0.12, 0.75),
            (0.28, 0.66),
            (0.44, 0.60),
            (0.56, 0.62),
            (0.60, 0.50),
            (0.52, 0.34),
            (0.44, 0.42),
            (0.30, 0.50),
            (0.12, 0.56),
        ],
        robe,
        y - 0.05,
        x,
        z,
        k,
        f,
    )
    wire(np.array([(-0.15, 0.52), (0, 0.50), (0.155, 0.53)]) * [f * k, k] + [x, z], GOLD, y - 0.08, 0.018)
    obj('head', SB, (x + 0.02 * f, y - 0.02, z + 0.93 * k), scale=(0.098, 0.09, 0.112))
    obj('hair', HB, (x - 0.018 * f, y + 0.015, z + 0.965 * k), scale=(0.110, 0.10, 0.104))
    if girl:
        [obj('bun', HB, (x + q * 0.062, y, z + 1.09 * k), scale=(0.046, 0.04, 0.062)) for q in (-1, 1)]
        obj('pin', ball(GOLD, 2), (x, y - 0.06, z + 1.08 * k), scale=0.017)
        for q, s_ in ((0, 1), (1, 0.8)):
            P = smooth(
                [
                    (0.30, 0.60),
                    (0.05, 0.66 + q * 0.06),
                    (-0.30, 0.52),
                    (-0.62, 0.78 + q * 0.16),
                    (-0.98, 0.66 + q * 0.22),
                    (-1.30, 0.92 + q * 0.20),
                    (-1.58, 0.84 + q * 0.30),
                ],
                10,
                False,
            ) * [f * k, k] + [x, z]
            Q = np.concatenate([P + [0, 0.018], (P - [0, 0.018])[::-1]])
            Q = Q if f > 0 else Q[::-1]
            sheet('sash', [Q], PEARL, y + 0.06 + q * 0.05, 0.003, 0.003)
    else:
        obj('knot', HB, (x - 0.01 * f, y, z + 1.10 * k), scale=(0.040, 0.036, 0.050))
        tube([(x - 0.05, y - 0.03, z + 1.10 * k), (x + 0.05, y - 0.03, z + 1.10 * k)], GOLD, 0.006)


figure(-1)
figure(1)
for x, y, z, w_ in [
    (0, 4.2, -1.4, 70),
    (-6, 4.2, -0.4, 45),
    (6, 4.2, -0.4, 45),
    (-3, 2, -2.2, 34),
    (3.4, 2, -2.2, 34),
    (0, 0.2, -3.4, 26),
]:
    point((x, y, z), (1.0, 0.82, 0.90) if DAY else (0.66, 0.60, 1.0), w_ * (0.9 if DAY else 1), 0.7)
area((-7.5, -9, 8.5), (0, 2, 0), (1, 0.95, 0.96) if DAY else (0.80, 0.86, 1.0), 1700 if DAY else 2000, 3.2)
area((9, -11, 1), (2, 2, 0), (1.0, 0.82, 0.78) if DAY else (0.78, 0.52, 0.95), 420, 5)
world((0.70, 0.64, 0.78) if DAY else (0.012, 0.012, 0.036), 1.0)
D = one(lambda m: m.emit((1, 0.9, 1) if not DAY else (1, 0.85, 0.6), 1.9), 'dust')
n = 90
y = rng.uniform(-14, 5, n)
cloud_points(
    np.stack([rng.uniform(-8.5, 8.5, n) * (44 + y) / 44, y, rng.uniform(-3.6, 4.6, n) * (44 + y) / 44], -1),
    0.004 + 0.010 * rng.random(n) ** 2.5,
    D,
)
finish_scene(OUT)
