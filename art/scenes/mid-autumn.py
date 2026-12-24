import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(815)
reset(SPP, W, H)
cam = camera((0, -14, 2.1), (0, 0, 3.0), 37, 0.7, 13)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.80, 0.58)), (0.355, (1.0, 0.84, 0.66)), (0.56, (0.80, 0.86, 0.88)), (1, (0.34, 0.60, 0.80))]
    if DAY
    else [
        (0, (0.10, 0.15, 0.20)),
        (0.355, (0.085, 0.150, 0.205)),
        (0.60, (0.020, 0.055, 0.105)),
        (1, (0.005, 0.017, 0.046)),
    ]
)
if not DAY:
    add_stars(sky, rng, 620, 0.42, 0.08)
MU, MV = 0.575, 0.625
add_glow(sky, u, v, MU, MV, 0.34, (1.0, 0.82, 0.52), 0.20 if DAY else 0.26)
add_clouds(sky, u, v, (1.0, 0.84, 0.66) if DAY else (0.075, 0.105, 0.145), 9, (2.0, 12), 0.50, 2.0, 0.6, (0.36, 0.98))
paste(
    sky,
    *(lambda i, a: (i * (1.05 if DAY else 0.66), a))(*moon_disc(900, (1.0, 0.90, 0.66), (0.68, 0.56, 0.36))),
    MU,
    MV,
    0.50
)
for cy, s, seed, a_ in [(0.405, 24, 3, 0.85), (0.52, 20, 12, 0.5)]:  # thin bands of cloud across the moon
    n = fbm(u * 2.4 + seed, (v - cy) * 30, seed, 6, 0.55)
    a = np.clip(np.exp(-(((v - cy) / 0.035) ** 2)) * (n - 0.36) * 4.2, 0, 1)[..., None] * a_
    sky[:] = sky * (1 - a) + a * np.array((1.05, 0.88, 0.70) if DAY else (0.15, 0.17, 0.20))
backdrop(sky, cam, 200)
AIR = (0.86, 0.82, 0.76) if DAY else (0.050, 0.090, 0.125)
plane(
    water(
        'sea', (0.12, 0.27, 0.33) if DAY else (0.006, 0.016, 0.026), 0.05, 0.055, 0.55, stretch=(0.35, 1.6, 1), detail=6
    ),
    -120,
    120,
    -14,
    190,
)
# --- headland with a lamplit pavilion
m = Mat('rock')
b = m.bsdf(
    (
        m.mixc(m.noise(1.2, 6), (0.070, 0.105, 0.060), (0.26, 0.27, 0.20))
        if DAY
        else m.mixc(m.noise(1.2, 6), (0.022, 0.030, 0.036), (0.075, 0.090, 0.10))
    ),
    0.85,
)
m.put(b.inputs['Normal'], m.bump(m.noise(2.6, 8, rough=0.65), 0.9, 0.16))
ROCK = m.done(m.fog(b, AIR, 0.012, 12))


def head(cx, cy, rx, ry, h, seed):
    return lambda x, y: -0.5 + h * np.clip(1.12 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2, 0, 1) ** 0.55 * (
        0.62 + 0.62 * fbm(x * 0.42 + seed, y * 0.42, seed, 6, 0.52, True)
    ) * (1 + 0.3 * np.clip((cx - x) / rx, -1, 1))


hl = head(-8.4, 7.5, 6.2, 4.4, 2.5, 4)
grid('cliff', -16, -1.6, 2.2, 13, 260, 200, hl, ROCK)
hr = head(5.9, -2.4, 3.6, 1.9, 0.95, 11)
grid('stone', 2.4, 11, -4.8, 0.2, 220, 130, hr, ROCK)
TILE = one(lambda m: m.bsdf((0.16, 0.085, 0.055) if DAY else (0.030, 0.036, 0.050), 0.55), 'tile')
WOOD = one(lambda m: m.bsdf((0.30, 0.055, 0.030) if DAY else (0.13, 0.026, 0.018), 0.55), 'wood')
GOLD = gilt()
LIT = (
    lambda m: (lambda lw: m.done(m.emit(m.mixc(lw.outputs['Facing'], (1.35, 0.80, 0.34), (1.0, 0.24, 0.04)), 1.0)))(
        m.t.nodes.new('ShaderNodeLayerWeight')
    )
)(Mat('lit'))
px, py = -6.6, 6.6
pz = float(hl(np.array([px]), np.array([py]))[0]) - 0.05
lathe([(1.55, -0.6), (1.55, 0.16), (0, 0.16)], ROCK, (px, py, pz), dense=0, segs=6)
for a in np.arange(6) * TAU / 6 + 0.2:
    tube(
        [
            (px + 1.16 * np.cos(a), py + 1.16 * np.sin(a), pz + 0.1),
            (px + 1.16 * np.cos(a), py + 1.16 * np.sin(a), pz + 1.75),
        ],
        WOOD,
        0.065,
    )
for z in (0.52, 1.52):
    a = np.arange(6) * TAU / 6 + 0.2
    tube([(px + 1.16 * np.cos(q), py + 1.16 * np.sin(q), pz + z) for q in a], WOOD, 0.035, True)
obj('hip', hip_roof(1.72, 0.95, TILE), (px, py, pz + 1.66), (0, 0, 0.2))
obj('hip', hip_roof(0.95, 0.72, TILE, 6, 0.18), (px, py, pz + 2.42), (0, 0, 0.2))
lathe([(0, 0), (0.09, 0.04), (0.05, 0.16), (0.11, 0.28), (0.03, 0.42), (0, 0.60)], GOLD, (px, py, pz + 3.08), dense=4)
obj('lamp', ball(LIT, 3), (px, py, pz + 1.18), scale=(0.17, 0.17, 0.20))
[
    lathe([(0, 0), (0.085, 0), (0.085, 0.035), (0, 0.035)], GOLD, (px, py, pz + 1.18 + q), dense=0, segs=24)
    for q in (-0.215, 0.180)
]
tube([(px, py, pz + 1.38), (px, py, pz + 1.72)], GOLD, 0.008)
point((px, py, pz + 1.1), (1.0, 0.50, 0.18), 60 if DAY else 90, 0.2)
# --- the jade rabbit, listening to the tide
m = Mat('jade')
n = m.noise(1.8, 5)
JADE = m.done(
    m.bsdf(
        m.mixc(n, (0.80, 0.90, 0.82), (0.97, 0.97, 0.93)),
        0.16,
        Subsurface_Weight=0.7,
        Subsurface_Radius=(0.5, 0.6, 0.45),
        Subsurface_Scale=0.16,
        Coat_Weight=0.6,
        Coat_Roughness=0.05,
    )
)
rx_, ry_ = 4.25, -2.6
rz = float(hr(np.array([rx_]), np.array([ry_]))[0])
obj('rabbit', jade_rabbit(JADE), (rx_, ry_, rz - 0.06), (0, 0, 0.40), 0.80)
RB_ = bpy.data.objects['rabbit']
EYE = ball(one(lambda m: m.bsdf((0.10, 0.015, 0.02), 0.06, Coat_Weight=1.0), 'eye'), 3)
[setattr(obj('eye', EYE, (-0.56, q * 0.176, 1.215), scale=0.032), 'parent', RB_) for q in (-1, 1)]
# --- osmanthus: leathery leaves, clusters of tiny gold flowers
BARK = one(lambda m: m.bsdf((0.12, 0.075, 0.045), 0.8), 'bark')
LEAF = leafy('leaf', (0.012, 0.050, 0.024) if not DAY else (0.030, 0.11, 0.045), 0.22, 0.28)
FLO = one(lambda m: m.mix(0.35, m.bsdf((1.0, 0.48, 0.05), 0.5), m.n('BsdfTranslucent', Color=(1.0, 0.50, 0.06))), 'osm')
V, F = petal_data(1, 0.25, 0.10, 0.3, 0.75, 12, 5, 0.10)
LM = mesh('leaf', V, F, LEAF)
fb = flower([(4, 0.5, 0.165, 1.18, 0.55, -0.15, 0)], (0.055, 0.07, 0, 5), 1)
OF = fb.make('of', [FLO])
by = -4.4
S = [
    smooth(P, 14, False)
    for P in (
        [(-6.6, 6.4), (-5.2, 5.45), (-3.9, 5.15), (-2.5, 4.55), (-1.25, 4.42)],
        [(-4.9, 5.38), (-4.0, 4.45), (-3.2, 4.15)],
        [(-3.2, 4.88), (-2.3, 5.20), (-1.3, 5.15)],
        [(-5.9, 5.9), (-5.5, 4.9), (-4.9, 4.35)],
    )
]
for k, P in enumerate(S):
    wire(P, BARK, by, 1, taper=np.linspace(0.052, 0.012, len(P)) if k == 0 else np.linspace(0.028, 0.008, len(P)))
    for i in range(4, len(P), 5):
        for sgn in (-1, 1):
            a = np.arctan2(*(P[min(i + 1, len(P) - 1)] - P[i - 1])[::-1]) + sgn * rng.uniform(0.6, 1.1)
            o = obj(
                'lf',
                LM,
                (P[i][0], by + rng.normal(0, 0.06), P[i][1]),
                (np.pi / 2 + rng.normal(0, 0.45), rng.normal(0, 0.5), a - np.pi / 2),
                rng.uniform(0.42, 0.62),
            )
            o.rotation_mode = 'XYZ'
            o.rotation_euler = (np.pi / 2 + rng.normal(-0.2, 0.35), -(a - np.pi / 2), rng.normal(0, 0.4))
        if i % 10 == 4 or k:
            for _ in range(30):
                q = rng.normal(0, 0.080, 3)
                obj(
                    'of',
                    OF,
                    (P[i][0] + q[0], by - 0.10 + q[1], P[i][1] - 0.07 + q[2]),
                    tuple(rng.uniform(-0.8, 0.8, 3) + [np.pi / 2, 0, 0]),
                    rng.uniform(0.095, 0.135),
                )
for _ in range(34):
    obj(
        'of',
        OF,
        (rng.uniform(-6, 5), rng.uniform(-6, 3), rng.uniform(0.4, 6)),
        tuple(rng.uniform(0, 6, 3)),
        rng.uniform(0.08, 0.12),
    )
area((-3, -9, 6.5), (-4, -4, 5), (1.0, 0.93, 0.82), 260 if DAY else 210, 2)
area((9, -7, 5), (5, -2.6, 1), (0.86, 0.94, 1.0), 200 if DAY else 420, 1.6)
sun((-0.08, -0.86, -0.32), (1.0, 0.82, 0.56) if DAY else (1.0, 0.86, 0.62), 2.4 if DAY else 1.0, 0.05)
world((0.62, 0.60, 0.56) if DAY else (0.020, 0.034, 0.050), 1.0)
finish_scene(OUT)
