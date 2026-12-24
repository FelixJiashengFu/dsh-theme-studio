import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(624)
reset(SPP, W, H)
cam = camera((0, -30, 6.2), (0, 0, 8.1), 42)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.74, 0.42)), (0.36, (1.0, 0.78, 0.48)), (0.62, (0.96, 0.80, 0.66)), (1, (0.56, 0.74, 0.88))]
    if DAY
    else [
        (0, (0.80, 0.22, 0.05)),
        (0.36, (0.70, 0.18, 0.045)),
        (0.60, (0.28, 0.070, 0.055)),
        (1, (0.040, 0.018, 0.050)),
    ]
)
add_glow(sky, u, v, 0.5, 0.60, 0.42, (1.0, 0.60, 0.20), 0.65 if DAY else 0.62)
add_clouds(sky, u, v, (1.0, 0.88, 0.70) if DAY else (0.60, 0.16, 0.07), 31, (1.9, 13), 0.52, 2.2, 0.6, (0.40, 0.96))
if not DAY:
    add_stars(sky, rng, 420, 0.66, 0.09)
backdrop(sky, cam, 420)
AIR = (1.0, 0.78, 0.50) if DAY else (0.50, 0.135, 0.050)


# --- cordillera
def range_(name, y, half, amp, base, seed, fogd, peaks, floor):
    m = Mat(name)
    g = m.n('NewGeometry')
    z = m.n('SeparateXYZ', Vector=g.outputs['Normal']).outputs['Z']
    pz = m.n('SeparateXYZ', Vector=g.outputs['Position']).outputs['Z']
    sn = m.math(
        'MULTIPLY',
        m.math(
            'SUBTRACT',
            m.math(
                'ADD',
                m.math('MULTIPLY', z, 0.9),
                m.math(
                    'ADD',
                    m.math('MULTIPLY', m.math('SUBTRACT', m.noise(0.20, 9, rough=0.70), 0.5), 2.6),
                    m.math('MULTIPLY', m.math('SUBTRACT', pz, base + amp * 0.46), 0.055),
                ),
            ),
            0.74,
        ),
        5,
        clamp=True,
    )
    mat = m.done(
        m.fog(
            m.mix(
                sn, m.bsdf((0.20, 0.11, 0.10) if DAY else (0.080, 0.034, 0.036), 0.9), m.bsdf((0.95, 0.92, 0.92), 0.7)
            ),
            AIR,
            fogd,
            24,
        )
    )
    massif(name, y, half, base, amp, peaks, seed, mat, floor, 0.034, 34, 1100, 1.35)


range_('r1', 82, 112, 48, -10, 14, 0.0062, [(-44, 17, 0.62), (43, 18, 0.74), (-84, 22, 0.50), (86, 22, 0.48)], 0.20)
range_('r2', 140, 170, 74, -10, 22, 0.0060, [(-82, 26, 0.52), (74, 26, 0.46), (-128, 30, 0.5), (132, 30, 0.5)], 0.26)
# --- sea of cloud between the ridges
CLD = (1.0, 0.90, 0.76) if DAY else (0.86, 0.34, 0.15)


def seam(x, y):
    return (
        1.5 * fbm(x * 0.055, y * 0.055, 21, 7, 0.52)
        + 1.1 * fbm(x * 0.16, y * 0.16, 25, 6, 0.55)
        - 2.4
        + 0.025 * np.maximum(y - 40, 0)
    )


m = Mat('cloud')
b = m.bsdf(
    CLD if DAY else (0.92, 0.62, 0.50),
    1.0,
    Subsurface_Weight=0.6,
    Subsurface_Radius=(1, 0.7, 0.5),
    Subsurface_Scale=1.5,
)
grid('cloud', -150, 150, 6, 120, 700, 420, lambda x, y: seam(x, y) * 1.7 + 1.0, m.done(m.fog(b, AIR, 0.0055, 30)))
for y, z1, a_, sd in [(60, 12, 0.55, 1), (40, 8.5, 0.45, 5), (22, 6, 0.34, 9)]:
    mist(y, -110, 110, -1, z1, CLD, a_ * 0.8, 0.055, sd, 0.95)
# --- the sun of beaten gold
GOLD = gilt('beaten', 0.22, (1.0, 0.56, 0.15), 0.5)
GOLD2 = gilt('polish', 0.13, (1.0, 0.64, 0.22), 0.1)
DARK = gilt('patina', 0.42, (0.52, 0.20, 0.045), 0.5)
sx, sy, sz, R = 0, 26, 12.6, 5.0
e = link(bpy.data.objects.new('sun', None))
e.location = (sx, sy, sz)


def s_(o):
    o.parent = e
    return o


def disc(r, y, mat, dome=0.5, seg=160):
    t = np.linspace(0, 1, 26)
    P = np.stack([r * np.sin(t * np.pi / 2), dome * np.cos(t * np.pi / 2)], -1)
    return s_(obj('disc', mesh('disc', *lathe_data(P, seg), mat), (0, -y, 0), (np.pi / 2, 0, 0)))


disc(R, 0, GOLD, 0.9)
s_(wire(ring(0, 0, R * 0.985), GOLD2, -0.10, 0.14, True))
s_(wire(ring(0, 0, R * 0.80), GOLD2, -0.58, 0.075, True))
s_(wire(ring(0, 0, R * 0.745), GOLD2, -0.66, 0.035, True))
BD = ball(GOLD2, 2)
[
    s_(obj('b', BD, (R * 0.89 * np.cos(a), -0.42, R * 0.89 * np.sin(a)), scale=0.115))
    for a in np.linspace(0, TAU, 60, endpoint=False)
]
N = 24
for i in range(N):
    a = i * TAU / N
    c, s0 = np.cos(a), np.sin(a)
    Rm = np.array([[c, -s0], [s0, c]])
    if i % 2 == 0:
        P = (
            np.array([(R * 1.02, 0.46), (R * 1.30, 0.27), (R * 1.66, 0), (R * 1.30, -0.27), (R * 1.02, -0.46)])[::-1]
            @ Rm.T
        )
        s_(sheet('ray', [P], GOLD, 0.05, 0.10, 0.05))
        L_ = np.array([(R * 1.05, 0), (R * 1.52, 0)]) @ Rm.T
        s_(wire(L_, GOLD2, -0.13, 0.045))
    else:
        t = np.linspace(0, 1, 50)
        Q = np.stack([R * (1.03 + 0.52 * t), 0.20 * np.sin(t * TAU * 1.5) * (0.35 + t)], -1) @ Rm.T
        s_(wire(Q, GOLD2, -0.02, 0.125, taper=1 - 0.62 * t))
        s_(obj('tip', BD, (Q[-1][0], -0.02, Q[-1][1]), scale=0.16))


# the face: calm, symmetrical, geometric in the Inca manner
def pl(P, mat, y, th=0.10, bv=0.05):
    P = np.array(P, float)
    ar = np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1])
    s_(sheet('pl', [P if ar > 0 else P[::-1]], mat, y, th, bv))


F_ = -1.02
rect = lambda x0, x1, z0, z1: [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
pl(
    [
        (-0.20, 0.62),
        (0.20, 0.62),
        (0.30, -0.30),
        (0.62, -0.86),
        (0.46, -1.10),
        (-0.46, -1.10),
        (-0.62, -0.86),
        (-0.30, -0.30),
    ],
    GOLD2,
    F_ - 0.06,
    0.16,
    0.09,
)
for q in (-1, 1):
    s_(
        wire(
            np.stack(
                [
                    q * (1.42 + 0.92 * np.cos(np.linspace(0.42, np.pi - 0.30, 40))),
                    0.42 + 0.98 * np.sin(np.linspace(0.42, np.pi - 0.30, 40)),
                ],
                -1,
            ),
            GOLD2,
            F_ + 0.02,
            0.105,
            taper=np.sin(np.linspace(0.35, np.pi - 0.35, 40)) ** 0.6,
        )
    )
    t = np.linspace(0, TAU, 60, endpoint=False)
    eye = np.stack([q * 1.40 + 0.74 * np.cos(t), 0.52 + 0.40 * np.sin(t) * (1 - 0.25 * np.cos(t) ** 2)], -1)
    s_(sheet('eye', [eye], DARK, F_ + 0.10, 0.06, 0.02))
    s_(wire(eye, GOLD2, F_ + 0.02, 0.062, True))
    s_(obj('pu', BD, (q * 1.40, F_ - 0.06, 0.52), scale=(0.23, 0.12, 0.23)))
    s_(wire(ring(q * 1.40, 0.52, 0.30), GOLD2, F_ + 0.03, 0.022, True))
    for k in range(3):
        pl(
            rect(*sorted((q * 1.55, q * (2.55 - k * 0.22))), -0.42 - k * 0.34, -0.26 - k * 0.34),
            GOLD2,
            F_ + 0.22,
            0.06,
            0.04,
        )
    s_(wire(curl(q * 2.62, 0.50, 0.26, 1.4, np.pi / 2, q), GOLD2, F_ + 0.34, 0.045, taper=np.linspace(1, 0.5, 60)))
t = np.linspace(0, TAU, 60, endpoint=False)
mo = np.stack(
    [
        1.18 * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** 0.55,
        -1.92 + 0.36 * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** 0.55,
    ],
    -1,
)
s_(sheet('mo', [mo], DARK, F_ + 0.10, 0.06, 0.02))
s_(wire(mo, GOLD2, F_ + 0.02, 0.062, True))
[pl(rect(-0.96 + i * 0.33, -0.70 + i * 0.33, -2.10, -1.74), GOLD2, F_ + 0.02, 0.06, 0.035) for i in range(6)]
s_(
    wire(
        np.stack([np.linspace(-1.9, 1.9, 50), -2.62 - 0.42 * np.cos(np.linspace(-1.9, 1.9, 50) / 1.9 * np.pi / 2)], -1),
        GOLD2,
        F_ + 0.26,
        0.055,
    )
)
for i in range(9):
    x = (i - 4) * 0.52
    h = 0.34 + 0.40 * (4 - abs(i - 4)) / 4
    pl(
        [(x - 0.19, 1.86), (x + 0.19, 1.86), (x + 0.19, 1.86 + h * 0.6), (x, 1.86 + h), (x - 0.19, 1.86 + h * 0.6)],
        GOLD2,
        F_ + 0.24,
        0.06,
        0.04,
    )
s_(wire(np.stack([np.linspace(-2.45, 2.45, 40), np.full(40, 1.68)], -1), GOLD2, F_ + 0.24, 0.050))
# --- foreground: a terraced headland and a stone gate
m = Mat('stone')
vo = m.t.nodes.new('ShaderNodeTexVoronoi')
vo.feature = 'DISTANCE_TO_EDGE'
vo.inputs['Scale'].default_value = 1.7
vc = m.t.nodes.new('ShaderNodeTexVoronoi')
vc.inputs['Scale'].default_value = 1.7
oc = m.t.nodes.new('ShaderNodeTexCoord').outputs['Object']
m.t.links.new(oc, vo.inputs['Vector'])
m.t.links.new(oc, vc.inputs['Vector'])
joint = m.math('MULTIPLY', vo.outputs['Distance'], 14.0, clamp=True)
cv = m.n('SeparateColor', Color=vc.outputs['Color']).outputs[0]
cc = m.mixc(
    cv, (0.30, 0.23, 0.18) if DAY else (0.075, 0.042, 0.034), (0.50, 0.40, 0.31) if DAY else (0.170, 0.100, 0.074)
)
STN = m.done(
    (
        lambda b_: (
            m.put(b_.inputs['Normal'], m.bump(m.math('ADD', joint, m.math('MULTIPLY', m.noise(6, 6), 0.5)), 0.7, 0.08)),
            b_,
        )[1]
    )(m.bsdf(m.mixc(joint, (0.012, 0.008, 0.006), cc), 0.9))
)
m = Mat('turf')
TURF = m.done(
    m.bsdf(
        (
            m.mixc(m.noise(1.2, 6), (0.20, 0.24, 0.05), (0.40, 0.38, 0.10))
            if DAY
            else m.mixc(m.noise(1.2, 6), (0.028, 0.030, 0.012), (0.070, 0.056, 0.022))
        ),
        0.95,
    )
)
for sg, cx in ((-1, -17.5), (1, 18.5)):
    for k in range(9):
        r = 15.5 - k * 1.45
        z = -5.4 + k * 1.02
        a = np.linspace(0, TAU, 100, endpoint=False)
        wob = 1 + 0.06 * np.sin(a * 3 + sg) + 0.035 * np.sin(a * 7)
        P = np.stack([r * wob * np.cos(a), r * 0.55 * wob * np.sin(a)], -1)
        V = np.concatenate([np.c_[P, np.full(100, z)], np.c_[P * 0.985, np.full(100, z + 1.0)], [(0, 0, z + 1.0)]])
        obj('wall', mesh('wall', V[:200], quads(2, 100, True), STN, False), (cx, 3, 0))
        obj(
            'turf',
            mesh(
                'turf',
                np.concatenate([V[100:200], V[200:]]),
                [(i, (i + 1) % 100, 100) for i in range(100)],
                TURF,
                False,
            ),
            (cx, 3, 0.005),
        )
    zt = -5.4 + 9 * 1.02
    gx = cx - sg * 0.5
    [
        obj(
            'p',
            mesh(
                'p',
                [
                    (gx + q * 1.02 + a_ * w_, 3 + b_ * 0.5, z_)
                    for z_, w_ in ((zt - 0.1, 0.52), (zt + 2.6, 0.40))
                    for a_, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))
                ],
                [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)],
                STN,
                False,
            ),
        )
        for q in (-1, 1)
    ]
    soft(obj('lt', box_mesh(1.75, 0.6, 0, 0.62, STN), (gx, 3, zt + 2.6)), 0.05)
    for q in (-1, 1):
        x = gx + q * 2.6
        lathe(
            [(0, 0), (0.34, 0), (0.16, 0.20), (0.13, 0.62), (0.42, 0.86), (0.46, 0.98), (0, 0.92)],
            GOLD2,
            (x, 2.4, zt),
            dense=4,
        )
        [
            flame((x + rng.normal(0, 0.12), 2.4 + rng.normal(0, 0.08), zt + 0.88), rng.uniform(0.6, 1.05), 0)
            for _ in range(5)
        ]
        point((x, 2.1, zt + 1.6), (1.0, 0.45, 0.12), 160, 0.3)
# an Andean condor: broad wings, spread fingertips, white ruff
BR = [
    (0.0, 0.20),
    (0.055, 0.17),
    (0.075, 0.10),
    (0.22, 0.10),
    (0.55, 0.21),
    (0.95, 0.27),
    (1.30, 0.25),
    (1.62, 0.24),
    (2.02, 0.36),
    (1.74, 0.185),
    (2.14, 0.245),
    (1.79, 0.115),
    (2.18, 0.125),
    (1.79, 0.045),
    (2.13, 0.005),
    (1.75, -0.015),
    (2.01, -0.105),
    (1.66, -0.055),
    (1.30, -0.045),
    (0.92, -0.075),
    (0.55, -0.115),
    (0.24, -0.150),
    (0.13, -0.220),
    (0.17, -0.420),
    (0.08, -0.445),
    (0.0, -0.440),
]
BP = np.array(BR + [(-x, z) for x, z in BR[-2:0:-1]])
FEATH = one(
    lambda m: (
        m.emit(m.mixc(m.noise(2.2, 5), (0.030, 0.016, 0.012), (0.075, 0.040, 0.028)))
        if not DAY
        else m.bsdf((0.045, 0.028, 0.022), 0.8)
    ),
    'cd',
)
CE = link(bpy.data.objects.new('condor', None))
CE.location = (-8.4, 8, 14.3)
CE.rotation_euler = (0, -0.17, 0)
for q in (
    sheet('c', [smooth(BP, 4)[::-1] * 1.12], FEATH, 0, 0.01, 0.004),
    wire(
        np.array([(-0.075, 0.115), (0, 0.080), (0.075, 0.115)]) * 1.12,
        one(lambda m: m.emit((0.80, 0.58, 0.42) if not DAY else (0.60, 0.52, 0.45), 1.0), 'ruff'),
        -0.03,
        0.032,
    ),
    wire(
        np.array([(-1.45, 0.115), (-0.9, 0.125), (-0.35, 0.045)]) * 1.12,
        one(lambda m: m.emit((0.30, 0.17, 0.11) if not DAY else (0.42, 0.36, 0.32), 1.0), 'bar'),
        -0.03,
        0.030,
        taper=np.array([0.3, 1, 0.4]),
    ),
    wire(
        np.array([(1.45, 0.115), (0.9, 0.125), (0.35, 0.045)]) * 1.12,
        bpy.data.materials['bar'],
        -0.03,
        0.030,
        taper=np.array([0.3, 1, 0.4]),
    ),
):
    q.parent = CE
sun((0.42, 0.72, -0.36), (1.0, 0.82, 0.58), 3.4 if DAY else 2.0, 0.05)
sun((0, -0.90, -0.20), (1.0, 0.60, 0.28) if DAY else (1.0, 0.40, 0.14), 1.8 if DAY else 2.0, 0.10)
area((-14, -6, 20), (0, 26, 12.6), (1.0, 0.82, 0.58), 6500 if DAY else 11000, 9)
area((16, 2, 12), (0, 26, 12.6), (1.0, 0.56, 0.28), 3600 if DAY else 5000, 8)
[point((x, 40, 9), (1.0, 0.50, 0.16), 9000, 3) for x in (-8, 8)]
world((0.74, 0.62, 0.50) if DAY else (0.095, 0.040, 0.034), 1.0)
finish_scene(OUT)
