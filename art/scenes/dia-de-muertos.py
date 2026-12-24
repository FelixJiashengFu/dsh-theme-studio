import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(112)
reset(SPP, W, H)
cam = camera((0, -14.2, 2.35), (0, 0, 2.72), 38, 0.85, 13.4)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.66, 0.46)), (0.36, (1.0, 0.72, 0.54)), (0.62, (0.84, 0.62, 0.64)), (1, (0.44, 0.46, 0.66))]
    if DAY
    else [
        (0, (0.050, 0.085, 0.110)),
        (0.36, (0.040, 0.085, 0.120)),
        (0.62, (0.012, 0.034, 0.064)),
        (1, (0.004, 0.012, 0.030)),
    ]
)
if not DAY:
    add_stars(sky, rng, 900, 0.4, 0.09)
e = 0.40 + 0.13 * fbm(u * 3, u * 0, 9, 6)
a = np.clip((e - v) * 200, 0, 1)[..., None]
sky[:] = sky * (1 - a) + a * np.array((0.62, 0.42, 0.40) if DAY else (0.016, 0.036, 0.050))
for _ in range(60):
    add_glow(
        sky, u, v, rng.random(), 0.30 + 0.10 * rng.random(), 0.0030, (1.0, 0.52, 0.20), 4 if not DAY else 2, power=2
    )
backdrop(sky, cam, 120)
m = Mat('earth')
b = m.bsdf(
    (
        m.mixc(m.noise(0.8, 7), (0.40, 0.24, 0.16), (0.60, 0.40, 0.28))
        if DAY
        else m.mixc(m.noise(0.8, 7), (0.030, 0.022, 0.020), (0.075, 0.050, 0.042))
    ),
    0.9,
)
m.put(b.inputs['Normal'], m.bump(m.noise(5, 7), 0.5, 0.05))
plane(m.done(b), -60, 60, -16, 60)


# --- marigolds, the flower that lights the way home
def mg(name, c0, c1):
    m = Mat(name)
    l = m.t.nodes.new('ShaderNodeVectorMath')
    l.operation = 'LENGTH'
    m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'], l.inputs[0])
    q = m.mixc(m.math('MULTIPLY', l.outputs['Value'], 1.15, clamp=True), c0, c1)
    return m.done(m.mix(0.38, m.bsdf(q, 0.6), m.n('BsdfTranslucent', Color=q)))


MM = [
    mg('mo', (0.72, 0.10, 0.005), (1.0, 0.32, 0.015)),
    mg('my', (0.88, 0.24, 0.008), (1.0, 0.55, 0.035)),
    mg('mr', (0.42, 0.018, 0.006), (0.86, 0.11, 0.012)),
]


def marigold(mat, seed):
    return flower(
        [
            (17, 0.62, 0.17, 1.42, 0.10, -0.35, 0, 0.4),
            (16, 0.58, 0.17, 1.18, 0.14, -0.35, 0, 0.4),
            (14, 0.52, 0.16, 0.94, 0.18, -0.35, 0, 0.4),
            (12, 0.45, 0.15, 0.70, 0.20, -0.35, 0, 0.4),
            (9, 0.37, 0.13, 0.44, 0.22, -0.3, 0, 0.4),
            (6, 0.30, 0.11, 0.20, 0.2, -0.3, 0, 0.3),
        ],
        None,
        seed,
        0.12,
    ).make('mg', [mat])


MG = [marigold(MM[0], 1), marigold(MM[0], 2), marigold(MM[1], 3), marigold(MM[1], 4), marigold(MM[2], 5)]
LEAF = leafy('leaf', (0.020, 0.070, 0.022), 0.3)
LV, LF_ = petal_data(1, 0.22, 0.15, 0.3, 0.6, 9, 5)
LM = mesh('lf', LV, LF_, LEAF)


def bloom_at(p, n, k, w=(0.34, 0.2, 0.22, 0.16, 0.08)):
    R = Vector(n).to_track_quat('Z', 'Y').to_euler()
    R.rotate_axis('Z', rng.uniform(0, 6))
    obj('mg', MG[rng.choice(5, p=np.array(w) / sum(w))], p, R, k)


AR, AZ = 2.72, 2.05
for i in range(560):
    t = rng.random()
    L1 = AZ
    L2 = np.pi * AR
    s = t * (2 * L1 + L2)
    th = rng.uniform(0, TAU)
    rr = 0.36
    if s < L1:
        c, n0, n1 = np.array([-AR, 0, s]), np.array([-1, 0, 0]), np.array([0, -1, 0])
    elif s > L1 + L2:
        c, n0, n1 = np.array([AR, 0, s - L1 - L2]), np.array([1, 0, 0]), np.array([0, -1, 0])
    else:
        q = np.pi - (s - L1) / AR
        c, n0, n1 = (
            np.array([AR * np.cos(q), 0, AZ + AR * np.sin(q)]),
            np.array([np.cos(q), 0, np.sin(q)]),
            np.array([0, -1, 0]),
        )
    n = n0 * np.cos(th) + n1 * np.sin(th)
    if n[1] > 0.45:
        continue
    p = c + n * rr * rng.uniform(0.85, 1.1)
    bloom_at(p, n + rng.normal(0, 0.22, 3), rng.uniform(0.30, 0.46))
    if i % 3 == 0:
        a = Vector(n).to_track_quat('Y', 'Z').to_euler()
        a.rotate_axis('Y', rng.uniform(0, 6))
        obj('lf', LM, c + n * rr * 0.8, a, rng.uniform(0.34, 0.5))
# --- stepped altar under white cloth
CLOTH = one(
    lambda m: (lambda b: (m.put(b.inputs['Normal'], m.bump(m.noise(3, 6), 0.35, 0.05)), b)[1])(
        m.bsdf((0.92, 0.84, 0.78) if DAY else (0.62, 0.50, 0.46), 0.85)
    ),
    'cloth',
)
PINK = one(lambda m: m.bsdf((0.78, 0.035, 0.22), 0.7), 'pinkcloth')
for w, d, z0, z1, mt in [(2.05, 1.1, 0, 0.62, PINK), (1.55, 0.80, 0.62, 1.18, CLOTH), (1.0, 0.5, 1.18, 1.68, PINK)]:
    soft(obj('step', box_mesh(w, d, z0, z1, mt), (0, 0.75, 0)), 0.04)
# --- a sugar skull with painted flowers
SUGAR = one(
    lambda m: m.bsdf(
        (0.97, 0.94, 0.90),
        0.38,
        Subsurface_Weight=0.4,
        Subsurface_Radius=(0.5, 0.4, 0.3),
        Subsurface_Scale=0.07,
        Coat_Weight=0.35,
    ),
    'sugar',
)
parts = [
    ((0, 0.05, 0.34), (0.60, 0.70, 0.58)),
    ((0, -0.28, -0.05), (0.43, 0.40, 0.40)),
    ((-0.33, -0.38, 0.0), (0.15, 0.15, 0.13)),
    ((0.33, -0.38, 0.0), (0.15, 0.15, 0.13)),
    ((0, -0.36, -0.42), (0.30, 0.28, 0.24)),
    ((0, -0.55, -0.24), (0.24, 0.16, 0.16)),
]
cuts = [
    ((-0.225, -0.66, 0.10), (0.170, 0.30, 0.170)),
    ((0.225, -0.66, 0.10), (0.170, 0.30, 0.170)),
    ((-0.045, -0.80, -0.13), (0.045, 0.16, 0.085), (0, 0.25, 0)),
    ((0.045, -0.80, -0.13), (0.045, 0.16, 0.085), (0, -0.25, 0)),
]
sk = link(bpy.data.objects.new('sk', None))
sk.location = (0, 0.55, 2.215)
sk.scale = (0.82,) * 3
o = obj('skull', sdf_mesh('skull', parts, SUGAR, (-0.75, -0.9, -0.75), (0.75, 0.85, 1.0), 130, 0.10, cuts))
o.parent = sk
col = dict(
    m=(0.80, 0.015, 0.20), t=(0.012, 0.42, 0.44), y=(1.0, 0.52, 0.03), v=(0.30, 0.05, 0.55), g=(0.06, 0.36, 0.10)
)
BD = {k: ball(one(lambda m: m.bsdf(c, 0.3, Coat_Weight=0.5), 'b' + k), 2) for k, c in col.items()}
GOLD = gilt()
BLACK = one(lambda m: m.bsdf((0.02, 0.012, 0.02), 0.6), 'ink')
[
    setattr(obj('eye', ball(BLACK, 3), (sx * 0.225, -0.40, 0.10), scale=(0.165, 0.10, 0.165)), 'parent', sk)
    for sx in (-1, 1)
]
[setattr(obj('iris', BD['y'], (sx * 0.225, -0.50, 0.10), scale=(0.045, 0.03, 0.045)), 'parent', sk) for sx in (-1, 1)]
dg = bpy.context.evaluated_depsgraph_get()
bpy.context.view_layer.update()


def on(x, z, off=0.0):
    h, p, n, _ = o.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))
    return np.array(p) + np.array(n) * off if h else None


def dot_(x, z, r, k):
    p = on(x, z)
    if p is not None:
        q = obj('d', BD[k], tuple(p), scale=(r, r * 0.55, r))
        q.parent = sk


for sx in (-1, 1):
    for i in range(14):
        a = i / 14 * TAU
        dot_(sx * 0.225 + 0.235 * np.cos(a), 0.10 + 0.235 * np.sin(a), 0.036, 'mt'[(sx > 0)] if i % 2 else 'y')
    for i in range(6):
        dot_(sx * (0.40 + 0.03 * i), 0.42 + 0.07 * i - 0.012 * i * i, 0.030 - 0.003 * i, 'v')
        dot_(sx * (0.14 + 0.045 * i), 0.74 - 0.010 * i * i, 0.024, 'g')
for i in range(8):
    a = i / 8 * TAU
    dot_(0.115 * np.cos(a), 0.50 + 0.115 * np.sin(a), 0.048, 'm' if i % 2 else 'o' if False else 'm')
dot_(0, 0.50, 0.052, 'y')
[dot_(q, 0.70, 0.03, 't') for q in (-0.07, 0.07)]
dot_(0, 0.30, 0.03, 't')
for i in range(9):
    x = (i - 4) * 0.052
    a, b_ = on(x, -0.33, 0.004), on(x, -0.45, 0.004)
    (a is not None and b_ is not None) and setattr(tube([a, (a + b_) / 2, b_], BLACK, 0.0065), 'parent', sk)
P = [on(x, -0.39, 0.004) for x in np.linspace(-0.25, 0.25, 15)]
P = [p for p in P if p is not None]
setattr(tube(P, BLACK, 0.0065), 'parent', sk)
for sx in (-1, 1):
    p = on(sx * 0.052, -0.13, -0.004)
    q = obj('nose', ball(BLACK, 3), tuple(p), (0, sx * 0.30, 0), (0.040, 0.030, 0.082))
    q.parent = sk
for i in range(11):
    a = np.pi * (i + 0.5) / 11
    bloom_at((0.455 * np.cos(a), 0.30, 2.615 + 0.37 * np.sin(a)), (np.cos(a) * 0.7, -0.85, np.sin(a) * 0.9), 0.25)
# --- candles, first on the altar, then along the path
WX = [wax('w1', (0.96, 0.90, 0.80)), wax('w2', (0.86, 0.10, 0.24)), wax('w3', (0.06, 0.46, 0.46))]
for x, y, z, h, k in [
    (-1.65, 0.05, 0.62, 0.62, 0),
    (-1.25, -0.12, 0.62, 0.40, 1),
    (1.65, 0.05, 0.62, 0.62, 0),
    (1.25, -0.12, 0.62, 0.40, 1),
    (-1.15, 0.30, 1.18, 0.55, 2),
    (1.15, 0.30, 1.18, 0.55, 2),
    (-0.78, 0.52, 1.68, 0.70, 0),
    (0.78, 0.52, 1.68, 0.70, 0),
]:
    candle(x, y, z, h, 0.085, WX[k], 0.30, 7)
for i in range(8):
    y = -1.7 - i * 1.32
    for sx in (-1, 1):
        x = sx * (1.55 + 0.14 * i + rng.normal(0, 0.05))
        candle(x, y, 0, rng.uniform(0.22, 0.62), 0.095, WX[rng.integers(3)] if i % 2 else WX[0], 0.30, 7)
        [
            bloom_at(
                (x + sx * rng.uniform(0.18, 0.55), y + rng.normal(0, 0.35), 0.12),
                (rng.normal(0, 0.3), -0.5, 1),
                rng.uniform(0.26, 0.40),
            )
            for _ in range(4)
        ]
for i in range(64):
    x = rng.uniform(1.9, 7.5) * rng.choice([-1, 1])
    y = rng.uniform(-3, 3)
    bloom_at((x, y, 0.14), (rng.normal(0, 0.3), -0.55, 1), rng.uniform(0.32, 0.50))
PV, PF = petal_data(1, 0.34, 0.2, 0.2, -0.3, 6, 4)
PM = [mesh('pt', PV, PF, q) for q in MM]
for _ in range(1500):
    y = rng.uniform(-13.5, -0.8)
    w = 1.05 + 0.10 * -y * 0.9
    x = rng.normal(0, w * 0.46)
    obj(
        'pt',
        PM[rng.integers(3)],
        (x, y, 0.015 + 0.03 * rng.random()),
        (rng.normal(0, 0.3), rng.normal(0, 0.3), rng.uniform(0, 6)),
        rng.uniform(0.12, 0.19),
    )


# --- papel picado
def picado(x, z, w, h, mat, y, tilt):
    def disc(cx, cz, r, n=18):
        a = np.linspace(0, TAU, n, endpoint=False)
        return np.stack([cx + r * np.cos(a), cz + r * np.sin(a)], -1)

    def dia(cx, cz, r):
        return np.array([(cx + r, cz), (cx, cz + r * 1.35), (cx - r, cz), (cx, cz - r * 1.35)])

    e_ = (
        [(-0.5, 0), (0.5, 0), (0.5, -0.80)]
        + [(0.5 - (i + 0.5) / 6, -0.80 - (0.12 if i % 2 == 0 else 0.03)) for i in range(6)]
        + [(-0.5, -0.80)]
    )
    H_ = (
        [
            disc(-0.13, -0.33, 0.072),
            disc(0.13, -0.33, 0.072),
            dia(0, -0.45, 0.035),
            disc(-0.09, -0.56, 0.022, 10),
            disc(0, -0.575, 0.022, 10),
            disc(0.09, -0.56, 0.022, 10),
        ]
        + [dia(q * 0.38, r_, 0.042) for q in (-1, 1) for r_ in (-0.18, -0.42, -0.64)]
        + [disc(q, -0.12, 0.036, 8) for q in (-0.24, -0.08, 0.08, 0.24)]
        + [disc(q, -0.71, 0.034, 8) for q in (-0.24, -0.08, 0.08, 0.24)]
    )
    R = np.array([[np.cos(tilt), -np.sin(tilt)], [np.sin(tilt), np.cos(tilt)]])
    T = lambda P: (np.asarray(P) * [w, h]) @ R.T + [x, z]
    sheet('pp', [T(np.array(e_)[::-1])] + [T(q) for q in H_], mat, y, 0.002, 0.001)


PP = [
    one(lambda m: m.mix(0.55, m.bsdf(c, 0.7), m.n('BsdfTranslucent', Color=c)), 'pp')
    for c in [(0.86, 0.02, 0.24), (0.02, 0.50, 0.52), (1.0, 0.40, 0.02), (0.36, 0.07, 0.62), (0.10, 0.42, 0.12)]
]
for r_, (y, z0, sag, n) in enumerate([(-1.6, 6.05, 0.62, 13), (1.6, 6.75, 0.55, 15)]):
    X = np.linspace(-7.4, 7.4, n + 1)
    zf = lambda q: z0 - sag * (1 - (((q + 7.4) % 7.4) / 3.7 - 1) ** 2)
    XX = np.linspace(-7.4, 7.39, 160)
    wire(np.stack([XX, zf(XX)], -1), BLACK, y, 0.008)
    [
        picado(
            (X[i] + X[i + 1]) / 2,
            float(zf((X[i] + X[i + 1]) / 2)),
            1.02,
            1.08,
            PP[(i + r_ * 2) % 5],
            y,
            float(np.arctan((zf(X[i + 1] - 0.1) - zf(X[i] + 0.1)) / (X[i + 1] - X[i]))) * 0.8,
        )
        for i in range(n)
    ]
point((0, 2.2, 4.0), (1.0, 0.55, 0.22), 260 if DAY else 330, 0.5)
point((0, -0.6, 3.6), (1.0, 0.62, 0.32), 60, 0.4)
[point((x, 2.4, 5.2), (1.0, 0.58, 0.30), 130, 0.5) for x in (-5, 5)]
area((4.5, -9, 6.5), (0, 0, 3.0), (1.0, 0.72, 0.48), 300 if DAY else 620, 2.2)
area((-6, -11, 7), (0, 0, 2.5), (1.0, 0.90, 0.80) if DAY else (0.72, 0.80, 1.0), 900 if DAY else 330, 3)
world((0.62, 0.50, 0.46) if DAY else (0.014, 0.026, 0.036), 1.0)
finish_scene(OUT)
