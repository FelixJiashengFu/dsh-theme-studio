import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(320)
reset(SPP, W, H)
cam = camera((0, -13, 2.75), (0, 0, 1.92), 50, 0.42, 12.6)
# --- a niche of turquoise tile with a rising sun of gilt rays
m = Mat('wall')
b = m.bsdf(
    (
        m.mixc(m.noise(0.7, 6), (0.88, 0.80, 0.68), (0.96, 0.90, 0.80))
        if DAY
        else m.mixc(m.noise(0.7, 6), (0.018, 0.055, 0.070), (0.032, 0.085, 0.100))
    ),
    0.85,
)
m.put(b.inputs['Normal'], m.bump(m.noise(9, 6), 0.15, 0.03))
WALL = m.done(b)
plane(WALL, -30, 30, -1, 1).matrix_world = bpy.data.objects.new('t', None).matrix_world
bpy.data.objects.remove(bpy.data.objects['plane'])
obj('wall', mesh('wall', [(-30, 4.2, -2), (30, 4.2, -2), (30, 4.2, 16), (-30, 4.2, 16)], [(0, 1, 2, 3)], WALL, False))
GOLD = gilt()
GOLD2 = gilt('g2', 0.34, (1.0, 0.66, 0.28))


def ogee(w, h, base=0):
    R = smooth(
        [
            (w, base),
            (w, base + h * 0.30),
            (w * 0.985, base + h * 0.52),
            (w * 0.84, base + h * 0.72),
            (w * 0.50, base + h * 0.87),
            (w * 0.18, base + h * 0.955),
            (0, base + h * 1.02),
        ],
        12,
        False,
    )
    return np.concatenate([R, (R * [-1, 1])[::-1][1:]])


A0, A1 = ogee(3.55, 6.0), ogee(3.15, 5.62)
sheet(
    'arch', [np.concatenate([[[-14, -1], [14, -1], [14, 12], [-14, 12]]]), ogee(3.55, 6.0, -0.9)], WALL, 3.6, 0.30, 0.03
)
wire(A0, GOLD, 3.24, 0.045)
m = Mat('tile')
vo = m.t.nodes.new('ShaderNodeTexVoronoi')
vo.inputs['Scale'].default_value = 5
m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'], vo.inputs['Vector'])
bright = m.math('MULTIPLY', m.n('SeparateColor', Color=vo.outputs['Color']).outputs[0], 0.8)
TILE = m.done(
    m.bsdf(
        (
            m.mixc(bright, (0.010, 0.20, 0.26), (0.03, 0.44, 0.46))
            if not DAY
            else m.mixc(bright, (0.06, 0.44, 0.50), (0.30, 0.70, 0.70))
        ),
        0.12,
        Coat_Weight=0.8,
        Coat_Roughness=0.04,
    )
)
sheet('niche', [ogee(3.6, 6.1, -1)], TILE, 4.05, 0.02, 0.0)


def rosette(cx, cz, R, n, y):  # interlaced star rosette in gilt wire
    for k in range(1, 5):
        r0, r1 = R * k / 4, R * (k + 1) / 4.6
        P = np.array(
            [
                ((r1 if j % 2 else r0) * np.sin(j * np.pi / n) + cx, (r1 if j % 2 else r0) * np.cos(j * np.pi / n) + cz)
                for j in range(2 * n)
            ]
        )
        wire(P, GOLD2, y, 0.014, True)
    for j in range(n):
        a = j * TAU / n
        wire(
            np.array(
                [
                    [cx + R * 0.16 * np.sin(a), cz + R * 0.16 * np.cos(a)],
                    [cx + R * 1.08 * np.sin(a), cz + R * 1.08 * np.cos(a)],
                ]
            ),
            GOLD2,
            y,
            0.010,
        )
    for r in (0.16, 1.08):
        wire(ring(cx, cz, R * r), GOLD2, y, 0.020, True)


rosette(0, 3.35, 1.95, 16, 3.98)
# --- table
m = Mat('cloth')
n_ = m.noise(1.2, 5)
b = m.bsdf(
    (
        m.mixc(n_, (0.94, 0.88, 0.80), (1.0, 0.95, 0.88))
        if DAY
        else m.mixc(n_, (0.050, 0.11, 0.125), (0.075, 0.155, 0.17))
    ),
    0.8,
    Sheen_Weight=0.3,
)
m.put(b.inputs['Normal'], m.bump(m.noise(42, 3), 0.10, 0.01))
CL = m.done(b)
obj('table', mesh('table', [(-14, -7, 0), (14, -7, 0), (14, 3.4, 0), (-14, 3.4, 0)], [(0, 1, 2, 3)], CL, False))
m = Mat('glaze')
s = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'])
an = m.math('ARCTAN2', s.outputs['Y'], s.outputs['X'])
pat = m.math(
    'GREATER_THAN',
    m.math(
        'MULTIPLY',
        m.math('SINE', m.math('MULTIPLY', an, 12.0)),
        m.math('SINE', m.math('MULTIPLY', s.outputs['Z'], 24.0)),
    ),
    0.52,
)
GLAZE = m.done(
    m.bsdf(
        m.mixc(m.math('MULTIPLY', pat, 0.8), (0.012, 0.34, 0.40), (0.92, 0.90, 0.80)),
        0.08,
        Coat_Weight=1.0,
        Coat_Roughness=0.03,
    )
)
# --- sabzeh: wheat sprouts tied with a red ribbon
lathe(
    [
        (0, 0),
        (0.55, 0),
        (0.62, 0.05),
        (0.60, 0.10),
        (0.95, 0.26),
        (1.22, 0.46),
        (1.26, 0.52),
        (1.18, 0.50),
        (0.9, 0.36),
        (0, 0.34),
    ],
    GLAZE,
    (0, -0.35, 0),
    segs=96,
    dense=4,
)
wire(ring(0, 0, 1.262), GOLD, 0, 0.016, True).rotation_euler = (np.pi / 2, 0, 0)
bpy.data.objects[
    'tube.001' if False else [o.name for o in bpy.data.objects if o.name.startswith('tube')][-1]
].location = (0, -0.35, 0.525)
BL = leafy('blade', (0.055, 0.30, 0.020), 0.5, 0.4)
b = Build()
for i in range(1500):
    a, r = rng.uniform(0, TAU), 1.0 * np.sqrt(rng.random())
    h = rng.uniform(1.15, 1.75)
    lean = np.array([np.cos(a), np.sin(a)]) * r * 0.34 + rng.normal(0, 0.10, 2)
    k = np.linspace(0, 1, 6)
    pinch = 1 - 0.16 * np.exp(-(((k - 0.32) / 0.16) ** 2))
    C = np.stack(
        [r * np.cos(a) * pinch + lean[0] * k**2, r * np.sin(a) * pinch + lean[1] * k**2, 0.34 + h * k * (1 - 0.06 * k)],
        -1,
    )
    w = 0.017 * (1 - k**2.4) + 0.001
    q = rng.uniform(0, 6)
    U = np.array([np.cos(q), np.sin(q), 0])
    b.add(np.concatenate([C + U * w[:, None], C - U * w[:, None]]), [(j, j + 1, 7 + j, 6 + j) for j in range(5)])
obj('sabzeh', b.make('sab', [BL]), (0, -0.35, 0))
RED = one(lambda m: m.bsdf((0.62, 0.010, 0.025), 0.30, Sheen_Weight=0.5, Coat_Weight=0.25), 'ribbon')
lathe([(0.90, 0.74), (0.905, 0.76), (0.905, 0.94), (0.90, 0.96)], RED, (0, -0.35, 0), dense=0, segs=96)


def strip(P, w):
    S = smooth(P, 12, False)
    V = np.stack([S - [0, 0, w], S + [0, 0, w]], 1).reshape(-1, 3)
    o = obj('st', mesh('st', V, quads(len(S), 2), RED))
    q = o.modifiers.new('s', 'SOLIDIFY')
    q.thickness = 0.012


for q in (-1, 1):
    strip(
        [
            (0, -1.28, 0.85),
            (q * 0.22, -1.46, 0.98),
            (q * 0.50, -1.50, 0.99),
            (q * 0.52, -1.42, 0.84),
            (q * 0.24, -1.36, 0.78),
            (0, -1.28, 0.85),
        ],
        0.075,
    )
    strip(
        [
            (0, -1.28, 0.84),
            (q * 0.16, -1.46, 0.64),
            (q * 0.26, -1.62, 0.36),
            (q * 0.44, -1.86, 0.10),
            (q * 0.62, -2.1, 0.07),
        ],
        0.065,
    )
obj('knot', ball(RED, 3), (0, -1.33, 0.85), scale=(0.09, 0.07, 0.09))


# --- goldfish bowl
def thin(name, tint, lo, hi):
    m = Mat(name)
    lw = m.t.nodes.new('ShaderNodeLayerWeight')
    lw.inputs[0].default_value = 0.22
    return m.done(
        m.mix(
            m.math('ADD', lo, m.math('MULTIPLY', m.math('POWER', lw.outputs['Facing'], 2.2), hi), clamp=True),
            m.n('BsdfTransparent', Color=tint),
            m.n('BsdfAnisotropic', Color=(1, 1, 1), Roughness=0.01),
        )
    )


GLASS = thin('glass', (0.95, 0.99, 0.99), 0.035, 0.75)
WAT = thin('wat', (0.80, 0.95, 0.95), 0.03, 0.25)
gx, gy = 2.72, -0.65
lathe(
    [
        (0, 0.02),
        (0.42, 0.03),
        (0.78, 0.28),
        (0.93, 0.68),
        (0.84, 1.08),
        (0.62, 1.32),
        (0.66, 1.42),
        (0.63, 1.43),
        (0.58, 1.32),
        (0.80, 1.07),
        (0.89, 0.68),
        (0.75, 0.31),
        (0.41, 0.07),
        (0, 0.06),
    ],
    GLASS,
    (gx, gy, 0),
    dense=6,
    segs=96,
)
lathe(
    [(0, 0.065), (0.40, 0.075), (0.745, 0.32), (0.882, 0.68), (0.835, 0.96), (0, 0.965)],
    WAT,
    (gx, gy, 0),
    dense=6,
    segs=96,
)
FISH = one(
    lambda m: m.bsdf(
        m.mixc(
            m.math(
                'ADD',
                m.math(
                    'MULTIPLY',
                    m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Object']).outputs['Z'],
                    4.5,
                ),
                m.math('ADD', 0.30, m.math('MULTIPLY', m.noise(3, 3), 0.5)),
                clamp=True,
            ),
            (1.0, 0.78, 0.60),
            (1.0, 0.13, 0.010),
        ),
        0.25,
        Coat_Weight=0.6,
        Subsurface_Weight=0.2,
        Subsurface_Scale=0.03,
    ),
    'fish',
)
FIN = one(lambda m: m.mix(0.55, m.bsdf((1.0, 0.22, 0.03), 0.4), m.n('BsdfTranslucent', Color=(1.0, 0.24, 0.04))), 'fin')
BLK = one(lambda m: m.bsdf((0.01, 0.01, 0.01), 0.1), 'blk')


def fish(x, y, z, yaw, k):
    e = link(bpy.data.objects.new('e', None))
    e.location = (x, y, z)
    e.rotation_euler = (0.0, 0.06, yaw)
    e.scale = (k,) * 3
    o = obj(
        'f',
        sdf_mesh(
            'f',
            [
                ((0, 0, 0), (0.30, 0.11, 0.15)),
                ((-0.20, 0, 0.01), (0.15, 0.09, 0.11)),
                ((0.26, 0, 0.0), (0.16, 0.05, 0.07)),
            ],
            FISH,
            (-0.45, -0.2, -0.25),
            (0.5, 0.2, 0.25),
            60,
            0.05,
        ),
    )
    o.parent = e
    for P, y_ in [
        (
            [
                (0.28, 0.035),
                (0.42, 0.15),
                (0.62, 0.29),
                (0.88, 0.36),
                (0.80, 0.20),
                (0.69, 0.07),
                (0.62, 0.0),
                (0.70, -0.10),
                (0.84, -0.25),
                (0.92, -0.40),
                (0.66, -0.31),
                (0.44, -0.16),
                (0.28, -0.035),
            ],
            0,
        ),
        ([(-0.12, 0.125), (-0.04, 0.27), (0.12, 0.30), (0.27, 0.20), (0.24, 0.09)], 0),
        ([(-0.10, -0.12), (-0.04, -0.27), (0.08, -0.30), (0.06, -0.13)], -0.03),
        ([(0.10, -0.10), (0.18, -0.23), (0.28, -0.22), (0.22, -0.07)], 0.02),
    ]:
        o = sheet('fin', [smooth(P, 6)], FIN, y_, 0.002, 0.001)
        o.parent = e
    for q in (-1, 1):
        o = obj('eye', ball(BLK, 2), (-0.24, q * 0.078, 0.035), scale=0.020)
        o.parent = e


fish(gx - 0.02, gy - 0.16, 0.40, 0.30, 0.62)
fish(gx + 0.02, gy + 0.10, 0.74, 2.80, 0.46)
point((gx, gy, 1.9), (1.0, 0.92, 0.80), 10, 0.3)
lathe(
    [(0, 0.962), (0.836, 0.962), (0.842, 0.968), (0.836, 0.974), (0, 0.974)],
    thin('surf', (0.85, 0.97, 0.97), 0.06, 0.5),
    (gx, gy, 0),
    dense=0,
    segs=96,
)
# --- hyacinths, tulips, painted eggs, candles, a scatter of coins
GRN = leafy('grn', (0.030, 0.16, 0.030), 0.35)


def hyacinth(x, y, c, h=1.55, seed=0):
    lathe(
        [(0, 0), (0.24, 0), (0.30, 0.06), (0.33, 0.36), (0.36, 0.44), (0.32, 0.44), (0.29, 0.36), (0, 0.34)],
        GLAZE,
        (x, y, 0),
        dense=4,
    )
    m = Mat('hy')
    q = m.mixc(
        m.n('ObjectInfo').outputs['Random'], tuple(v_ * 0.75 for v_ in c), tuple(min(1, v_ * 1.5 + 0.05) for v_ in c)
    )
    HM = m.done(m.mix(0.35, m.bsdf(q, 0.5), m.n('BsdfTranslucent', Color=q)))
    FL = flower([(6, 0.5, 0.13, 1.05, 0.30, 0.4, 0, 0.9)], None, seed).make('hf', [HM])
    tube([(x, y, 0.3), (x, y, h)], GRN, 0.055)
    for i in range(96):
        t = i / 96
        a = i * 2.399963
        z = h * 0.48 + (h * 0.60) * t
        r = 0.16 * (1 - 0.55 * t**2.2)
        R = Vector((np.cos(a), np.sin(a), 0.25 + 0.7 * t)).to_track_quat('Z', 'Y').to_euler()
        obj('hf', FL, (x + r * np.cos(a), y + r * np.sin(a), z), R, 0.25 * (1 - 0.32 * t))
    V, F = petal_data(1, 0.11, 0.16, 0.2, 0.5, 12, 5, 0.10)
    LM = mesh('hl', V, F, GRN)
    for i in range(6):
        a = i * TAU / 6 + rng.normal(0, 0.2)
        obj(
            'hl',
            LM,
            (x + 0.10 * np.cos(a), y + 0.10 * np.sin(a), 0.36),
            (np.pi / 2 - 0.30, 0, a - np.pi / 2),
            rng.uniform(0.8, 1.05),
        )


hyacinth(-2.45, -0.35, (0.26, 0.10, 0.72), 1.75, 1)
hyacinth(-3.55, 0.30, (0.95, 0.32, 0.56), 1.55, 2)
hyacinth(4.15, 0.55, (0.98, 0.84, 0.72), 1.6, 3)


def egg(x, y, c, k, r_, seed):
    m = Mat('egg')
    s = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'])
    a = m.math('ARCTAN2', s.outputs['Y'], s.outputs['X'])
    w = m.math(
        'ADD',
        m.math('MULTIPLY', s.outputs['Z'], 16.0),
        m.math('MULTIPLY', m.math('SINE', m.math('MULTIPLY', a, 8.0)), 0.9),
    )
    band = m.math('GREATER_THAN', m.math('SINE', w), 0.72)
    mt = m.done(
        m.mix(
            band, m.bsdf(c, 0.15, Coat_Weight=0.9, Coat_Roughness=0.05), m.bsdf((1.0, 0.66, 0.26), 0.25, Metallic=1.0)
        )
    )
    lathe(
        [(0, -0.50), (0.24, -0.43), (0.37, -0.16), (0.36, 0.10), (0.24, 0.40), (0.10, 0.54), (0, 0.57)],
        mt,
        (x, y, 0.37 * k),
        k,
        64,
        r=r_,
        dense=6,
    )


egg(-1.55, -1.75, (0.70, 0.015, 0.05), 0.62, (1.45, 0.2, 0.5), 0)
egg(-1.05, -2.10, (0.015, 0.30, 0.36), 0.56, (1.5, -0.3, -0.6), 1)
egg(-2.05, -2.05, (0.95, 0.60, 0.10), 0.54, (1.5, 0.4, 1.8), 2)
W1 = wax('w', (0.98, 0.92, 0.82))
[
    (
        lathe(
            [
                (0, 0),
                (0.22, 0),
                (0.24, 0.03),
                (0.10, 0.07),
                (0.07, 0.22),
                (0.13, 0.30),
                (0.14, 0.36),
                (0.08, 0.36),
                (0, 0.33),
            ],
            GOLD,
            (x, y, 0),
            dense=4,
        ),
        candle(x, y, 0.33, h, 0.062, W1, 0.30, 9),
    )
    for x, y, h in ((-1.62, 1.0, 1.75), (1.62, 1.0, 1.75), (1.35, -1.95, 0.55))
]
for x, y in [(0.95, -2.35), (1.18, -2.60), (0.72, -2.72), (2.0, -2.2), (2.22, -2.42)]:
    lathe(
        [(0, -0.018), (0.13, -0.018), (0.14, 0), (0.13, 0.018), (0.11, 0.012), (0, 0.012)],
        GOLD,
        (x, y, 0.02),
        dense=0,
        segs=48,
    )
PV, PF = petal_data(1, 0.40, 0.2, 0.1, -0.2, 6, 5)
PMt = [
    mesh('pt', PV, PF, one(lambda m: m.mix(0.4, m.bsdf(c, 0.6), m.n('BsdfTranslucent', Color=c)), 'pt'))
    for c in [(1.0, 0.60, 0.66), (1.0, 0.88, 0.80)]
]
for _ in range(46):
    obj(
        'pt',
        PMt[rng.integers(2)],
        (rng.uniform(-5, 5), rng.uniform(-3.4, 1.4), 0.025),
        (rng.normal(0, 0.3), rng.normal(0, 0.3), rng.uniform(0, 6)),
        rng.uniform(0.10, 0.16),
    )
area((-6, -6, 7.5), (0, -0.3, 1), (1.0, 0.94, 0.86), 900 if DAY else 520, 1.8)
area((7, -4, 3), (0, 0, 1), (1.0, 0.82, 0.66) if DAY else (0.62, 0.90, 1.0), 260 if DAY else 150, 2.4)
area((0, 2.4, 6.4), (0, 0, 0.8), (1.0, 0.80, 0.56), 240 if DAY else 260, 2)
world((0.70, 0.66, 0.60) if DAY else (0.022, 0.040, 0.046), 1.0)
finish_scene(OUT)
