import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(15)
reset(SPP, W, H)
cam = camera((0, -16, 2.3), (0, 0, 3.65), 36, 0.55, 15)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.50, 0.36)), (0.30, (1.0, 0.56, 0.42)), (0.52, (0.86, 0.56, 0.58)), (1, (0.42, 0.42, 0.64))]
    if DAY
    else [
        (0, (0.105, 0.085, 0.19)),
        (0.30, (0.070, 0.060, 0.165)),
        (0.60, (0.020, 0.022, 0.085)),
        (1, (0.006, 0.008, 0.036)),
    ]
)
if not DAY:
    add_stars(sky, rng, 700, 0.4, 0.07)
add_clouds(sky, u, v, (1.1, 0.70, 0.58) if DAY else (0.085, 0.075, 0.19), 6, (2.2, 9), 0.50, 2.4, 0.55, (0.28, 0.95))
add_glow(sky, u, v, 0.665, 0.725, 0.20, (1.0, 0.86, 0.62), 0.30 if DAY else 0.26)
paste(
    sky,
    *(lambda i, a: (i * (1.02 if DAY else 0.62), a))(*moon_disc(700, (1.0, 0.93, 0.78), (0.70, 0.60, 0.46))),
    0.665,
    0.725,
    0.255
)
backdrop(sky, cam, 160)
AIR = (0.90, 0.50, 0.42) if DAY else (0.050, 0.046, 0.125)
FOG = (AIR, 0.020, 14)
plane(
    water('water', (0.30, 0.16, 0.15) if DAY else (0.006, 0.008, 0.022), 0.02, 0.030, 1.1, stretch=(0.55, 1.8, 1)),
    -60,
    60,
    -16,
    60,
)
# --- a water town: white walls, dark tiled roofs with lifted eaves
m = Mat('plaster')
WALL = m.done(m.fog(m.bsdf((0.62, 0.50, 0.46) if DAY else (0.13, 0.12, 0.16), 0.9), *FOG))
m = Mat('tile')
x = m.t.nodes.new('ShaderNodeTexWave')
x.inputs['Scale'].default_value = 5.0
x.bands_direction = 'X'
m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['Object'], x.inputs[0])
b = m.bsdf((0.20, 0.12, 0.13) if DAY else (0.035, 0.034, 0.055), 0.6)
m.put(b.inputs['Normal'], m.bump(x.outputs[1], 0.8, 0.06))
TILE = m.done(m.fog(b, *FOG))
WOOD = (lambda m: m.done(m.fog(m.bsdf((0.16, 0.06, 0.04), 0.7), *FOG)))(Mat('wood'))
WIN = one(lambda m: m.emit(m.mixc(m.noise(1.2, 2), (1.0, 0.36, 0.09), (1.0, 0.56, 0.22)), 1.7 if DAY else 1.9), 'win')
RED = one(lambda m: m.emit((1.0, 0.10, 0.025), 5.5), 'redlamp')
BALL = ball(RED, 2)


def roof(w, d, rise, over=0.5):
    s, t = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(-1, 1, 25), indexing='ij')
    X, Y = s * (w + over), t * (d + over * 1.2)
    z = rise * (1 - np.abs(t)) ** 1.35 + 0.42 * np.abs(s) ** 7 * (0.35 + 0.65 * np.abs(t)) + 0.16 * np.abs(t) ** 6
    V = np.stack([X, Y, z], -1).reshape(-1, 3)
    q = quads(41, 25)
    n = len(V)
    return mesh('roof', np.concatenate([V, V - [0, 0, 0.10]]), np.concatenate([q, q[:, ::-1] + n]), TILE)


def house(x, y, w, d, h, floors=1, lit=1.0):
    z = 0
    for f in range(floors):
        k = 1 - 0.16 * f
        V = [
            (x + a * w * k, y + b_ * d * k, z + c * h) for c in (0, 1) for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ]
        obj('w', mesh('w', V, [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 6, 7)], WALL, False))
        obj('r', roof(w * k, d * k, 0.62 + 0.1 * w * 0.4, 0.48), (x, y, z + h - 0.02))
        n = max(2, int(w * k / 0.42))
        for i in range(n):
            px = x + (i - (n - 1) / 2) * (2 * w * k / n) * 0.92
            hw = w * k / n * 0.62
            if rng.random() < 0.86 * lit:
                obj(
                    'p',
                    mesh(
                        'p',
                        [
                            (px - hw, y - d * k - 0.02, z + h * 0.26),
                            (px + hw, y - d * k - 0.02, z + h * 0.26),
                            (px + hw, y - d * k - 0.02, z + h * 0.78),
                            (px - hw, y - d * k - 0.02, z + h * 0.78),
                        ],
                        [(0, 1, 2, 3)],
                        WIN,
                        False,
                    ),
                )
                [
                    tube(
                        [(px + q * hw, y - d * k - 0.04, z + h * 0.26), (px + q * hw, y - d * k - 0.04, z + h * 0.78)],
                        WOOD,
                        0.013,
                    )
                    for q in (-1, -0.33, 0.33, 1)
                ]
                [
                    tube([(px - hw, y - d * k - 0.04, z + h * q), (px + hw, y - d * k - 0.04, z + h * q)], WOOD, 0.013)
                    for q in (0.26, 0.52, 0.78)
                ]
        for i in range(n + 1):
            px = x + (i / n - 0.5) * 2 * (w * k + 0.30)
            obj('l', BALL, (px, y - d * k - 0.52, z + h - 0.14), scale=(0.075, 0.075, 0.095))
        z += h + 0.42


for a in [
    (-13.6, 7.5, 2.0, 1.4, 1.5, 2),
    (-9.4, 6.4, 1.8, 1.4, 1.35, 1),
    (-6.0, 7.6, 1.5, 1.3, 1.4, 2),
    (-3.0, 9.0, 1.3, 1.2, 1.3, 1),
    (4.4, 8.6, 1.5, 1.2, 1.35, 1),
    (7.8, 7.0, 1.8, 1.4, 1.4, 2),
    (11.6, 6.2, 1.8, 1.4, 1.35, 1),
    (15.2, 7.6, 2.0, 1.4, 1.5, 2),
] + [
    (x, 13 + rng.uniform(-1, 3), rng.uniform(1.4, 2.2), 1.4, rng.uniform(1.4, 1.8), int(rng.integers(1, 3)), 0.6)
    for x in range(-22, 24, 4)
]:
    house(*a)
# stepped pagoda beyond the bridge
for f in range(6):
    k = 1 - 0.11 * f
    V = [
        (-10.8 + a * 0.95 * k, 20 + b_ * 0.95 * k, 2.0 + f * 1.18 + c * 0.9)
        for c in (0, 1)
        for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))
    ]
    obj('w', mesh('w', V, [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 6, 7)], WALL, False))
    obj('r', roof(0.95 * k, 0.95 * k, 0.36, 0.55), (-10.8, 20, 2.86 + f * 1.18))
    [
        obj(
            'p',
            mesh(
                'p',
                [
                    (-10.8 + q * k - 0.15, 19.03 + 0.95 * (1 - k), 2.2 + f * 1.18),
                    (-10.8 + q * k + 0.15, 19.03 + 0.95 * (1 - k), 2.2 + f * 1.18),
                    (-10.8 + q * k + 0.15, 19.03 + 0.95 * (1 - k), 2.68 + f * 1.18),
                    (-10.8 + q * k - 0.15, 19.03 + 0.95 * (1 - k), 2.68 + f * 1.18),
                ],
                [(0, 1, 2, 3)],
                WIN,
                False,
            ),
        )
        for q in (-0.5, 0.5)
    ]
lathe([(0.10, 0), (0.16, 0.2), (0.05, 0.5), (0.10, 0.7), (0.02, 1.4), (0, 1.8)], gilt(), (-10.8, 20, 9.1))
# moon bridge
t = np.linspace(-1, 1, 61)
top = np.stack([t * 3.6 + 0.6, 1.75 * np.cos(t * np.pi / 2) ** 0.85 + 0.12], -1)
a = np.linspace(0, np.pi, 40)
hole = np.stack([0.6 + 1.25 * np.cos(a), 1.22 * np.sin(a) - 0.02], -1)
sheet('bridge', [np.concatenate([top, hole[::1][:, :]])], WALL, 6.6, 0.75, 0.02)
wire(top + [0, 0.30], WALL, 5.86, 0.035)
[wire(np.array([p, p + [0, 0.30]]), WALL, 5.86, 0.03) for p in top[4:-4:4]]
# --- sky lanterns
m = Mat('paper')
z = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Generated']).outputs['Z']
r = m.n('ObjectInfo').outputs['Random']
f = m.math('POWER', m.math('SUBTRACT', 1.0, z), 1.7)
col = m.mixc(f, m.mixc(r, (1.0, 0.11, 0.016), (1.0, 0.20, 0.035)), (1.0, 0.44, 0.12))
PAPER = m.done(m.emit(col, m.math('ADD', 0.50, m.math('MULTIPLY', f, 2.3))))
prof = np.maximum(
    smooth([(0.40, 0), (0.50, 0.22), (0.60, 0.62), (0.62, 0.98), (0.50, 1.30), (0.26, 1.46), (0, 1.50)], 6, False), 0
)
LAN = mesh('lan', *lathe_data(prof, 40, lambda a, h: 1 + 0.035 * np.cos(4 * a) * (1 - h * 0.4)), PAPER)
pts = [
    (-3.9, -3.4, 4.7, 0.60),
    (-1.2, 0.6, 6.5, 0.52),
    (-6.9, 1.4, 6.3, 0.54),
    (6.9, -1.4, 4.7, 0.54),
    (0.7, 3.4, 5.1, 0.48),
]
for _ in range(135):
    d = 13 + 48 * rng.random() ** 0.8
    pts.append(
        (
            rng.uniform(-0.56, 0.56) * d + rng.normal(0, 1),
            -11 + d,
            2.4 + d * 0.06 + rng.random() ** 1.15 * d * 0.37,
            rng.uniform(0.34, 0.52),
        )
    )
for x, y, z_, k in pts:
    if z_ < 3.6 and y > 4:
        z_ += 2.2
    obj('L', LAN, (x, y, z_), (rng.normal(0, 0.07), rng.normal(0, 0.07), rng.uniform(0, 6)), k)
for _ in range(26):
    x, y = rng.uniform(-8, 8), rng.uniform(-9, 4)
    obj('fl', LAN, (x, y, 0.02), (np.pi, 0, 0), (0.13, 0.13, 0.10))
for p in [(-9, 4.4, 1), (-4, 5.4, 1.1), (8, 4.6, 1), (13, 4, 1)]:
    point(p, (1, 0.42, 0.14), 130, 0.5)
sun((-0.35, 0.55, -0.55), (1.0, 0.72, 0.58) if DAY else (0.60, 0.68, 1.0), 1.5 if DAY else 0.30, 0.1)
world((0.55, 0.40, 0.44) if DAY else (0.022, 0.022, 0.060), 1.0)
finish_scene(OUT)
