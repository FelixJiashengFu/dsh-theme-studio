import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(55)
reset(SPP, W, H)
cam = camera((0, -15, 0.35), (0, 0, 0.10), 60, 0.80, 14.4)
sky, u, v = sky_canvas(
    [(0, (0.96, 0.82, 0.74)), (0.5, (0.98, 0.86, 0.82)), (1, (0.86, 0.74, 0.86))]
    if DAY
    else [(0, (0.030, 0.008, 0.050)), (0.5, (0.060, 0.014, 0.095)), (1, (0.016, 0.006, 0.040))]
)
add_glow(sky, u, v, 0.5, 0.55, 0.46, (1.0, 0.74, 0.50) if DAY else (0.62, 0.12, 0.60), 0.28 if DAY else 0.20)
for _ in range(120):
    add_glow(
        sky,
        u,
        v,
        rng.random(),
        rng.random(),
        rng.uniform(0.010, 0.026),
        [(1.0, 0.62, 0.22), (1.0, 0.30, 0.55), (0.20, 0.80, 0.80), (0.62, 0.36, 1.0)][rng.integers(4)],
        rng.uniform(0.12, 0.65) * (0.6 if DAY else 1),
        power=8,
    )
backdrop(sky, cam, 22)
GOLD = gilt('gold', 0.18, (1.0, 0.60, 0.20))
# --- the mask: a curved shell with almond eyes, edged and scrolled in gold
m = Mat('enamel')
g = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'])
f = m.math('MULTIPLY', m.math('ABSOLUTE', g.outputs['X']), 0.42, clamp=True)
ENAM = m.done(
    m.bsdf(
        (
            m.mixc(f, (0.94, 0.88, 0.84), (0.98, 0.80, 0.74))
            if DAY
            else m.mixc(f, (0.36, 0.018, 0.20), (0.075, 0.020, 0.24))
        ),
        0.16,
        Coat_Weight=1.0,
        Coat_Roughness=0.04,
    )
)
half = smooth(
    [
        (0, 0.34),
        (0.34, 0.56),
        (0.86, 0.78),
        (1.44, 0.92),
        (2.02, 1.12),
        (2.30, 1.02),
        (2.20, 0.56),
        (1.98, 0.02),
        (1.60, -0.46),
        (1.10, -0.72),
        (0.62, -0.70),
        (0.30, -0.40),
        (0.13, -0.10),
        (0, -0.02),
    ],
    10,
    False,
)
outer = np.concatenate([half, (half * [-1, 1])[::-1][1:-1]])
eye = smooth(
    [(0.42, 0.02), (0.70, 0.26), (1.10, 0.34), (1.50, 0.22), (1.72, 0.10), (1.42, -0.08), (1.02, -0.16), (0.66, -0.12)],
    9,
)
from shapely.geometry import Polygon, Point
from shapely import contains_xy

PO = Polygon(outer).buffer(0)
EY = [Polygon(eye), Polygon(eye * [-1, 1])]
bend = (
    lambda x, z: -0.62 * (1 - (x / 2.45) ** 2)
    - 0.20 * np.exp(-(((np.abs(x) - 1.05) / 0.75) ** 2) - ((z - 0.05) / 0.5) ** 2)
    - 0.34 * np.exp(-((x / 0.24) ** 2)) * np.exp(-(((z + 0.1) / 0.45) ** 2))
)


def lift(P, off=0):
    return np.stack([P[:, 0], bend(P[:, 0], P[:, 1]) - off, P[:, 1]], -1)


c = bpy.data.curves.new('mask', 'CURVE')
c.dimensions = '2D'
c.fill_mode = 'BOTH'
for L in [outer, eye, eye * [-1, 1]]:
    sp = c.splines.new('POLY')
    sp.points.add(len(L) - 1)
    sp.use_cyclic_u = True
    sp.points.foreach_set('co', np.c_[L, np.zeros(len(L)), np.ones(len(L))].ravel())
o = link(bpy.data.objects.new('m', c))
r = o.modifiers.new('r', 'REMESH') if False else None
bpy.context.view_layer.update()
gx, gz_ = np.meshgrid(np.linspace(-2.4, 2.4, 620), np.linspace(-0.85, 1.25, 280))
inside = (
    contains_xy(PO, gx, gz_) & ~contains_xy(EY[0].buffer(0.012), gx, gz_) & ~contains_xy(EY[1].buffer(0.012), gx, gz_)
)
bpy.data.objects.remove(o)
V = np.stack([gx, bend(gx, gz_), gz_], -1).reshape(-1, 3)
i = np.arange(gx.size).reshape(gx.shape)
ok = inside[:-1, :-1] & inside[1:, :-1] & inside[1:, 1:] & inside[:-1, 1:]
F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1)[ok]
used = np.unique(F)
mp = -np.ones(len(V), int)
mp[used] = np.arange(len(used))
me = mesh('mask', V[used], mp[F], ENAM)
o = obj('mask', me)
s = o.modifiers.new('s', 'SOLIDIFY')
s.thickness = 0.05
s.offset = -1
tube(lift(outer, 0.012), GOLD, 0.034, True, res=5)
for q in (1, -1):
    tube(lift(eye * [q, 1], 0.012), GOLD, 0.026, True, res=5)
    L = np.array(Polygon(eye).buffer(0.085).exterior.coords)[:-1] * [q, 1]
    tube(lift(L, 0.020), GOLD, 0.008, True)
L = np.array(PO.buffer(-0.10).exterior.coords)[:-1] if PO.buffer(-0.10).geom_type == 'Polygon' else None
if L is not None:
    tube(lift(L, 0.012), GOLD, 0.008, True)
BEAD = ball(GOLD, 2)
GEM = ball(one(lambda m: m.bsdf((0.03, 0.42, 0.40), 0.04, Coat_Weight=1.0, Specular_IOR_Level=1.0), 'gem'), 2)
RUBY = ball(one(lambda m: m.bsdf((0.62, 0.008, 0.06), 0.04, Coat_Weight=1.0, Specular_IOR_Level=1.0), 'ruby'), 3)
for q in (-1, 1):
    for cx, cz, r, st, fl, tn in [
        (1.92, 0.72, 0.20, 2.2, -1, 1.5),
        (1.58, 0.60, 0.13, 0.6, 1, 1.4),
        (1.66, -0.24, 0.105, 1.2, -1, 1.4),
        (1.22, -0.42, 0.17, 1.8, 1, 1.5),
        (0.78, -0.42, 0.13, 2.6, -1, 1.4),
        (0.42, 0.36, 0.11, 0.4, 1, 1.3),
        (0.74, 0.56, 0.10, 2.0, -1, 1.3),
        (1.16, 0.62, 0.12, 1.0, 1, 1.3),
    ]:
        P = curl(cx * 1.0, cz, r, tn, st, fl) * [q, 1]
        tube(lift(P, 0.022), GOLD, 0.013, taper=np.linspace(1, 0.5, 60))
        obj('b', BEAD, tuple(lift(P[-1:], 0.03)[0]), scale=0.024)
    for t in np.linspace(0.06, 0.94, 26):
        p = lift(half[int(t * (len(half) - 1))][None] * [q * 0.957, 0.957], 0.02)[0]
        obj('b', BEAD if int(t * 100) % 2 else GEM, tuple(p), scale=0.022)
obj('r', RUBY, (0, bend(0, 0.30) - 0.05, 0.33), scale=(0.12, 0.07, 0.15))
tube(
    [
        (0.13 * np.cos(a), bend(0, 0.30) - 0.04, 0.33 + 0.165 * np.sin(a))
        for a in np.linspace(0, TAU, 40, endpoint=False)
    ],
    GOLD,
    0.018,
    True,
)


# --- plumage: each feather carries a few hundred separate barbs
def feather(name, mats, L, wid, seed, eye_=True):
    r = np.random.default_rng(seed)
    b = Build()
    spine = lambda t: np.array([0.10 * L * t**2 * np.sin(seed), -0.16 * L * t**2.4, L * t])
    n = 270
    for i in range(n):
        t = 0.10 + 0.90 * (i / n)
        p = spine(t)
        w = wid * np.sin(np.pi * min(1, (t - 0.06) / 0.96) ** 0.9) ** 0.62 * (1.05 - 0.15 * t)
        for sg in (-1, 1):
            l = w * r.uniform(0.88, 1.10)
            a = 0.62 + 0.55 * t + r.normal(0, 0.07)
            k = np.linspace(0, 1, 12)
            droop = -0.34 * l * k**2
            X = sg * l * k * np.sin(a) * (1 - 0.12 * k)
            Z = l * k * np.cos(a) * (1 - 0.30 * k**2) + droop * 0.4
            Y = -0.18 * l * k**2 + r.normal(0, 0.007, 12).cumsum()
            hw = 0.0047 * L * (1 - k * 0.75)
            C = np.stack([X, Y, Z], -1) + p
            up = np.array([-np.cos(a) * sg * 0.2, 0, 1.0])
            Vv = np.concatenate([C + up * hw[:, None], C - up * hw[:, None]])
            F = [(j, j + 1, 13 + j, 12 + j) for j in range(11)]
            d = np.hypot(X / wid, (p[2] + Z - L * 0.80) / (wid * 1.15))
            mi = 0
            for j, fc in enumerate(F):
                q = d[j : j + 2].mean() if eye_ else 9
                (
                    b.add(Vv, [fc], 3 if q < 0.26 else (2 if q < 0.46 else (1 if q < 0.66 else 0)))
                    if j == 0
                    else (
                        b.F.append(tuple(x + b.n - 24 for x in fc)),
                        b.M.append(3 if q < 0.26 else (2 if q < 0.46 else (1 if q < 0.66 else 0))),
                    )
                )
    S = np.array([spine(t) for t in np.linspace(0, 1, 24)])
    V, F = [], []
    A = np.linspace(0, TAU, 6, endpoint=False)
    for j, p in enumerate(S):
        V += [p + 0.011 * L * (1 - 0.85 * j / 23) * np.array([np.cos(a), np.sin(a), 0]) for a in A]
    b.add(V, quads(24, 6, True), 4)
    return b.make(name, mats)


def fm(name, c, iri):
    m = Mat(name)
    lw = m.t.nodes.new('ShaderNodeLayerWeight')
    lw.inputs[0].default_value = 0.5
    q = m.mixc(lw.outputs['Facing'], c, iri)
    return m.done(m.mix(0.28, m.bsdf(q, 0.34, Sheen_Weight=0.4), m.n('BsdfTranslucent', Color=q)))


TEAL = fm('teal', (0.010, 0.30, 0.30), (0.03, 0.50, 0.22))
EMER = fm('emer', (0.03, 0.36, 0.10), (0.30, 0.52, 0.06))
SAPH = fm('saph', (0.012, 0.05, 0.46), (0.10, 0.04, 0.60))
AMB = fm('amb', (0.95, 0.46, 0.05), (1.0, 0.66, 0.16))
MAG = fm('mag', (0.72, 0.012, 0.24), (1.0, 0.10, 0.34))
VIO = fm('vio', (0.18, 0.02, 0.42), (0.42, 0.04, 0.62))
IVO = fm('ivo', (1.0, 0.88, 0.74), (1.0, 0.96, 0.90))
QUILL = one(lambda m: m.bsdf((0.92, 0.78, 0.56), 0.4), 'quill')
SETS = [[TEAL, EMER, AMB, SAPH, QUILL], [MAG, AMB, VIO, SAPH, QUILL], [VIO, TEAL, AMB, SAPH, QUILL]]
FE = [[feather('fe', SETS[k], 3.3, 0.54, k * 4 + j) for j in range(2)] for k in range(3)]
PL = [feather('pl', [IVO] * 4 + [QUILL], 2.1, 0.44, 31 + j, False) for j in range(2)]
brow = lambda x: np.interp(
    abs(x), half[:, 0][:51], half[:, 1][:51]
)  # the upper edge of the mask, which hides every quill
N = 15
for i in range(N):
    t = (i - (N - 1) / 2) / ((N - 1) / 2)
    a = t * 1.32
    k = [0, 1, 0, 2][(abs(i - 7)) % 4]
    obj(
        'fe',
        FE[k][i % 2],
        (1.98 * t, 0.22 + 0.05 * (i % 2), brow(1.98 * t) - 0.34),
        (0.02, a, 0),
        (1.32 - 0.33 * abs(t)) * (1.0 if i % 2 == 0 else 0.91),
    )
for i in range(12):
    t = (i - 5.5) / 5.5
    a = t * 1.38
    obj('pl', PL[i % 2], (2.02 * t, 0.06 - 0.05 * (i % 2), brow(2.02 * t) - 0.30), (0, a, 0), (0.90 - 0.12 * abs(t)))


# --- satin ribbons and gold confetti
def ribbon3(P, mat, w):
    S = smooth(P, 14, False)
    T = np.gradient(S, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    U = np.cross(T, [0, 1, 0])
    U /= np.linalg.norm(U, axis=1, keepdims=True)
    tw = np.linspace(0, 3.2, len(S))
    U = U * np.cos(tw)[:, None] + np.cross(T, U) * np.sin(tw)[:, None]
    V = np.stack([S - U * w, S, S + U * w], 1).reshape(-1, 3)
    obj('rb', mesh('rb', V, quads(len(S), 3), mat))


SAT = [
    one(lambda m: m.bsdf(c, 0.26, Sheen_Weight=0.5, Coat_Weight=0.3), 'satin')
    for c in [(0.62, 0.010, 0.20), (0.92, 0.44, 0.06)]
]
for q in (-1, 1):
    ribbon3(
        [
            (q * 2.15, -0.05, 0.55),
            (q * 2.65, -0.3, -0.10),
            (q * 2.35, -0.2, -0.85),
            (q * 2.95, -0.5, -1.55),
            (q * 2.60, -0.2, -2.3),
            (q * 3.15, -0.4, -3.2),
        ],
        SAT[0],
        0.115,
    )
    ribbon3(
        [
            (q * 2.12, 0.05, 0.50),
            (q * 3.05, 0.1, 0.10),
            (q * 3.25, -0.2, -0.70),
            (q * 3.95, 0.1, -1.25),
            (q * 3.85, -0.1, -2.1),
            (q * 4.6, 0.1, -3.0),
        ],
        SAT[1],
        0.085,
    )
CF = [
    mesh('cf', [(-1, 0, -0.55), (1, 0, -0.55), (1, 0.25, 0.55), (-1, 0.25, 0.55)], [(0, 1, 2, 3)], mt, False)
    for mt in (GOLD, GOLD, SAT[0], one(lambda m: m.bsdf((0.02, 0.46, 0.46), 0.25, Metallic=0.6), 'cft'))
]
for _ in range(210):
    y = rng.uniform(-8, 6)
    s = (15 + y) / 15
    obj(
        'cf',
        CF[rng.integers(4)],
        (rng.uniform(-4.8, 4.8) * s, y, rng.uniform(-2.7, 2.9) * s),
        tuple(rng.uniform(0, 6, 3)),
        rng.uniform(0.028, 0.060),
    )
area((-5, -8, 6), (0, 0, 0.5), (1.0, 0.92, 0.84), 620 if DAY else 640, 5.0)
area((6, -6, 1.5), (0, 0, 0.6), (1.0, 0.74, 0.62) if DAY else (0.86, 0.40, 1.0), 260 if DAY else 300, 4)
area((0, 4.5, 4.5), (0, 0, 1.6), (1.0, 0.82, 0.62) if DAY else (1.0, 0.60, 0.36), 380 if DAY else 420, 3)
area((0, -9, -3), (0, 0, 0), (1.0, 0.80, 0.70), 80, 3)
world((0.72, 0.64, 0.66) if DAY else (0.030, 0.012, 0.040), 1.0)
finish_scene(OUT)
