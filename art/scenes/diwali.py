import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(29)
reset(SPP, W, H)
cam = camera((0, -10.6, 6.9), (0, 0.55, 0.10), 41, 0.42, 12.2)
m = Mat('floor')
n = m.noise(0.7, 8, rough=0.65)
FLOOR = m.done(
    (lambda b: (m.put(b.inputs['Normal'], m.bump(m.noise(4, 6), 0.10, 0.02)), b)[1])(
        m.bsdf(
            (
                m.mixc(n, (0.80, 0.62, 0.48), (0.95, 0.80, 0.66))
                if DAY
                else m.mixc(n, (0.032, 0.008, 0.022), (0.075, 0.022, 0.050))
            ),
            m.math('ADD', 0.16, m.math('MULTIPLY', n, 0.22)),
            Coat_Weight=0.35,
            Coat_Roughness=0.08,
        )
    )
)
plane(FLOOR, -60, 60, -20, 90)


# --- rangoli: petals laid one by one into a twelve-fold pattern
def pmat(name, c):
    m = Mat(name)
    r = m.n('ObjectInfo').outputs['Random']
    q = m.mixc(m.noise(7, 3), tuple(x * 0.72 for x in c), c)
    return m.done(m.mix(0.28, m.bsdf(q, 0.6), m.n('BsdfTranslucent', Color=q)))


cols = dict(
    o=(0.98, 0.28, 0.015),
    y=(1.0, 0.60, 0.035),
    m=(0.72, 0.012, 0.16),
    w=(1.0, 0.90, 0.80),
    g=(0.055, 0.22, 0.060),
    p=(0.30, 0.030, 0.40),
)
keys = list(cols)
mats = [pmat(k, c) for k, c in cols.items()]
b = Build()
PV, PF = petal_data(1, 0.42, 0.22, 0.1, 0, 5, 4)


def pick(r, a):
    A = np.abs(((a / TAU * 12) % 1) - 0.5) * 2
    B = np.abs(((a / TAU * 12 + 0.5) % 1) - 0.5) * 2
    if r < 0.52:
        return None
    if r < 0.80:
        return 'y'
    if r < 1.55:
        e = (r - 0.80) / 0.75
        return 'm' if A < 0.88 * np.sin(np.pi * min(1, e * 0.95 + 0.05)) ** 0.8 else 'w'
    if r < 1.68:
        return 'g'
    if r < 2.45:
        e = (r - 1.68) / 0.77
        q = 0.90 * np.sin(np.pi * min(1, e * 0.92 + 0.08)) ** 0.7
        return ('y' if B < q * 0.48 else 'o') if B < q else 'p'
    if r < 2.58:
        return 'w'
    if r < 2.98:
        return 'o' if (int(a / TAU * 48) % 2) else 'y'
    tip = 2.98 + 0.52 * (1 - A) ** 0.75
    return 'm' if r < tip else None


n = 0
g = 0.072
for i, r in enumerate(np.arange(0.53, 3.52, g)):
    N = int(TAU * r / (g * 0.92))
    for k in range(N):
        a = (k + 0.5 * (i % 2)) / N * TAU
        q = pick(r, a)
        if q is None:
            continue
        s = 0.118 * rng.uniform(0.85, 1.2)
        b.add(
            PV,
            PF,
            keys.index(q),
            xf(
                s,
                rot('z', a - np.pi / 2 + rng.normal(0, 0.5))
                @ rot('x', rng.normal(0.12, 0.16))
                @ rot('y', rng.normal(0, 0.25)),
                (
                    r * np.cos(a) + rng.normal(0, 0.012),
                    r * np.sin(a) + rng.normal(0, 0.012),
                    0.012 + 0.022 * rng.random(),
                ),
            ),
        )
obj('rangoli', b.make('rangoli', mats))
for _ in range(120):
    a, r = rng.uniform(0, TAU), 3.6 + rng.exponential(0.8)
    q = Build().add(PV, PF, 0)
    obj(
        'loose',
        q.make('loose', [mats[rng.integers(3)]]),
        (r * np.cos(a), r * np.sin(a), 0.03),
        (rng.normal(0, 0.3), rng.normal(0, 0.3), rng.uniform(0, 6)),
        0.14,
    )
# --- diyas: thrown clay, pinched lip, gilt rim, a pool of oil
m = Mat('clay')
CLAY = m.done(
    (lambda b_: (m.put(b_.inputs['Normal'], m.bump(m.noise(18, 5), 0.3, 0.02)), b_)[1])(
        m.bsdf(m.mixc(m.noise(4, 4), (0.44, 0.10, 0.035), (0.66, 0.19, 0.075)), 0.62)
    )
)
GOLD = gilt()
OIL = one(lambda m: m.bsdf((0.70, 0.26, 0.03), 0.04, Coat_Weight=1.0), 'oil')
lip = lambda a, h: 1 + 0.42 * np.clip(h, 0, 1) ** 1.3 * np.exp(-(((a - np.pi) / 0.30) ** 2))
prof = np.maximum(
    smooth(
        [
            (0, 0),
            (0.30, 0),
            (0.36, 0.04),
            (0.52, 0.16),
            (0.62, 0.32),
            (0.64, 0.38),
            (0.58, 0.38),
            (0.48, 0.26),
            (0.24, 0.17),
            (0, 0.16),
        ],
        5,
        False,
    ),
    0,
)
hz = np.clip(prof[:, 1] / 0.38, 0, 1)
BV, BF = lathe_data(prof, 72, lambda a, h: lip(a, hz[:, None]))
DIYA = mesh('diya', BV, BF, CLAY)
aa = np.linspace(0, TAU, 90, endpoint=False)
rim = np.stack([0.632 * np.cos(aa) * lip(aa, 1), 0.632 * np.sin(aa) * lip(aa, 1), np.full(90, 0.392)], -1)
OV = np.concatenate(
    [
        [(0, 0, 0.285)],
        np.stack([0.52 * np.cos(aa) * lip(aa, 0.9), 0.52 * np.sin(aa) * lip(aa, 0.9), np.full(90, 0.285)], -1),
    ]
)
OM = mesh('oil', OV, [(0, i + 1, (i + 1) % 90 + 1) for i in range(90)], OIL, False)


def diya(x, y, k, face, watts=7, z=0.0):
    o = obj('diya', DIYA, (x, y, z), (0, 0, face - np.pi), k)
    q = obj('oil', OM, (x, y, z), (0, 0, face - np.pi), k)
    t = tube(rim, GOLD, 0.017, True)
    t.location = (x, y, z)
    t.rotation_euler = (0, 0, face - np.pi)
    t.scale = (k,) * 3
    flame((x + np.cos(face) * 0.80 * k, y + np.sin(face) * 0.80 * k, z + 0.37 * k), 0.62 * k, watts * k * k * 2.6)


for k in range(12):
    a = (k + 0.5) / 12 * TAU
    diya(3.92 * np.cos(a), 3.92 * np.sin(a), 0.56, a, 9)
for k in range(6):
    a = k / 6 * TAU + np.pi / 6
    diya(0.25 * np.cos(a), 0.25 * np.sin(a), 0.30, a, 8, 0.02)
for x, y in [
    (-6.4, 2.6),
    (6.4, 2.6),
    (-5.7, -1.9),
    (5.7, -1.9),
    (-7.6, 5.6),
    (7.6, 5.6),
    (-3.9, 6.2),
    (3.9, 6.2),
    (0, 7.2),
]:
    diya(x, y, 0.52, np.pi / 2 * 3 + rng.normal(0, 0.4), 9)
SM = one(lambda m: m.emit((1.0, 0.40, 0.10), 26 if not DAY else 14), 'spark')
SB = ball(SM, 2)
for _ in range(95):
    y = 9.5 + 42 * rng.random() ** 1.3
    x = rng.uniform(-0.62, 0.62) * (y + 12)
    obj('s', SB, (x, y, 0.30), scale=(0.055, 0.055, 0.105))
for x in (-14, -7, 0, 7, 14):
    point((x, 19, 3.2), (1, 0.42, 0.12), 70, 0.6)
area((-2.5, -7, 9.5), (0, 0.3, 0), (1.0, 0.93, 0.86) if DAY else (1.0, 0.74, 0.56), 1500 if DAY else 900, 1.6)
area((-9, -1, 5), (0, 0, 0), (1.0, 0.80, 0.60) if DAY else (0.80, 0.40, 0.80), 420 if DAY else 160, 3)
world((0.62, 0.50, 0.46) if DAY else (0.020, 0.006, 0.018), 1.0)
finish_scene(OUT)
