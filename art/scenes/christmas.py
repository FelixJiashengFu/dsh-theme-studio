import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAWN = args()
rng = np.random.default_rng(24)
s = reset(SPP, W, H)
AIR = (0.62, 0.60, 0.70) if DAWN else (0.020, 0.045, 0.098)
MOON = (0.52, 0.70, 1.0)
WARM = (1.0, 0.50, 0.17)


# --- materials
def snow_mat(name='snow'):
    m = Mat(name)
    n = m.noise(1.6, 6)
    fine = m.noise(38, 3)
    b = m.bsdf(
        (0.80, 0.87, 0.96),
        0.62,
        Subsurface_Weight=0.25,
        Subsurface_Radius=(0.25, 0.32, 0.45),
        Subsurface_Scale=0.12,
        Specular_IOR_Level=0.3,
    )
    m.put(
        b.inputs['Normal'],
        m.bump(m.math('ADD', m.math('MULTIPLY', n, 1.0), m.math('MULTIPLY', fine, 0.10)), 0.35, 0.14),
    )
    return m.done(m.fog(b, AIR, 0.0085, 14))


SNOW = snow_mat()


def snowy(name, color, rough, cover=0.42, fogd=0.0085, scale=9):
    """Any surface, dusted with snow wherever it faces up."""
    m = Mat(name)
    g = m.n('NewGeometry')
    z = m.n('SeparateXYZ', Vector=g.outputs['Normal']).outputs['Z']
    f = m.math(
        'MULTIPLY',
        m.math(
            'SUBTRACT', m.math('ADD', z, m.math('MULTIPLY', m.math('SUBTRACT', m.noise(scale, 4), 0.5), 1.5)), cover
        ),
        5.5,
        clamp=True,
    )
    return m.done(
        m.fog(
            m.mix(
                f,
                m.bsdf(color, rough),
                m.bsdf(
                    (0.80, 0.87, 0.96),
                    0.65,
                    Subsurface_Weight=0.2,
                    Subsurface_Radius=(0.2, 0.25, 0.35),
                    Subsurface_Scale=0.06,
                ),
            ),
            AIR,
            fogd,
            14,
        )
    )


def planks(name, color):
    m = Mat(name)
    z = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Object']).outputs['Z']
    saw = m.math('FRACT', m.math('MULTIPLY', z, 8.5))
    gap = m.math('MULTIPLY', saw, 7.0, clamp=True)
    tone = m.mixc(
        m.math('MULTIPLY', gap, m.math('ADD', 0.55, m.math('MULTIPLY', m.noise(3.2, 6), 0.75)), clamp=True),
        tuple(c * 0.30 for c in color),
        tuple(c * 1.35 for c in color),
    )
    b = m.bsdf(tone, 0.78)
    m.put(b.inputs['Normal'], m.bump(m.math('ADD', gap, m.math('MULTIPLY', m.noise(20, 4), 0.3)), 0.5, 0.02))
    return m.done(m.fog(b, AIR, 0.0085, 14))


WALLS = [
    planks(f'wall{i}', c)
    for i, c in enumerate(
        [(0.11, 0.058, 0.036), (0.24, 0.050, 0.032), (0.27, 0.205, 0.14), (0.075, 0.095, 0.105), (0.17, 0.10, 0.06)]
    )
]
WALL = WALLS[0]
TRIM = one(lambda m: m.bsdf((0.62, 0.58, 0.52), 0.6), 'trim')
STONE = snowy('stone', (0.16, 0.15, 0.16), 0.85, 0.9)


def glow(name, color, strength):
    m = Mat(name)
    return m.done(m.emit(color, strength))


CANDLE = glow('candle', (1.0, 0.50, 0.17), 34 if DAWN else 62)
STAR = glow('star', (1.0, 0.64, 0.28), 34)


def window_mat():
    m = Mat('window')
    return m.done(m.emit(m.mixc(m.noise(2.2, 2), (1.0, 0.36, 0.08), (1.0, 0.60, 0.24)), 5.0 if DAWN else 7.0))


WINDOW = window_mat()
GOLD = (lambda m: m.done(m.bsdf((0.95, 0.60, 0.22), 0.16, Metallic=1.0)))(Mat('gold'))

# --- firs built bough by bough, every needle its own blade
NEEDLE = (
    lambda m: m.done(
        m.fog(
            m.mix(
                0.25,
                m.bsdf(m.mixc(m.noise(7, 3), (0.010, 0.040, 0.028), (0.026, 0.082, 0.046)), 0.55),
                m.n('BsdfTranslucent', Color=(0.03, 0.10, 0.05)),
            ),
            AIR,
            0.0085,
            14,
        )
    )
)(Mat('needle'))
HNEEDLE = one(
    lambda m: m.mix(
        0.25,
        m.bsdf(m.mixc(m.noise(5, 3), (0.012, 0.060, 0.034), (0.034, 0.125, 0.060)), 0.5),
        m.n('BsdfTranslucent', Color=(0.05, 0.16, 0.07)),
    ),
    'hneedle',
)
BARK = one(lambda m: m.bsdf((0.045, 0.028, 0.020), 0.9), 'bark')


def layout(r, boughs, height, base, start=0.34):
    for i in range(boughs):
        t = (i + 0.5) / boughs
        t = 1 - (1 - t) ** 0.78
        L = (base * (1 - t) ** 0.86 + 0.13) * r.uniform(0.82, 1.12)
        a = i * 2.399963 + r.normal(0, 0.16)
        tilt = 0.10 - 0.34 * t + r.normal(0, 0.06)
        yield t, start + (height - start - 0.10) * t, L, a, tilt


LIGHT = [bough_data(60 + k, 15, 9, 0.085, 0.012, 0.95, 0.46) for k in range(4)]


def fir(name, seed, boughs, height=6.0, base=1.55):
    r = np.random.default_rng(seed)
    parts = [
        (LIGHT[r.integers(4)], (rot('z', a) @ rot('y', tilt), L, (0, 0, z)))
        for t, z, L, a, tilt in layout(r, boughs, height, base)
    ]
    q = np.linspace(0, TAU, 9)[:-1]
    ring_ = lambda rad, z: np.stack([np.cos(q) * rad, np.sin(q) * rad, np.full(8, z)], -1)
    parts.append(
        (
            (
                np.concatenate([ring_(0.13, -0.3), ring_(0.012, height)]),
                np.array([[k, (k + 1) % 8, 8 + (k + 1) % 8, 8 + k] for k in range(8)]),
                np.full(8, 2),
            ),
            (np.eye(3), 1, (0, 0, 0)),
        )
    )
    return place(name, parts, [NEEDLE, SNOW, BARK])


# --- terrain: a bowl holding a frozen lake, rising to a village and forest
LAKE = (1.9, -4.6, 6.6, 4.3)


def ground(x, y):
    e = np.hypot((x - LAKE[0]) / LAKE[2], (y - LAKE[1]) / LAKE[3])
    shore = np.clip((e - 0.93) / 0.7, 0, 1)
    shore = shore * shore * (3 - 2 * shore)
    roll = (fbm(x * 0.13 + 5, y * 0.13, 3, 4) - 0.45) * 2.1 + (fbm(x * 0.6, y * 0.6, 9, 3) - 0.5) * 0.22
    rise = np.clip((y - 1) / 34, 0, 1) ** 1.25 * 6.6 + np.clip((np.abs(x + 1) - 9) / 20, 0, 1) ** 1.3 * 5.0
    return -0.34 + shore * (0.62 + roll * 0.55 + rise)


gz = lambda x, y: float(ground(np.array([float(x)]), np.array([float(y)]))[0])
grid('land', -46, 46, -19, 62, 520, 460, ground, SNOW)
m = Mat('ice')
n = m.noise(0.55, 5)
ice = m.bsdf(
    m.mixc(
        m.math('MULTIPLY', m.math('SUBTRACT', n, 0.44), 3.2, clamp=True),
        (0.20, 0.27, 0.36) if DAWN else (0.010, 0.026, 0.050),
        (0.62, 0.70, 0.80) if DAWN else (0.13, 0.20, 0.30),
    ),
    m.math('ADD', 0.055, m.math('MULTIPLY', m.math('SUBTRACT', n, 0.40), 0.75, clamp=True)),
    Specular_IOR_Level=0.9,
)
m.put(ice.inputs['Normal'], m.bump(m.noise(5.0, 4), 0.05, 0.02))
obj(
    'lake',
    mesh('lake', [(-12, -14, 0), (15, -14, 0), (15, 4, 0), (-12, 4, 0)], [(0, 1, 2, 3)], m.done(ice), False),
    (0, 0, -0.10),
)


# --- mountains and painted sky
def ridge(name, y, amp, base, seed, color, snowline, fogd, cx, wid):
    m = Mat(name)
    g = m.n('NewGeometry')
    z = m.n('SeparateXYZ', Vector=g.outputs['Normal']).outputs['Z']
    f = m.math(
        'MULTIPLY',
        m.math(
            'SUBTRACT',
            m.math('ADD', z, m.math('MULTIPLY', m.math('SUBTRACT', m.noise(0.55, 9, rough=0.70), 0.5), 1.05)),
            snowline,
        ),
        9.0,
        clamp=True,
    )
    L = Vector((0.80, -0.42, 0.42)).normalized()
    dp = m.t.nodes.new('ShaderNodeVectorMath')
    dp.operation = 'DOT_PRODUCT'
    m.t.links.new(g.outputs['Normal'], dp.inputs[0])
    dp.inputs[1].default_value = L
    lit = m.math('POWER', m.math('MAXIMUM', dp.outputs['Value'], 0.0), 1.25)
    hi, lo, rk = (
        ((1.05, 0.62, 0.48), (0.36, 0.36, 0.52), (0.30, 0.27, 0.36))
        if DAWN
        else ((0.20, 0.31, 0.50), (0.022, 0.042, 0.088), (0.016, 0.026, 0.050))
    )
    mat = m.done(
        m.fog(
            m.mix(f, m.emit(m.mixc(m.math('MULTIPLY', lit, 0.5), rk, hi)), m.emit(m.mixc(lit, lo, hi))), AIR, fogd, 30
        )
    )

    def height(x, yy):
        X = x + 8 * (fbm(x * 0.045, yy * 0.045, seed + 31, 4) - 0.5) * 2
        Y = yy + 8 * (fbm(x * 0.045 + 40, yy * 0.045, seed + 37, 4) - 0.5) * 2
        d = (yy - y) / 26
        prof = np.clip(1 - np.abs(d), 0, 1) ** 1.05
        crown = (
            0.55 + 0.60 * np.exp(-(((x - cx) / wid) ** 2)) + 0.16 * np.exp(-(((x - cx - wid * 2.1) / (wid * 0.8)) ** 2))
        )
        big = fbm(X * 0.021 + seed, Y * 0.021 + 3, seed, 4, 0.5, True)
        return base + amp * prof * crown * (
            0.20 + 0.86 * big + 0.16 * (fbm(X * 0.10, Y * 0.10, seed + 9, 6, 0.55, True) - 0.4)
        )

    half = 62 if y < 120 else 92
    massif(
        name,
        -half,
        half,
        y - 26,
        y + 26,
        (1500 if W > 1200 else 800),
        (620 if W > 1200 else 330),
        height,
        mat,
        230000 if W > 1200 else 120000,
        seed,
    )


ridge('near', 96, 33, -5, 14, None, 0.50, 0.0058, 3, 15)
ridge('far', 156, 66, -7, 29, None, 0.42, 0.0050, 30, 26)

sw, sh = 2048, 1024
yy, xx = np.mgrid[0:sh, 0:sw]
u, v = xx / sw, 1 - yy / sh
top, mid, low = (
    (np.array([0.20, 0.33, 0.58]), np.array([0.62, 0.56, 0.68]), np.array([1.25, 0.66, 0.42]))
    if DAWN
    else (np.array([0.0035, 0.0085, 0.030]), np.array([0.010, 0.030, 0.082]), np.array([0.050, 0.095, 0.160]))
)
k = np.clip(v / 0.42, 0, 1)[..., None]
sky = np.where(
    v[..., None] < 0.42,
    low + (mid - low) * k**0.7,
    mid + (top - mid) * np.clip((v[..., None] - 0.42) / 0.58, 0, 1) ** 0.8,
)
for cy, amp, width, col, seed, gain in (
    []
    if DAWN
    else [
        (0.335, 0.075, 0.16, (0.08, 0.62, 0.40), 3, 0.42),
        (0.40, 0.06, 0.20, (0.09, 0.40, 0.66), 8, 0.30),
        (0.37, 0.05, 0.26, (0.34, 0.16, 0.60), 15, 0.13),
    ]
):  # aurora veils
    hem = cy + amp * (fbm(u * 3.2 + seed, u * 0 + seed, seed, 3) - 0.5) * 2
    d = v - hem
    rays = 0.45 + 0.75 * fbm(u * 46 + 2 * np.sin(v * 5), v * 1.3, seed + 20, 3)
    sky += (
        np.where(d > 0, np.exp(-d / width * 2.6), np.exp(d / 0.014))
        * rays
        * fbm(u * 2.1 + seed * 3, u * 0, seed + 40, 2) ** 1.6
        * gain
        * 2.1
    )[..., None] * np.array(col)
if DAWN:
    cl = np.clip(fbm(u * 5.5, v * 22, 5, 6) * 1.5 - 0.62, 0, 1) * np.clip((v - 0.14) * 6, 0, 1)
    sky = sky * (1 - cl[..., None] * 0.5) + cl[..., None] * 0.75 * np.array([1.25, 0.72, 0.60])
for _ in range(0 if DAWN else 1500):
    a, b = int(rng.integers(0, sw)), int(rng.integers(0, int(sh * 0.72)))
    sky[b, a] += rng.pareto(2.2) * 0.10 * np.array([0.85, 0.93, 1.0]) + 0.05
tex = texture(sky, 'sky')
m = Mat('sky')
c = m.n('TexCoord')
t = m.t.nodes.new('ShaderNodeTexImage')
t.image = tex
t.interpolation = 'Cubic'
m.t.links.new(c.outputs['UV'], t.inputs[0])
mat = m.done(m.emit(t.outputs[0], 1.0))
sm = mesh('sky', [(-260, 230, -30), (260, 230, -30), (260, 230, 200), (-260, 230, 200)], [(0, 1, 2, 3)], mat, False)
uv = sm.uv_layers.new()
[setattr(uv.data[i], 'uv', c) for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
obj('sky', sm)
world((0.46, 0.52, 0.72) if DAWN else (0.020, 0.042, 0.095), 1.0)
(
    sun((-0.74, 0.10, -0.42), (1.0, 0.56, 0.34), 5.2, 0.03) if DAWN else sun((-0.70, -0.32, -0.50), MOON, 1.15, 0.03)
)  # moon, high behind the right shoulder of the mountains
sun(
    (0.55, 0.75, -0.55), (0.60, 0.68, 1.0) if DAWN else (0.35, 0.50, 0.95), 0.35 if DAWN else 0.10, 0.5
)  # faint fill from the camera side

# --- forest
kinds = [fir(f'fir{k}', 40 + k, 210 + 30 * k) for k in range(5)]
placed = []


def clear(x, y):
    return not (
        np.hypot((x - LAKE[0]) / (LAKE[2] + 0.9), (y - LAKE[1]) / (LAKE[3] + 0.9)) < 1
        or (0.2 < x < 13.5 and 0.6 < y < 13.5)
        or (np.hypot(x + 5.6, y + 0.6) < 4.1)
        or (y < 0 and abs(x) < 6.5)
    )


for n, xr, yr, sc, gap in [
    (150, (-34, 34), (15, 52), (0.62, 1.12), 1.0),
    (60, (-24, -8.4), (-3, 18), (0.62, 1.15), 1.25),
    (44, (12.8, 26), (-3, 18), (0.62, 1.15), 1.25),
]:
    for _ in range(n * 7):
        if n <= 0:
            break
        x, y = rng.uniform(*xr), rng.uniform(*yr)
        if not clear(x, y) or any((x - a) ** 2 + (y - b) ** 2 < gap**2 for a, b in placed):
            continue
        placed.append((x, y))
        q = rng.uniform(*sc)
        obj(
            't',
            kinds[rng.integers(5)],
            (x, y, gz(x, y) - 0.05),
            (rng.normal(0, 0.02), rng.normal(0, 0.02), rng.uniform(0, 6.3)),
            (q * rng.uniform(0.88, 1.1), q * rng.uniform(0.88, 1.1), q),
        )
        n -= 1

# --- the tree: candle-white light only, brighter toward the crown
hx, hy = -5.35, -0.4
hz = gz(hx, hy) - 0.05
TH = 7.3
BG = [
    place(
        f'bg{k}', [(bough_data(80 + k, 30, 30, 0.050, 0.0052, 0.34, 0.40), (np.eye(3), 1, (0, 0, 0)))], [HNEEDLE, SNOW]
    )
    for k in range(5)
]
r7 = np.random.default_rng(7)
for t, z, L, a, tilt in layout(r7, 760, TH, 2.35, 0.42):
    obj('bg', BG[r7.integers(5)], (hx, hy, hz + z), (r7.normal(0, 0.12), tilt, a), L)
tube([(hx, hy, hz - 0.4), (hx, hy, hz + TH - 0.3)], BARK, 0.16, taper=[1, 0.08])
ico = lambda name, mat, sub=2: (
    lambda: (
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1),
        bpy.context.object.data.materials.append(mat),
        bpy.context.object.data.polygons.foreach_set('use_smooth', [True] * len(bpy.context.object.data.polygons)),
        bpy.context.object.data,
        bpy.data.objects.remove(bpy.context.object),
    )[3]
)()
bulb, ball = ico('bulb', CANDLE), ico('ball', GOLD, 3)
for i in range(330):
    t = (i + 0.5) / 330
    t = 1 - (1 - t) ** 0.70
    z = 0.55 + (TH - 0.95) * t
    rad = (2.35 * (1 - t) ** 0.86 + 0.10) * rng.uniform(0.80, 0.98)
    a = i * 2.399963 + rng.normal(0, 0.3)
    obj(
        'b',
        bulb,
        (hx + np.cos(a) * rad, hy + np.sin(a) * rad, hz + z - 0.13 * rad + 0.03),
        scale=0.023 * rng.uniform(0.8, 1.25),
    )
for i in range(90):
    t = (i + 0.5) / 90
    t = 1 - (1 - t) ** 0.72
    rad = (2.35 * (1 - t) ** 0.86 + 0.08) * 0.93
    a = i * 2.399963 + 1.1
    obj(
        'o',
        ball,
        (hx + np.cos(a) * rad, hy + np.sin(a) * rad, hz + 0.45 + (TH - 1.1) * t - 0.17 * rad),
        scale=0.072 * rng.uniform(0.8, 1.1),
    )
sv, sf = [], []
for k in range(16):
    rr = 0.36 if k % 4 == 0 else (0.20 if k % 4 == 2 else 0.062)
    a = k / 16 * 2 * np.pi + np.pi / 2
    sv.append((np.cos(a) * rr * (0.78 if k % 8 == 4 else 1), 0, np.sin(a) * rr * (1.35 if k % 8 == 0 else 1)))
sv += [(0, -0.055, 0), (0, 0.055, 0)]
sf = [(k, (k + 1) % 16, 16) for k in range(16)] + [((k + 1) % 16, k, 17) for k in range(16)]
obj('star', mesh('star', sv, sf, STAR, False), (hx, hy, hz + TH + 0.30))
for z, w, r in [(0.9, 60, 2.5), (2.4, 55, 1.9), (4.0, 34, 1.25), (5.6, 18, 0.7)]:
    for a in np.linspace(0, 6.283, 5)[:-1] + z:
        point((hx + np.cos(a) * r, hy + np.sin(a) * r, hz + z), WARM, w / (9 if DAWN else 3.6), 0.25)
point((hx, hy - 0.3, hz + TH + 0.35), (1, 0.72, 0.38), 14, 0.1)


# --- village: a chapel and cottages under thick rounded snow
def box(sx, sy, z0, z1):
    return [
        (-sx, -sy, z0),
        (sx, -sy, z0),
        (sx, sy, z0),
        (-sx, sy, z0),
        (-sx, -sy, z1),
        (sx, -sy, z1),
        (sx, sy, z1),
        (-sx, sy, z1),
    ], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]


def slab(half, depth, eave, peak, thick, name):
    """Snow-laden roof: a gable profile, thickened and softened at the edges."""
    n = 21
    t = np.linspace(-1, 1, n)
    x = t * half * 1.17
    under = peak - (peak - eave) * np.abs(t) ** 0.96 * 1.10
    top = under + thick * (1 - np.abs(t) ** 7) * (1 + 0.12 * np.cos(t * 7)) + 0.02
    ys = np.array([-1.13, -1.08, -0.6, 0, 0.6, 1.08, 1.13]) * depth
    soft = np.array([0.35, 0.92, 1.04, 1, 1.05, 0.92, 0.35])
    V = [(x[i], ys[j], (under[i] + (top[i] - under[i]) * soft[j])) for j in range(7) for i in range(n)] + [
        (x[i], ys[j], under[i]) for j in (0, 6) for i in range(n)
    ]
    F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(6) for i in range(n - 1)]
    F += (
        [(7 * n + i, 7 * n + i + 1, i + 1, i) for i in range(n - 1)]
        + [(6 * n + i, 6 * n + i + 1, 8 * n + i + 1, 8 * n + i) for i in range(n - 1)]
        + [(7 * n, 0, 6 * n, 8 * n), (8 * n - 1, 9 * n - 1, 7 * n - 1, n - 1)]
    )
    return mesh(name, V, F, SNOW)


def cottage(x, y, rot, half, depth, wall, peak, mat=WALL, chimney=True, door=True):
    z = gz(x, y) - 0.16
    e = bpy.data.objects.new('h', None)
    e.location = (x, y, z)
    e.rotation_euler = (0, 0, rot)
    link(e)

    def add(m, loc=(0, 0, 0), r=(0, 0, 0), sc=1):
        o = obj('p', m, loc, r, sc)
        o.parent = e
        return o

    v, f = box(half, depth, -2.2, wall)
    v += [(0, -depth, peak), (0, depth, peak)]
    f += [(4, 5, 8), (6, 7, 9)]
    add(mesh('walls', v, f, mat, False))
    add(slab(half, depth, wall - 0.06, peak + 0.03, 0.20, 'roof'))
    pane = lambda w, h: mesh('pane', [(-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h)], [(0, 1, 2, 3)], WINDOW, False)
    bar = lambda a, b: mesh('bar', *box(a, 0.012, -b, b), mat, False)
    if door:
        add(mesh('door', *box(0.13, 0.03, -0.05, 0.52), GOLD if False else STONE, False), (0, -depth - 0.01, 0.1))
        add(pane(0.055, 0.055), (0, -depth - 0.05, 0.50))
        add(mesh('step', *box(0.24, 0.12, 0, 0.07), SNOW, False), (0, -depth - 0.12, 0.06))
    for px in (-half * 0.56, half * 0.56):
        add(mesh('frame', *box(0.195, 0.02, -0.245, 0.245), TRIM, False), (px, -depth - 0.004, wall * 0.52))
        add(pane(0.15, 0.20), (px, -depth - 0.030, wall * 0.52))
        add(bar(0.012, 0.20), (px, -depth - 0.038, wall * 0.52))
        add(bar(0.15, 0.012), (px, -depth - 0.038, wall * 0.52 + 0.02))
        add(mesh('sill', *box(0.20, 0.045, 0, 0.055), SNOW, False), (px, -depth - 0.04, wall * 0.52 - 0.255))
    add(pane(0.10, 0.13), (0, -depth - 0.012, wall + (peak - wall) * 0.34))
    add(bar(0.012, 0.13), (0, -depth - 0.022, wall + (peak - wall) * 0.34))
    for py in (-depth * 0.45, depth * 0.45):
        for sx in (-1, 1):
            add(pane(0.14, 0.19), (sx * (half + 0.012), py, wall * 0.52), (0, 0, sx * np.pi / 2))
    for sx in (-1, 1):
        add(mesh('corner', *box(0.045, 0.045, -2.2, wall), TRIM, False), (sx * (half - 0.02), -depth + 0.02, 0))
    if chimney:
        add(
            mesh('ch', *box(0.13, 0.13, 0, 0.75), STONE, False), (half * 0.5, depth * 0.25, wall + (peak - wall) * 0.45)
        )
        add(
            mesh('cs', *box(0.165, 0.165, 0, 0.10), SNOW, False),
            (half * 0.5, depth * 0.25, wall + (peak - wall) * 0.45 + 0.75),
        )
    d = np.array([np.sin(rot), -np.cos(rot)])
    point((x + d[0] * (depth + 0.7), y + d[1] * (depth + 0.7), z + wall * 0.62), WARM, 4 if DAWN else 13, 0.22)


for i, args in enumerate(
    [
        (2.7, 2.4, 0.24, 0.82, 1.05, 1.0, 1.95),
        (5.2, 3.0, -0.10, 0.98, 1.2, 1.15, 2.3),
        (8.1, 2.3, -0.38, 0.84, 1.0, 0.95, 1.85),
        (10.9, 4.3, -0.62, 0.92, 1.1, 1.05, 2.05),
        (3.7, 6.6, 0.12, 0.86, 1.1, 1.1, 2.1),
        (10.3, 9.2, -0.3, 0.95, 1.1, 1.15, 2.2),
        (13.2, 8.6, -0.7, 0.8, 1.0, 1.0, 1.9),
        (0.4, 9.6, 0.28, 0.8, 1.0, 1.0, 1.95),
        (7.6, 11.6, -0.2, 0.85, 1.0, 1.05, 2.0),
    ]
):
    cottage(*args, WALLS[(i * 2) % 5])
cx, cy = 6.7, 7.0
cz = gz(cx, cy) - 0.1
cottage(cx, cy, -0.18, 1.0, 1.7, 1.75, 3.0, STONE, False, False)
tw = bpy.data.objects.new('tw', None)
tw.location = (cx + 0.32 * -1, cy - 1.75, cz)
tw.rotation_euler = (0, 0, -0.18)
link(tw)
for me, loc in [
    (mesh('tower', *box(0.46, 0.46, -2.4, 3.7), STONE, False), (0, 0, 0)),
    (
        mesh(
            'spire',
            [(-0.58, -0.58, 3.66), (0.58, -0.58, 3.66), (0.58, 0.58, 3.66), (-0.58, 0.58, 3.66), (0, 0, 6.35)],
            [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
            SNOW,
            False,
        ),
        (0, 0, 0),
    ),
    (
        mesh(
            'bell',
            [(-0.13, 0, -0.24), (0.13, 0, -0.24), (0.13, 0, 0.16), (0, 0, 0.32), (-0.13, 0, 0.16)],
            [(0, 1, 2, 3, 4)],
            WINDOW,
            False,
        ),
        (0, -0.475, 3.05),
    ),
    (
        mesh(
            'door',
            [(-0.2, 0, -0.4), (0.2, 0, -0.4), (0.2, 0, 0.22), (0, 0, 0.42), (-0.2, 0, 0.22)],
            [(0, 1, 2, 3, 4)],
            WINDOW,
            False,
        ),
        (0, -0.475, 0.85),
    ),
]:
    o = obj('tw', me, loc)
    o.parent = tw

# --- drifting snow, some of it out of focus near the lens
m = Mat('flake')
FL = m.done(
    m.mix(
        0.85,
        m.bsdf((0.9, 0.95, 1), 0.6),
        m.emit((1.0, 0.93, 0.90) if DAWN else (0.62, 0.78, 1.0), 1.5 if DAWN else 0.85),
    )
)
flake = ico('flake', FL, 1)
cam = np.array([0.35, -23.5, 4.35])
for _ in range(820):
    d = 2.2 + 27 * rng.random() ** 0.75
    obj(
        'f',
        flake,
        (cam[0] + rng.uniform(-0.52, 0.52) * d, cam[1] + d, cam[2] + rng.uniform(-0.27, 0.31) * d),
        scale=rng.uniform(0.010, 0.024) * (0.55 + d * 0.028),
    )
camera(tuple(cam), (0.35, 6, 3.95), 38, 0.42, 23.0)
finish_scene(OUT)
