import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(413)
reset(SPP, W, H)
cam = camera((0, -11.5, 2.75), (0, 0, 1.82), 46, 0.50, 10.9)
sky, u, v = sky_canvas(
    [(0, (0.55, 0.84, 0.92)), (0.42, (0.72, 0.92, 0.95)), (0.66, (0.60, 0.84, 0.95)), (1, (0.36, 0.68, 0.92))]
    if DAY
    else [
        (0, (0.012, 0.075, 0.110)),
        (0.42, (0.018, 0.100, 0.140)),
        (0.66, (0.008, 0.045, 0.085)),
        (1, (0.003, 0.014, 0.036)),
    ]
)
add_glow(sky, u, v, 0.66, 0.84, 0.34, (1.0, 0.92, 0.62), 0.55 if DAY else 0.16)
for _ in range(120):
    add_glow(
        sky,
        u,
        v,
        rng.random(),
        rng.uniform(0.36, 1),
        rng.uniform(0.012, 0.034),
        [(1.0, 0.86, 0.40), (0.70, 0.95, 1.0), (1.0, 0.96, 0.80)][rng.integers(3)],
        rng.uniform(0.06, 0.30) * (0.9 if DAY else 0.8),
        power=8,
    )
backdrop(sky, cam, 40)
bx, by = 0, -0.5
plane(
    water(
        'pool',
        (0.12, 0.42, 0.50) if DAY else (0.004, 0.036, 0.054),
        0.012,
        0.030,
        1.3,
        [
            (bx, by, 11.0, 0.55, 0.42),
            (-3.9, 1.6, 15, 0.30, 0.85),
            (3.7, 2.4, 15, 0.28, 0.85),
            (-2.7, -3.0, 17, 0.20, 1.1),
        ],
        (0.7, 1.3, 1),
    ),
    -40,
    40,
    -11,
    60,
)
SILVER = (
    lambda m: m.done(
        (lambda b: (m.put(b.inputs['Normal'], m.bump(m.noise(26, 5), 0.08, 0.01)), b)[1])(
            m.bsdf((0.92, 0.90, 0.86), m.math('ADD', 0.14, m.math('MULTIPLY', m.noise(6, 5), 0.14)), Metallic=1.0)
        )
    )
)(Mat('silver'))
GOLD = gilt()
# --- repoussé silver bowl, brimming
lathe(
    [
        (0, 0.02),
        (0.52, 0.02),
        (0.60, 0.10),
        (0.52, 0.20),
        (0.60, 0.28),
        (1.02, 0.50),
        (1.30, 0.92),
        (1.36, 1.30),
        (1.42, 1.40),
        (1.36, 1.40),
        (1.28, 1.28),
        (1.20, 0.92),
        (0.9, 0.55),
        (0, 0.44),
    ],
    SILVER,
    (bx, by, -0.05),
    dense=7,
    segs=144,
)


def on(a, z, off=0.012):
    t = np.interp(z, [0.50, 0.92, 1.30], [1.02, 1.30, 1.36])
    return np.stack([bx + (t + off) * np.cos(a), by + (t + off) * np.sin(a), z - 0.05 + 0 * a], -1)


for z in (0.60, 1.20):
    tube(on(np.linspace(0, TAU, 140, endpoint=False), np.full(140, z)), GOLD, 0.016, True)
for j in range(18):
    a0 = j * TAU / 18
    t = np.linspace(0, np.pi, 40)
    tube(on(a0 + 0.155 * np.cos(t) * np.sin(t * 0.5 + 0.8), 0.64 + 0.50 * np.sin(t) ** 0.8), GOLD, 0.010)
    tube(on(a0 + 0.095 * np.cos(t) * np.sin(t * 0.5 + 0.8), 0.64 + 0.33 * np.sin(t) ** 0.8), GOLD, 0.007)
    obj('b', ball(GOLD, 2), tuple(on(np.array([a0]), np.array([0.72]), 0.02)[0]), scale=0.030)
    obj('b', ball(GOLD, 2), tuple(on(np.array([a0 + TAU / 36]), np.array([1.08]), 0.02)[0]), scale=0.022)
obj(
    'bw',
    mesh(
        'bw',
        np.concatenate(
            [
                [(0, 0, 0)],
                np.stack(
                    [
                        1.345 * np.cos(np.linspace(0, TAU, 96, endpoint=False)),
                        1.345 * np.sin(np.linspace(0, TAU, 96, endpoint=False)),
                        np.zeros(96),
                    ],
                    -1,
                ),
            ]
        ),
        [(0, i + 1, (i + 1) % 96 + 1) for i in range(96)],
        water('bw', (0.10, 0.34, 0.40) if DAY else (0.010, 0.060, 0.080), 0.01, 0.014, 2.4, [(0.3, 0.1, 24, 0.3, 1.6)]),
        False,
    ),
    (bx, by, 1.325),
)


# --- frangipani and rose petals afloat
def fr(name, c0, c1, k=1.9):
    m = Mat(name)
    l = m.t.nodes.new('ShaderNodeVectorMath')
    l.operation = 'LENGTH'
    m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'], l.inputs[0])
    q = m.mixc(m.math('MULTIPLY', l.outputs['Value'], k, clamp=True), c0, c1)
    return m.done(
        m.mix(0.35, m.bsdf(q, 0.42, Subsurface_Weight=0.2, Subsurface_Scale=0.04), m.n('BsdfTranslucent', Color=q))
    )


def frang(mat, seed):
    b = Build()
    t, a = np.meshgrid(np.linspace(0, 1, 16), np.linspace(-1, 1, 11), indexing='ij')
    wd = 0.27 * (t**0.75 * (1 - t) ** 0.42) / 0.46
    X = a * wd + 0.10 * t**1.6
    Y = t * 0.62
    Z = 0.15 * t**0.8 - 0.16 * t**3 + 0.07 * a * np.sin(t * np.pi) + 0.10 * np.abs(a) ** 3 * t
    V, F = np.stack([X, Y, Z], -1).reshape(-1, 3), quads(16, 11)
    for k in range(5):
        b.add(V, F, 0, xf(1, rot('z', k * TAU / 5) @ rot('y', 0.22)))
    return b.make('fr', [mat])


FW, FP = frang(fr('fw', (1.0, 0.50, 0.035), (1.0, 0.96, 0.90)), 0), frang(
    fr('fp', (1.0, 0.52, 0.05), (0.98, 0.36, 0.46), 1.5), 1
)
PV, PF = petal_data(1, 0.46, 0.30, 0.15, -0.3, 9, 7)
RP = [
    mesh('rp', PV, PF, fr('rp', c, tuple(min(1, x * 1.35 + 0.04) for x in c), 1))
    for c in [(0.76, 0.020, 0.10), (0.95, 0.30, 0.40), (1.0, 0.52, 0.05)]
]


def pil(z, pts, k0=0.62):
    [
        obj(
            'fr',
            (FW if i % 3 else FP),
            (x, y, z),
            (rng.normal(-0.06, 0.10), rng.normal(0, 0.10), rng.uniform(0, 6)),
            k0 * rng.uniform(0.85, 1.1),
        )
        for i, (x, y) in enumerate(pts)
    ]


pil(
    1.335,
    [
        (bx - 0.62, by - 0.46),
        (bx + 0.35, by - 0.72),
        (bx + 0.82, by + 0.05),
        (bx - 0.12, by + 0.10),
        (bx - 0.85, by + 0.32),
        (bx + 0.30, by + 0.70),
    ],
    0.62,
)
[
    obj(
        'rp',
        RP[rng.integers(3)],
        (bx + r * np.cos(a), by + r * np.sin(a), 1.34),
        (rng.normal(0, 0.12), rng.normal(0, 0.12), rng.uniform(0, 6)),
        0.17,
    )
    for r, a in zip(1.15 * np.sqrt(rng.random(24)), rng.uniform(0, TAU, 24))
]
pil(
    0.02,
    [
        (-2.35, -1.7),
        (-3.9, 0.4),
        (2.55, -1.9),
        (3.6, 0.1),
        (-1.65, -3.1),
        (1.35, -3.3),
        (4.9, 2.4),
        (-5.4, 2.6),
        (-2.6, 3.4),
        (2.7, 4.2),
        (0.4, 5.4),
    ],
    0.66,
)
[
    obj(
        'rp',
        RP[rng.integers(3)],
        (x, y, 0.02),
        (rng.normal(0, 0.12), rng.normal(0, 0.12), rng.uniform(0, 6)),
        rng.uniform(0.15, 0.22),
    )
    for x, y in scatter_flat(rng, 110, (-7, 7, -5, 8), 0.5, lambda x, y: np.hypot(x - bx, y - by) > 1.7)
]
# --- ratchaphruek, the golden shower tree
YEL = fr('yel', (1.0, 0.42, 0.012), (1.0, 0.74, 0.05), 2.2)
BUDM = one(lambda m: m.bsdf((0.62, 0.66, 0.10), 0.5), 'bud')
STM = one(lambda m: m.bsdf((0.30, 0.36, 0.10), 0.6), 'stm')
b = flower([(5, 0.5, 0.23, 1.02, 0.34, -0.15, 0, 0.7)], None, 1)
[
    b.add(
        *ico_data(1),
        1,
        xf(
            np.array([0.018, 0.018, 0.10]),
            rot('z', k * 1.25) @ rot('x', 0.4),
            (0.05 * np.cos(k * 1.25), 0.05 * np.sin(k * 1.25), 0.16),
        )
    )
    for k in range(5)
]
RF = b.make('rf', [YEL, BUDM])
BD = ball(BUDM, 2)
LV, LF = petal_data(1, 0.24, 0.10, 0.3, 0.5, 10, 5)
LM = mesh('lf', LV, LF, leafy('lf', (0.035, 0.16, 0.030) if not DAY else (0.08, 0.30, 0.05), 0.4))


def raceme(x, y, z, L, seed):
    r = np.random.default_rng(seed)
    sw = r.normal(0, 0.10)
    P = lambda t: np.array([x + sw * t**2 + 0.03 * np.sin(t * 7 + seed), y + 0.02 * np.sin(t * 5), z - L * t])
    tube([P(t) for t in np.linspace(0, 1, 24)], STM, 0.014, res=2)
    n = int(L * 34)
    for i in range(n):
        t = 0.06 + 0.94 * i / n
        a = i * 2.399963
        rr = 0.25 * (1 - t) ** 0.55 + 0.035
        p = P(t) + [rr * np.cos(a), rr * np.sin(a), -0.02]
        q = Vector((np.cos(a), np.sin(a), -0.30))
        tube([P(t), p], STM, 0.0045, res=1)
        if t < 0.80:
            obj('rf', RF, p, q.to_track_quat('Z', 'Y').to_euler(), r.uniform(0.24, 0.33) * (1.05 - 0.35 * t))
        else:
            obj('bd', BD, p, scale=(0.042 * (1.7 - t),) * 3)


for i, (x, y, L) in enumerate(
    [
        (-4.65, -0.6, 2.5),
        (-3.95, 0.5, 1.85),
        (-3.25, -0.2, 1.35),
        (-5.35, 0.6, 1.9),
        (4.75, -0.4, 2.35),
        (4.05, 0.6, 1.75),
        (3.35, 0, 1.25),
        (5.45, 0.5, 1.95),
        (-2.6, 0.9, 0.95),
        (2.65, 1.0, 0.9),
    ]
):
    raceme(x, y, 4.50 + 0.05 * i % 0.3, L, i)
for x0 in (-6.2, 1.9):
    for _ in range(46):
        obj(
            'lf',
            LM,
            (x0 + rng.uniform(0, 4.3), rng.uniform(-0.8, 1.2), rng.uniform(4.15, 5.0)),
            (rng.uniform(1.6, 2.7), rng.normal(0, 0.5), rng.uniform(0, 6)),
            rng.uniform(0.45, 0.80),
        )
for _ in range(22):
    obj('rf', RF, (rng.uniform(-5, 5), rng.uniform(-2, 2), rng.uniform(0.6, 4)), tuple(rng.uniform(0, 6, 3)), 0.22)
# --- a crown of droplets thrown up from the bowl
DR = ball(
    (
        lambda m: (
            lambda lw: m.done(
                m.mix(
                    m.math(
                        'ADD', 0.07, m.math('MULTIPLY', m.math('POWER', lw.outputs['Facing'], 2.0), 0.85), clamp=True
                    ),
                    m.n('BsdfTransparent', Color=(0.93, 0.98, 1.0)),
                    m.n('BsdfAnisotropic', Color=(1, 1, 1), Roughness=0.015),
                )
            )
        )(m.t.nodes.new('ShaderNodeLayerWeight'))
    )(Mat('drop')),
    4,
)
for i in range(150):
    a = rng.uniform(0, TAU)
    t = rng.random()
    vr, vz = rng.uniform(0.7, 1.9), rng.uniform(1.6, 3.3)
    x = bx + (0.35 + vr * t) * np.cos(a)
    y = by + (0.35 + vr * t) * np.sin(a)
    z = 1.34 + vz * t - 2.1 * t * t
    s = 0.012 + 0.040 * rng.random() ** 3
    z > 1.38 and obj('dr', DR, (x, y, z), scale=(s, s, s * rng.uniform(1.0, 1.5)))
sun((-0.42, 0.50, -0.62), (1.0, 0.93, 0.78) if DAY else (0.72, 0.92, 1.0), 4.0 if DAY else 1.1, 0.03)
area((-5, -7, 6), (0, 0, 1.4), (1.0, 0.96, 0.88), 420 if DAY else 520, 2.4)
area((5, 5, 6), (0, 0, 2.4), (1.0, 0.90, 0.62), 520 if DAY else 560, 2.4)
area((0, -8, 1.2), (0, 0, 3.4), (1, 0.92, 0.74), 120, 3)
world((0.62, 0.80, 0.86) if DAY else (0.016, 0.050, 0.066), 1.0)
finish_scene(OUT)
