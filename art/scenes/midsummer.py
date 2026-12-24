import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(624)
reset(SPP, W, H)
cam = camera((0, -13, 1.55), (0, 0, 2.55), 36, 0.60, 11.5)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.86, 0.58)), (0.33, (1.0, 0.84, 0.58)), (0.52, (0.86, 0.86, 0.84)), (1, (0.40, 0.66, 0.90))]
    if DAY
    else [
        (0, (0.86, 0.34, 0.16)),
        (0.33, (0.80, 0.30, 0.17)),
        (0.46, (0.42, 0.18, 0.24)),
        (0.64, (0.13, 0.095, 0.24)),
        (1, (0.035, 0.040, 0.150)),
    ]
)
SU, SV = 0.672, 0.385
add_glow(sky, u, v, SU, SV, 0.30, (1.0, 0.72, 0.34), 0.80 if DAY else 0.75)
add_glow(sky, u, v, SU, SV, 0.034, (1.0, 0.86, 0.56), 7 if DAY else 6, power=3)
add_clouds(sky, u, v, (1.0, 0.90, 0.74) if DAY else (0.92, 0.36, 0.20), 14, (1.9, 15), 0.52, 2.3, 0.62, (0.38, 0.92))
backdrop(sky, cam, 240)
AIR = (1.0, 0.82, 0.58) if DAY else (0.62, 0.25, 0.17)
plane(
    water('lake', (0.46, 0.50, 0.48) if DAY else (0.06, 0.040, 0.060), 0.025, 0.030, 0.55, stretch=(0.4, 1.8, 1)),
    -200,
    200,
    9,
    230,
    -0.35,
)
for y, a_, sd, fg in [(120, 9, 4, 0.010), (74, 5.4, 9, 0.011)]:
    grid(
        'far',
        -130,
        130,
        y - 6,
        y + 6,
        420,
        20,
        lambda x, yy: -1
        + a_
        * fbm(x * 0.03 + sd, yy * 0, sd, 6)
        * np.clip(1 - np.abs(yy - y) / 6, 0, 1) ** 0.5
        * (0.4 + 1.1 * np.abs((x - 14) / 70).clip(0, 1) ** 0.7)
        + 0.35 * vnoise(x * 2.2, yy, 5),
        (lambda m: m.done(m.fog(m.bsdf((0.05, 0.09, 0.06), 0.9), AIR, fg, 20)))(Mat('far')),
    )
gnd = (
    lambda x, y: -0.9 * np.clip((y - 5.5) / 5, 0, 1) ** 1.5
    + 0.35 * (fbm(x * 0.16, y * 0.16, 5, 4) - 0.5)
    + 0.25 * np.exp(-(((x + 2) / 5) ** 2) - ((y - 1) / 4) ** 2)
)
gz = lambda x, y: float(gnd(np.array([float(x)]), np.array([float(y)]))[0])
m = Mat('soil')
grid(
    'soil', -40, 40, -11, 14, 240, 120, gnd, m.done(m.bsdf((0.07, 0.11, 0.025) if DAY else (0.018, 0.026, 0.012), 0.95))
)
GR = []
for k in range(6):
    b = Build()
    r = np.random.default_rng(k)
    for _ in range(60):
        a, q = r.uniform(0, TAU), 0.40 * np.sqrt(r.random())
        h = r.uniform(0.28, 0.72)
        bend = r.uniform(0.08, 0.34)
        d = r.uniform(0, TAU)
        t = np.linspace(0, 1, 6)
        C = np.stack(
            [q * np.cos(a) + bend * np.cos(d) * t**2, q * np.sin(a) + bend * np.sin(d) * t**2, h * t * (1 - 0.12 * t)],
            -1,
        )
        U = np.array([-np.sin(d), np.cos(d), 0])
        w = 0.0085 * (1 - t**2) + 0.0008
        b.add(np.concatenate([C + U * w[:, None], C - U * w[:, None]]), [(j, j + 1, 7 + j, 6 + j) for j in range(5)])
    GR.append(b.make('tuft', [leafy('gr', (0.10, 0.22, 0.030) if DAY else (0.045, 0.075, 0.020), 0.6, 0.5)]))
for x, y in scatter_flat(rng, 2300, (-16, 16, -8, 9.5), 0.27, lambda x, y: abs(x) < 3.6 + (y + 10) * 0.66):
    obj(
        'g',
        GR[rng.integers(6)],
        (x, y, gz(x, y)),
        (0, 0, rng.uniform(0, 6)),
        rng.uniform(0.6, 1.05) * (0.82 if y > -5 else 0.55),
    )


# --- a meadow in full flower
def fm(c):
    m = Mat('f')
    return m.done(m.mix(0.5, m.bsdf(c, 0.55), m.n('BsdfTranslucent', Color=c)))


YC = one(lambda m: m.bsdf((1.0, 0.52, 0.03), 0.7), 'yc')
DK = one(lambda m: m.bsdf((0.05, 0.02, 0.03), 0.7), 'dk')
F_ = [
    flower(
        [(18, 0.5, 0.072, 1.36, 0.05, -0.2, 0), (16, 0.46, 0.068, 1.18, 0.08, -0.2, 0)], (0.15, 0.11, 1, 26), 1
    ).make('daisy', [fm((1.0, 0.96, 0.90)), YC]),
    flower(
        [(4, 0.5, 0.40, 1.0, 0.40, -0.45, 0, 0.6), (4, 0.46, 0.36, 0.70, 0.40, -0.45, 0, 0.6)], (0.09, 0.16, 1, 10), 2
    ).make('poppy', [fm((0.92, 0.055, 0.025)), DK]),
    flower([(11, 0.5, 0.10, 1.10, 0.20, -0.6, 0), (9, 0.34, 0.08, 0.60, 0.20, -0.6, 0)], (0.08, 0.14, 1, 10), 3).make(
        'corn', [fm((0.10, 0.16, 0.86)), fm((0.20, 0.06, 0.46))]
    ),
    flower([(5, 0.5, 0.28, 0.92, 0.36, -0.3, 0, 0.5)], (0.08, 0.12, 1, 8), 4).make(
        'butter', [fm((1.0, 0.70, 0.03)), YC]
    ),
    flower([(5, 0.5, 0.24, 1.10, 0.20, -0.3, 0)], (0.07, 0.10, 1, 6), 5).make('gera', [fm((0.66, 0.16, 0.62)), YC]),
]
ST = one(lambda m: m.bsdf((0.10, 0.20, 0.05), 0.6), 'st')
LUP = [fm((0.30, 0.10, 0.62)), fm((0.95, 0.36, 0.52))]


def stem(x, y, h):
    z = gz(x, y)
    dx, dy = rng.normal(0, 0.07, 2) * h
    tube(
        smooth([(x, y, z), (x + dx * 0.3, y + dy * 0.3, z + h * 0.5), (x + dx, y + dy, z + h)], 4, False),
        ST,
        0.0085,
        res=1,
    )
    return x + dx, y + dy, z + h


for x, y in scatter_flat(rng, 1050, (-15, 15, -9.3, 8), 0.235, lambda x, y: abs(x) < 2.6 + (y + 11) * 0.62):
    k = rng.choice(5, p=[0.36, 0.16, 0.20, 0.18, 0.10])
    X, Y, Z = stem(x, y, rng.uniform(0.40, 0.95) * (0.55 + 0.45 * np.clip((y + 9) / 4, 0, 1)))
    setattr(
        obj(
            'f',
            F_[k],
            (X, Y, Z),
            (rng.normal(0.95, 0.26), rng.normal(0, 0.35), rng.uniform(0, 6)),
            rng.uniform(0.19, 0.31) * [1, 0.92, 0.8, 0.62, 0.62][k],
        ),
        'rotation_mode',
        'ZYX',
    )
b = Build()
V, F = petal_data(1, 0.55, 0.7, 0.2, -0.2, 5, 4)
for i in range(110):
    t = i / 110
    a = i * 2.399963
    r_ = 0.13 * (1 - t) ** 0.7 + 0.015
    b.add(
        V,
        F,
        0,
        xf(
            0.105 * (1 - 0.55 * t),
            rot('z', a - np.pi / 2) @ rot('x', 0.3),
            (r_ * np.cos(a) * 0.5, r_ * np.sin(a) * 0.5, t),
        ),
    )
for mt in range(2):
    LM = b.make(f'lup{mt}', [LUP[mt]])
    for x, y in scatter_flat(
        rng, 34, (-10, 10, -7.6, 5), 0.8, lambda x, y: abs(x) > 1.6 and abs(x) < 3 + (y + 10) * 0.62
    ):
        X, Y, Z = stem(x, y, 0.52)
        obj('lup', LM, (X, Y, Z - 0.05), (rng.normal(0, 0.08), rng.normal(0, 0.08), 0), rng.uniform(0.55, 0.85))
# --- the maypole, dressed in birch leaf and blossom
LV, LF = petal_data(1, 0.40, 0.14, 0.2, 0.5, 8, 5)
BL = mesh('bl', LV, LF, leafy('birch', (0.12, 0.30, 0.05) if DAY else (0.050, 0.13, 0.030), 0.5))
px, py = -1.75, 1.0
pz = gz(px, py)
PT = 5.35


def dress(P, r, n, k, fl=0.10):
    for i in range(n):
        j = rng.integers(len(P) - 1)
        T = P[j + 1] - P[j]
        T = T / np.linalg.norm(T)
        q = rng.normal(0, 1, 3)
        q -= T * q.dot(T)
        q /= np.linalg.norm(q)
        p = P[j] + (P[j + 1] - P[j]) * rng.random() + q * r * rng.uniform(0.6, 1.05)
        if rng.random() < fl:
            obj(
                'fl',
                F_[rng.choice(5, p=[0.40, 0.14, 0.16, 0.18, 0.12])],
                p + q * 0.05,
                Vector(q + [0, -0.5, 0.1]).to_track_quat('Z', 'Y').to_euler(),
                rng.uniform(0.17, 0.25),
            )
        else:
            obj(
                'bl',
                BL,
                p,
                Vector(q + rng.normal(0, 0.5, 3)).to_track_quat('Y', 'Z').to_euler(),
                rng.uniform(0.13, 0.20) * k,
            )


line = lambda a, b_: np.linspace(a, b_, 40)
WD = one(lambda m: m.bsdf((0.30, 0.19, 0.10), 0.8), 'wd')
tube([(px, py, pz - 0.1), (px, py, pz + PT)], WD, 0.065, res=5)
tube([(px - 1.45, py, pz + 4.25), (px + 1.45, py, pz + 4.25)], WD, 0.05, res=5)
dress(line((px, py, pz + 0.5), (px, py, pz + PT)), 0.15, 1150, 1.0, 0.085)
dress(line((px - 1.45, py, pz + 4.25), (px + 1.45, py, pz + 4.25)), 0.13, 520, 1.0, 0.10)
for sg in (-1, 1):
    a = np.linspace(0, TAU, 60)
    C = np.stack([px + sg * 1.18 + 0.46 * np.cos(a), np.full(60, py), pz + 3.46 + 0.46 * np.sin(a)], -1)
    dress(C, 0.115, 640, 0.9, 0.15)
    tube([(px + sg * 1.18, py, pz + 4.2), (px + sg * 1.18, py, pz + 3.9)], WD, 0.012)
obj('top', F_[0], (px, py - 0.02, pz + PT + 0.12), (np.pi / 2 - 0.2, 0, 0), 0.55)
RB = [
    one(lambda m: m.mix(0.35, m.bsdf(c, 0.4, Sheen_Weight=0.4), m.n('BsdfTranslucent', Color=c)), 'rib')
    for c in [(0.10, 0.24, 0.70), (1.0, 0.72, 0.10), (0.92, 0.90, 0.86), (0.86, 0.12, 0.20)]
]
for i in range(8):
    a = i / 8 * TAU + 0.3
    e = np.array([px + 2.35 * np.cos(a), py + 1.6 * np.sin(a), pz + 0.85 + 0.25 * np.sin(i * 2)])
    t = np.linspace(0, 1, 40)[:, None]
    P = np.array([px, py, pz + 5.2]) * (1 - t) + e * t
    P[:, 2] -= (0.55 * np.sin(t * np.pi))[:, 0]
    w = np.stack([np.cos(t[:, 0] * 7 + i), np.sin(t[:, 0] * 7 + i), np.zeros(40)], -1) * 0.036
    obj('rib', mesh('rib', np.stack([P - w, P + w], 1).reshape(-1, 3), quads(40, 2), RB[i % 4]))
# --- two birches framing the light
m = Mat('birch')
w = m.t.nodes.new('ShaderNodeTexNoise')
w.inputs['Scale'].default_value = 5
mp = m.t.nodes.new('ShaderNodeMapping')
mp.inputs['Scale'].default_value = (0.6, 0.6, 5)
m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'], mp.inputs[0])
m.t.links.new(mp.outputs[0], w.inputs['Vector'])
BK = m.done(
    m.bsdf(
        m.mixc(
            m.math('MULTIPLY', m.math('SUBTRACT', w.outputs[0], 0.57), 9, clamp=True),
            (0.80, 0.76, 0.70),
            (0.05, 0.04, 0.04),
        ),
        0.8,
    )
)
for x, y, h, sd, ln in [(-7.4, 1.6, 4.1, 2, 0.05), (-8.6, 3.2, 4.0, 6, -0.02), (7.9, 2.4, 4.1, 9, -0.05)]:
    r = np.random.default_rng(sd)
    tips = branches(r, (x, y, gz(x, y) - 0.1), (ln, 0, 1), h, 0.17, 4, BK, 0.55, -0.015, 0.10, None, 0.56, 10)
    for p, d in tips:
        for _ in range(30):
            q = r.normal(0, 0.30, 3)
            obj('bl', BL, p + q * [1, 1, 1.3] - [0, 0, 0.25], tuple(r.uniform(0, 6, 3)), r.uniform(0.12, 0.20))
n = 70
y = rng.uniform(-8, 6, n)
cloud_points(
    np.stack([rng.uniform(-0.55, 0.55, n) * (y + 13), y, rng.uniform(0.4, 4.2, n)], -1),
    rng.uniform(0.006, 0.014, n),
    one(lambda m: m.emit((1.0, 0.80, 0.46), 5), 'mote'),
)
sun((-0.42, -0.86, -0.14), (1.0, 0.74, 0.40) if DAY else (1.0, 0.50, 0.22), 3.6 if DAY else 3.0, 0.02)
area((-5, -13, 7), (0, 0, 1.5), (0.92, 0.95, 1.0) if DAY else (0.66, 0.62, 0.95), 900 if DAY else 1500, 4)
world((0.70, 0.72, 0.70) if DAY else (0.20, 0.14, 0.20), 1.0)
finish_scene(OUT)
