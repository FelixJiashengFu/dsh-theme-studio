import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(1226)
reset(SPP, W, H)
cam = camera((0, -12.5, 2.65), (0, 0, 2.05), 50, 0.55, 12.1)
# --- a plaster wall carrying a low sun and one great baobab in shadow relief
sky, u, v = sky_canvas(
    [(0, (0.98, 0.70, 0.40)), (0.5, (1.0, 0.80, 0.54)), (1, (0.96, 0.86, 0.70))]
    if DAY
    else [(0, (0.120, 0.044, 0.016)), (0.5, (0.105, 0.040, 0.018)), (1, (0.034, 0.015, 0.012))]
)
SX, SY = 0.5, 0.600
r = np.hypot((u - SX) * 16 / 9, v - SY)
add_glow(sky, u, v, SX, SY, 0.46, (1.0, 0.56, 0.20), 0.35 if DAY else 0.22)
q = np.clip((0.300 - r) * 300, 0, 1)[..., None]
tex_ = (0.86 + 0.28 * fbm(u * 26, v * 15, 3, 6))[..., None]
sky = sky * (1 - q) + q * (np.array([1.0, 0.42, 0.10]) * 1.05 if DAY else np.array([0.80, 0.205, 0.030]) * 0.82) * tex_
sky *= (0.92 + 0.16 * fbm(u * 40, v * 22, 8, 5))[..., None]
backdrop(sky, cam, 24)
BK = one(
    lambda m: (
        m.emit(m.mixc(m.noise(0.8, 5), (0.150, 0.062, 0.026), (0.215, 0.092, 0.040)))
        if DAY
        else m.bsdf((0.020, 0.009, 0.006), 0.9)
    ),
    'bk',
)
r = np.random.default_rng(4)
L_ = []


def twig(p, a, L, w, d):
    n = 9
    P = [np.array(p)]
    for i in range(n):
        a += r.normal(0, 0.13)
        P.append(P[-1] + np.array([np.cos(a), np.sin(a)]) * L / n)
    S = smooth(P, 3, False)
    wire(S, BK, 7.5, 1, taper=np.linspace(w, w * 0.58, len(S)))
    if d:
        [
            twig(P[k], a + s * r.uniform(0.30, 0.72), L * r.uniform(0.60, 0.80), w * 0.60, d - 1)
            for k, s in ((n, 1), (n, -1), (6, r.choice([-1, 1])))
        ]


for tx, tz, k in [(-6.5, -0.4, 1.0), (7.1, -0.4, 0.78)]:
    T = np.array(
        [
            (-0.95, -1.2),
            (-0.62, 0.0),
            (-0.52, 1.4),
            (-0.60, 2.4),
            (-0.30, 2.7),
            (0.30, 2.7),
            (0.60, 2.4),
            (0.50, 1.4),
            (0.62, 0),
            (0.98, -1.2),
        ]
    ) * k + [tx, tz]
    sheet('trunk', [smooth(T, 8)[::-1]], BK, 7.5, 0.05, 0.02)
    [
        twig((tx + x * k, tz + 2.45 * k), a, 1.55 * k, w * k, 4)
        for x, a, w in ((-0.42, 2.55, 0.19), (-0.12, 1.85, 0.21), (0.20, 1.25, 0.21), (0.44, 0.60, 0.19))
    ]
sheet(
    'earth',
    [
        np.concatenate(
            [
                np.stack(
                    [
                        np.linspace(-14, 14, 200),
                        -0.25 + 0.22 * fbm(np.linspace(-14, 14, 200) * 0.4, np.zeros(200), 3, 5),
                    ],
                    -1,
                ),
                [[14, -3], [-14, -3]],
            ]
        )[::-1]
    ],
    BK,
    7.4,
    0.05,
    0.01,
)
# --- table, and the mkeka: woven raffia with bands of kente
WOOD = lambda n, c0, c1, ro=0.35: (
    lambda m: m.done(
        (
            lambda w: (
                m.t.links.new(
                    (
                        lambda mp: (
                            setattr(mp.inputs['Scale'], 'default_value', (1.2, 9, 9)),
                            m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'], mp.inputs[0]),
                            mp,
                        )[2]
                    )(m.t.nodes.new('ShaderNodeMapping')).outputs[0],
                    w.inputs['Vector'],
                ),
                setattr(w.inputs['Scale'], 'default_value', 1.6),
                setattr(w.inputs['Detail'], 'default_value', 8),
                m.bsdf(m.mixc(w.outputs[0], c0, c1), ro, Coat_Weight=0.35, Coat_Roughness=0.15),
            )[3]
        )(m.t.nodes.new('ShaderNodeTexNoise'))
    )
)(Mat(n))
obj(
    'table',
    mesh(
        'table',
        [(-16, -8, 0), (16, -8, 0), (16, 5, 0), (-16, 5, 0)],
        [(0, 1, 2, 3)],
        WOOD(
            'tb',
            (0.16, 0.065, 0.026) if DAY else (0.030, 0.013, 0.007),
            (0.34, 0.15, 0.060) if DAY else (0.085, 0.036, 0.016),
            0.28,
        ),
        False,
    ),
)
px = 1440
py_ = 560
img = np.zeros((py_, px, 3))
C = {
    k: np.array(c)
    for k, c in dict(
        r=(0.56, 0.012, 0.012),
        g=(0.020, 0.26, 0.055),
        k=(0.012, 0.010, 0.010),
        y=(1.0, 0.50, 0.035),
        n=(0.60, 0.38, 0.16),
    ).items()
}
X, Y = np.meshgrid(np.arange(px), np.arange(py_))
img[:] = C['n']
bx = X // 120
ins = (X % 120, Y % 80)
for y0, y1, a, b_, c in [
    (0, 80, 'r', 'y', 'k'),
    (80, 160, 'g', 'k', 'y'),
    (400, 480, 'g', 'k', 'y'),
    (480, 560, 'r', 'y', 'k'),
]:
    M = (Y >= y0) & (Y < y1)
    img[M] = C[a]
    alt = bx % 2 == 0
    st = M & alt & ((ins[0] // 12) % 2 == 0)
    img[st] = C[b_]
    zz = M & ~alt & (np.abs(ins[0] - 60) < (ins[1] * 0.72))
    img[zz] = C[c]
    z2 = M & ~alt & (np.abs(ins[0] - 60) < (ins[1] * 0.72 - 20))
    img[z2] = C[b_]
    img[M & ((Y - y0 < 6) | (y1 - Y < 7))] = C['k']
mid = (Y >= 160) & (Y < 400)
dm = np.abs(X % 160 - 80) / 80 + np.abs((Y - 280)) / 120
img[mid & (dm < 0.92)] = C['r']
img[mid & (dm < 0.68)] = C['k']
img[mid & (dm < 0.44)] = C['y']
img[mid & (dm < 0.20)] = C['g']
weave = 0.80 + 0.20 * ((X // 5 + Y // 5) % 2) + 0.06 * rng.normal(0, 1, img.shape[:2])
im = texture(img * weave[..., None], 'mat')
m = Mat('mk')
t = m.t.nodes.new('ShaderNodeTexImage')
t.image = im
uvn = m.t.nodes.new('ShaderNodeTexCoord').outputs['UV']
m.t.links.new(uvn, t.inputs[0])
ck = m.t.nodes.new('ShaderNodeTexChecker')
mp = m.t.nodes.new('ShaderNodeMapping')
mp.inputs['Scale'].default_value = (288, 112, 1)
m.t.links.new(uvn, mp.inputs[0])
m.t.links.new(mp.outputs[0], ck.inputs[0])
ck.inputs['Scale'].default_value = 1.0
bs = m.bsdf(t.outputs[0], 0.8, Sheen_Weight=0.2)
m.put(bs.inputs['Normal'], m.bump(ck.outputs[1], 0.35, 0.012))
me = mesh(
    'mk',
    [(-4.7, -2.75, 0.022), (4.7, -2.75, 0.022), (4.7, 1.35, 0.022), (-4.7, 1.35, 0.022)],
    [(0, 1, 2, 3)],
    m.done(bs),
    False,
)
uv = me.uv_layers.new()
[setattr(uv.data[i], 'uv', c) for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
obj('mk', me)
FR = one(lambda m: m.bsdf((0.62, 0.40, 0.17), 0.9), 'fr')
[
    tube(
        smooth(
            [
                (sx * 4.68, y, 0.03),
                (sx * 4.86, y + rng.normal(0, 0.02), 0.035),
                (sx * 5.02, y + rng.normal(0, 0.05), 0.012),
            ],
            4,
            False,
        ),
        FR,
        0.010,
        res=1,
    )
    for sx in (-1, 1)
    for y in np.arange(-2.72, 1.34, 0.045)
]
# --- kinara: one carved arc of dark wood, three red, one black, three green
KW = WOOD('kw', (0.085, 0.030, 0.012), (0.24, 0.095, 0.036))
GOLD = gilt()
X_ = np.linspace(-2.75, 2.75, 90)
topz = lambda x: 0.98 + 0.52 * np.cos(np.clip(x / 2.75, -1, 1) * np.pi / 2) ** 0.8
botz = lambda x: 0.30 + 0.28 * np.cos(np.clip(x / 2.75, -1, 1) * np.pi / 2) ** 2
prof = np.concatenate([np.stack([X_, topz(X_)], -1), np.stack([X_, botz(X_)], -1)[::-1]])
sheet('arc', [prof[::-1]], KW, 0, 0.20, 0.07)
for x0, x1, z0, z1 in [(-0.85, 0.85, 0.10, 0.62)]:
    soft(obj('st', box_mesh(0.85, 0.34, 0.10, 0.64, KW), (0, 0, 0)), 0.06)
soft(obj('ft', box_mesh(1.75, 0.52, 0.02, 0.20, KW), (0, 0, 0)), 0.06)
for i in range(23):
    x = -2.42 + i * 0.22
    zc = (topz(x) + botz(x)) / 2
    h = (topz(x) - botz(x)) * 0.30
    P = [(x, zc - h), (x + 0.085, zc), (x, zc + h), (x - 0.085, zc)]
    wire(np.array(P), GOLD, -0.285, 0.011, True)
    (i % 2 == 0) and wire(
        np.array([(x, zc - h * 0.45), (x + 0.036, zc), (x, zc + h * 0.45), (x - 0.036, zc)]), GOLD, -0.285, 0.007, True
    )
wire(np.stack([X_[3:-3], topz(X_[3:-3]) - 0.085], -1), GOLD, -0.285, 0.012)
wire(np.stack([X_[3:-3], botz(X_[3:-3]) + 0.075], -1), GOLD, -0.285, 0.012)
WR, WB, WG = (
    wax('wr', (0.62, 0.010, 0.012), inner=0.32),
    wax('wb', (0.030, 0.022, 0.020), inner=0.10),
    wax('wg', (0.012, 0.20, 0.050), inner=0.22),
)
for i in range(7):
    x = (i - 3) * 0.80
    z = topz(x) - 0.02
    lathe(
        [
            (0, 0),
            (0.15, 0),
            (0.17, 0.04),
            (0.14, 0.09),
            (0.185, 0.16),
            (0.20, 0.19),
            (0.165, 0.19),
            (0.13, 0.13),
            (0, 0.12),
        ],
        GOLD,
        (x, 0, z),
        dense=4,
        segs=48,
    )
    candle(x, 0, z + 0.13, 1.34, 0.108, (WR if i < 3 else WB if i == 3 else WG), 0.40, 9)


# --- mazao, muhindi, and the kikombe cha umoja
def cup(x, y, k):
    lathe(
        [
            (0, 0),
            (0.36, 0),
            (0.40, 0.04),
            (0.30, 0.10),
            (0.10, 0.20),
            (0.08, 0.40),
            (0.14, 0.48),
            (0.08, 0.56),
            (0.10, 0.66),
            (0.34, 0.80),
            (0.44, 1.06),
            (0.46, 1.34),
            (0.49, 1.44),
            (0.45, 1.44),
            (0.41, 1.30),
            (0.38, 1.06),
            (0.26, 0.86),
            (0, 0.80),
        ],
        GOLD,
        (x, y, 0.03),
        k,
        96,
        dense=6,
    )
    [
        wire(np.array([(x + k * 0.468 * np.cos(a), 0.03 + k * z) for a in [0]]), GOLD, y, 0.01) if False else None
        for z in ()
    ]
    [
        tube(
            [
                (
                    x + k * (0.445 + 0.012) * np.cos(a),
                    y + k * (0.445 + 0.012) * np.sin(a),
                    0.03 + k * (1.12 + 0.055 * np.sin(a * 14)),
                )
                for a in np.linspace(0, TAU, 200, endpoint=False)
            ],
            KW,
            0.010 * k,
            True,
        )
        for _ in (0,)
    ]


cup(3.55, -1.05, 1.02)
KN = [
    one(
        lambda m: m.bsdf(
            m.mixc(m.n('ObjectInfo').outputs['Random'], c, tuple(min(1, q * 1.5) for q in c)),
            0.22,
            Subsurface_Weight=0.25,
            Subsurface_Scale=0.02,
            Coat_Weight=0.4,
        ),
        'kn',
    )
    for c in [(0.95, 0.44, 0.04), (0.80, 0.24, 0.03), (0.42, 0.030, 0.020), (0.98, 0.78, 0.42)]
]
HV, HF = petal_data(1, 0.16, 0.16, 0.4, 0.7, 12, 5, 0.08)
HK = mesh('hk', HV, HF, leafy('hk', (0.42, 0.38, 0.14), 0.4))
HK2 = mesh('hk2', HV, HF, leafy('hk2', (0.62, 0.46, 0.22), 0.4))


def corn(x, y, z, yaw, pitch, k, sd):
    r = np.random.default_rng(sd)
    b = Build()
    S, SF = ico_data(2)
    for i in range(27):
        t = i / 26
        R = 0.150 * np.sin(np.clip(0.16 + t * 0.84, 0, 1) * np.pi * 0.94) ** 0.42 * (1 - 0.22 * t)
        for j in range(14):
            a = (j + 0.5 * (i % 2)) * TAU / 14
            b.add(
                S,
                SF,
                int(r.choice(4, p=[0.62, 0.20, 0.08, 0.10])),
                xf(
                    np.array([0.034, 0.030, 0.022]),
                    rot('y', np.pi / 2) @ np.eye(3),
                    (R * np.cos(a), R * np.sin(a), t * 1.12),
                ),
            )
    e = link(bpy.data.objects.new('e', None))
    e.location = (x, y, z)
    e.rotation_euler = (np.pi / 2 - pitch, 0, yaw)
    e.scale = (k,) * 3
    o = obj('corn', b.make('corn', KN))
    o.parent = e
    for i in range(11):
        a = i * 2.399963
        o = obj(
            'hk', HK if i % 2 else HK2, (0.10 * np.cos(a), 0.10 * np.sin(a), -0.03), (0, 0, 0), r.uniform(0.60, 0.95)
        )
        o.rotation_euler = (
            Vector((np.cos(a) * 0.55, np.sin(a) * 0.55, 1.0 - 0.9 * (i % 3 == 0))).to_track_quat('Y', 'Z').to_euler()
        )
        o.parent = e


corn(-3.95, -1.35, 0.20, 1.15, 0.06, 1.15, 1)
corn(-3.55, -1.95, 0.20, 1.40, 0.03, 1.10, 2)
corn(-3.80, -1.65, 0.50, 1.28, 0.02, 1.05, 3)


def fruit(x, y, z, k, c, sq=1.0):
    m = Mat('fr')
    obj(
        'fruit',
        ball(
            m.done(
                m.bsdf(
                    m.mixc(m.noise(1.8, 4), tuple(q * 0.6 for q in c), c),
                    0.28,
                    Subsurface_Weight=0.15,
                    Subsurface_Scale=0.05,
                    Coat_Weight=0.4,
                )
            ),
            4,
        ),
        (x, y, z),
        (rng.normal(0, 0.3), rng.normal(0, 0.3), 0),
        (k, k, k * sq),
    )


BW = WOOD('bw', (0.14, 0.050, 0.020), (0.32, 0.13, 0.050))
gx, gy = -4.55, 0.10
lathe(
    [(0, 0), (0.42, 0), (0.44, 0.06), (0.80, 0.22), (1.02, 0.48), (1.05, 0.56), (0.98, 0.55), (0.74, 0.28), (0, 0.16)],
    BW,
    (gx, gy, 0.02),
    dense=5,
    segs=96,
)
for dx, dy, dz, k, c, sq in [
    (-0.42, -0.18, 0.58, 0.27, (0.80, 0.13, 0.010), 0.95),
    (0.12, -0.38, 0.58, 0.26, (0.62, 0.012, 0.015), 0.92),
    (0.46, 0.05, 0.58, 0.27, (1.0, 0.42, 0.02), 0.95),
    (-0.05, 0.28, 0.60, 0.28, (0.30, 0.40, 0.04), 0.95),
    (0, -0.05, 0.92, 0.25, (0.92, 0.26, 0.012), 0.95),
    (-0.55, 0.28, 0.56, 0.24, (0.50, 0.010, 0.030), 0.95),
    (0.42, 0.42, 0.56, 0.24, (0.95, 0.58, 0.05), 0.95),
]:
    fruit(gx + dx, gy + dy, dz, k, c, sq)
GR = [
    one(lambda m: m.bsdf(c, 0.18, Subsurface_Weight=0.3, Subsurface_Scale=0.03, Coat_Weight=0.5), 'gr')
    for c in [(0.16, 0.010, 0.055), (0.30, 0.015, 0.06)]
]
[
    obj(
        'g',
        ball(GR[rng.integers(2)], 2),
        (4.55 + rng.normal(0, 0.20), -0.30 + rng.normal(0, 0.16), 0.13 + 0.30 * rng.random() ** 1.6),
        scale=0.098,
    )
    for _ in range(46)
]
fruit(5.15, 0.25, 0.33, 0.32, (0.95, 0.32, 0.02), 0.95)
fruit(4.35, 0.55, 0.30, 0.29, (0.60, 0.012, 0.015), 0.92)
area((-5.5, -7.5, 7), (0, 0, 1.2), (1.0, 0.90, 0.76) if DAY else (1.0, 0.74, 0.50), 900 if DAY else 620, 2.4)
area((7, -5, 3), (0, 0, 1), (1.0, 0.76, 0.52), 260 if DAY else 170, 2.6)
area((0, 4.5, 6.5), (0, 0, 1.6), (1.0, 0.66, 0.34), 420 if DAY else 420, 3)
world((0.66, 0.54, 0.42) if DAY else (0.026, 0.014, 0.010), 1.0)
finish_scene(OUT)
