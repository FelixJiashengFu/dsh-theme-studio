import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(317)
reset(SPP, W, H)
cam = camera((0, -7.2, 2.95), (0, 0.35, 1.28), 47, 0.30, 6.75)
sky, u, v = sky_canvas(
    [(0, (0.70, 0.86, 0.50)), (0.46, (0.86, 0.94, 0.66)), (0.66, (0.74, 0.90, 0.82)), (1, (0.46, 0.72, 0.86))]
    if DAY
    else [
        (0, (0.010, 0.050, 0.026)),
        (0.46, (0.020, 0.085, 0.046)),
        (0.66, (0.010, 0.046, 0.044)),
        (1, (0.003, 0.016, 0.022)),
    ]
)
add_glow(sky, u, v, 0.70, 0.80, 0.30, (1.0, 0.95, 0.66) if DAY else (0.72, 0.90, 0.62), 0.55 if DAY else 0.16)
for k, (yb, a_, c) in enumerate(
    [
        (0.56, 0.10, (0.50, 0.72, 0.46) if DAY else (0.013, 0.060, 0.036)),
        (0.49, 0.09, (0.32, 0.58, 0.26) if DAY else (0.008, 0.042, 0.022)),
    ]
):
    e = yb + a_ * (fbm(u * 2.2 + k * 5, u * 0, 3 + k, 4) - 0.4)
    q = np.clip((e - v) * 60, 0, 1)[..., None]
    sky[:] = sky * (1 - q) + q * np.array(c)
if DAY:  # a rainbow left behind by the shower
    r = np.hypot((u - 0.40) * 16 / 9, v - 0.30)
    t = (r - 0.52) / 0.085
    hue = np.stack(
        [
            np.clip(1.4 - np.abs(t - 1.0) * 2.2, 0, 1) + np.clip(0.45 - np.abs(t - 0.02) * 3, 0, 1),
            np.clip(1.2 - np.abs(t - 0.58) * 2.6, 0, 1),
            np.clip(1.25 - np.abs(t - 0.18) * 3.0, 0, 1),
        ],
        -1,
    )
    sky += hue * (np.clip(1 - np.abs(t - 0.5) * 1.7, 0, 1) ** 0.8 * np.clip((v - 0.52) * 5, 0, 1) * 0.42)[..., None]
for _ in range(110):
    add_glow(
        sky,
        u,
        v,
        rng.random(),
        rng.uniform(0.30, 0.72),
        rng.uniform(0.010, 0.024),
        (1.0, 0.96, 0.66) if DAY else (1.0, 0.80, 0.34),
        rng.uniform(0.06, 0.34) * (0.8 if DAY else 1),
        power=8,
    )
backdrop(sky, cam, 30)


# --- shamrock: three folded, heart-shaped leaflets with a pale chevron
def leaf_mat(name, c0, c1):
    m = Mat(name)
    p = m.t.nodes.new('ShaderNodeTexCoord').outputs['Object']
    l = m.t.nodes.new('ShaderNodeVectorMath')
    l.operation = 'LENGTH'
    m.t.links.new(p, l.inputs[0])
    L = l.outputs['Value']
    band = m.math('EXPONENT', m.math('MULTIPLY', m.math('POWER', m.math('SUBTRACT', L, 0.56), 2.0), -90.0))
    r = m.n('ObjectInfo').outputs['Random']
    s = m.n('SeparateXYZ', Vector=p)
    vein = m.math(
        'POWER',
        m.math('ABSOLUTE', m.math('SINE', m.math('MULTIPLY', m.math('ARCTAN2', s.outputs['Y'], s.outputs['X']), 24.0))),
        9.0,
    )
    c = m.mixc(m.math('ADD', r, m.math('MULTIPLY', m.noise(3, 4), 0.3), clamp=True), c0, c1)
    c = m.mixc(m.math('MULTIPLY', band, 0.46), c, (0.42, 0.72, 0.34))
    b = m.bsdf(c, 0.36, Coat_Weight=0.18, Coat_Roughness=0.3)
    m.put(b.inputs['Normal'], m.bump(vein, 0.22, 0.012))
    return m.done(m.mix(0.42, b, m.n('BsdfTranslucent', Color=c)))


LEAF = leaf_mat(
    'clover',
    (0.014, 0.150, 0.026) if not DAY else (0.030, 0.20, 0.030),
    (0.050, 0.330, 0.045) if not DAY else (0.10, 0.42, 0.055),
)
STEM = one(lambda m: m.bsdf((0.10, 0.30, 0.07), 0.5), 'stem')


def leaflet():
    t, a = np.meshgrid(np.linspace(0, 1, 20), np.linspace(-1, 1, 21), indexing='ij')
    th = a * np.pi * 0.5
    w = 0.47 * np.sin(np.pi * t**1.18 * 0.5) ** 0.9
    notch = 1 - 0.155 * np.exp(-((a / 0.20) ** 2)) * t**5
    L = t * notch * (1 - 0.20 * np.abs(a) ** 3.2 * t)
    x = a * w * np.sqrt(np.clip(1 - (np.clip(t - 0.62, 0, 1) / 0.62) ** 2 * np.abs(a) ** 2 * 0.9, 0, 1))
    z = 0.26 * np.abs(x) - 0.10 * t**2 + 0.05 * np.sin(t * 3)
    return np.stack([x, L, z], -1).reshape(-1, 3), quads(20, 21)


LV, LF = leaflet()
b = Build()
[b.add(LV, LF, 0, xf(1, rot('z', k * TAU / 3) @ rot('x', 0.16), (0, 0, 0))) for k in range(3)]
CL = b.make('cl', [LEAF])
DROP = ball(
    (
        lambda m: (
            lambda lw: m.done(
                m.mix(
                    m.math(
                        'ADD', 0.10, m.math('MULTIPLY', m.math('POWER', lw.outputs['Facing'], 1.6), 0.75), clamp=True
                    ),
                    m.n('BsdfTransparent', Color=(0.94, 1.0, 0.94)),
                    m.n('BsdfAnisotropic', Color=(1, 1, 1), Roughness=0.02),
                )
            )
        )(m.t.nodes.new('ShaderNodeLayerWeight'))
    )(Mat('dew')),
    3,
)


def clover(x, y, h, k, tilt, dew=0):
    top = np.array([x + tilt[1] * h * 0.5, y - tilt[0] * h * 0.5, h])
    tube(
        smooth([(x, y, -0.1), (x + tilt[1] * h * 0.1, y, h * 0.5), tuple(top)], 6, False),
        STEM,
        0.020 * k + 0.004,
        res=2,
    )
    rz = rng.uniform(0, 6) if k < 0.7 else np.pi / 3 * 0 + 0.10
    o = obj('cl', CL, top, (tilt[0], tilt[1], rz), k)
    o.rotation_mode = 'ZYX'
    o.rotation_euler = (tilt[0], tilt[1], rz)
    if dew:
        bpy.context.view_layer.update()
        for _ in range(dew):
            q = LV[rng.integers(60, len(LV))] @ (rot('z', rng.integers(3) * TAU / 3) @ rot('x', 0.16)).T
            p = o.matrix_world @ Vector(q)
            s_ = rng.uniform(0.010, 0.030) * (1 + 0.8 * (rng.random() < 0.15))
            obj('d', DROP, (p.x, p.y, p.z + s_ * 0.45), scale=(s_, s_, s_ * 0.82))


for x, y, h, k, t, d in [
    (-0.10, -0.35, 1.72, 1.06, (1.12, -0.06), 70),
    (1.95, -0.05, 1.34, 0.74, (1.05, 0.20), 30),
    (-2.05, 0.05, 1.30, 0.74, (1.05, -0.20), 30),
    (1.05, 1.15, 1.52, 0.62, (1.0, 0.10), 12),
    (-1.25, 1.35, 1.50, 0.60, (1.0, -0.10), 12),
    (3.5, 0.75, 1.30, 0.66, (1.0, 0.2), 12),
    (-3.55, 0.75, 1.22, 0.66, (1.0, -0.2), 12),
    (1.05, -1.60, 0.72, 0.60, (0.95, 0.10), 22),
    (-1.30, -1.55, 0.70, 0.60, (0.95, -0.12), 22),
    (2.75, -1.35, 0.72, 0.58, (0.95, 0.18), 16),
    (-2.95, -1.30, 0.74, 0.58, (0.95, -0.18), 16),
]:
    clover(x, y, h, k, t, d)
for x, y in scatter_flat(rng, 900, (-12, 12, -3.6, 15), 0.30, lambda x, y: abs(x) < 3.4 + (y + 5) * 0.75):
    h = rng.uniform(0.22, 0.55) * (1 + 0.03 * max(y, 0))
    clover(x, y, h, rng.uniform(0.32, 0.50), (rng.normal(0.78, 0.16), rng.normal(0, 0.20)))
b = m = Mat('soil')
plane(m.done(m.bsdf((0.030, 0.060, 0.016) if DAY else (0.006, 0.016, 0.007), 0.95)), -40, 40, -8, 60, -0.02)
GV = np.array(
    [
        (-0.012, 0, 0),
        (0.012, 0, 0),
        (-0.010, 0.02, 0.35),
        (0.010, 0.02, 0.35),
        (-0.006, 0.08, 0.68),
        (0.006, 0.08, 0.68),
        (0, 0.19, 0.95),
    ]
)
GR = mesh(
    'g',
    GV,
    [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 6)],
    leafy('grass', (0.030, 0.16, 0.020) if not DAY else (0.10, 0.34, 0.04), 0.45),
)
for _ in range(500):
    y = rng.uniform(-3, 14)
    x = rng.uniform(-1, 1) * (3.4 + (y + 5) * 0.75)
    obj('g', GR, (x, y, 0), (0, 0, rng.uniform(0, 6)), (1, 1, rng.uniform(0.5, 1.2)))
FF = one(lambda m: m.emit((1.0, 0.78, 0.28), 22 if not DAY else 5), 'ff')
n = 60
y = rng.uniform(-2, 12, n)
cloud_points(
    np.stack([rng.uniform(-0.5, 0.5, n) * (y + 8), y, rng.uniform(0.7, 3.2, n)], -1),
    rng.uniform(0.006, 0.013, n) * (1 + y * 0.06),
    FF,
)
sun((-0.46, -0.58, -0.52), (1.0, 0.93, 0.70) if DAY else (0.74, 0.95, 0.90), 4.4 if DAY else 3.4, 0.03)
area((-4.5, -5.5, 5.5), (0, 0, 1), (0.92, 1.0, 0.90), 260 if DAY else 330, 2.5)
area((3.5, 5, 4), (0, 0, 1), (1.0, 0.95, 0.66), 200 if DAY else 260, 2)
world((0.46, 0.62, 0.50) if DAY else (0.012, 0.034, 0.026), 1.0)
finish_scene(OUT)
