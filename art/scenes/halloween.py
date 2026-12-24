import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(31)
reset(SPP, W, H)
cam = camera((0, -13.5, 1.35), (0, 0, 2.95), 35, 0.75, 11)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.56, 0.28)), (0.34, (1.0, 0.60, 0.34)), (0.60, (0.72, 0.46, 0.46)), (1, (0.32, 0.28, 0.44))]
    if DAY
    else [
        (0, (0.13, 0.060, 0.105)),
        (0.34, (0.105, 0.050, 0.115)),
        (0.62, (0.032, 0.020, 0.070)),
        (1, (0.009, 0.007, 0.028)),
    ]
)
if not DAY:
    add_stars(sky, rng, 420, 0.5, 0.06)
MU, MV = 0.585, 0.665
add_glow(sky, u, v, MU, MV, 0.34, (1.0, 0.46, 0.13), 0.42 if DAY else 0.40)
paste(
    sky,
    *(lambda i, a: (i * (1.05 if DAY else 0.82), a))(*moon_disc(900, (1.0, 0.60, 0.22), (0.60, 0.26, 0.075), 7)),
    MU,
    MV,
    0.47,
)
add_clouds(sky, u, v, (0.80, 0.42, 0.30) if DAY else (0.050, 0.026, 0.058), 12, (2.4, 13), 0.50, 2.6, 0.72, (0.33, 1))
backdrop(sky, cam, 200)
AIR = (0.90, 0.52, 0.32) if DAY else (0.075, 0.036, 0.075)


def land(x, y):
    return (
        -0.25
        + np.clip((y - 2) / 14, 0, 1) ** 1.4 * 1.9 * np.exp(-(((x - 2.2) / 8) ** 2))
        + 0.30 * (fbm(x * 0.25, y * 0.25, 5, 5) - 0.5)
        + 0.035 * fbm(x * 3, y * 3, 8, 4)
    )


gz = lambda x, y: float(land(np.array([float(x)]), np.array([float(y)]))[0])
m = Mat('ground')
b = m.bsdf(
    (
        m.mixc(m.noise(1.1, 7), (0.10, 0.060, 0.035), (0.26, 0.16, 0.08))
        if DAY
        else m.mixc(m.noise(1.1, 7), (0.012, 0.010, 0.014), (0.040, 0.030, 0.036))
    ),
    0.92,
)
m.put(b.inputs['Normal'], m.bump(m.noise(6, 7, rough=0.7), 0.8, 0.08))
grid('land', -30, 30, -11, 44, 420, 420, land, m.done(m.fog(b, AIR, 0.020, 14)))
# --- the manor on its rise
m = Mat('slate')
DARK = m.done(m.fog(m.bsdf((0.105, 0.072, 0.085) if DAY else (0.010, 0.008, 0.015), 0.8), AIR, 0.016, 14))
WIN = one(lambda m: m.emit((1.0, 0.46, 0.12), 2.4), 'win')
hx, hy = 2.55, 17.0
hz = gz(hx, hy) - 0.2


def part(x, w, d, h, roofh, y=0):
    obj('b', box_mesh(w, d, -1.4, h, DARK), (hx + x, hy + y, hz))
    obj(
        'r',
        mesh(
            'r',
            [
                (-w * 1.16, -d * 1.16, 0),
                (w * 1.16, -d * 1.16, 0),
                (w * 1.16, d * 1.16, 0),
                (-w * 1.16, d * 1.16, 0),
                (-w * 0.06, 0, roofh),
                (w * 0.06, 0, roofh),
            ],
            [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)],
            DARK,
            False,
        ),
        (hx + x, hy + y, hz + h),
    )
    tube([(hx + x, hy + y, hz + h + roofh - 0.1), (hx + x, hy + y, hz + h + roofh + 0.5)], DARK, 0.022)


def pane(x, z, w=0.13, h=0.42, y=-1.0):
    t = np.linspace(0, np.pi, 14)
    P = np.concatenate([[[w, 0]], np.stack([w * np.cos(t), h * 0.62 + h * 0.38 * np.sin(t)], -1), [[-w, 0]]])
    sheet('pane', [P + [hx + x, hz + z]], WIN, hy + y - 0.02, 0.004, 0)
    wire(np.array([[hx + x, hz + z], [hx + x, hz + z + h]]), DARK, hy + y - 0.05, 0.012)
    wire(np.array([[hx + x - w, hz + z + h * 0.5], [hx + x + w, hz + z + h * 0.5]]), DARK, hy + y - 0.05, 0.012)


part(0, 1.35, 1.0, 1.75, 1.15)
part(-1.75, 0.55, 0.8, 2.45, 1.75, -0.1)
part(1.72, 0.72, 0.9, 1.45, 0.95)
part(0.42, 0.40, 0.4, 3.05, 1.45, -0.75)
part(2.75, 0.36, 0.36, 2.2, 1.35, -0.3)
[obj('ch', box_mesh(0.11, 0.11, 0, 1.75, DARK), (hx + q, hy + 0.1, hz + 1.55)) for q in (-0.7, 1.1)]
for a in [
    (-1.75, 1.72, 0.13, 0.42, -0.90),
    (-1.75, 0.80, 0.13, 0.42, -0.90),
    (0.42, 2.38, 0.11, 0.38, -1.15),
    (0.42, 1.55, 0.11, 0.38, -1.15),
    (-0.62, 1.02, 0.13, 0.42, -1.0),
    (1.05, 1.02, 0.13, 0.42, -1.0),
    (1.72, 0.62, 0.14, 0.42, -0.90),
    (2.75, 1.45, 0.09, 0.34, -0.66),
]:
    pane(*a)
# --- old trees
BARK = one(lambda m: m.bsdf((0.060, 0.038, 0.030) if DAY else (0.010, 0.008, 0.011), 0.85), 'bark')
branches(rng, (-7.3, 1.4, -0.4), (0.10, 0, 1), 3.3, 0.30, 5, BARK, 0.62, 0.03, 0.30)
branches(np.random.default_rng(8), (7.6, 3.4, -0.3), (-0.16, 0, 1), 3.3, 0.27, 5, BARK, 0.62, 0.03, 0.30)
# --- carved pumpkins
m = Mat('skin')
s = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'])
g = m.math('ABSOLUTE', m.math('SINE', m.math('MULTIPLY', m.math('ARCTAN2', s.outputs['Y'], s.outputs['X']), 6.0)))
SKIN = m.done(
    m.bsdf(
        m.mixc(
            m.math('ADD', m.math('MULTIPLY', g, 0.7), m.math('MULTIPLY', m.noise(3, 4), 0.3)),
            (0.60, 0.165, 0.010) if DAY else (0.62, 0.25, 0.010),
            (1.0, 0.42, 0.035) if DAY else (1.0, 0.60, 0.045),
        ),
        0.34,
        Subsurface_Weight=0.12,
        Subsurface_Scale=0.05,
        Coat_Weight=0.25,
        Coat_Roughness=0.25,
    )
)
STEM = one(lambda m: m.bsdf((0.16, 0.13, 0.05), 0.8), 'stem')
FLESH = one(lambda m: m.bsdf((1.0, 0.46, 0.10), 0.6, Emission_Color=(1.0, 0.42, 0.09), Emission_Strength=1.1), 'flesh')
FACES = [
    [
        [(-0.44, 0.20), (-0.12, 0.13), (-0.27, 0.44)],
        [(0.44, 0.20), (0.12, 0.13), (0.27, 0.44)],
        [(-0.07, 0.0), (0.07, 0.0), (0, 0.13)],
        [
            (-0.55, -0.04),
            (-0.36, -0.10),
            (-0.30, -0.02),
            (-0.20, -0.13),
            (-0.06, -0.15),
            (0, -0.06),
            (0.06, -0.15),
            (0.20, -0.13),
            (0.30, -0.02),
            (0.36, -0.10),
            (0.55, -0.04),
            (0.40, -0.30),
            (0.22, -0.40),
            (0.14, -0.31),
            (0.04, -0.43),
            (-0.08, -0.43),
            (-0.16, -0.32),
            (-0.26, -0.39),
            (-0.42, -0.28),
        ],
    ],
    [
        [(-0.42, 0.30), (-0.10, 0.12), (-0.36, 0.10)],
        [(0.42, 0.30), (0.10, 0.12), (0.36, 0.10)],
        [(-0.05, 0.0), (0.05, 0.0), (0, 0.09)],
        [
            (-0.46, -0.10),
            (-0.22, -0.18),
            (0, -0.20),
            (0.22, -0.18),
            (0.46, -0.10),
            (0.34, -0.30),
            (0.10, -0.38),
            (-0.10, -0.38),
            (-0.34, -0.30),
        ],
    ],
]


def pumpkin(x, y, k, face=None, yaw=0, lift=0):
    t = np.linspace(0.09, np.pi - 0.10, 40)
    R = np.sin(t) ** 0.80
    Z = np.cos(t) * 0.74 - 0.10 * np.exp(-((t / 0.30) ** 2)) + 0.05 * np.exp(-(((np.pi - t) / 0.3) ** 2))
    fl = lambda a, h: 1 - 0.115 * (1 - np.abs(np.sin(6 * a)) ** 0.75)
    Vo, Fo = lathe_data(np.stack([R, Z], -1), 144, fl)
    Vi, Fi = lathe_data(np.stack([R * 0.88, Z * 0.88], -1), 144, fl)
    n = len(Vo)
    cap = [tuple(range(143, -1, -1)), tuple(range(n - 144, n))]
    me = mesh(
        'pk',
        np.concatenate([Vo, Vi]),
        [tuple(f) for f in Fo]
        + [tuple(f[::-1] + n) for f in Fi]
        + [tuple(cap[0][::-1]), tuple(cap[1][::-1]), tuple(i + n for i in cap[0]), tuple(i + n for i in cap[1])],
        SKIN,
    )
    me.materials.append(FLESH)
    mi = [0] * len(Fo) + [1] * len(Fi) + [0, 0, 1, 1]
    me.polygons.foreach_set('material_index', mi)
    z = gz(x, y) + 0.72 * k + lift
    o = obj('pk', me, (x, y, z), (0, 0, yaw), k)
    if face is not None:
        for P in FACES[face]:
            c = sheet('cut', [np.array(P)], FLESH, -0.9, 0.45, 0)
            bpy.context.view_layer.update()
            me2 = bpy.data.meshes.new_from_object(c.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            me2.materials.clear()
            me2.materials.append(FLESH)
            q = obj('cut', me2, (x, y, z))
            q.matrix_world = o.matrix_world.copy()
            bpy.data.objects.remove(c)
            from mathutils import Matrix

            q.matrix_world = (
                Matrix.Translation((x, y, z))
                @ Matrix.Rotation(yaw, 4, 'Z')
                @ Matrix.Scale(k, 4)
                @ Matrix.Translation((0, -0.9, 0))
                @ Matrix.Rotation(np.pi / 2, 4, 'X')
            )
            q.hide_render = True
            b = o.modifiers.new('c', 'BOOLEAN')
            b.object = q
            b.solver = 'EXACT'
            b.operation = 'DIFFERENCE'
        point((x, y, z - 0.12 * k), (1.0, 0.42, 0.10), 95 * k * k, 0.06 * k)
        point(
            (x - np.sin(yaw) * -1.6 * k * 0 + np.sin(yaw) * 1.5 * k, y - np.cos(yaw) * 1.5 * k, z - 0.1 * k),
            (1.0, 0.42, 0.10),
            9 * k * k,
            0.3,
        )
    P = smooth([(0, 0, 0.56), (0.02, 0.02, 0.78), (0.10, 0, 0.96), (0.24, -0.02, 1.06)], 6, False) * k + [x, y, z]
    tube(P, STEM, 0.085 * k, taper=np.linspace(1.35, 0.75, len(P)), res=4)


pumpkin(-3.55, -2.7, 1.02, 0, 0.30)
pumpkin(-1.85, -3.3, 0.60, 1, 0.05)
pumpkin(-5.35, -2.2, 0.72)
pumpkin(4.75, -2.6, 0.86, 1, -0.38)
pumpkin(6.05, -2.2, 0.58)
pumpkin(3.55, -3.5, 0.42)
V, F = petal_data(1, 0.36, 0.16, 0.2, 0.4, 8, 5)
LF = [
    mesh('lf', V, F, leafy(f'lf{i}', c, 0.3))
    for i, c in enumerate([(0.34, 0.075, 0.012), (0.22, 0.035, 0.010), (0.40, 0.16, 0.020)])
]
for _ in range(260):
    x, y = rng.uniform(-9, 9), rng.uniform(-6.5, 5)
    obj(
        'lf',
        LF[rng.integers(3)],
        (x, y, gz(x, y) + 0.02),
        (rng.normal(0, 0.3), rng.normal(0, 0.3), rng.uniform(0, 6)),
        rng.uniform(0.10, 0.20),
    )
BAT = [
    (0, 0.10),
    (0.06, 0.22),
    (0.12, 0.11),
    (0.30, 0.24),
    (0.62, 0.30),
    (1.0, 0.12),
    (0.80, 0.05),
    (0.66, -0.10),
    (0.50, -0.02),
    (0.34, -0.16),
    (0.18, -0.08),
    (0, -0.30),
]
BP = np.array(BAT + [(-x, z) for x, z in BAT[-2:0:-1]])
for x, z, k, a in [
    (-1.6, 5.7, 0.52, 0.15),
    (-0.3, 6.35, 0.34, -0.2),
    (0.7, 5.35, 0.30, 0.1),
    (-3.2, 6.3, 0.30, 0.25),
    (3.9, 6.6, 0.34, -0.25),
    (-2.5, 4.7, 0.24, 0),
    (5.1, 5.6, 0.24, -0.1),
]:
    R = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
    sheet('bat', [BP @ R.T * k + [x, z]], DARK if False else BARK, 4, 0.004, 0.002)
MC = (0.95, 0.60, 0.40) if DAY else (0.21, 0.105, 0.175)
for y, z1, a, sd in [
    (13.5, 3.0, 0.75, 1),
    (9.5, 2.2, 0.70, 4),
    (5.0, 1.6, 0.60, 7),
    (1.2, 1.15, 0.50, 11),
    (-1.3, 0.80, 0.32, 15),
]:
    mist(y, -26, 26, -0.5, z1, MC, a, 0.30, sd)
sun((-0.10, -0.80, -0.42), (1.0, 0.60, 0.30), 2.6 if DAY else 0.85, 0.05)
area((-6, -11, 6), (-1, -2, 0.5), (1.0, 0.82, 0.66) if DAY else (0.62, 0.52, 0.95), 420 if DAY else 170, 3)
world((0.55, 0.40, 0.34) if DAY else (0.020, 0.014, 0.028), 1.0)
finish_scene(OUT)
