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
def tower(x, y, w, d, h, seed, crown=0):
    r = np.random.default_rng(seed)
    nx, nz = max(3, int(w / 0.34)), max(4, int(h / 0.42))
    px = 10
    img = np.zeros((nz * px, nx * px, 3))
    base = np.array((0.42, 0.32, 0.40) if DAY else (0.012, 0.011, 0.020))
    img += base * (1 if DAY else 1)
    for i in range(nz):
        for j in range(nx):
            if r.random() < (0.34 if DAY else 0.46):
                img[i * px + 3 : i * px + 8, j * px + 2 : j * px + 8] = (
                    np.array([1.0, 0.62, 0.30] if r.random() < 0.82 else [0.80, 0.88, 1.0])
                    * r.uniform(0.35, 1.5)
                    * (1.1 if DAY else 0.95)
                )
    im = texture(img, 't')
    m = Mat('tw')
    t = m.t.nodes.new('ShaderNodeTexImage')
    t.image = im
    t.interpolation = 'Closest'
    m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['UV'], t.inputs[0])
    mt = m.done(m.fog(m.emit(t.outputs[0], 1.0), (0.95, 0.66, 0.56) if DAY else (0.045, 0.034, 0.060), 0.0055, 40))
    V = [(x + a * w / 2, y + b * d / 2, z) for z in (0, h) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me = mesh('tw', V, [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 6, 7)], mt, False)
    uv = me.uv_layers.new()
    [setattr(uv.data[k * 4 + i], 'uv', c) for k in range(3) for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
    [setattr(uv.data[12 + i], 'uv', (0.01, 0.01)) for i in range(4)]
    obj('tw', me)
    if crown:
        lathe(
            [(w * 0.36, 0), (w * 0.30, h * 0.10), (w * 0.10, h * 0.14), (0.05, h * 0.16), (0.02, h * 0.34)],
            GOLD,
            (x, y, h),
            dense=0,
            segs=8,
        )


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
            g=[(1.0, 0.36, 0.05), (1.0, 0.56, 0.14)],
            w=[(1.0, 0.30, 0.24), (1.0, 0.56, 0.42)],
            r=[(0.92, 0.10, 0.16), (1.0, 0.34, 0.30)],
        )
        if DAY
        else dict(
            g=[(1.0, 0.50, 0.13), (1.0, 0.72, 0.34)],
            w=[(1.0, 0.72, 0.40), (1.0, 0.92, 0.76)],
            r=[(1.0, 0.34, 0.22), (1.0, 0.66, 0.52)],
        )
    )[kind]
    for lo, hi, cc, s in ((0, 0.70, cols[0], 1.5 * gain), (0.70, 1.01, cols[1], 5.0 * gain)):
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
