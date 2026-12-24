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
def silk(name, a, b):
    return one(
        lambda m: m.bsdf(
            m.mixc(
                m.math(
                    'MULTIPLY',
                    m.math(
                        'SUBTRACT', m.n('SeparateXYZ', Vector=m.n('NewGeometry').outputs['Position']).outputs['Z'], 2.0
                    ),
                    0.75,
                    clamp=True,
                ),
                a,
                b,
            ),
            0.46,
            Sheen_Weight=0.4,
            Subsurface_Weight=0.12,
            Subsurface_Scale=0.03,
        ),
        name,
    )


ROSE, BLUSH = silk('rose', (0.96, 0.26, 0.40), (0.98, 0.52, 0.60)), silk('blush', (1.0, 0.74, 0.78), (1.0, 0.84, 0.86))
BLUE, SKY_ = silk('blue', (0.07, 0.20, 0.62), (0.16, 0.42, 0.86)), silk('sky', (0.50, 0.70, 0.96), (0.66, 0.82, 1.0))
GAUZE = one(lambda m: m.mix(0.45, m.n('BsdfTransparent'), m.bsdf((1.0, 0.92, 0.95), 0.4, Sheen_Weight=0.6)), 'gauze')
SKIN = one(lambda m: m.bsdf((1.0, 0.80, 0.70), 0.5, Subsurface_Weight=0.3, Subsurface_Scale=0.03), 'skin')
HAIR = one(lambda m: m.bsdf((0.012, 0.010, 0.022), 0.32, Coat_Weight=0.4), 'hair')
LIP = one(lambda m: m.bsdf((0.80, 0.06, 0.10), 0.4), 'lip')
CHEEK = one(lambda m: m.mix(0.5, m.n('BsdfTransparent'), m.bsdf((1.0, 0.36, 0.36), 0.6)), 'cheek')
GB, HB = ball(GOLD, 2), ball(HAIR, 3)


def figure(side):
    """Paper-cut lovers in hanfu, drawn in profile; coordinates face right, one unit tall."""
    girl = side < 0
    f, k = -side, 1.50
    x0, y0 = side * 0.412 * k, 2.26 + 0.012 * side
    z0 = float(zt(x0)) + 0.015

    def at(P):
        return np.asarray(P, float) * [f * k, k] + [x0, z0]

    def cut(P, mat, dy, line=0.0052, th=0.006, per=8):
        L = at(smooth(P, per))
        L = L if f > 0 else L[::-1]
        sheet('cut', [L], mat, y0 - dy, th, 0.004)
        line and wire(L, GOLD, y0 - dy - th - 0.005, line, True)

    def ink(P, dy, r, mat=GOLD, per=7, taper=None):
        S = at(smooth(P, per, False))
        wire(
            S,
            mat,
            y0 - dy,
            r if taper is None else 1,
            taper=(
                None
                if taper is None
                else np.interp(np.linspace(0, 1, len(S)), np.linspace(0, 1, len(taper)), taper) * r
            ),
        )

    def bead(x, z, s, dy=0.20, mat=GB):
        p = at([(x, z)])[0]
        obj('bead', mat, (p[0], y0 - dy, p[1]), scale=s * k)

    if girl:  # two long scarves carried by the wind
        for q, dy in ((0, -0.10), (1, -0.06)):
            P = smooth(
                [
                    (0.10, 0.60),
                    (-0.08, 0.70 + 0.03 * q),
                    (-0.30, 0.60 + 0.08 * q),
                    (-0.54, 0.80 + 0.05 * q),
                    (-0.82, 0.66 + 0.13 * q),
                    (-1.10, 0.90 + 0.06 * q),
                    (-1.40, 0.80 + 0.17 * q),
                    (-1.62, 0.98 + 0.14 * q),
                ],
                14,
                False,
            )
            w = 0.020 * np.sin(np.linspace(0.35, np.pi - 0.10, len(P))) ** 0.6 + 0.003
            T = np.gradient(P, axis=0)
            T /= np.linalg.norm(T, axis=1, keepdims=True)
            N_ = np.stack([-T[:, 1], T[:, 0]], -1) * w[:, None]
            L = at(np.concatenate([P + N_, (P - N_)[::-1]]))
            L = L if f < 0 else L[::-1]
            sheet('scarf', [L], GAUZE, y0 - dy, 0.002, 0.001)
            wire(at(P + N_), GOLD, y0 - dy - 0.008, 0.0030)
            wire(at(P - N_), GOLD, y0 - dy - 0.008, 0.0030)
    skirt = (
        [
            (-0.095, 0.63),
            (0.095, 0.63),
            (0.120, 0.46),
            (0.155, 0.26),
            (0.215, 0.07),
            (0.262, 0.0),
            (0.05, -0.012),
            (-0.22, -0.004),
            (-0.50, 0.004),
            (-0.63, 0.030),
            (-0.44, 0.075),
            (-0.27, 0.20),
            (-0.165, 0.42),
        ]
        if girl
        else [
            (-0.105, 0.63),
            (0.100, 0.63),
            (0.125, 0.42),
            (0.150, 0.20),
            (0.190, 0.012),
            (0.02, -0.012),
            (-0.24, 0.0),
            (-0.35, 0.022),
            (-0.235, 0.10),
            (-0.165, 0.34),
        ]
    )
    cut(skirt, ROSE if girl else BLUE, 0)
    n = 6 if girl else 5  # pleats
    for i in range(n):
        u = (i + 0.7) / (n + 0.5)
        ink(
            [
                (-0.070 + 0.140 * u, 0.60),
                (-0.115 + 0.215 * u, 0.38),
                ((-0.43 if girl else -0.25) + (0.62 if girl else 0.41) * u, 0.035),
            ],
            0.014,
            0.0034,
            taper=[0.3, 1, 0.5],
        )
    cut(
        [
            (-0.095, 0.60),
            (-0.122, 0.70),
            (-0.112, 0.80),
            (-0.050, 0.848),
            (0.030, 0.848),
            (0.086, 0.80),
            (0.108, 0.70),
            (0.095, 0.60),
        ],
        BLUSH if girl else SKY_,
        0.030,
    )
    ink([(-0.030, 0.848), (0.030, 0.760), (0.080, 0.655)], 0.050, 0.0060)
    ink([(0.048, 0.842), (0.020, 0.775)], 0.050, 0.0050)  # crossed collar
    cut([(-0.104, 0.575), (0.104, 0.575), (0.103, 0.640), (-0.103, 0.640)], GOLD, 0.046, 0, per=3)
    ink([(0.030, 0.60), (0.044, 0.44), (0.030, 0.30)], 0.060, 0.0075, ROSE if not girl else SKY_, taper=[1, 1, 0.5])
    ink([(0.044, 0.60), (0.070, 0.46), (0.062, 0.36)], 0.060, 0.0060, GOLD, taper=[1, 1, 0.5])
    bead(0.036, 0.60, 0.017, 0.075)
    cut([(-0.022, 0.835), (0.024, 0.835), (0.026, 0.905), (-0.026, 0.905)], SKIN, 0.036, 0, per=4)
    cut(
        [
            (0.000, 1.046),
            (0.044, 1.036),
            (0.066, 1.008),
            (0.069, 0.982),
            (0.073, 0.972),
            (0.088, 0.955),
            (0.076, 0.947),
            (0.079, 0.938),
            (0.074, 0.931),
            (0.077, 0.922),
            (0.070, 0.908),
            (0.050, 0.892),
            (0.018, 0.887),
            (-0.030, 0.905),
            (-0.058, 0.945),
            (-0.062, 0.995),
            (-0.042, 1.030),
        ],
        SKIN,
        0.056,
        0,
        0.010,
        5,
    )
    ink([(0.034, 0.978), (0.047, 0.971), (0.061, 0.975)], 0.078, 0.0032, HAIR, 5, [0.6, 1, 0.5])
    ink([(0.032, 1.000), (0.048, 1.006), (0.063, 1.000)], 0.078, 0.0022, HAIR, 5, [0.4, 1, 0.4])
    p = at([(0.044, 0.942)])[0]
    obj('cheek', ball(CHEEK, 2), (p[0], y0 - 0.076, p[1]), scale=(0.0125 * k, 0.003, 0.0095 * k))
    ink([(0.069, 0.932), (0.077, 0.931)], 0.078, 0.0040, LIP, 4)
    back = [
        (0.052, 1.040),
        (0.063, 1.014),
        (0.040, 1.012),
        (0.018, 1.000),
        (0.004, 0.972),
        (-0.006, 0.930),
        (-0.024, 0.888),
    ]
    if girl:
        cut(
            back
            + [
                (-0.046, 0.80),
                (-0.070, 0.68),
                (-0.108, 0.52),
                (-0.142, 0.44),
                (-0.150, 0.56),
                (-0.136, 0.72),
                (-0.118, 0.88),
                (-0.108, 0.98),
                (-0.080, 1.056),
                (-0.020, 1.088),
                (0.028, 1.076),
            ],
            HAIR,
            0.080,
            0,
        )
        for cx, cz, rx, rz, tilt in ((-0.066, 1.135, 0.034, 0.070, 0.38), (-0.004, 1.150, 0.032, 0.074, -0.10)):
            a = np.linspace(0, TAU, 40, endpoint=False)
            e_ = np.stack([rx * np.cos(a), rz * np.sin(a)], -1) @ np.array(
                [[np.cos(tilt), np.sin(tilt)], [-np.sin(tilt), np.cos(tilt)]]
            ) + [cx, cz]
            wire(at(e_), HAIR, y0 - 0.080, 0.0145 * k, True)
            wire(at(e_), GOLD, y0 - 0.080 - 0.0145 * k, 0.0026, True)
        ink([(-0.110, 1.052), (-0.030, 1.090), (0.045, 1.082)], 0.115, 0.0055)
        [
            bead(xx, zz, s_, 0.125)
            for xx, zz, s_ in (
                (-0.034, 1.094, 0.0150),
                (0.006, 1.096, 0.0095),
                (-0.074, 1.080, 0.0095),
                (0.046, 1.080, 0.0080),
            )
        ]
        [bead(-0.112 - 0.002 * i, 1.036 - 0.020 * i, 0.0055, 0.118) for i in range(5)]
        bead(-0.012, 0.935, 0.0062, 0.100)
    else:
        cut(
            back
            + [(-0.052, 0.868), (-0.088, 0.905), (-0.104, 0.980), (-0.080, 1.052), (-0.020, 1.086), (0.028, 1.074)],
            HAIR,
            0.080,
            0,
        )
        p = at([(-0.030, 1.122)])[0]
        obj('knot', HB, (p[0], y0 - 0.085, p[1]), scale=(0.036 * k, 0.030 * k, 0.044 * k))
        cut([(-0.060, 1.086), (0.002, 1.090), (-0.006, 1.120), (-0.052, 1.117)], GOLD, 0.125, 0, per=4)
        ink([(-0.082, 1.112), (0.026, 1.118)], 0.140, 0.0045, per=4)
        for q in (0, 1):
            ink(
                [
                    (-0.060, 1.095),
                    (-0.115, 1.050 - 0.02 * q),
                    (-0.150 - 0.03 * q, 0.960),
                    (-0.215 - 0.03 * q, 0.900 - 0.05 * q),
                    (-0.235 - 0.06 * q, 0.800 - 0.06 * q),
                ],
                0.070 + 0.01 * q,
                0.0085,
                SKY_,
                taper=[0.6, 1, 1, 0.9, 0.3],
            )
    cut(
        [
            (-0.030, 0.822),
            (0.060, 0.836),
            (0.170, 0.786),
            (0.290, 0.738),
            (0.376, 0.716),
            (0.392, 0.690),
            (0.384, 0.600),
            (0.356, 0.470),
            (0.318, 0.360),
            (0.272, 0.318),
            (0.232, 0.372),
            (0.196, 0.490),
            (0.136, 0.600),
            (0.040, 0.680),
            (-0.035, 0.735),
        ],
        ROSE if girl else BLUE,
        0.100,
    )  # the wide sleeve
    ink(
        [(0.370, 0.700), (0.362, 0.600), (0.336, 0.475), (0.300, 0.372), (0.270, 0.335)],
        0.120,
        0.0110,
        BLUSH if girl else SKY_,
        taper=[0.7, 1, 1, 1, 0.5],
    )
    ink([(0.040, 0.800), (0.150, 0.720), (0.235, 0.600), (0.270, 0.470)], 0.116, 0.0032, taper=[0.3, 1, 0.8, 0.3])
    ink([(0.030, 0.760), (0.120, 0.670), (0.185, 0.560)], 0.116, 0.0032, taper=[0.3, 1, 0.3])
    cut(
        [(0.368, 0.712), (0.398, 0.716), (0.418, 0.704), (0.416, 0.690), (0.392, 0.682), (0.370, 0.686)],
        SKIN,
        0.090,
        0,
        per=5,
    )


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
