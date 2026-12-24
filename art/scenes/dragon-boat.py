import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(55)
reset(SPP, W, H)
cam = camera((0, -19, 2.35), (0, 0, 3.15), 42, 0.75, 17.6)
sky, u, v = sky_canvas(
    [(0, (0.96, 0.92, 0.78)), (0.34, (0.97, 0.93, 0.80)), (0.6, (0.86, 0.90, 0.82)), (1, (0.62, 0.78, 0.76))]
    if DAY
    else [
        (0, (0.11, 0.165, 0.150)),
        (0.34, (0.095, 0.155, 0.145)),
        (0.6, (0.035, 0.075, 0.080)),
        (1, (0.008, 0.024, 0.032)),
    ]
)
add_glow(sky, u, v, 0.530, 0.775, 0.24, (1.0, 0.74, 0.44) if DAY else (1.0, 0.84, 0.56), 0.24)
r = np.hypot((u - 0.530) * 16 / 9, v - 0.775)
q = np.clip((0.062 - r) * 420, 0, 1)[..., None]
sky = sky * (1 - q) + q * (np.array([0.96, 0.30, 0.12]) if DAY else np.array([0.80, 0.66, 0.42]))
add_clouds(sky, u, v, (1.0, 0.97, 0.88) if DAY else (0.13, 0.175, 0.160), 21, (2.0, 14), 0.50, 2.0, 0.65, (0.28, 0.90))
if not DAY:
    add_stars(sky, rng, 260, 0.55, 0.05)
backdrop(sky, cam, 260)
AIR = (0.93, 0.91, 0.80) if DAY else (0.085, 0.140, 0.132)
plane(
    water(
        'river',
        (0.34, 0.46, 0.42) if DAY else (0.010, 0.030, 0.030),
        0.02,
        0.030,
        0.8,
        stretch=(0.45, 1.9, 1),
        detail=4,
    ),
    -200,
    200,
    -19,
    250,
)


# --- karst peaks receding into mist
def karst(name, y, cols, seed, sc=1.0):
    r = np.random.default_rng(seed)
    m = Mat(name)
    g = m.n('NewGeometry')
    z = m.n('SeparateXYZ', Vector=g.outputs['Normal']).outputs['Z']
    f = m.math(
        'MULTIPLY',
        m.math(
            'SUBTRACT',
            m.math('ADD', z, m.math('MULTIPLY', m.math('SUBTRACT', m.noise(1.1, 8, rough=0.65), 0.5), 1.6)),
            0.18,
        ),
        1.8,
        clamp=True,
    )
    c = m.mixc(
        f, (0.20, 0.23, 0.19) if DAY else (0.020, 0.032, 0.030), (0.10, 0.26, 0.13) if DAY else (0.012, 0.050, 0.032)
    )
    b = m.bsdf(c, 0.9)
    m.put(b.inputs['Normal'], m.bump(m.noise(2.0, 9, rough=0.68), 0.9, 0.35))
    pz = m.n('SeparateXYZ', Vector=m.n('NewGeometry').outputs['Position']).outputs['Z']
    top = max(q[1] for q in cols)
    low = m.math(
        'MULTIPLY',
        m.math('POWER', m.math('SUBTRACT', 1.0, m.math('DIVIDE', pz, top * 0.92), clamp=True), 1.25),
        0.90,
        clamp=True,
    )
    mat = m.done(m.mix(low, m.fog(b, AIR, 0.0095, 16), m.emit(AIR)))
    for x, h, w in cols:
        a, t = np.meshgrid(np.linspace(0, TAU, 72, endpoint=False), np.linspace(0, 1, 60), indexing='xy')
        sd = r.uniform(0, 90)
        prof = (1 - t**3.1) ** 0.62 * (1.0 + 0.22 * np.sin(t * 5 + sd))
        rad = (
            w
            * prof
            * (
                1
                + 0.55 * (fbm(np.cos(a) * 1.3 + sd, t * 2.4 + np.sin(a) * 1.3, seed, 6, 0.58) - 0.5)
                + 0.30 * (fbm(a * 3.2 + sd, t * 0.9, seed + 5, 4) - 0.5)
            )
        )
        lean = w * 0.35 * np.sin(sd) * t**2
        obj(
            name,
            mesh(
                name,
                np.stack(
                    [
                        rad * np.cos(a) + lean,
                        rad * np.sin(a) * 0.8,
                        h * t - 0.6 + 0.10 * h * (fbm(a * 2, t * 6, seed + 8, 4) - 0.5) * t,
                    ],
                    -1,
                ).reshape(-1, 3),
                quads(60, 72, True),
                mat,
            ),
            (x, y + r.uniform(-2, 2), 0),
        )


karst('k1', 24, [(-15.5, 11.5, 3.6), (-10.6, 7.0, 2.7), (16.5, 12.5, 3.8), (11.6, 6.6, 2.6)], 3)
karst('k2', 46, [(-27, 15, 5), (-19.5, 19.5, 4.8), (-9, 12.5, 4.0), (22, 21, 5.4), (31, 14, 5.0), (14.5, 11, 3.6)], 7)
karst(
    'k3',
    84,
    [(-40, 26, 8), (-27, 33, 7.4), (-13, 22, 6.4), (-3.0, 13, 5.0), (15.5, 24, 6.4), (29, 36, 8.0), (44, 25, 8)],
    12,
)
karst('k4', 140, [(-60, 40, 12), (-38, 50, 11), (-15, 36, 10), (4, 19, 9), (33, 43, 11), (58, 52, 13)], 19)
for y, z1, a_, sd in [
    (66, 13, 0.85, 2),
    (36, 7.5, 0.80, 6),
    (17.5, 3.8, 0.60, 9),
    (13, 1.5, 0.72, 21),
    (9, 1.9, 0.34, 13),
]:
    mist(y, -80, 80, -0.2, z1, AIR, a_, 0.10 if y > 30 else 0.20, sd)
# --- one long boat, lacquer and gilt
RED = one(lambda m: m.bsdf((0.62, 0.018, 0.012), 0.18, Coat_Weight=0.9, Coat_Roughness=0.05), 'lac')
GOLD = gilt('gold', 0.20)
JADE = (
    lambda m: (
        lambda v: (
            lambda b: (
                m.put(b.inputs['Normal'], m.bump(m.math('MULTIPLY', v.outputs['Distance'], 1.6), 0.55, 0.035)),
                m.done(b),
            )[1]
        )(
            m.bsdf(
                m.mixc(
                    m.math('MULTIPLY', v.outputs['Distance'], 1.9, clamp=True),
                    (0.020, 0.36, 0.19),
                    (0.004, 0.13, 0.075),
                ),
                0.24,
                Coat_Weight=0.7,
                Coat_Roughness=0.08,
            )
        )
    )(
        (
            setattr((n := m.t.nodes.new('ShaderNodeTexVoronoi')).inputs['Scale'], 'default_value', 13.0),
            m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'], n.inputs['Vector']),
            n,
        )[2]
    )
)(Mat('jade'))
BLADE = one(lambda m: m.bsdf((0.55, 0.020, 0.014), 0.6), 'blade')
DARK = one(lambda m: m.bsdf((0.05, 0.020, 0.012), 0.6), 'dk')
IV = one(lambda m: m.bsdf((0.96, 0.90, 0.78), 0.4), 'iv')
BLK = one(lambda m: m.bsdf((0.01, 0.01, 0.01), 0.1), 'blk')
B = link(bpy.data.objects.new('boat', None))
B.location = (-0.35, -1.35, 0.02)
B.rotation_euler = (0, 0, 0.045)
B.scale = (1.12,) * 3


def add(o):
    o.parent = B
    return o


L = 4.15
X = np.linspace(-L, L, 90)
sh = lambda x: 0.40 + 0.55 * np.abs(x / L) ** 3.2
wd = lambda x: 0.43 * np.clip(1 - np.abs(x / L) ** 2.6, 0, 1) ** 0.62 + 0.02
kl = lambda x: -0.10 + 0.93 * np.abs(x / L) ** 4.2
A = np.linspace(-1, 1, 21)
V = np.stack(
    [
        np.stack(
            [
                np.full(21, x),
                wd(x) * np.sin(A * np.pi / 2) * (1 - 0.0 * A**2),
                kl(x) + (sh(x) - kl(x)) * np.abs(A) ** 2.4,
            ],
            -1,
        )
        for x in X
    ]
).reshape(-1, 3)
o = add(obj('hull', mesh('hull', V, quads(90, 21), RED)))
s = o.modifiers.new('s', 'SOLIDIFY')
s.thickness = 0.035
for sg in (-1, 1):
    add(tube([(x, sg * (wd(x) + 0.012), sh(x) + 0.012) for x in X], GOLD, 0.026, res=4))
    add(tube([(x, sg * (wd(x) * 0.985 + 0.02), sh(x) - 0.115) for x in X[4:-4]], GOLD, 0.010))
    for i in range(46):
        x = -L * 0.88 + i * L * 1.76 / 45
        k = np.linspace(0, np.pi, 12)
        add(
            tube(
                [
                    (
                        x + 0.078 * np.cos(q),
                        sg * (wd(x) * 0.93 + 0.035 - 0.05 * np.sin(q) * 0),
                        sh(x) - 0.16 - 0.105 * np.sin(q),
                    )
                    for q in k
                ],
                GOLD,
                0.0065,
                res=2,
            )
        )
# head and tail
NK = lambda q: np.interp(q, [0, 0.30, 1], [0.09, 0.25, 0.185])
P = smooth(
    [(-3.45, 0, 0.56), (-3.98, 0, 0.72), (-4.38, 0, 0.98), (-4.60, 0, 1.36), (-4.63, 0, 1.74), (-4.74, 0, 2.08)],
    12,
    False,
)
add(tube(P, JADE, 1, taper=NK(np.linspace(0, 1, len(P))), res=8))
[
    add(
        tube(
            [
                (p[0] + 0.0 + r_ * np.cos(a) * 0.9, r_ * np.sin(a), p[2] + r_ * np.cos(a) * 0.5)
                for a in np.linspace(-2.2, 2.2, 16)
            ],
            GOLD,
            0.008,
            res=2,
        )
    )
    for p, r_ in ((P[i], NK(i / (len(P) - 1)) * 1.03) for i in range(17, len(P) - 3, 4))
]
hd = link(bpy.data.objects.new('hd', None))
hd.location = (-4.86, 0, 2.16)
hd.scale = (0.62,) * 3
hd.parent = B


def ah(o):
    o.parent = hd
    return o


ah(
    obj(
        'skull',
        sdf_mesh(
            'dh',
            [
                ((0.10, 0, 0.06), (0.40, 0.29, 0.27)),
                ((-0.38, 0, 0.02), (0.42, 0.20, 0.135), (0, -0.08, 0)),
                ((-0.70, 0, 0.08), (0.17, 0.185, 0.12)),
                ((-0.02, 0.17, 0.24), (0.17, 0.085, 0.10)),
                ((-0.02, -0.17, 0.24), (0.17, 0.085, 0.10)),
                ((-0.30, 0, -0.24), (0.36, 0.155, 0.065), (0, 0.20, 0)),
                ((0.20, 0, -0.12), (0.24, 0.20, 0.20)),
            ],
            JADE,
            (-1, -0.45, -0.5),
            (0.65, 0.45, 0.5),
            110,
            0.07,
        ),
    )
)
for q in (-1, 1):
    ah(obj('eye', ball(IV, 3), (-0.10, q * 0.205, 0.235), scale=0.082))
    ah(obj('pu', ball(BLK, 2), (-0.135, q * 0.268, 0.245), scale=0.040))
    ah(
        tube(
            smooth(
                [(-0.22, q * 0.20, 0.30), (-0.08, q * 0.26, 0.385), (0.10, q * 0.24, 0.37), (0.24, q * 0.28, 0.46)],
                8,
                False,
            ),
            GOLD,
            0.030,
            taper=np.linspace(0.6, 1.1, 25),
        )
    )
    H1 = smooth(
        [(0.16, q * 0.13, 0.26), (0.36, q * 0.19, 0.56), (0.64, q * 0.25, 0.74), (0.98, q * 0.29, 0.84)], 10, False
    )
    ah(tube(H1, GOLD, 0.056, taper=np.linspace(1, 0.25, len(H1)), res=5))
    H2 = smooth([(0.42, q * 0.20, 0.60), (0.44, q * 0.27, 0.82), (0.56, q * 0.31, 0.98)], 8, False)
    ah(tube(H2, GOLD, 0.036, taper=np.linspace(1, 0.3, len(H2)), res=4))
    W_ = smooth(
        [
            (-0.74, q * 0.16, 0.08),
            (-0.98, q * 0.30, 0.20),
            (-1.12, q * 0.36, -0.06),
            (-1.02, q * 0.40, -0.34),
            (-1.16, q * 0.44, -0.56),
        ],
        10,
        False,
    )
    ah(tube(W_, GOLD, 0.021, taper=np.linspace(1, 0.3, len(W_))))
    ah(obj('nost', ball(GOLD, 2), (-0.80, q * 0.085, 0.165), scale=0.048))
    for i in range(5):
        ah(
            lathe(
                [(0, 0), (0.022, 0), (0.012, 0.06), (0, 0.10)],
                IV,
                (-0.68 + i * 0.115, q * (0.150 - 0.004 * i), -0.045),
                1,
                10,
                r=(np.pi, 0, 0),
                dense=0,
            )
        )
    for i in range(6):
        M_ = smooth(
            [
                (0.30, q * 0.16, 0.12 - i * 0.085),
                (0.58, q * (0.26 + 0.02 * i), 0.10 - i * 0.11),
                (0.86, q * (0.22 + 0.03 * i), 0.16 - i * 0.16),
                (1.08, q * (0.30 + 0.02 * i), 0.06 - i * 0.17),
            ],
            8,
            False,
        )
        ah(
            tube(
                M_,
                GOLD if i % 2 else one(lambda m: m.bsdf((0.85, 0.16, 0.02), 0.4), 'mane'),
                0.046,
                taper=np.sin(np.linspace(0.5, np.pi, len(M_))) + 0.12,
            )
        )
ah(
    tube(
        smooth([(-0.55, 0, -0.20), (-0.78, 0, -0.16), (-0.92, 0, -0.24), (-1.02, 0, -0.18)], 6, False),
        RED,
        0.040,
        taper=np.linspace(1.3, 0.4, 19),
    )
)
for i in range(5):
    T_ = smooth(
        [
            (3.55, 0, 0.60),
            (4.02, 0, 0.76),
            (4.42, 0, 0.98 + 0.02 * i),
            (4.62 + 0.05 * i, 0, 1.46 - 0.05 * i),
            (4.42 + 0.16 * i, 0.02 * i, 1.92 - 0.14 * i),
            (4.62 + 0.24 * i, 0.03 * i, 2.22 - 0.24 * i),
        ],
        10,
        False,
    )
    add(
        tube(
            T_,
            JADE if i % 2 == 0 else GOLD,
            1,
            taper=np.interp(np.linspace(0, 1, len(T_)), [0, 0.25, 1], [0.07, 0.14, 0.012]) * (1 - 0.10 * i),
            res=6,
        )
    )
# crew: a drummer at the bow, ten paddlers, one helmsman
SK = one(lambda m: m.bsdf((0.62, 0.36, 0.22), 0.6), 'sk')
TU = [one(lambda m: m.bsdf(c, 0.75), 'tu') for c in [(0.70, 0.10, 0.02), (0.88, 0.78, 0.58)]]
HAT = one(lambda m: m.bsdf((0.72, 0.52, 0.24), 0.8), 'hat')
SB = ball(SK, 2)


def man(x, y, c, lean=0.18, oar=True, sg=1):
    z = 0.34
    body = lathe(
        [(0, 0), (0.115, 0), (0.135, 0.10), (0.145, 0.30), (0.11, 0.40), (0.05, 0.44), (0, 0.45)],
        TU[c],
        (x, y, z),
        1,
        20,
        r=(0, -lean, 0),
        dense=3,
    )
    add(body)
    hx = x - np.sin(lean) * 0.54
    hz = z + np.cos(lean) * 0.54
    add(obj('h', SB, (hx, y, hz), scale=(0.080, 0.074, 0.092)))
    add(
        lathe(
            [(0, 0.115), (0.03, 0.10), (0.10, 0.045), (0.175, 0.0), (0.170, -0.008), (0, 0.06)],
            HAT,
            (hx, y, hz + 0.035),
            1,
            28,
            r=(0, -lean, 0),
            dense=0,
        )
    )
    if oar:
        p0, p1 = np.array([x - 0.10, y, z + 0.40]), np.array([x - 0.30, y + sg * 0.22, z + 0.20])
        add(tube([p0, p1], SK, 0.026))
        add(
            tube(
                [np.array([x - 0.02, y - sg * 0.02, z + 0.42]), np.array([x - 0.24, y + sg * 0.06, z + 0.52])],
                SK,
                0.026,
            )
        )
        a, b_ = np.array([x - 0.22, y + sg * 0.02, z + 0.60]), np.array([x - 0.42, y + sg * 0.52, -0.10])
        add(tube([a, b_], HAT, 0.014))
        d = (b_ - a) / np.linalg.norm(b_ - a)
        n_ = np.array([1, 0, 0]) - d * d[0]
        n_ /= np.linalg.norm(n_)
        Q = [
            b_ - d * 0.36 + n_ * 0.045,
            b_ - d * 0.30 + n_ * 0.070,
            b_ + n_ * 0.062,
            b_ + d * 0.03,
            b_ - n_ * 0.062,
            b_ - d * 0.30 - n_ * 0.070,
            b_ - d * 0.36 - n_ * 0.045,
        ]
        q = add(obj('bl', mesh('bl', Q, [tuple(range(7))], BLADE, False)))
        q.modifiers.new('s', 'SOLIDIFY').thickness = 0.012


for i in range(5):
    x = -1.75 + i * 0.82
    [man(x, sg * 0.20, i % 2, 0.20, True, sg) for sg in (-1, 1)]
add(
    lathe(
        [(0, 0), (0.17, 0), (0.205, 0.04), (0.215, 0.17), (0.205, 0.30), (0.17, 0.34), (0, 0.34)],
        RED,
        (-2.52, 0, 0.40),
        dense=3,
        segs=40,
    )
)
add(lathe([(0, 0.012), (0.17, 0.010), (0.175, 0)], IV, (-2.52, 0, 0.738), dense=0, segs=40))
[
    add(
        tube(
            [(-2.52 + 0.211 * np.cos(a), 0.211 * np.sin(a), z) for a in np.linspace(0, TAU, 40, endpoint=False)],
            GOLD,
            0.012,
            True,
        )
    )
    for z in (0.455, 0.685)
]
man(-3.02, 0, 0, -0.12, False)
[add(tube([(-2.98, q * 0.10, 0.76), (-2.80, q * 0.16, 0.86), (-2.62, q * 0.08, 0.80)], SK, 0.022)) for q in (-1, 1)]
man(2.85, 0, 0, 0.06, False)
add(tube([(2.74, 0, 0.92), (4.25, 0.20, -0.08)], HAT, 0.020))
add(tube([(3.35, 0, 0.5), (3.35, 0, 1.92)], GOLD, 0.013))
FL = sheet(
    'flag',
    [
        smooth(
            [
                (3.36, 1.90),
                (3.72, 1.96),
                (4.02, 1.84),
                (4.34, 1.86),
                (4.05, 1.68),
                (4.32, 1.52),
                (3.96, 1.46),
                (3.66, 1.44),
                (3.36, 1.40),
            ],
            6,
        )
    ],
    RED,
    0,
    0.004,
    0.002,
)
FL.parent = B
WR = one(
    lambda m: m.bsdf(
        (0.95, 0.97, 0.94), 0.5, Emission_Color=(0.8, 0.9, 0.86), Emission_Strength=0.10 if not DAY else 0.3
    ),
    'foam',
)
n = 900
a = rng.uniform(0, 1, n)
sd_ = rng.choice([-1, 1], n)
x = -4.5 + a * 9.6
cloud_points(
    np.stack(
        [
            x - 0.35,
            -1.35 + (x + 0.3) * 0.045 + sd_ * (0.18 + 0.62 * a) + rng.normal(0, 0.05 + 0.08 * a, n),
            rng.random(n) ** 3 * 0.07 * (1 - a) + 0.005,
        ],
        -1,
    ),
    0.006 + 0.012 * rng.random(n) ** 3,
    WR,
)
# --- bamboo leaning in from the corner
BM = one(
    lambda m: m.bsdf(
        (
            m.mixc(m.noise(2, 3), (0.05, 0.16, 0.045), (0.16, 0.32, 0.08))
            if DAY
            else m.mixc(m.noise(2, 3), (0.012, 0.050, 0.022), (0.035, 0.105, 0.040))
        ),
        0.35,
        Coat_Weight=0.3,
    ),
    'bam',
)
LV, LF = petal_data(1, 0.085, 0.10, 0.3, 0.95, 12, 5, 0.05)
BLf = mesh('bl', LV, LF, leafy('bl', (0.020, 0.105, 0.030) if not DAY else (0.06, 0.26, 0.05), 0.45, 0.4))
for x0, y0, ln, r_, top in [
    (-7.75, -5.6, 0.10, 0.085, 9),
    (-6.95, -4.6, -0.05, 0.062, 9),
    (7.5, -5.4, -0.12, 0.080, 9),
]:
    for i in range(13):
        z = -0.2 + i * 0.66
        x = x0 + ln * i * 0.66
        lathe(
            [(0, 0), (r_ * 1.10, 0), (r_ * 0.97, 0.05), (r_ * 0.95, 0.58), (r_ * 1.10, 0.64), (0, 0.65)],
            BM,
            (x, y0, z),
            1,
            24,
            r=(0, ln, 0),
            dense=0,
        )
    for i in range(34):
        z = rng.uniform(2.2, 7.2)
        x = x0 + ln * z
        sg = rng.choice([-1, 1]) if abs(x0) > 7 else rng.choice([-1, 1, 1])
        tw = smooth([(x, y0, z), (x + sg * 0.35, y0 - 0.05, z + 0.16), (x + sg * 0.85, y0 - 0.1, z + 0.08)], 5, False)
        tube(tw, BM, 0.009)
        for j in range(5):
            p = tw[rng.integers(5, len(tw))]
            a = rng.normal(-0.55, 0.45)
            o = obj('bl', BLf, tuple(p), (0, 0, 0), rng.uniform(0.62, 1.05))
            o.rotation_euler = (
                Vector((sg * np.cos(a), rng.normal(0, 0.35), np.sin(a))).to_track_quat('Y', 'Z').to_euler()
            )
sun((-0.50, 0.40, -0.50), (1.0, 0.88, 0.66) if DAY else (0.90, 0.92, 0.86), 3.0 if DAY else 0.8, 0.06)
area((-3, -12, 8), (-1, -1, 1), (1.0, 0.94, 0.84), 700 if DAY else 900, 2.6)
area((5, 6, 5), (0, -1, 1), (1.0, 0.82, 0.56), 500, 2.4)
world((0.74, 0.76, 0.68) if DAY else (0.036, 0.056, 0.052), 1.0)
finish_scene(OUT)
