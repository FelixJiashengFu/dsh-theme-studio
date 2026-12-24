import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(1125)
reset(SPP, W, H)
cam = camera((0, -16.5, 2.55), (0, 0, 3.05), 37, 0.85, 16)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.74, 0.44)), (0.36, (1.0, 0.80, 0.54)), (0.6, (0.96, 0.84, 0.70)), (1, (0.60, 0.74, 0.84))]
    if DAY
    else [
        (0, (0.36, 0.135, 0.060)),
        (0.36, (0.30, 0.110, 0.060)),
        (0.58, (0.105, 0.052, 0.072)),
        (1, (0.018, 0.018, 0.046)),
    ]
)
add_glow(sky, u, v, 0.60, 0.42, 0.36, (1.0, 0.66, 0.28), 0.45 if DAY else 0.40)
add_clouds(sky, u, v, (1.0, 0.88, 0.66) if DAY else (0.36, 0.135, 0.075), 17, (2.0, 12), 0.51, 2.1, 0.55, (0.40, 0.95))
if not DAY:
    add_stars(sky, rng, 420, 0.6, 0.07)
backdrop(sky, cam, 200)
AIR = (1.0, 0.74, 0.46) if DAY else (0.24, 0.085, 0.050)
gnd = (
    lambda x, y: 0.55 * (fbm(x * 0.10, y * 0.10, 5, 4) - 0.5)
    + 0.30 * np.exp(-(((x + 1.6) / 4) ** 2) - ((y - 2) / 3) ** 2)
    + np.clip((y - 14) / 40, 0, 1) * 3.4 * fbm(x * 0.05, y * 0.05, 8, 4)
)
gz = lambda x, y: float(gnd(np.array([float(x)]), np.array([float(y)]))[0])
m = Mat('turf')
b = m.bsdf(
    (
        m.mixc(m.noise(0.8, 7), (0.26, 0.19, 0.055), (0.44, 0.31, 0.10))
        if DAY
        else m.mixc(m.noise(0.8, 7), (0.044, 0.027, 0.012), (0.095, 0.052, 0.020))
    ),
    0.95,
)
m.put(b.inputs['Normal'], m.bump(m.noise(12, 6), 0.6, 0.05))
grid('turf', -50, 50, -14, 80, 360, 340, gnd, m.done(m.fog(b, AIR, 0.016, 18)))
# --- maples: one great tree, and a hazy wood behind it
BARK = one(
    lambda m: (lambda b_: (m.put(b_.inputs['Normal'], m.bump(m.noise(6, 8, rough=0.7), 0.9, 0.07)), b_)[1])(
        m.bsdf((0.13, 0.070, 0.045) if DAY else (0.040, 0.020, 0.014), 0.9)
    ),
    'bark',
)
ML = np.array([(0, -0.10), (0.05, -0.34), (-0.05, -0.34)])
MO = np.array(
    [
        (0, 1.0),
        (0.10, 0.66),
        (0.30, 0.78),
        (0.24, 0.42),
        (0.62, 0.50),
        (0.54, 0.34),
        (0.92, 0.20),
        (0.58, 0.02),
        (0.62, -0.14),
        (0.24, -0.12),
        (0, -0.06),
    ]
)
MP = np.concatenate([MO, (MO * [-1, 1])[::-1][1:-1]])
MV = np.c_[MP, 0.10 * np.abs(MP[:, 0]) + 0.06 * MP[:, 1] ** 2]
MV = np.concatenate([MV, [(0, 0.22, 0)]])
MF = [(i, (i + 1) % 20, 20) for i in range(20)]
CO = [(0.80, 0.075, 0.010), (0.95, 0.24, 0.012), (1.0, 0.46, 0.030), (0.58, 0.028, 0.012), (1.0, 0.60, 0.070)]
LM = [mesh('ml', MV, MF, leafy(f'ml{i}', tuple(q * 0.85 for q in c), 0.55, 0.5, 0.3), False) for i, c in enumerate(CO)]
tx, ty = -2.35, 2.2
tips = []
tz = gz(tx, ty)
for d, L, r_, sd in [
    ((-0.10, 0, 1), 2.3, 0.34, 3),
    ((0.62, -0.1, 1), 2.1, 0.22, 7),
    ((-0.72, 0.1, 0.95), 2.1, 0.22, 12),
    ((0.25, 0.5, 1), 2.0, 0.18, 15),
]:
    branches(
        np.random.default_rng(sd),
        (tx, ty, tz + (0 if r_ > 0.3 else 1.35)),
        d,
        L,
        r_,
        5,
        BARK,
        0.60,
        0.012,
        0.16,
        tips,
        0.74,
    )
tube(
    smooth([(tx + 0.06, ty, tz - 0.3), (tx, ty, tz + 0.5), (tx - 0.02, ty, tz + 1.5)], 8, False),
    BARK,
    0.36,
    taper=np.linspace(1.7, 0.95, 17),
)
TP = np.array([p for p, _ in tips])
clus = []
for k in range(8):
    b = Build()
    r = np.random.default_rng(k)
    for _ in range(26):
        b.add(
            MV,
            [f for f in MF],
            int(r.choice(5, p=[0.26, 0.30, 0.22, 0.10, 0.12])),
            xf(
                r.uniform(0.12, 0.19),
                rot('z', r.uniform(0, 6)) @ rot('x', r.normal(0.9, 0.6)) @ rot('y', r.normal(0, 0.5)),
                r.normal(0, 0.30, 3),
            ),
        )
    clus.append(b.make('cl', [m_.materials[0] for m_ in LM], False))
for p in TP:
    for _ in range(4):
        obj(
            'cl', clus[rng.integers(8)], p + rng.normal(0, 0.26, 3), tuple(rng.uniform(0, 6, 3)), rng.uniform(0.85, 1.2)
        )
FT = [
    (lambda m, c: m.done(m.fog(m.mix(0.4, m.bsdf(c, 0.8), m.n('BsdfTranslucent', Color=c)), AIR, 0.016, 18)))(
        Mat('ft'), c
    )
    for c in CO
]
FB = (
    lambda m: m.done(
        m.fog(m.bsdf((0.13, 0.060, 0.040) if DAY else (0.030, 0.012, 0.010), 0.9), AIR, 0.0125 if DAY else 0.014, 16)
    )
)(Mat('fb'))
S1, SF1 = ico_data(1)
tuft = []
for k in range(5):
    b = Build()
    r = np.random.default_rng(k + 50)
    for _ in range(620):
        q = r.normal(0, 1, 3)
        q /= np.linalg.norm(q)
        p = (
            q
            * r.uniform(0.72, 1.05)
            * np.array([1.0, 1.0, 0.92])
            * (1 + 0.22 * np.sin(q[0] * 5 + k) * np.cos(q[2] * 4))
        )
        b.add(MV, MF, 0, xf(r.uniform(0.10, 0.17), rot('z', r.uniform(0, 6)) @ rot('x', r.uniform(0, 3)), p))
    tuft.append(b.make('tf', [FT[k]], False))
for x, y in scatter_flat(rng, 90, (-46, 46, 17, 52), 3.3):
    h = rng.uniform(2.4, 4.2)
    z = gz(x, y)
    tube(
        [(x, y, z - 0.3), (x + 0.05 * np.sin(x), y, z + h * 0.35), (x + 0.10 * np.sin(x * 2), y, z + h * 0.8)],
        FB,
        0.13,
        taper=[1.5, 0.95, 0.55],
    )
    obj('tf', tuft[rng.integers(5)], (x, y, z + h * 0.95), (0, 0, rng.uniform(0, 6)), (h * 0.52, h * 0.52, h * 0.60))
# --- a long table beneath the branches
WOOD = (
    lambda m: m.done(
        (lambda b_: (m.put(b_.inputs['Normal'], m.bump(m.noise(8, 6), 0.2, 0.01)), b_)[1])(
            m.bsdf(m.mixc(m.noise(2, 7), (0.16, 0.070, 0.030), (0.30, 0.14, 0.060)), 0.5)
        )
    )
)(Mat('wood'))
LIN = one(
    lambda m: (lambda b_: (m.put(b_.inputs['Normal'], m.bump(m.noise(5, 5), 0.3, 0.03)), b_)[1])(
        m.bsdf((0.93, 0.86, 0.74), 0.85)
    ),
    'linen',
)
GOLD = gilt()
BR = gilt('brass', 0.25, (0.95, 0.55, 0.20))
W1 = wax('w', (0.97, 0.90, 0.78))
T0 = link(bpy.data.objects.new('T', None))
tcx, tcy, th = 1.75, -1.6, 0.98
g0 = gz(tcx, tcy)
soft(obj('top', box_mesh(3.6, 0.62, 0, 0.09, WOOD), (tcx, tcy, g0 + th - 0.09)), 0.02)
[
    soft(obj('leg', box_mesh(0.07, 0.07, 0, th - 0.09, WOOD), (tcx + a * 3.35, tcy + b_ * 0.48, g0)), 0.012)
    for a in (-1, 0, 1)
    for b_ in (-1, 1)
]
xr = np.linspace(-3.66, 3.66, 120)
V = []
for s_, z_ in [(-0.36, 0.008), (-0.18, 0.010), (0, 0.010), (0.18, 0.010), (0.36, 0.008)]:
    V += [(tcx + x, tcy + s_, g0 + th + z_) for x in xr]
o = obj('run', mesh('run', V, quads(5, 120), LIN))
o.modifiers.new('s', 'SOLIDIFY').thickness = 0.008
for sg in (-1, 1):
    V = [
        (tcx + sg * (3.60 + 0.012 * np.sin(j * 9)), tcy + s_, g0 + th + 0.01 - 0.42 * t)
        for t in np.linspace(0, 1, 8)
        for j, s_ in enumerate(np.linspace(-0.36, 0.36, 14))
    ]
    obj('dr', mesh('dr', V, quads(8, 14), LIN))


def pumpkin(x, y, z, k, c0, c1, sq=0.72):
    m = Mat('pk')
    s = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'])
    g = m.math('ABSOLUTE', m.math('SINE', m.math('MULTIPLY', m.math('ARCTAN2', s.outputs['Y'], s.outputs['X']), 6.0)))
    mt = m.done(
        m.bsdf(
            m.mixc(m.math('ADD', m.math('MULTIPLY', g, 0.7), m.math('MULTIPLY', m.noise(3, 4), 0.3)), c0, c1),
            0.36,
            Coat_Weight=0.2,
            Coat_Roughness=0.3,
        )
    )
    t = np.linspace(0.05, np.pi - 0.05, 34)
    P = np.stack([np.sin(t) ** 0.80, np.cos(t) * sq - 0.11 * np.exp(-((t / 0.30) ** 2))], -1)
    obj(
        'pk',
        mesh('pk', *lathe_data(P, 120, lambda a, h: 1 - 0.12 * (1 - np.abs(np.sin(6 * a)) ** 0.75)), mt),
        (x, y, z + sq * k * 0.97),
        (rng.normal(0, 0.06), rng.normal(0, 0.06), rng.uniform(0, 6)),
        k,
    )
    P = smooth(
        [(0, 0, sq * 0.78), (0.02, 0.02, sq + 0.10), (0.09, 0, sq + 0.26), (0.22, -0.02, sq + 0.34)], 6, False
    ) * k + [x, y, z + sq * k * 0.97]
    tube(P, WOOD, 0.075 * k, taper=np.linspace(1.35, 0.75, len(P)))


OR, CR, GRN = (
    ((0.60, 0.15, 0.010), (1.0, 0.40, 0.04)),
    ((0.72, 0.56, 0.36), (0.96, 0.86, 0.66)),
    ((0.12, 0.15, 0.06), (0.30, 0.33, 0.15)),
)
tz_ = g0 + th + 0.015
for x, k, c, sq in [
    (-0.05, 0.30, OR, 0.72),
    (0.52, 0.19, CR, 0.66),
    (-0.62, 0.17, GRN, 0.62),
    (2.25, 0.20, CR, 0.66),
    (-2.35, 0.21, OR, 0.70),
    (2.70, 0.14, OR, 0.7),
]:
    pumpkin(tcx + x, tcy + 0.02, tz_, k, *c, sq)
for x, h in [(-2.95, 0.34), (-1.85, 0.50), (-1.35, 0.36), (1.10, 0.50), (1.62, 0.36), (3.10, 0.38)]:
    lathe(
        [
            (0, 0),
            (0.115, 0),
            (0.125, 0.02),
            (0.045, 0.05),
            (0.030, 0.15),
            (0.055, 0.19),
            (0.065, 0.23),
            (0.038, 0.23),
            (0, 0.21),
        ],
        BR,
        (tcx + x, tcy + rng.normal(0, 0.05), tz_),
        dense=4,
        segs=32,
    )
    candle(tcx + x, tcy, tz_ + 0.21, h, 0.030, W1, 0.20, 5)
PL = one(lambda m: m.bsdf((0.95, 0.92, 0.86), 0.15, Coat_Weight=0.6), 'plate')
GLS = one(lambda m: m.bsdf((0.40, 0.025, 0.020), 0.05, Transmission_Weight=0.6, Coat_Weight=1), 'wine')
for x in (-2.75, -1.55, -0.35, 0.85, 2.05, 3.0):
    lathe(
        [(0, 0.012), (0.10, 0.012), (0.145, 0.030), (0.150, 0.034), (0.10, 0.020), (0, 0.018)],
        PL,
        (tcx + x, tcy - 0.42, g0 + th),
        dense=0,
        segs=48,
    )
    lathe(
        [
            (0, 0),
            (0.055, 0),
            (0.008, 0.015),
            (0.008, 0.12),
            (0.05, 0.16),
            (0.058, 0.22),
            (0.046, 0.27),
            (0.044, 0.265),
            (0.050, 0.21),
            (0, 0.17),
        ],
        GLS,
        (tcx + x + 0.24, tcy - 0.36, g0 + th),
        dense=0,
        segs=32,
    )
for i in range(120):
    x = rng.uniform(-3.5, 3.5)
    obj(
        'ml',
        LM[rng.integers(5)],
        (tcx + x, tcy + rng.normal(0, 0.13), tz_ + 0.01 + 0.02 * rng.random()),
        (rng.normal(0, 0.3), rng.normal(0, 0.3), rng.uniform(0, 6)),
        rng.uniform(0.06, 0.10),
    )
for x, k, c, sq, y in [
    (-5.6, 0.52, OR, 0.74, -3.3),
    (-4.75, 0.34, CR, 0.66, -3.9),
    (-6.5, 0.36, GRN, 0.62, -3.0),
    (6.45, 0.50, OR, 0.72, -3.1),
    (5.7, 0.30, CR, 0.66, -3.7),
    (7.2, 0.30, OR, 0.7, -3.2),
    (-5.35, 0.22, OR, 0.7, -4.3),
]:
    pumpkin(x, y, gz(x, y) - 0.02, k, *c, sq)
WH = one(lambda m: m.bsdf((0.86, 0.58, 0.22), 0.6), 'wh')
S, SF = ico_data(1)
b = Build()
[
    b.add(
        S,
        SF,
        0,
        xf(
            np.array([0.016, 0.010, 0.045]),
            rot('z', j * np.pi) @ rot('y', 0.42),
            (0.018 * (1 if j else -1), 0, 0.60 + i * 0.036),
        ),
    )
    for i in range(11)
    for j in (0, 1)
]
b.add(S, SF, 0, xf(np.array([0.012, 0.010, 0.05]), None, (0, 0, 1.02)))
k = np.linspace(0, TAU, 5, endpoint=False)
b.add(
    np.concatenate([np.stack([0.005 * np.cos(k), 0.005 * np.sin(k), np.full(5, z)], -1) for z in (0, 0.62)]),
    quads(2, 5, True),
)
WHM = b.make('wheat', [WH])
for x, y in [(-6.05, -2.5), (6.95, -2.5)]:
    for _ in range(54):
        a, r_ = rng.uniform(0, TAU), 0.16 * np.sqrt(rng.random())
        obj(
            'wh',
            WHM,
            (x + r_ * np.cos(a), y + r_ * np.sin(a), gz(x, y) - 0.02),
            (rng.normal(0, 0.14) - r_ * np.sin(a) * 1.4, r_ * np.cos(a) * 1.6 + rng.normal(0, 0.08), rng.uniform(0, 6)),
            rng.uniform(1.15, 1.5),
        )
# --- strings of small lamps, drifting leaves
BU = ball(one(lambda m: m.emit((1.0, 0.54, 0.18), 26 if not DAY else 12), 'bulb'), 2)
CB = one(lambda m: m.bsdf((0.03, 0.02, 0.015), 0.7), 'cb')
for a, b_, sag, n in [
    ((tx + 0.3, ty - 0.6, 4.05), (8.4, -0.6, 4.9), 0.85, 15),
    ((tx - 0.2, ty - 0.9, 3.8), (-9.2, -1.0, 4.8), 0.75, 13),
    ((tx + 0.4, ty - 0.8, 3.6), (8.8, -3.4, 4.0), 0.80, 14),
]:
    t = np.linspace(0, 1, 60)[:, None]
    P = np.array(a) * (1 - t) + np.array(b_) * t
    P[:, 2] -= (sag * 4 * t * (1 - t))[:, 0]
    tube(P, CB, 0.008)
    [
        (
            obj('bu', BU, P[int((i + 0.5) / n * 59)] - [0, 0, 0.07], scale=(0.036, 0.036, 0.048)),
            i % 4 == 1 and point(tuple(P[int((i + 0.5) / n * 59)] - [0, 0, 0.2]), (1.0, 0.56, 0.22), 14, 0.05),
        )
        for i in range(n)
    ]
for _ in range(900):
    x, y = rng.uniform(-11, 11), rng.uniform(-9.5, 8)
    obj(
        'ml',
        LM[rng.integers(5)],
        (x, y, gz(x, y) + 0.02 + 0.03 * rng.random()),
        (rng.normal(0, 0.35), rng.normal(0, 0.35), rng.uniform(0, 6)),
        rng.uniform(0.09, 0.16),
    )
for _ in range(70):
    obj(
        'ml',
        LM[rng.integers(5)],
        (rng.uniform(-8, 8), rng.uniform(-9, 4), rng.uniform(0.5, 6.6)),
        tuple(rng.uniform(0, 6, 3)),
        rng.uniform(0.07, 0.12),
    )
sun((-0.30, -0.82, -0.30), (1.0, 0.72, 0.40) if DAY else (1.0, 0.50, 0.22), 3.4 if DAY else 1.4, 0.04)
area((-5, -13, 8), (-1, 0, 3), (1.0, 0.92, 0.80) if DAY else (1.0, 0.74, 0.52), 1300 if DAY else 760, 4)
point((tx + 0.6, ty - 1.2, 2.2), (1.0, 0.56, 0.22), 90 if DAY else 170, 0.4)
world((0.72, 0.64, 0.52) if DAY else (0.044, 0.026, 0.030), 1.0)
finish_scene(OUT)
