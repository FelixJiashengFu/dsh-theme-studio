import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(5)
reset(SPP, W, H)
cam = camera((0, -9.2, 1.55), (0, 0, 1.42), 44, 0.85, 8.4)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.74, 0.62)), (0.46, (1.0, 0.76, 0.66)), (0.62, (0.94, 0.70, 0.70)), (1, (0.60, 0.60, 0.78))]
    if DAY
    else [
        (0, (0.13, 0.11, 0.22)),
        (0.46, (0.115, 0.095, 0.21)),
        (0.62, (0.045, 0.042, 0.125)),
        (1, (0.012, 0.013, 0.050)),
    ]
)
if not DAY:
    add_stars(sky, rng, 420, 0.5, 0.06)
add_glow(sky, u, v, 0.5, 0.735, 0.24, (1.0, 0.84, 0.62), 0.22 if DAY else 0.30)
paste(
    sky,
    *(lambda i, a: (i * (1.0 if DAY else 0.58), a))(*moon_disc(760, (1.0, 0.92, 0.76), (0.78, 0.67, 0.52))),
    0.5,
    0.735,
    0.34
)
for k, (yb, amp, c) in enumerate(
    [
        (0.500, 0.055, (0.78, 0.58, 0.60) if DAY else (0.060, 0.052, 0.13)),
        (0.482, 0.050, (0.62, 0.44, 0.48) if DAY else (0.030, 0.028, 0.078)),
    ]
):
    e = yb + amp * fbm(u * 6 + k * 9, u * 0 + k, 3 + k, 6, 0.6) * (0.35 + 1.2 * np.abs(u - 0.5) * 1.6)
    a = np.clip((e - v) * 260, 0, 1)[..., None]
    sky[:] = sky * (1 - a) + a * np.array(c)
add_clouds(sky, u, v, (1.0, 0.80, 0.72) if DAY else (0.13, 0.11, 0.21), 4, (2, 26), 0.44, 2.2, 0.55, (0.40, 0.60))
backdrop(sky, cam, 90)
plane(
    water(
        'water',
        (0.42, 0.26, 0.28) if DAY else (0.008, 0.007, 0.020),
        0.015,
        0.020,
        0.9,
        [(-2.35, -1.0, 9, 0.16, 0.9), (2.6, 0.6, 9, 0.12, 0.9)],
        (0.6, 1.7, 1),
    ),
    -60,
    60,
    -10,
    80,
)


def lotus_mat(name, tip, base):
    m = Mat(name)
    p = m.t.nodes.new('ShaderNodeTexCoord').outputs['Object']
    l = m.t.nodes.new('ShaderNodeVectorMath')
    l.operation = 'LENGTH'
    m.t.links.new(p, l.inputs[0])
    f = m.math('POWER', m.math('MULTIPLY', l.outputs['Value'], 0.84, clamp=True), 2.5)
    w = m.t.nodes.new('ShaderNodeTexNoise')
    w.inputs['Scale'].default_value = 5
    c = m.mixc(m.math('ADD', f, m.math('MULTIPLY', m.math('SUBTRACT', w.outputs[0], 0.5), 0.25), clamp=True), base, tip)
    return m.done(
        m.mix(
            0.42,
            m.bsdf(c, 0.45, Subsurface_Weight=0.25, Subsurface_Radius=(0.4, 0.15, 0.15), Subsurface_Scale=0.08),
            m.n('BsdfTranslucent', Color=c),
        )
    )


PINK, WHITE = lotus_mat('pink', (0.93, 0.13, 0.34), (1.0, 0.88, 0.84)), lotus_mat(
    'white', (1.0, 0.56, 0.66), (1.0, 0.96, 0.90)
)
GOLD = one(lambda m: m.bsdf((1.0, 0.62, 0.12), 0.5, Emission_Color=(1.0, 0.5, 0.1), Emission_Strength=0.35), 'pollen')
POD = one(lambda m: m.bsdf((0.62, 0.66, 0.16), 0.5), 'pod')


def lotus_petal(L, w, cup, spoon):
    """Long and boat-shaped, creased along the middle, with raised veins that catch the light."""
    t, a = np.meshgrid(np.linspace(0, 1, 30), np.linspace(-1, 1, 49), indexing='ij')
    wd = w * (t**0.62 * (1 - t) ** 0.56) / 0.4425 + 0.045 * (1 - t)
    x = a * wd
    y = L * t * (1 - 0.035 * a * a)
    z = (
        cup * L * t**2.1
        + spoon * a * a * wd * (0.45 + 0.55 * t)
        + L
        * (
            0.0045 * np.cos(a * 27) * np.sin(np.pi * t) ** 0.5 * (1 - a**4)
            - 0.016 * np.exp(-((a / 0.07) ** 2)) * np.sin(np.pi * t)
        )
        + 0.10 * L * np.clip(t - 0.70, 0, 1) ** 1.4
    )
    return np.stack([x, y, z], -1).reshape(-1, 3), quads(30, 49)


def lotus(seed, k):
    r = np.random.default_rng(seed)
    b = Build()
    off = 0
    for n, L, w, op, cup, spoon in [
        (12, 1.16, 0.29, 1.46, 0.34, 0.42),
        (12, 1.16, 0.31, 1.20, 0.34, 0.46),
        (11, 1.10, 0.31, 0.94, 0.30, 0.50),
        (10, 1.02, 0.30, 0.68, 0.24, 0.52),
        (8, 0.88, 0.26, 0.44, 0.18, 0.52),
    ]:
        V, F = lotus_petal(L, w, cup, spoon)
        for i in range(n):
            b.add(
                V,
                F,
                0,
                xf(
                    r.uniform(0.95, 1.05),
                    rot('z', off + i * TAU / n + r.normal(0, 0.05))
                    @ rot('x', np.pi / 2 - op + r.normal(0, 0.045))
                    @ rot('y', r.normal(0, 0.06)),
                ),
            )
        off += np.pi / n + 0.1
    return b


def place(x, y, k, mat, seed, face=0, z=0.10):
    b = lotus(seed, k)
    S, SF = ico_data(1)
    for i in range(90):
        a = i * 2.399963
        q = 0.10 + 0.20 * np.sqrt(i / 90)
        b.add(
            S,
            SF,
            1,
            xf(np.array([0.012, 0.012, 0.055]), None, (np.cos(a) * q, np.sin(a) * q, 0.24 + 0.05 * rng.random())),
        )
    obj('lotus', b.make('lotus', [mat, GOLD]), (x, y, z), (0.16, face, rng.uniform(0, 6)), k)
    lathe([(0, 0), (0.06, 0), (0.15, 0.22), (0.16, 0.27), (0.13, 0.29), (0, 0.28)], POD, (x, y, z + 0.05 * k), k * 1.05)


place(-2.35, -1.0, 1.22, PINK, 3, 0.05)
place(2.65, 0.75, 1.0, WHITE, 8, -0.06)
place(4.9, 3.4, 0.95, PINK, 12)
place(-5.6, 3.0, 0.95, WHITE, 15)
b = flower([(7, 0.95, 0.36, 0.20, 0.30, 0.4, 0, 0.4), (6, 0.92, 0.34, 0.12, 0.26, 0.4, 0, 0.4)], None, 4, 0.03)
obj('bud', b.make('bud', [PINK]), (-3.95, -0.35, 0.95), (0.05, 0.12, 0), 0.62)
tube(smooth([(-3.95, -0.35, 0.98), (-3.98, -0.35, 0.5), (-3.9, -0.33, -0.3)], 8, False), POD, 0.035)
m = Mat('pad')
p = m.t.nodes.new('ShaderNodeTexCoord').outputs['Object']
s = m.n('SeparateXYZ', Vector=p)
an = m.math('ARCTAN2', s.outputs['Y'], s.outputs['X'])
vein = m.math('POWER', m.math('ABSOLUTE', m.math('SINE', m.math('MULTIPLY', an, 11.0))), 18.0)
c = m.mixc(
    m.math('ADD', m.math('MULTIPLY', m.noise(1.4, 4), 0.7), m.math('MULTIPLY', vein, -0.18), clamp=True),
    (0.015, 0.075, 0.045) if not DAY else (0.06, 0.20, 0.10),
    (0.05, 0.17, 0.085) if not DAY else (0.20, 0.42, 0.20),
)
PAD = m.done(m.bsdf(c, 0.32, Coat_Weight=0.12, Coat_Roughness=0.35))


def pad(x, y, r):
    rr, aa = np.meshgrid(np.linspace(0.02, 1, 16), np.linspace(0.09, TAU - 0.09, 72), indexing='ij')
    sp = rng.uniform(0, 6)
    z = 0.015 + 0.05 * rr**7 * (1 + 0.6 * np.sin(aa * 5 + sp)) + 0.012 * np.sin(aa * 11 + sp) * rr
    obj(
        'pad',
        mesh('pad', np.stack([rr * np.cos(aa), rr * np.sin(aa), z], -1).reshape(-1, 3), quads(16, 72), PAD),
        (x, y, 0),
        (0, 0, rng.uniform(0, 6)),
        (r, r, r * 0.8),
    )


for a in [
    (-2.5, -1.0, 1.35),
    (-4.0, -0.2, 0.95),
    (-1.0, 0.4, 0.7),
    (2.7, 0.8, 1.15),
    (3.9, -0.2, 0.85),
    (1.5, 1.6, 0.6),
    (4.9, 3.4, 1.2),
    (-5.6, 3.0, 1.2),
    (-6.2, 0.6, 1.0),
    (6.2, 1.2, 0.9),
    (-3.2, 2.2, 0.7),
    (0.2, 4.4, 0.8),
    (3.0, -2.6, 0.7),
    (4.4, -2.2, 0.5),
    (-4.9, -2.7, 0.8),
]:
    pad(*a)
# --- floating lanterns drifting into the distance
m = Mat('shade')
z = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Generated']).outputs['Z']
f = m.math('POWER', m.math('SUBTRACT', 1.0, z), 1.2)
SH = m.done(
    m.emit(
        m.mixc(f, (1.0, 0.24, 0.05), (1.0, 0.55, 0.20)),
        m.math('ADD', 0.8 if DAY else 0.9, m.math('MULTIPLY', f, 2.6 if DAY else 4.2)),
    )
)
LB = mesh('lb', *lathe_data(smooth([(0.28, 0), (0.34, 0.12), (0.33, 0.42), (0.27, 0.56)], 5, False), 6), SH, False)
BASE = flower([(9, 0.46, 0.20, 1.25, 0.35, 0.8, 0)], None, 2).make('base', [PINK])
for x, y, k in [
    (0.55, 2.4, 0.62),
    (-1.7, 5.2, 0.7),
    (3.2, 6.2, 0.7),
    (6.6, 5.6, 0.7),
    (-7.4, 6.4, 0.7),
    (-4.2, 8.5, 0.7),
    (1.2, 9.5, 0.7),
] + [(rng.uniform(-0.5, 0.5) * (y + 9), y, 0.7) for y in 11 + 38 * rng.random(34) ** 1.2]:
    r_ = rng.uniform(0, 6)
    obj('f', LB, (x, y, 0.09 * k), (0, 0, r_), k)
    obj('fb', BASE, (x, y, 0.03), (0, 0, r_), k)
for p in [(0.55, 2.4, 0.5), (-1.7, 5.2, 0.5), (3.2, 6.2, 0.5)]:
    point(p, (1, 0.5, 0.18), 7, 0.1)
area((-4.5, -6, 5), (-1.5, -0.5, 0.6), (1.0, 0.90, 0.84) if DAY else (0.92, 0.78, 0.86), 260 if DAY else 200, 2.4)
area((5.2, -6, 4.5), (2.7, 0.7, 0.6), (1.0, 0.92, 0.90), 60 if DAY else 190, 2.0)
area((5, 7, 5), (0, 0, 0.6), (1.0, 0.80, 0.66) if DAY else (1.0, 0.80, 0.62), 520 if DAY else 420, 2.0)
world((0.60, 0.52, 0.56) if DAY else (0.026, 0.024, 0.056), 1.0)
finish_scene(OUT)
