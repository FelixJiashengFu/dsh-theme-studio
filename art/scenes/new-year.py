import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(2027)
reset(SPP, W, H)
cam = camera((0, -26, 2.0), (0, 0, 5.9), 32)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.74, 0.56)), (0.27, (1.0, 0.78, 0.60)), (0.52, (0.86, 0.76, 0.82)), (1, (0.44, 0.56, 0.86))]
    if DAY
    else [
        (0, (0.060, 0.040, 0.070)),
        (0.27, (0.052, 0.036, 0.072)),
        (0.55, (0.016, 0.014, 0.040)),
        (1, (0.004, 0.005, 0.018)),
    ]
)
if not DAY:
    add_stars(sky, rng, 420, 0.45, 0.05)
BURST = [
    (-9.8, 10, 11.8, 5.6, 'g', 1.0),
    (8.6, 14, 14.0, 6.6, 'g', 1.0),
    (-1.0, 30, 13.4, 4.4, 'w', 0.8),
    (-23.5, 30, 18.0, 4.4, 'r', 0.75),
    (25.5, 30, 14.4, 4.4, 'w', 0.75),
]


def frame_uv(x, y, z):
    bpy.context.view_layer.update()
    p = cam.matrix_world.inverted() @ Vector((x, y, z))
    k = cam.data.lens / 18 / -p.z
    return 0.5 + p.x * k / 2, 0.5 + p.y * k / 2 * 16 / 9


for x, y, z, r, c, g in BURST:
    a, b = frame_uv(x, y, z)
    add_glow(
        sky,
        u,
        v,
        a,
        b,
        r * 0.032,
        dict(g=(1.0, 0.56, 0.20), w=(1.0, 0.82, 0.60), r=(1.0, 0.40, 0.34))[c],
        0.16 * g,
        power=1.2,
    )
add_clouds(sky, u, v, (1.0, 0.74, 0.62) if DAY else (0.060, 0.044, 0.066), 7, (2.0, 8), 0.50, 1.8, 0.5, (0.30, 1))
backdrop(sky, cam, 260)
plane(
    water(
        'bay',
        (0.24, 0.17, 0.20) if DAY else (0.004, 0.004, 0.010),
        0.035,
        0.060,
        0.60,
        stretch=(0.40, 1.7, 1),
        detail=5,
    ),
    -160,
    160,
    -26,
    240,
)


# --- skyline: towers with individually lit windows
def facade(w, h, r, style, lit):
    """Paints one curtain wall: floors that work late, floors that do not, mullions and spandrels."""
    nx, nz, px = max(3, round(w / 0.20)), max(3, round(h / 0.30)), 9
    img = np.zeros((nz * px, nx * px, 3))
    wall = np.array((0.40, 0.31, 0.40) if DAY else (0.010, 0.010, 0.020)) * r.uniform(0.8, 1.2)
    glass = np.array((0.30, 0.26, 0.40) if DAY else (0.020, 0.022, 0.046))
    img[:] = wall
    busy = np.clip(r.beta(1.1, 1.6, nz) * 1.25 * lit, 0, 1)
    for i in range(nz):
        for j in range(nx):
            on = r.random() < busy[i]
            c = (
                np.array(
                    [1.0, 0.60, 0.28]
                    if r.random() < 0.80
                    else ([1.0, 0.80, 0.56] if r.random() < 0.7 else [0.66, 0.80, 1.0])
                )
                * r.uniform(0.25, 1.0) ** 1.4
                * (1.15 if DAY else 1.05)
                if on
                else glass
            )
            a, b = (
                (slice(1, 9), slice(2, 7))
                if style == 0
                else ((slice(3, 7), slice(0, 9)) if style == 1 else (slice(2, 8), slice(1, 8)))
            )
            y0, x0 = i * px, j * px
            img[y0 + a.start : y0 + a.stop, x0 + b.start : x0 + b.stop] = c
    return img * np.linspace(1.12, 0.86, nz * px)[:, None, None]


def block(x, y, w, d, z0, h, seed, lit=1.0):
    r = np.random.default_rng(seed)
    im = texture(facade(w, h, r, seed % 3, lit), 't')
    m = Mat('tw')
    t = m.t.nodes.new('ShaderNodeTexImage')
    t.image = im
    m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['UV'], t.inputs[0])
    mt = m.done(m.fog(m.emit(t.outputs[0], 1.0), (0.95, 0.72, 0.64) if DAY else (0.050, 0.038, 0.066), 0.0060, 40))
    V = [(x + a * w / 2, y + b * d / 2, z0 + z) for z in (0, h) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me = mesh('tw', V, [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 6, 7)], mt, False)
    uv = me.uv_layers.new()
    [setattr(uv.data[k * 4 + i], 'uv', c) for k in range(3) for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
    [setattr(uv.data[12 + i], 'uv', (0.004, 0.004)) for i in range(4)]
    obj('tw', me)


def tower(x, y, w, d, h, seed, crown=0):
    if not crown:
        k = np.random.default_rng(seed + 900).random()
        block(x, y, w, d, 0, h, seed)
        k > 0.62 and h > 3 and block(x, y, w * 0.62, d * 0.7, h, h * 0.10, seed + 50, 0.5)
        return
    z = 0
    for f, share in ((1.0, 0.62), (0.80, 0.24), (0.58, 0.14)):
        block(x, y, w * f, d * f, z, h * share, seed + int(f * 10), 1.1)
        z += h * share
        [
            tube(
                [(x - w * f / 2 * 1.02, y - d * f / 2 - 0.02, z), (x + w * f / 2 * 1.02, y - d * f / 2 - 0.02, z)],
                GOLD,
                0.035,
            )
        ]
    for f, dz in ((0.36, h * 0.035), (0.20, h * 0.035), (0.09, h * 0.04)):
        block(x, y, w * f, d * f, z, dz, seed + 70, 1.5)
        z += dz
    tube([(x, y, z), (x, y, z + h * 0.16)], GOLD, 0.030, taper=[1, 0.25])
    obj('beacon', ball(BEACON, 2), (x, y, z + h * 0.165), scale=0.055)


BEACON = one(lambda m: m.emit((1.0, 0.10, 0.06), 3 if DAY else 7), 'beacon')
GOLD = one(lambda m: m.emit((1.0, 0.58, 0.22), 1.2 if DAY else 1.0), 'crown')
for i, x in enumerate(np.arange(-62, 63, 2.15)):
    c = np.exp(-((x / 26) ** 2))
    tower(
        x + rng.normal(0, 0.5),
        58 + rng.uniform(-5, 9),
        rng.uniform(1.5, 2.7),
        2,
        (2.2 + 6.2 * c * rng.random() ** 1.3 + rng.uniform(0, 1.8)),
        i,
    )
for x, h, w in [(-13.5, 12.6, 2.3), (6.5, 14.8, 2.2), (17.5, 10.6, 2.6), (-3.5, 10.2, 2.4), (-25, 9.2, 2.4)]:
    tower(x, 52, w, 2, h, int(h * 10), 1)


# --- gold willow shells: every streak is a falling trail of embers
def shell(cx, cy, cz, R, kind, gain):
    n = 210
    d = rng.normal(0, 1, (n, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    d[:, 2] = d[:, 2] * 0.92 + 0.10
    sp = R * rng.uniform(0.86, 1.05, n)
    T = np.linspace(0.05, 1, 230 if W > 1200 else 150)
    P, Q, C = [], [], []
    tt = np.repeat(T[None], n, 0)
    reach = (1 - np.exp(-2.6 * tt)) / 0.926
    X = d[:, None] * (sp[:, None] * reach)[..., None]
    X[..., 2] -= R * 0.62 * tt**2.5
    X += rng.normal(0, 0.0022 * R, X.shape) * tt[..., None]
    rad = 0.0034 * R * (0.34 + 0.80 * tt**1.5) * (1 - 0.35 * tt**7) * rng.uniform(0.65, 1.2, X.shape[:2])
    keep = rng.random(X.shape[:2]) < (0.55 + 0.45 * tt)
    cols = (
        dict(
            g=[(1.0, 0.46, 0.09), (1.0, 0.55, 0.15)],
            w=[(1.0, 0.44, 0.32), (1.0, 0.56, 0.42)],
            r=[(0.95, 0.20, 0.24), (1.0, 0.32, 0.32)],
        )
        if DAY
        else dict(
            g=[(1.0, 0.50, 0.13), (1.0, 0.72, 0.34)],
            w=[(1.0, 0.72, 0.40), (1.0, 0.92, 0.76)],
            r=[(1.0, 0.34, 0.22), (1.0, 0.66, 0.52)],
        )
    )[kind]
    for lo, hi, cc, s in (
        (0, 0.70, cols[0], (1.9 if DAY else 1.5) * gain),
        (0.70, 1.01, cols[1], (2.7 if DAY else 5.0) * gain),
    ):
        q = keep & (tt >= lo) & (tt < hi)
        cloud_points(X[q] + [cx, cy, cz], rad[q] * 1.05, one(lambda m: m.emit(cc, s * (0.50 if DAY else 1)), 'ember'))
    k = 26
    h = np.linspace(0, 1, k)
    if gain > 0.85:
        cloud_points(
            np.stack([cx + 0.18 * np.sin(h * 9), np.full(k, cy), h * (cz - 1) + 1], -1),
            0.018 * (1 - h * 0.4),
            one(lambda m: m.emit((1.0, 0.60, 0.30), 3), 'rise'),
        )


for b in BURST:
    shell(*b)
world((0.55, 0.46, 0.52) if DAY else (0.010, 0.009, 0.018), 1.0)
finish_scene(OUT)
