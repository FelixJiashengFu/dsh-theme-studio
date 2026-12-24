import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from kit import *

W, H, SPP = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
OUT = sys.argv[4]
DAY = len(sys.argv) > 5 and sys.argv[5] == 'light'
rng = np.random.default_rng(2027)
s = reset(SPP, W, H)


def smooth(points, per=14, closed=True):
    """Centripetal-ish Catmull-Rom through hand-placed points."""
    P = np.array(points, float)
    n = len(P)
    out = []
    for i in range(n if closed else n - 1):
        p0, p1, p2, p3 = (P[(i + k) % n] if closed else P[np.clip(i + k, 0, n - 1)] for k in (-1, 0, 1, 2))
        for t in np.linspace(0, 1, per, endpoint=False):
            out.append(
                0.5
                * (
                    (2 * p1)
                    + (-p0 + p2) * t
                    + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                    + (-p0 + 3 * p1 - 3 * p2 + p3) * t**3
                )
            )
    if not closed:
        out.append(P[-1])
    return np.array(out)


def sheet(name, loops, mat, y, thick=0.035, bevel=0.010):
    """A cut paper sheet standing in the XZ plane; inner loops become holes."""
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions = '2D'
    c.fill_mode = 'BOTH'
    c.extrude = thick
    c.bevel_depth = bevel
    c.bevel_resolution = 2
    for L in loops:
        sp = c.splines.new('POLY')
        sp.points.add(len(L) - 1)
        sp.use_cyclic_u = True
        sp.points.foreach_set('co', np.c_[L, np.zeros(len(L)), np.ones(len(L))].ravel())
    c.materials.append(mat)
    o = link(bpy.data.objects.new(name, c))
    o.rotation_euler = (np.pi / 2, 0, 0)
    o.location = (0, y, 0)
    return o


def wire(name, L, mat, y, r=0.014, closed=False, taper=None):
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = r
    c.bevel_resolution = 3
    c.use_fill_caps = True
    sp = c.splines.new('POLY')
    sp.points.add(len(L) - 1)
    sp.use_cyclic_u = closed
    sp.points.foreach_set('co', np.c_[L[:, 0], np.full(len(L), y), L[:, 1], np.ones(len(L))].ravel())
    if taper is not None:
        sp.points.foreach_set('radius', taper)
    c.materials.append(mat)
    return link(bpy.data.objects.new(name, c))


# --- materials: laid paper that lets light bleed through, and gilt
def paper(name, crest, foot, z0, z1, through=0.35):
    """Ink-wash logic: saturated at the crest, dissolving into mist at the foot."""
    m = Mat(name)
    z = m.n('SeparateXYZ', Vector=m.n('NewGeometry').outputs['Position']).outputs['Z']
    f = m.math(
        'MULTIPLY',
        m.math('SUBTRACT', m.math('ADD', z, m.math('MULTIPLY', m.math('SUBTRACT', m.noise(0.5, 4), 0.5), 1.1)), z0),
        1 / (z1 - z0),
        clamp=True,
    )
    f = m.math('SMOOTHSTEP', f, 0.0, 1.0) if False else f
    fibre = m.math('MULTIPLY', m.math('SUBTRACT', m.noise(26, 6, rough=0.7), 0.5), 0.16)
    col = m.mixc(m.math('ADD', f, fibre, clamp=True), foot, crest)
    b = m.bsdf(col, 0.82, Specular_IOR_Level=0.2)
    m.put(b.inputs['Normal'], m.bump(m.noise(55, 5), 0.22, 0.012))
    t = m.n('BsdfTranslucent', Color=col)
    return m.done(m.mix(through, b, t))


def gilt(name, rough=0.24, color=(1.0, 0.62, 0.22)):
    m = Mat(name)
    b = m.bsdf(color, m.math('ADD', rough, m.math('MULTIPLY', m.noise(14, 4), 0.12)), Metallic=1.0)
    m.put(b.inputs['Normal'], m.bump(m.noise(30, 4), 0.12, 0.01))
    return m.done(b)


GILT = gilt('gilt')
FOIL = gilt('foil', 0.30, (1.0, 0.58, 0.19))


# --- sky and moon
def backdrop():
    h, w = 900, 1600
    y, x = np.mgrid[0:h, 0:w]
    X = (x / w - 0.5) * 24
    Z = (0.5 - y / h) * 13.5
    r = np.hypot(X - MX, Z - MZ)
    near, far = (
        (np.array([1.22, 0.98, 0.76]), np.array([1.02, 0.80, 0.62]))
        if DAY
        else (np.array([0.80, 0.105, 0.022]), np.array([0.070, 0.0035, 0.006]))
    )
    a = far + (near - far) * np.exp(-((r / (6.4 if DAY else 4.9)) ** 1.35))[..., None]
    a *= (0.90 + 0.20 * fbm(X * 0.5, Z * 2.2, 4, 6))[..., None]
    return a


MX, MZ, MR = 1.55, 1.42, 2.02
tex = texture(backdrop(), 'bd')
m = Mat('bd')
c = m.n('TexCoord')
t = m.t.nodes.new('ShaderNodeTexImage')
t.image = tex
m.t.links.new(c.outputs['UV'], t.inputs[0])
mb = m.done(m.emit(t.outputs[0], 1.05 if DAY else 0.85))
sm = mesh('bd', [(-12, 8, -6.75), (12, 8, -6.75), (12, 8, 6.75), (-12, 8, 6.75)], [(0, 1, 2, 3)], mb, False)
uv = sm.uv_layers.new()
[setattr(uv.data[i], 'uv', q) for i, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
obj('bd', sm)


def moon():
    m = Mat('moon')
    p = m.n('NewGeometry').outputs['Position']
    d = m.t.nodes.new('ShaderNodeVectorMath')
    d.operation = 'DISTANCE'
    m.t.links.new(p, d.inputs[0])
    d.inputs[1].default_value = (MX - 0.5, 7, MZ + 0.5)
    f = m.math('MULTIPLY', d.outputs['Value'], 1 / (MR * 1.6), clamp=True)
    g = m.math('ADD', f, m.math('MULTIPLY', m.math('SUBTRACT', m.noise(1.1, 9, rough=0.68), 0.5), 0.95), clamp=True)
    return m.done(
        m.emit(m.mixc(g, (0.95, 0.13, 0.05), (0.62, 0.035, 0.022)), 1.25)
        if DAY
        else m.emit(m.mixc(g, (1.0, 0.60, 0.20), (0.80, 0.22, 0.035)), 1.28)
    )


circle = lambda cx, cz, r, n=160: np.stack(
    [
        cx + r * np.cos(np.linspace(0, 2 * np.pi, n, endpoint=False)),
        cz + r * np.sin(np.linspace(0, 2 * np.pi, n, endpoint=False)),
    ],
    -1,
)
sheet('moon', [circle(MX, MZ, MR)], moon(), 7, 0.02, 0.01)
wire('halo', circle(MX, MZ, MR + 0.20), GILT, 6.9, 0.013, True)


# --- mountains after the blue-green scrolls: overlapping peaks, gilded crests, mist between
def peaks(specs, base, seed, rough=0.10):
    x = np.linspace(-10.5, 10.5, 900)
    z = np.full_like(x, base)
    for cx, h, wl, wr, p in specs:
        d = np.where(x < cx, (cx - x) / wl, (x - cx) / wr)
        z = np.maximum(z, base + (h - base) * np.clip(1 - d, 0, 1) ** p * (1 + 0.0 * d))
    z = (
        z
        + rough * (fbm(x * 1.5, x * 0 + seed, seed, 5) - 0.5) * 2 * np.clip((z - base) * 1.2, 0, 1)
        + 0.05 * np.sin(x * 0.7 + seed)
    )
    k = np.exp(-0.5 * (np.arange(-9, 10) / 3.2) ** 2)
    z = np.convolve(np.pad(z, 9, 'edge'), k / k.sum(), 'valid')
    return x, z


if DAY:
    tones = [
        ((0.86, 0.42, 0.28), (1.0, 0.82, 0.68)),
        ((0.80, 0.30, 0.20), (1.0, 0.84, 0.72)),
        ((0.72, 0.17, 0.11), (1.0, 0.82, 0.70)),
        ((0.90, 0.70, 0.56), (1.0, 0.93, 0.85)),
        ((0.96, 0.84, 0.72), (1.0, 0.96, 0.91)),
    ]
else:
    tones = [
        ((0.62, 0.070, 0.022), (1.0, 0.30, 0.09)),
        ((0.47, 0.034, 0.016), (0.92, 0.19, 0.055)),
        ((0.32, 0.016, 0.012), (0.72, 0.095, 0.032)),
        ((0.185, 0.008, 0.009), (0.46, 0.040, 0.020)),
        ((0.085, 0.004, 0.006), (0.24, 0.014, 0.012)),
    ]
rows = [
    (
        [
            (-6.6, 0.75, 2.6, 2.2, 1.25),
            (-3.2, 1.35, 2.0, 2.5, 1.35),
            (5.8, 1.05, 2.4, 2.6, 1.3),
            (8.6, 0.5, 2.2, 2, 1.2),
        ],
        -1.7,
        5.4,
    ),
    (
        [
            (-7.9, 0.25, 2.4, 2.2, 1.3),
            (-4.9, 0.62, 1.7, 2.3, 1.45),
            (-0.9, -0.35, 2.2, 1.8, 1.3),
            (4.1, 0.10, 2.2, 1.9, 1.35),
            (7.3, 0.55, 2.1, 2.6, 1.4),
        ],
        -2.3,
        4.2,
    ),
    (
        [
            (1.15, -0.38, 1.75, 2.5, 0.62),
            (-2.9, -1.0, 2.4, 2.6, 1.2),
            (5.7, -0.75, 1.9, 2.4, 1.35),
            (-7.0, -0.55, 2.3, 2.6, 1.3),
        ],
        -2.9,
        2.6,
    ),
    (
        [
            (-5.6, -1.35, 2.6, 3.0, 1.2),
            (-0.2, -2.2, 2.8, 2.6, 1.15),
            (7.4, -1.15, 2.7, 3.0, 1.2),
            (3.2, -1.95, 2.0, 2.4, 1.2),
        ],
        -3.7,
        0.9,
    ),
    (
        [(-8.4, -2.0, 3.2, 3.6, 1.1), (-2.0, -3.25, 3, 3, 1.1), (3.6, -3.1, 3, 3, 1.1), (8.8, -2.25, 3.4, 3.4, 1.1)],
        -4.6,
        -0.8,
    ),
]
crest = {}
for i, ((specs, base, y), (hi, lo)) in enumerate(zip(rows, tones)):
    x, z = peaks(specs, base, 3 + i * 7)
    crest[i] = (x, z)
    top = max(q[1] for q in specs)
    sheet(
        f'ridge{i}',
        [np.concatenate([np.stack([x, z], -1), [[10.5, -8], [-10.5, -8]]])],
        paper(f'p{i}', hi, lo, base - 0.45, top - 0.05),
        y,
    )
    wire(f'rim{i}', np.stack([x, z + 0.012], -1), GILT, y - 0.045, 0.0135 + 0.002 * i)
    for k in range(1, 4):  # faint contour strokes inside each peak
        zz = z - 0.16 * k - 0.10 * k * np.abs(np.sin(x * 0.9 + i))
        keep = (z - base) > 0.42 * k + 0.12
        for run in np.split(np.arange(len(x)), np.where(np.diff(keep.astype(int)) != 0)[0] + 1):
            if keep[run[0]] and len(run) > 70:
                q = run[12:-12:3]
                wire(
                    'ct',
                    np.stack([x[q], zz[q]], -1),
                    GILT,
                    y - 0.042,
                    0.0055,
                    taper=np.sin(np.linspace(0, np.pi, len(q))) ** 0.6,
                )

# --- the goat, head raised, horns swept back
gx, gy = 1.02, 2.95
gz0 = float(np.interp(gx, *crest[2])) - 0.055
G = 1.30
place = lambda P: np.asarray(P, float) * [G, G] + [gx, gz0]
body = [
    (-0.905, 1.315),
    (-0.90, 1.365),
    (-0.82, 1.43),
    (-0.745, 1.505),
    (-0.665, 1.565),
    (-0.585, 1.575),
    (-0.515, 1.53),
    (-0.445, 1.42),
    (-0.375, 1.29),
    (-0.27, 1.165),
    (-0.13, 1.085),
    (0.06, 1.045),
    (0.25, 1.055),
    (0.41, 1.06),
    (0.52, 1.02),
    (0.585, 1.0),
    (0.655, 1.085),
    (0.685, 1.06),
    (0.655, 0.955),
    (0.615, 0.87),
    (0.605, 0.76),
    (0.585, 0.64),
    (0.60, 0.52),
    (0.635, 0.43),
    (0.605, 0.36),
    (0.585, 0.22),
    (0.575, 0.10),
    (0.60, 0.0),
    (0.485, 0.0),
    (0.505, 0.11),
    (0.515, 0.24),
    (0.525, 0.355),
    (0.505, 0.43),
    (0.44, 0.52),
    (0.35, 0.60),
    (0.20, 0.585),
    (0.03, 0.56),
    (-0.10, 0.555),
    (-0.165, 0.55),
    (-0.165, 0.43),
    (-0.185, 0.30),
    (-0.20, 0.18),
    (-0.205, 0.09),
    (-0.185, 0.0),
    (-0.30, 0.0),
    (-0.275, 0.10),
    (-0.27, 0.20),
    (-0.285, 0.31),
    (-0.305, 0.43),
    (-0.345, 0.56),
    (-0.42, 0.69),
    (-0.475, 0.83),
    (-0.505, 0.97),
    (-0.555, 1.09),
    (-0.63, 1.17),
    (-0.70, 1.195),
    (-0.735, 1.12),
    (-0.755, 1.02),
    (-0.79, 1.12),
    (-0.81, 1.215),
    (-0.865, 1.255),
]
far = [
    [
        (-0.33, 0.72),
        (-0.47, 0.60),
        (-0.60, 0.52),
        (-0.665, 0.46),
        (-0.655, 0.39),
        (-0.62, 0.29),
        (-0.60, 0.21),
        (-0.665, 0.165),
        (-0.70, 0.195),
        (-0.715, 0.29),
        (-0.745, 0.41),
        (-0.735, 0.50),
        (-0.62, 0.63),
        (-0.45, 0.82),
    ],
    [
        (0.18, 0.66),
        (0.27, 0.52),
        (0.315, 0.42),
        (0.295, 0.30),
        (0.285, 0.14),
        (0.305, 0.0),
        (0.20, 0.0),
        (0.215, 0.13),
        (0.22, 0.28),
        (0.235, 0.40),
        (0.18, 0.50),
        (0.05, 0.62),
    ],
]
LACQ = (
    lambda m: m.done(
        m.bsdf((0.93, 0.86, 0.78) if DAY else (0.16, 0.006, 0.008), 0.30, Coat_Weight=0.55, Coat_Roughness=0.12)
    )
)(Mat('lacquer'))
LACQ2 = (lambda m: m.done(m.bsdf((0.80, 0.66, 0.55) if DAY else (0.075, 0.003, 0.005), 0.4)))(Mat('lacquer2'))
B = place(smooth(body, 10))
sheet('goat', [B], LACQ, gy, 0.055, 0.022)
wire('goatrim', B, FOIL, gy - 0.075, 0.0125, True)
for F in far:
    Q = place(smooth(F, 8))
    sheet('leg', [Q], LACQ2, gy + 0.14, 0.04, 0.015)
    wire('legrim', Q, FOIL, gy + 0.085, 0.008, True)


def horn(dx, dz, y, mat, k=1.0):
    P = smooth(
        [
            (-0.615, 1.545),
            (-0.60, 1.70),
            (-0.50, 1.90),
            (-0.31, 2.035),
            (-0.08, 2.05),
            (0.12, 1.94),
            (0.225, 1.76),
            (0.215, 1.60),
        ],
        16,
        False,
    ) + [dx, dz]
    t = np.linspace(0, 1, len(P))
    wire('horn', place(P), mat, y, 0.078 * k, taper=(1 - t) ** 0.62 * 0.95 + 0.05)
    for j in range(5, len(P) - 14, 6):  # growth rings
        a = P[j]
        d = P[j + 1] - P[j - 1]
        d /= np.hypot(*d)
        nrm = np.array([-d[1], d[0]])
        rr = 0.078 * k / G * ((1 - t[j]) ** 0.62 * 0.95 + 0.05) * 1.10
        wire(
            'ring',
            place(np.array([a + nrm * q * rr for q in np.linspace(-1, 1, 7)])),
            mat,
            y - 0.07 * k * (1 - t[j]) ** 0.6,
            0.013 * (1 - t[j] * 0.7),
        )


horn(0.085, -0.012, gy + 0.13, FOIL, 0.92)
horn(0, 0, gy - 0.035, FOIL)
sheet(
    'ear',
    [place(smooth([(-0.50, 1.50), (-0.41, 1.525), (-0.31, 1.49), (-0.27, 1.435), (-0.36, 1.42), (-0.46, 1.44)], 8))],
    LACQ,
    gy - 0.09,
    0.012,
    0.012,
)
wire(
    'earrim',
    place(smooth([(-0.50, 1.50), (-0.41, 1.525), (-0.31, 1.49), (-0.27, 1.435), (-0.36, 1.42), (-0.46, 1.44)], 8)),
    FOIL,
    gy - 0.115,
    0.007,
    True,
)
wire('eye', place(smooth([(-0.735, 1.435), (-0.70, 1.462), (-0.655, 1.452)], 8, False)), FOIL, gy - 0.085, 0.011)


def curl(cx, cz, r, turns, start, flip=1):
    t = np.linspace(0, 1, 60)
    a = start + flip * turns * 2 * np.pi * t
    return np.stack([cx + r * (1 - 0.86 * t) * np.cos(a), cz + r * (1 - 0.86 * t) * np.sin(a)], -1)


for cx, cz, r, st, fl in [
    (-0.20, 0.87, 0.125, 2.4, -1),
    (0.06, 0.80, 0.10, 0.5, 1),
    (0.30, 0.88, 0.135, 2.6, -1),
    (0.465, 0.74, 0.085, 0.8, 1),
    (-0.36, 1.02, 0.085, 1.8, -1),
    (0.12, 0.95, 0.055, 3.4, 1),
    (-0.05, 0.68, 0.055, 2.2, 1),
]:
    wire('curl', place(curl(cx, cz, r, 1.35, st, fl)), FOIL, gy - 0.078, 0.0085, taper=np.linspace(1, 0.55, 60))

# --- clouds: long ribbons of paper with a single gilt curl
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union


def tail(x0, x1, z, h, sway):
    t = np.linspace(0, 1, 70)
    x = x0 + (x1 - x0) * t
    mid = z + sway * np.sin(t * np.pi)
    half = h / 2 * (1 - t) ** 0.75 + 0.004
    return Polygon(np.concatenate([np.stack([x, mid + half], -1), np.stack([x, mid - half], -1)[::-1]])).buffer(0)


def ribbon(cx, cz, k, y, mat, flip=1):
    """A ruyi cloud: one clean outline, a spiral in every lobe, and a long trailing wisp."""
    lobes = [(-1.02, 0.10, 0.27), (-0.44, 0.30, 0.37), (0.28, 0.22, 0.31), (0.80, 0.06, 0.22)]
    back = (
        unary_union(
            [Point(p[0], p[1]).buffer(p[2], 48) for p in lobes]
            + [
                Polygon([(-1.0, -0.17), (0.9, -0.17), (0.9, 0.1), (-1.0, 0.1)]),
                tail(0.6, 3.3, -0.075, 0.20, 0.10),
                tail(-0.9, -2.5, -0.085, 0.17, 0.05),
            ]
        )
        .buffer(-0.035)
        .buffer(0.07)
        .buffer(-0.035)
    )
    front = (
        unary_union(
            [
                Point(-0.62, -0.12).buffer(0.20, 48),
                Point(0.02, -0.06).buffer(0.25, 48),
                Point(0.52, -0.15).buffer(0.16, 48),
                Polygon([(-0.62, -0.32), (0.5, -0.31), (0.5, -0.12), (-0.62, -0.12)]),
                tail(0.3, 2.3, -0.245, 0.13, 0.05),
                tail(-0.5, -1.7, -0.25, 0.13, -0.02),
            ]
        )
        .buffer(-0.03)
        .buffer(0.06)
        .buffer(-0.03)
    )
    for shape, dy in ((back, 0), (front, -0.16)):
        P = np.array(shape.exterior.coords)[:-1] * [flip, 1]
        P = (P[::-1] if flip < 0 else P) * k + [cx, cz]
        sheet('cl', [P], mat, y + dy, 0.022, 0.012)
        wire('clr', P, GILT, y + dy - 0.040, 0.0105 * k**0.5, True)
    for px, pz, r, st, fl, dy in [
        (-1.02, 0.10, 0.185, 1.7, 1, 0),
        (-0.44, 0.30, 0.275, -1.1, 1, 0),
        (0.28, 0.22, 0.225, 1.9, -1, 0),
        (0.80, 0.06, 0.15, 1.6, -1, 0),
        (-0.62, -0.12, 0.125, 1.8, 1, -0.16),
        (0.02, -0.06, 0.17, -1.2, 1, -0.16),
    ]:
        P = curl(px, pz, r, 1.55, st, fl) * [flip, 1] * k + [cx, cz]
        wire('ccurl', P, GILT, y + dy - 0.044, 0.0105 * k**0.5, taper=np.linspace(1, 0.4, 60))


cm = lambda n, hi, lo: paper(n, hi, lo, -9, -8, 0.45)
C1, C2 = (
    (cm('c1', (1.0, 0.90, 0.80), (1, 0.9, 0.8)), cm('c2', (1.0, 0.95, 0.90), (1, 0.95, 0.9)))
    if DAY
    else (cm('c1', (0.86, 0.20, 0.075), (0.86, 0.20, 0.075)), cm('c2', (0.42, 0.030, 0.018), (0.42, 0.03, 0.018)))
)
ribbon(3.72, 0.30, 0.72, 6.2, C1)
ribbon(-0.95, 2.42, 0.46, 6.3, C1, -1)
ribbon(-4.0, -0.30, 0.80, 3.4, C1, -1)
ribbon(3.9, -1.62, 0.74, 1.8, C1)

# --- plum branch, modelled petals with gilt stamens
BARK = (
    lambda m: m.done(
        (lambda b: (m.put(b.inputs['Normal'], m.bump(m.noise(9, 7, rough=0.7), 0.9, 0.05)), b)[1])(
            m.bsdf((0.17, 0.055, 0.035) if DAY else (0.060, 0.020, 0.015), 0.7)
        )
    )
)(Mat('bark'))


def petal_mat():
    m = Mat('petal')
    col = (
        m.mixc(m.noise(2.4, 3), (1.0, 0.50, 0.44), (1.0, 0.82, 0.74))
        if not DAY
        else m.mixc(m.noise(2.4, 3), (0.86, 0.10, 0.09), (0.98, 0.34, 0.28))
    )
    b = m.bsdf(col, 0.6, Subsurface_Weight=0.2, Subsurface_Radius=(0.3, 0.1, 0.08), Subsurface_Scale=0.05)
    return m.done(m.mix(0.40, b, m.n('BsdfTranslucent', Color=col)))


PET = petal_mat()
r_, a_ = np.meshgrid(np.linspace(0, 1, 15), np.linspace(-1, 1, 11), indexing='ij')
r_ = 0.06 + 0.94 * np.sin(r_ * np.pi / 2)
wdt = np.sqrt(np.clip(1 - ((r_ - 0.55) / 0.452) ** 2, 0.0004, 1)) * 0.435
pv = np.stack([a_ * wdt, r_ * 0.98, 0.26 * r_**2 + 0.16 * r_**6 + 0.75 * (a_ * wdt) ** 2], -1).reshape(-1, 3)
q = np.arange(165).reshape(15, 11)
PM = mesh('petal', pv, np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:], q[:-1, 1:]], -1).reshape(-1, 4), PET)
bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1)
SPH = bpy.context.object.data
bpy.data.objects.remove(bpy.context.object)
SPH.polygons.foreach_set('use_smooth', [True] * len(SPH.polygons))
SPH.materials.append(FOIL)
BUD = SPH.copy()
BUD.materials.clear()
BUD.materials.append(PET)


def blossom(x, y, z, size, tilt, open_=1.0):
    size *= 1.12
    e = link(bpy.data.objects.new('e', None))
    e.location = (x, y, z)
    e.rotation_euler = (np.pi / 2 + tilt[0], tilt[1], tilt[2])
    e.scale = (size,) * 3
    for k in range(5):
        o = obj('pt', PM, (0, 0, 0.01 * k), (0.10 + (1 - open_) * 0.8, 0, k * 2 * np.pi / 5))
        o.parent = e
    for k in range(22):  # stamens: fine gilt filaments with bead tips
        a = k * 2.399963
        rr = 0.16 + 0.30 * (k / 22) ** 0.5
        tip = Vector((np.cos(a) * rr, np.sin(a) * rr, 0.34 + 0.10 * rng.random()))
        f = bpy.data.curves.new('fil', 'CURVE')
        f.dimensions = '3D'
        f.bevel_depth = 0.007
        sp = f.splines.new('POLY')
        sp.points.add(1)
        sp.points[0].co = (0, 0, 0.03, 1)
        sp.points[1].co = (*tip, 1)
        f.materials.append(FOIL)
        o = link(bpy.data.objects.new('fil', f))
        o.parent = e
        o = obj('st', SPH, tip, scale=0.026)
        o.parent = e
    o = obj('cc', SPH, (0, 0, 0.05), scale=(0.085, 0.085, 0.05))
    o.parent = e


def branch(points, r0, r1, y):
    P = smooth(points, 16, False)
    P = (
        P
        + 0.028
        * np.stack(
            [
                fbm(np.arange(len(P)) * 0.16, np.zeros(len(P)), 5, 3) - 0.5,
                fbm(np.arange(len(P)) * 0.16, np.ones(len(P)) * 7, 8, 3) - 0.5,
            ],
            -1,
        )
        * 2
    )
    wire('br', P, BARK, y, 1, taper=np.linspace(r0, r1, len(P)))
    return P


by = -1.6
T = [
    branch([(-8.6, 4.75), (-7.2, 3.95), (-6.0, 3.72), (-4.9, 3.05), (-3.7, 2.92), (-2.75, 2.45)], 0.135, 0.022, by),
    branch([(-6.55, 3.80), (-6.0, 2.95), (-5.25, 2.55), (-4.95, 1.95)], 0.066, 0.014, by - 0.1),
    branch([(-5.0, 3.10), (-4.35, 3.55), (-3.55, 3.62), (-2.95, 3.95)], 0.052, 0.013, by + 0.1),
    branch([(-4.15, 2.96), (-3.75, 2.35), (-3.25, 2.12)], 0.036, 0.011, by - 0.12),
    branch([(-7.4, 4.05), (-7.35, 3.1), (-6.95, 2.55)], 0.05, 0.012, by),
]
for b, f, sz, op in [
    (0, 0.30, 0.33, 1),
    (0, 0.47, 0.29, 1),
    (0, 0.66, 0.34, 1),
    (0, 0.84, 0.26, 0.9),
    (0, 0.985, 0.20, 0.6),
    (1, 0.42, 0.29, 1),
    (1, 0.78, 0.31, 1),
    (1, 0.99, 0.19, 0.5),
    (2, 0.36, 0.27, 1),
    (2, 0.70, 0.30, 1),
    (2, 0.99, 0.20, 0.6),
    (3, 0.62, 0.25, 1),
    (3, 0.99, 0.17, 0.5),
    (4, 0.55, 0.28, 1),
    (4, 0.97, 0.20, 0.6),
    (0, 0.16, 0.27, 1),
]:
    p = T[b][int(f * (len(T[b]) - 1))]
    blossom(
        p[0] + rng.normal(0, 0.05),
        by - 0.17 - rng.random() * 0.1,
        p[1] + rng.normal(0, 0.05),
        sz,
        (rng.normal(-0.10, 0.24), rng.normal(0, 0.26), rng.uniform(0, 6)),
        op,
    )
for b, f in [
    (0, 0.57),
    (0, 0.76),
    (0, 0.92),
    (1, 0.60),
    (1, 0.90),
    (2, 0.55),
    (2, 0.86),
    (3, 0.82),
    (4, 0.78),
    (4, 0.3),
]:
    p = T[b][int(f * (len(T[b]) - 1))]
    obj('bud', BUD, (p[0] + rng.normal(0, 0.06), by - 0.08, p[1] + 0.08), scale=(0.062, 0.062, 0.075))
for _ in range(6):
    e = obj(
        'fp',
        PM,
        (rng.uniform(-6.5, 5.5), rng.uniform(-3, 1.2), rng.uniform(-2.6, 2.4)),
        tuple(rng.uniform(0, 6.3, 3)),
        0.17,
    )

area((-6.4, -7.5, 1.2), (-5.6, -1.6, 3.2), (1.0, 0.93, 0.86) if DAY else (1.0, 0.74, 0.56), 60 if DAY else 260, 1.6)
point((-5.4, -0.2, 3.0), (1, 0.62, 0.36), 10 if DAY else 26, 0.4)


# --- three silk lanterns on the far side
def lantern(x, z, k, y):
    m = Mat('silk')
    col = (0.80, 0.055, 0.028) if not DAY else (0.80, 0.060, 0.032)
    w = m.noise(3, 2)
    m1 = m.done(m.mix(0.62, m.bsdf(col, 0.55), m.n('BsdfTranslucent', Color=(1.0, 0.15, 0.04))))
    u = np.linspace(0, 2 * np.pi, 97)[:-1]
    v = np.linspace(-1, 1, 33)
    rad = np.sqrt(np.clip(1 - (v * 0.90) ** 2, 0, 1)) ** 0.9
    V = [
        (
            (rad[j] * (1 + 0.040 * np.abs(np.cos(u[i] * 8)))) * np.cos(u[i]),
            (rad[j] * (1 + 0.040 * np.abs(np.cos(u[i] * 8)))) * np.sin(u[i]),
            v[j] * 0.76,
        )
        for j in range(33)
        for i in range(96)
    ]
    F = [
        (j * 96 + i, j * 96 + (i + 1) % 96, (j + 1) * 96 + (i + 1) % 96, (j + 1) * 96 + i)
        for j in range(32)
        for i in range(96)
    ]
    obj('lan', mesh('lan', V, F, m1), (x, y, z), scale=k)
    for sgn in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=48, radius=k * 0.46, depth=k * 0.13, location=(x, y, z + sgn * k * 0.78)
        )
        o = bpy.context.object
        o.data.materials.append(GILT)
        o.modifiers.new('b', 'BEVEL').width = 0.02 * k
    wire('cord', np.array([[x, z + k * 0.84], [x, 5.4]]), GILT, y, 0.0085)
    wire('tc', np.array([[x, z - k * 0.84], [x, z - k * 1.12]]), GILT, y, 0.010)
    obj('knot', SPH, (x, y, z - k * 1.12), scale=0.075 * k)
    for q in range(26):
        a = q * 2.4
        rr = 0.050 * k * np.sqrt(q / 26)
        wire(
            'ts',
            np.array([[x + np.cos(a) * rr, z - k * 1.16], [x + np.cos(a) * rr * 1.7, z - k * 1.80]]),
            GILT,
            y + np.sin(a) * rr,
            0.0048 * k * 1.4,
        )
    point((x, y, z), (1.0, 0.50, 0.18), 11 * k * k * (1.3 if DAY else 1), 0.16 * k)
    for a in np.linspace(0, 2 * np.pi, 17)[:-1]:
        L = np.stack([x + k * 1.045 * rad * np.cos(a), z + v * 0.76 * k], -1)
        c = wire('rib', L, GILT, y, 0.0050 * k**0.5)
        pts = np.c_[L[:, 0], y + k * 1.045 * rad * np.sin(a), L[:, 1], np.ones(33)]
        c.data.splines[0].points.foreach_set('co', pts.ravel())


lantern(6.35, 2.35, 0.62, 0.6)
lantern(7.45, 3.35, 0.40, 2.6)
lantern(5.05, 3.55, 0.33, 3.6)

# --- light: a soft key from the upper left, warm glow between the sheets, gold dust
for x, y, z, w in [
    (1.4, 6.0, -0.6, 130),
    (-3.5, 4.8, -0.7, 60),
    (5.2, 4.8, -0.7, 55),
    (0.8, 3.4, -1.9, 60),
    (-5, 1.8, -2.2, 42),
    (5.4, 1.8, -2.2, 42),
    (0, 0.1, -3.2, 34),
]:
    point((x, y, z), (1.0, 0.62, 0.36) if DAY else (1.0, 0.36, 0.11), w * (0.8 if DAY else 1), 0.7)
area((-7.5, -9, 8.5), (0, 2, 0), (1.0, 0.95, 0.90) if DAY else (1.0, 0.80, 0.60), 1750 if DAY else 2300, 3.2)
area((9, -11, 1), (2, 2, 0), (1.0, 0.86, 0.78) if DAY else (1.0, 0.42, 0.24), 420 if DAY else 420, 5)
world((0.80, 0.72, 0.66) if DAY else (0.030, 0.006, 0.006), 1.0)
DUST = (lambda m: m.done(m.emit((1.0, 0.56, 0.20), 1.2 if DAY else 1.9)))(Mat('dust'))
D = SPH.copy()
D.materials.clear()
D.materials.append(DUST)
for _ in range(80):
    y = rng.uniform(-14, 5)
    obj(
        'd',
        D,
        (rng.uniform(-8.5, 8.5) * (44 + y) / 44, y, rng.uniform(-3.6, 4.6) * (44 + y) / 44),
        scale=0.0045 + 0.011 * rng.random() ** 2.5,
    )
camera((0, -44, 0.15), (0, 0, 0.0), 100, 0.55, 46.5)
np.save(OUT + '.npy', render(OUT + '.exr'))
