"""Scene-building helpers on top of kit.py: curves, lathes, flowers, flames, skies, water."""

import sys
from kit import *

TAU = 2 * np.pi


def args():
    W, H, SPP, OUT = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    return W, H, SPP, OUT, len(sys.argv) > 5 and sys.argv[5] == 'light'


def finish_scene(OUT):
    np.save(OUT + '.npy', render(OUT + '.exr'))


def one(mat_fn, name):  # one(lambda m: m.bsdf(...), 'x')
    m = Mat(name)
    return m.done(mat_fn(m))


def smooth(points, per=14, closed=True):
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


def sheet(name, loops, mat, y=0, thick=0.035, bevel=0.010):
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


def tube(P, mat, r=0.014, closed=False, taper=None, res=3, name='tube'):
    P = np.asarray(P, float)
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = r
    c.bevel_resolution = res
    c.use_fill_caps = True
    sp = c.splines.new('POLY')
    sp.points.add(len(P) - 1)
    sp.use_cyclic_u = closed
    sp.points.foreach_set('co', np.c_[P, np.ones(len(P))].ravel())
    if taper is not None:
        sp.points.foreach_set('radius', np.asarray(taper, float))
    c.materials.append(mat)
    return link(bpy.data.objects.new(name, c))


def wire(L, mat, y, r=0.014, closed=False, taper=None):
    return tube(np.c_[L[:, 0], np.full(len(L), y), L[:, 1]], mat, r, closed, taper)


def curl(cx, cz, r, turns, start, flip=1, n=60):
    t = np.linspace(0, 1, n)
    a = start + flip * turns * TAU * t
    return np.stack([cx + r * (1 - 0.86 * t) * np.cos(a), cz + r * (1 - 0.86 * t) * np.sin(a)], -1)


def ring(cx, cz, r, n=160):
    a = np.linspace(0, TAU, n, endpoint=False)
    return np.stack([cx + r * np.cos(a), cz + r * np.sin(a)], -1)


class Build:
    """Accumulates many small parts into one mesh, so big scatterings stay cheap to instance."""

    def __init__(self):
        self.V, self.F, self.M, self.n = [], [], [], 0

    def add(self, V, F, mi=0, T=None):
        V = np.asarray(V, float)
        V = V if T is None else T(V)
        F = [np.asarray(f, int) for f in F] if not isinstance(F, np.ndarray) else F
        self.V.append(V)
        self.F += [tuple(int(i) + self.n for i in f) for f in F]
        self.M += [mi] * len(F)
        self.n += len(V)
        return self

    def make(self, name, mats, smooth_=True):
        m = mesh(name, np.concatenate(self.V), self.F, None, smooth_)
        for q in mats:
            m.materials.append(q)
        m.polygons.foreach_set('material_index', self.M)
        return m


def rot(ax, a):
    c, s = np.cos(a), np.sin(a)
    return np.array(
        {
            'x': [[1, 0, 0], [0, c, -s], [0, s, c]],
            'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]],
            'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]],
        }[ax]
    )


def xf(scale=1, R=None, at=(0, 0, 0)):
    return lambda V: (V * scale) @ (np.eye(3) if R is None else R).T + np.asarray(at, float)


def quads(a, b, wrap=False):
    i = np.arange(a * b).reshape(a, b)
    r = np.roll(i, -1, 1) if wrap else i[:, 1:]
    l = i if wrap else i[:, :-1]
    return np.stack([l[:-1], r[:-1], r[1:], l[1:]], -1).reshape(-1, 4)


def lathe_data(profile, segs=64, flute=None):
    P = np.asarray(profile, float)
    a = np.linspace(0, TAU, segs, endpoint=False)
    k = np.ones((len(P), segs)) if flute is None else flute(a[None, :], np.linspace(0, 1, len(P))[:, None])
    V = np.stack([P[:, :1] * np.cos(a) * k, P[:, :1] * np.sin(a) * k, np.repeat(P[:, 1:], segs, 1)], -1).reshape(-1, 3)
    return V, quads(len(P), segs, True)


def lathe(profile, mat, at=(0, 0, 0), scale=1, segs=64, flute=None, r=(0, 0, 0), dense=6, name='lathe'):
    P = smooth(profile, dense, False) if dense else np.asarray(profile)
    P[:, 0] = np.maximum(P[:, 0], 0)
    return obj(name, mesh(name, *lathe_data(P, segs, flute), mat), at, r, scale)


def ico_data(sub=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1)
    o = bpy.context.object
    V = np.array([v.co for v in o.data.vertices])
    F = [tuple(p.vertices) for p in o.data.polygons]
    bpy.data.objects.remove(o)
    return V, F


def ball(mat, sub=3, name='ball'):
    return mesh(name, *ico_data(sub), mat)


def cloud_points(P, R, mat, name='dust'):
    pc = bpy.data.pointclouds.new(name)
    pc.resize(len(P))
    pc.attributes['position'].data.foreach_set('vector', np.asarray(P, np.float32).ravel())
    (pc.attributes.get('radius') or pc.attributes.new('radius', 'FLOAT', 'POINT')).data.foreach_set(
        'value', np.broadcast_to(np.asarray(R, np.float32), len(P)).copy()
    )
    pc.materials.append(mat)
    return link(bpy.data.objects.new(name, pc))


# ---- petals and flowers -------------------------------------------------------
def petal_data(length=1, width=0.45, cup=0.3, curl_=0.2, tip=0.0, nr=12, na=7, base=0.12, ruffle=0, seed=0):
    """One petal along +Y, cupped toward +Z. `tip` sharpens (>0) or notches (<0) the end."""
    t, a = np.meshgrid(np.linspace(0, 1, nr), np.linspace(-1, 1, na), indexing='ij')
    w = np.sin(np.pi * np.clip(t * 0.94 + 0.03, 0, 1) ** (1 / (1 + 0.55 * (1 - tip)))) ** 0.72 * width
    w = w * (1 - tip * t**5 * 0.8) + base * width * (1 - t) ** 3
    y = t * length * (1 - 0.10 * np.abs(a) ** 2 * t + (tip * 0.10) * (1 - np.abs(a)) * t)
    z = (
        cup * length * t**1.6
        + curl_ * length * (t - 0.5) * np.maximum(t - 0.5, 0) * -2
        + 0.55 * cup * (a * w) ** 2 / max(width, 1e-3)
        + ruffle * np.sin(a * 5 + seed) * t**3
    )
    return np.stack([a * w, y, z], -1).reshape(-1, 3), quads(nr, na)


def flower(layers, center=None, seed=0, jitter=0.05):
    """layers: (count, length, width, opening angle from vertical, cup, tip, material index[, curl])."""
    r = np.random.default_rng(seed)
    b = Build()
    off = 0
    for (n, L, w, open_, cup, tip, mi, *c) in layers:
        V, F = petal_data(L, w, cup, c[0] if c else 0.2, tip)
        for k in range(n):
            R = rot('z', off + k * TAU / n + r.normal(0, jitter)) @ rot('x', np.pi / 2 - open_ + r.normal(0, jitter))
            b.add(V, F, mi, xf(r.uniform(0.94, 1.06), R))
        off += np.pi / n + 0.3
    if center:
        R0, h, mi, count = center
        S, SF = ico_data(1)
        for k in range(count):
            a = k * 2.399963
            q = np.sqrt((k + 0.5) / count)
            b.add(S, SF, mi, xf(R0 * 0.16, None, (np.cos(a) * R0 * q, np.sin(a) * R0 * q, h * (1 - q * q * 0.5))))
    return b


def scatter_flat(rng, n, box, gap, ok=lambda x, y: True, tries=12):
    out = []
    cell = {}
    g = gap
    for _ in range(n * tries):
        if len(out) >= n:
            break
        x, y = rng.uniform(box[0], box[1]), rng.uniform(box[2], box[3])
        k = (int(x // g), int(y // g))
        if not ok(x, y) or any(
            (x - a) ** 2 + (y - b) ** 2 < g * g
            for i in (-1, 0, 1)
            for j in (-1, 0, 1)
            for a, b in cell.get((k[0] + i, k[1] + j), [])
        ):
            continue
        out.append((x, y))
        cell.setdefault(k, []).append((x, y))
    return out


# ---- light ----------------------------------------------------------------------
_flame = {}


def flame(at, k=1.0, watts=6, color=(1.0, 0.50, 0.17), gain=1.0, lean=0.0):
    """A soft candle flame: hot core, transparent rim, blue at the wick, plus a small lamp."""
    if 'm' not in _flame or _flame['m'].name not in bpy.data.materials:
        m = Mat('flame')
        z = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Object']).outputs['Z']
        f = m.math('DIVIDE', z, 1.0, clamp=True)
        col = m.mixc(m.math('MULTIPLY', f, 1.6, clamp=True), (1.0, 0.60, 0.24), (1.0, 0.30, 0.05))
        body = m.emit(col, m.math('MULTIPLY', m.math('SUBTRACT', 1.25, f), 26 * gain))
        lw = m.t.nodes.new('ShaderNodeLayerWeight')
        lw.inputs[0].default_value = 0.35
        edge = m.math('MULTIPLY', m.math('POWER', lw.outputs['Facing'], 1.6), 1.0, clamp=True)
        fade = m.math('MAXIMUM', edge, m.math('SUBTRACT', 1.0, m.math('MULTIPLY', z, 7.0, clamp=True)), clamp=True)
        _flame['m'] = m.done(m.mix(fade, body, m.n('BsdfTransparent')))
        p = [
            (0, 0),
            (0.075, 0.05),
            (0.125, 0.17),
            (0.135, 0.30),
            (0.105, 0.50),
            (0.055, 0.74),
            (0.018, 0.93),
            (0, 1.02),
        ]
        _flame['me'] = mesh('flame', *lathe_data(np.maximum(smooth(p, 5, False), 0), 20), _flame['m'])
    obj('flame', _flame['me'], at, (lean * 0.5, lean, 0), k)
    if watts:
        point((at[0], at[1], at[2] + k * 0.45), color, watts, 0.05 * k + 0.02)


def candle(x, y, z, h, r, wax, k=0.34, watts=6, wick=True):
    lathe(
        [
            (0, 0),
            (r, 0),
            (r, h * 0.5),
            (r * 0.99, h * 0.965),
            (r * 0.90, h),
            (r * 0.72, h - r * 0.16),
            (0, h - r * 0.24),
        ],
        wax,
        (x, y, z),
        segs=40,
        dense=4,
    )
    flame((x, y, z + h + k * 0.02), k, watts)


def wax(name, color, glow_=(1.0, 0.42, 0.14), inner=0.5):
    """Candle wax that glows near its lit top."""
    m = Mat(name)
    z = m.n('SeparateXYZ', Vector=m.t.nodes.new('ShaderNodeTexCoord').outputs['Generated']).outputs['Z']
    b = m.bsdf(
        color,
        0.42,
        Subsurface_Weight=0.55,
        Subsurface_Radius=(0.5, 0.22, 0.10),
        Subsurface_Scale=0.10,
        Emission_Color=glow_,
    )
    m.put(b.inputs['Emission Strength'], m.math('MULTIPLY', m.math('POWER', z, 4.0), inner))
    return m.done(b)


# ---- painted skies --------------------------------------------------------------
def gradient(v, stops):
    v = np.clip(v, 0, 1)
    xs = [s[0] for s in stops]
    return np.stack([np.interp(v, xs, [s[1][c] for s in stops]) for c in range(3)], -1)


def sky_canvas(stops, w=2048, h=1152):
    y, x = np.mgrid[0:h, 0:w]
    u, v = x / w, 1 - y / h
    return gradient(v, stops), u, v


def add_stars(sky, rng, n, vmin=0.35, gain=0.10, color=(0.85, 0.92, 1.0), power=2.2):
    h, w = sky.shape[:2]
    for _ in range(n):
        sky[int(rng.uniform(0, 1 - vmin) * h), int(rng.integers(0, w))] += (
            rng.pareto(power) * gain + gain * 0.5
        ) * np.array(color)


def add_glow(sky, u, v, cx, cy, r, color, gain, aspect=16 / 9, power=1.3):
    sky += (np.exp(-((np.hypot((u - cx) * aspect, v - cy) / r) ** power)) * gain)[..., None] * np.array(color)


def add_clouds(sky, u, v, color, seed=1, scale=(3, 11), cover=0.52, soft=3.2, gain=1.0, band=(0, 1)):
    n = fbm(u * scale[0] + 0.6 * fbm(u * 3, v * 5, seed + 9, 3), v * scale[1], seed, 7, 0.55)
    a = np.clip((n - cover) * soft, 0, 1) * np.clip((v - band[0]) * 9, 0, 1) * np.clip((band[1] - v) * 9, 0, 1) * gain
    sky[:] = sky * (1 - a[..., None]) + a[..., None] * np.array(color)


def moon_disc(size=700, warm=(1.0, 0.90, 0.70), dark=(0.62, 0.52, 0.38), seed=5):
    """A textured lunar disc with maria, highlands, and rayed craters. Returns RGB and alpha."""
    y, x = np.mgrid[-1 : 1 : size * 1j, -1 : 1 : size * 1j]
    r = np.hypot(x, y)
    z = np.sqrt(np.clip(1 - r * r, 0, 1))
    X, Y = x / (1 + z * 0.75) * 1.75, y / (1 + z * 0.75) * 1.75
    maria = np.clip((fbm(X * 1.5 + 3, Y * 1.5 + 1, seed, 6, 0.55) - 0.47) * 5, 0, 1)
    high = fbm(X * 9, Y * 9, seed + 3, 6, 0.62)
    tone = 1 - 0.62 * maria * (0.75 + 0.5 * high) + 0.30 * (high - 0.5)
    g = np.random.default_rng(seed)
    for _ in range(170):
        cx, cy = g.uniform(-1.3, 1.3, 2)
        R = 0.012 + 0.055 * g.random() ** 4
        d = np.hypot(X - cx, Y - cy) / R
        tone += np.exp(-(((d - 1) / 0.22) ** 2)) * 0.16 - np.exp(-((d / 0.8) ** 4)) * 0.11
        if R > 0.042:
            a = np.arctan2(Y - cy, X - cx)
            tone += np.exp(-d / 7) * np.clip(vnoise(a * 6 + 9, a * 0 + cx * 9, 4) - 0.45, 0, 1) * 0.55
    tone = np.clip(tone, 0.12, 1.25) * (0.80 + 0.20 * z)
    return (np.array(dark) + (np.array(warm) - np.array(dark)) * tone[..., None]), np.clip((1 - r) * size / 3.2, 0, 1)


def paste(sky, img, alpha, cx, cy, frac):
    h, w = sky.shape[:2]
    s = int(frac * h)
    im = np.stack(
        [np.asarray(Image.fromarray(img[..., c].astype(np.float32)).resize((s, s), Image.LANCZOS)) for c in range(3)],
        -1,
    )
    al = np.asarray(Image.fromarray(alpha.astype(np.float32)).resize((s, s), Image.LANCZOS))[..., None]
    x0, y0 = int(cx * w - s / 2), int((1 - cy) * h - s / 2)
    a0, b0 = max(0, x0), max(0, y0)
    a1, b1 = min(w, x0 + s), min(h, y0 + s)
    q = al[b0 - y0 : b1 - y0, a0 - x0 : a1 - x0]
    sky[b0:b1, a0:a1] = sky[b0:b1, a0:a1] * (1 - q) + im[b0 - y0 : b1 - y0, a0 - x0 : a1 - x0] * q


def backdrop(sky, cam, dist, zoom=1.0, gain=1.0):
    """Hangs a painted sky across the camera view; (0..1, 0..1) maps to the frame when zoom is 1."""
    im = texture(np.maximum(sky, 0), 'sky')
    m = Mat('sky')
    t = m.t.nodes.new('ShaderNodeTexImage')
    t.image = im
    t.interpolation = 'Cubic'
    t.extension = 'EXTEND'
    m.t.links.new(m.t.nodes.new('ShaderNodeTexCoord').outputs['UV'], t.inputs[0])
    mat = m.done(m.emit(t.outputs[0], gain))
    ov = 1.16
    hw = dist * 18 / cam.data.lens * zoom * ov
    hh = hw * 9 / 16
    e0, e1 = 0.5 - ov / 2, 0.5 + ov / 2
    bpy.context.view_layer.update()
    M = cam.matrix_world
    V = [tuple(M @ Vector((x, y, -dist))) for x, y in [(-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh)]]
    me = mesh('sky', V, [(0, 1, 2, 3)], mat, False)
    uv = me.uv_layers.new()
    [setattr(uv.data[i], 'uv', c) for i, c in enumerate([(e0, e0), (e1, e0), (e1, e1), (e0, e1)])]
    return obj('sky', me)


# ---- common materials --------------------------------------------------------------
def gilt(name='gilt', rough=0.24, color=(1.0, 0.62, 0.22), bump=0.12):
    m = Mat(name)
    b = m.bsdf(color, m.math('ADD', rough, m.math('MULTIPLY', m.noise(14, 4), 0.12)), Metallic=1.0)
    m.put(b.inputs['Normal'], m.bump(m.noise(30, 4), bump, 0.01))
    return m.done(b)


def leafy(name, color, back=0.45, rough=0.5, vary=0.35, scale=2.0, fog=None):
    m = Mat(name)
    r = m.n('ObjectInfo').outputs['Random']
    c = m.mixc(
        m.math('ADD', m.math('MULTIPLY', r, vary), m.math('MULTIPLY', m.noise(scale, 3), 0.35), clamp=True),
        color,
        tuple(min(1, q * 2.1 + 0.01) for q in color),
    )
    s = m.mix(back, m.bsdf(c, rough), m.n('BsdfTranslucent', Color=c))
    return m.done(m.fog(s, *fog) if fog else s)


def water(name, color, rough=0.03, ripple=0.05, scale=3.0, rings=(), stretch=(1, 1, 1), detail=4):
    m = Mat(name)
    c = m.t.nodes.new('ShaderNodeTexCoord').outputs['Object']
    mp = m.t.nodes.new('ShaderNodeMapping')
    m.t.links.new(c, mp.inputs[0])
    mp.inputs['Scale'].default_value = stretch
    x = m.t.nodes.new('ShaderNodeTexNoise')
    x.inputs['Scale'].default_value = scale
    x.inputs['Detail'].default_value = detail
    m.t.links.new(mp.outputs[0], x.inputs['Vector'])
    h = m.math('MULTIPLY', x.outputs[0], 1.0)
    for cx, cy, freq, amp, fall in rings:
        d = m.t.nodes.new('ShaderNodeVectorMath')
        d.operation = 'DISTANCE'
        m.t.links.new(c, d.inputs[0])
        d.inputs[1].default_value = (cx, cy, 0)
        D = d.outputs['Value']
        h = m.math(
            'ADD',
            h,
            m.math(
                'MULTIPLY',
                m.math('SINE', m.math('MULTIPLY', D, freq)),
                m.math('MULTIPLY', m.math('EXPONENT', m.math('MULTIPLY', D, -fall)), amp),
            ),
        )
    b = m.bsdf(color, rough, Specular_IOR_Level=0.75, IOR=1.33)
    m.put(b.inputs['Normal'], m.bump(h, 1.0, ripple))
    return m.done(b)


def plane(mat, x0, x1, y0, y1, z=0):
    return obj(
        'plane',
        mesh('plane', [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], [(0, 1, 2, 3)], mat, False),
        (0, 0, z),
    )


# ---- more builders --------------------------------------------------------------
def roof(w, d, rise, mat, over=0.5, lift=0.42):
    s, t = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(-1, 1, 25), indexing='ij')
    X, Y = s * (w + over), t * (d + over * 1.2)
    z = rise * (1 - np.abs(t)) ** 1.35 + lift * np.abs(s) ** 7 * (0.35 + 0.65 * np.abs(t)) + 0.16 * np.abs(t) ** 6
    V = np.stack([X, Y, z], -1).reshape(-1, 3)
    q = quads(41, 25)
    n = len(V)
    return mesh('roof', np.concatenate([V, V - [0, 0, 0.10]]), np.concatenate([q, q[:, ::-1] + n]), mat)


def hip_roof(r, rise, mat, sides=6, lift=0.30):
    """Pavilion roof: concave ridges meeting at a finial, corners swept up."""
    a, h = np.meshgrid(np.linspace(0, TAU, sides * 14, endpoint=False), np.linspace(0, 1, 16), indexing='xy')
    c = np.cos(((a * sides / TAU) % 1 - 0.5) * TAU / sides)
    corner = np.abs((a * sides / TAU) % 1 - 0.5) * 2
    rad = r * (1 - h) / c * np.cos(np.pi / sides) * 1.12 + 0.03
    z = rise * h**1.75 + lift * corner**6 * (1 - h) ** 3
    V = np.stack([rad * np.cos(a), rad * np.sin(a), z], -1).reshape(-1, 3)
    q = quads(16, sides * 14, True)
    n = len(V)
    return mesh('hip', np.concatenate([V, V - [0, 0, 0.07]]), np.concatenate([q, q[:, ::-1] + n]), mat)


def box_mesh(sx, sy, z0, z1, mat):
    return mesh(
        'box',
        [(a * sx, b * sy, z) for z in (z0, z1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
        [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)],
        mat,
        False,
    )


def soft(o, w=0.03, seg=3):
    b = o.modifiers.new('b', 'BEVEL')
    b.width = w
    b.segments = seg
    return o


def mist(y, x0, x1, z0, z1, color, alpha=0.5, scale=0.35, seed=0.0, strength=1.0):
    """A billboard of drifting ground fog, densest at its foot."""
    m = Mat('mist')
    c = m.t.nodes.new('ShaderNodeTexCoord')
    g = m.n('SeparateXYZ', Vector=c.outputs['Generated'])
    mp = m.t.nodes.new('ShaderNodeMapping')
    m.t.links.new(c.outputs['Object'], mp.inputs[0])
    mp.inputs['Location'].default_value = (seed, seed * 2, 0)
    mp.inputs['Scale'].default_value = (1, 1, 2.4)
    x = m.t.nodes.new('ShaderNodeTexNoise')
    x.inputs['Scale'].default_value = scale
    x.inputs['Detail'].default_value = 6
    m.t.links.new(mp.outputs[0], x.inputs['Vector'])
    zf = g.outputs['Z']
    xf_ = g.outputs['X']
    edge = m.math('MULTIPLY', m.math('MULTIPLY', m.math('SUBTRACT', 1.0, xf_), xf_), 4.0)
    fall = m.math('POWER', m.math('SUBTRACT', 1.0, zf), 1.7)
    foot = m.math('MULTIPLY', zf, 7.0, clamp=True)
    a = m.math(
        'MULTIPLY',
        m.math(
            'MULTIPLY',
            m.math('MULTIPLY', fall, foot),
            m.math('MULTIPLY', m.math('SUBTRACT', x.outputs[0], 0.34), 3.6, clamp=True),
        ),
        m.math('MULTIPLY', edge, alpha),
        clamp=True,
    )
    o = obj(
        'mist',
        mesh(
            'mist',
            [(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)],
            [(0, 1, 2, 3)],
            m.done(m.mix(a, m.n('BsdfTransparent'), m.emit(color, strength))),
            False,
        ),
        (0, y, 0),
    )
    o.visible_shadow = False
    o.visible_diffuse = False
    return o


def sdf_mesh(name, parts, mat, lo, hi, n=110, k=0.10, cut=()):
    """Smooth union of ellipsoids (center, radii[, yaw-pitch-roll]) minus `cut`, meshed with marching cubes."""
    from skimage.measure import marching_cubes

    lo, hi = np.array(lo, float), np.array(hi, float)
    step = (hi - lo).max() / n
    ax = [np.arange(lo[i], hi[i] + step, step) for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1)

    def ell(p):
        q = G - np.array(p[0], float)
        if len(p) > 2:
            q = q @ (rot('z', p[2][0]) @ rot('y', p[2][1]) @ rot('x', p[2][2]))
        r = np.array(p[1], float)
        l = np.linalg.norm(q / r, axis=-1)
        return l * (l - 1) / (np.linalg.norm(q / r**2, axis=-1) + 1e-6)

    d = ell(parts[0])
    for p in parts[1:]:
        e = ell(p)
        h = np.clip(0.5 + 0.5 * (e - d) / k, 0, 1)
        d = e * (1 - h) + d * h - k * h * (1 - h)
    for p in cut:
        e = -ell(p)
        kk = k * 0.5
        h = np.clip(0.5 - 0.5 * (e - d) / kk, 0, 1)
        d = e * (1 - h) + d * h + kk * h * (1 - h)
    V, F, _, _ = marching_cubes(d, 0)
    return mesh(name, V * step + lo, F[:, ::-1], mat)


def peaks(specs, base, seed, rough=0.10, x0=-10.5, x1=10.5, n=900):
    x = np.linspace(x0, x1, n)
    z = np.full_like(x, base)
    for cx, h, wl, wr, p in specs:
        d = np.where(x < cx, (cx - x) / wl, (x - cx) / wr)
        z = np.maximum(z, base + (h - base) * np.clip(1 - d, 0, 1) ** p)
    z = (
        z
        + rough * (fbm(x * 1.5, x * 0 + seed, seed, 5) - 0.5) * 2 * np.clip((z - base) * 1.2, 0, 1)
        + 0.05 * np.sin(x * 0.7 + seed)
    )
    k = np.exp(-0.5 * (np.arange(-9, 10) / 3.2) ** 2)
    return x, np.convolve(np.pad(z, 9, 'edge'), k / k.sum(), 'valid')


def paper(name, crest, foot, z0, z1, through=0.35):
    m = Mat(name)
    z = m.n('SeparateXYZ', Vector=m.n('NewGeometry').outputs['Position']).outputs['Z']
    f = m.math(
        'MULTIPLY',
        m.math('SUBTRACT', m.math('ADD', z, m.math('MULTIPLY', m.math('SUBTRACT', m.noise(0.5, 4), 0.5), 1.1)), z0),
        1 / (z1 - z0),
        clamp=True,
    )
    fibre = m.math('MULTIPLY', m.math('SUBTRACT', m.noise(26, 6, rough=0.7), 0.5), 0.16)
    col = m.mixc(m.math('ADD', f, fibre, clamp=True), foot, crest)
    b = m.bsdf(col, 0.82, Specular_IOR_Level=0.2)
    m.put(b.inputs['Normal'], m.bump(m.noise(55, 5), 0.22, 0.012))
    return m.done(m.mix(through, b, m.n('BsdfTranslucent', Color=col)))


def ridge_sheet(specs, base, y, mat, rim, seed, r=0.0135, contour=3, floor=-8):
    x, z = peaks(specs, base, seed)
    sheet('ridge', [np.concatenate([np.stack([x, z], -1), [[10.5, floor], [-10.5, floor]]])], mat, y)
    wire(np.stack([x, z + 0.012], -1), rim, y - 0.045, r)
    for k in range(1, contour + 1):
        zz = z - 0.16 * k - 0.10 * k * np.abs(np.sin(x * 0.9 + seed))
        keep = (z - base) > 0.42 * k + 0.12
        for run in np.split(np.arange(len(x)), np.where(np.diff(keep.astype(int)) != 0)[0] + 1):
            if keep[run[0]] and len(run) > 70:
                q = run[12:-12:3]
                wire(
                    np.stack([x[q], zz[q]], -1),
                    rim,
                    y - 0.042,
                    0.0055,
                    taper=np.sin(np.linspace(0, np.pi, len(q))) ** 0.6,
                )
    return x, z


def branches(
    rng,
    at,
    direction,
    length,
    radius,
    depth,
    mat,
    spread=0.55,
    gravity=-0.02,
    wiggle=0.22,
    tips=None,
    shrink=0.74,
    segs=9,
):
    """Recursive bare tree or shrub; returns tip positions."""
    tips = [] if tips is None else tips
    P = [np.array(at, float)]
    d = np.array(direction, float)
    d /= np.linalg.norm(d)
    for _ in range(segs):
        d = d + rng.normal(0, wiggle, 3) * 0.5 + np.array([0, 0, gravity])
        d /= np.linalg.norm(d)
        P.append(P[-1] + d * length / segs)
    S = smooth(P, 3, False)
    tube(S, mat, 1, taper=np.linspace(radius, radius * 0.62, len(S)), res=2)
    if radius > 0.02:
        obj('joint', ball(mat, 3), tuple(P[-1]), scale=radius * 0.635)
    if depth == 0:
        tips.append((P[-1], d))
        return tips
    for i in range(rng.integers(2, 4)):
        k = segs if i == 0 else rng.integers(segs // 2, segs)
        n = d + rng.normal(0, spread, 3)
        branches(
            rng,
            P[k],
            n,
            length * shrink * rng.uniform(0.8, 1.1),
            radius * (0.62 if i == 0 else 0.48),
            depth - 1,
            mat,
            spread,
            gravity,
            wiggle,
            tips,
            shrink,
            max(5, segs - 1),
        )
    if depth <= 2:
        tips.append((P[segs // 2 + 1], d))
    return tips


def jade_rabbit(mat):
    p = [
        ((0, 0, 0.55), (0.50, 0.40, 0.50)),
        ((0.30, 0, 0.42), (0.42, 0.44, 0.42)),
        ((-0.26, 0, 0.66), (0.30, 0.29, 0.40)),
        ((-0.44, 0, 1.17), (0.26, 0.22, 0.235)),
        ((-0.63, 0, 1.09), (0.135, 0.13, 0.11)),
        ((-0.27, 0.10, 1.64), (0.085, 0.045, 0.40), (0, 0.30, 0.10)),
        ((-0.27, -0.10, 1.64), (0.085, 0.045, 0.40), (0, 0.30, -0.10)),
        ((0.75, 0, 0.40), (0.14, 0.13, 0.13)),
        ((-0.42, 0.13, 0.22), (0.10, 0.085, 0.26)),
        ((-0.42, -0.13, 0.22), (0.10, 0.085, 0.26)),
        ((-0.02, 0.30, 0.09), (0.34, 0.10, 0.085)),
        ((-0.02, -0.30, 0.09), (0.34, 0.10, 0.085)),
    ]
    return sdf_mesh('rabbit', p, mat, (-0.95, -0.65, -0.05), (1.0, 0.65, 2.15), 120, 0.09)


# ---- needled conifer boughs, and terrain carved by running water ----------------
def bough_data(seed, twigs=26, per=26, needle=0.052, width=0.0052, snow=0.5, droop=0.42):
    """One fir bough along +x, unit length: stem, side twigs, individual needles, and pillows of snow. Returns V, F, material index."""
    r = np.random.default_rng(seed)
    V, F, M = [], [], []
    n = 0
    axis = lambda t: np.stack([t, 0.03 * np.sin(t * 5 + seed), 0.22 * t - droop * t**1.9], -1)
    lines = [(axis(np.linspace(0.03, 1, 30)), 1.0)]
    for i in range(twigs):
        t0 = 0.10 + 0.86 * (i + 0.5) / twigs
        sg = 1 if i % 2 else -1
        L = (0.40 * (1 - t0) ** 0.8 + 0.075) * r.uniform(0.8, 1.15)
        a = sg * r.uniform(0.72, 0.98)
        p = axis(np.array([t0]))[0]
        t = np.linspace(0, 1, 14)
        lines.append(
            (
                p
                + np.stack(
                    [
                        L * t * np.cos(a) + 0.05 * L * t**2,
                        L * t * np.sin(a),
                        -0.10 * L * t - 0.34 * L * t**2 + 0.03 * np.sin(t * 6 + i),
                    ],
                    -1,
                ),
                L,
            )
        )
    for P, L in lines:
        k = max(8, int(per * (0.35 + L * 1.6)))
        s = np.sort(r.random(k * 3))
        idx = s * (len(P) - 1)
        i0 = np.clip(idx.astype(int), 0, len(P) - 2)
        f = (idx - i0)[:, None]
        B = P[i0] * (1 - f) + P[i0 + 1] * f
        T = P[i0 + 1] - P[i0]
        T /= np.linalg.norm(T, axis=1, keepdims=True)
        U = np.cross(T, [0, 0, 1.0])
        U /= np.linalg.norm(U, axis=1, keepdims=True) + 1e-9
        N = np.cross(U, T)
        ph = r.uniform(-0.55, np.pi + 0.55, len(s))
        D = T * 0.62 + U * np.cos(ph)[:, None] * 0.85 + N * np.sin(ph)[:, None] * 0.55
        D /= np.linalg.norm(D, axis=1, keepdims=True)
        W = np.cross(D, r.normal(0, 1, (len(s), 3)))
        W /= np.linalg.norm(W, axis=1, keepdims=True)
        ln = (needle * r.uniform(0.7, 1.2, len(s)) * (1 - 0.35 * s))[:, None]
        q = np.stack(
            [B - W * width, B + W * width, B + D * ln + W * width * 0.25, B + D * ln - W * width * 0.25], 1
        ).reshape(-1, 3)
        m = len(s)
        V.append(q)
        F += [tuple(n + 4 * j + np.arange(4)) for j in range(m)]
        M += [0] * m
        n += 4 * m
        if r.random() < snow:  # a soft ridge of snow riding the twig
            h = np.linspace(0, 1, len(P))
            body = np.sin(np.pi * np.clip(h, 0.02, 0.98)) ** 0.5 * (0.62 + 0.5 * r.random(len(P)))
            w = (0.020 + 0.040 * min(L, 0.6)) * body
            ang = np.linspace(-0.35, np.pi + 0.35, 7)
            side = np.cross(np.gradient(P, axis=0), [0, 0, 1.0])
            side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-9
            R = (
                P[:, None]
                + side[:, None] * (np.cos(ang)[None, :, None] * w[:, None, None])
                + np.array([0, 0, 1.0]) * ((0.35 * needle + np.sin(ang)[None, :] * w[:, None] * 0.75)[..., None])
            )
            V.append(R.reshape(-1, 3))
            G = quads(len(P), 7)
            F += [tuple(n + np.array(g)) for g in G]
            M += [1] * len(G)
            n += len(P) * 7
    return np.concatenate(V), np.array(F), np.array(M)


def place(name, parts, mats):
    """Merge (V, F, M) data under (R, k, at) placements into one mesh."""
    b = Build()
    nv = 0
    Vs, Fs, Ms = [], [], []
    for (V, F, M), (R, k, at) in parts:
        Vs.append((V * k) @ np.asarray(R).T + np.asarray(at))
        Fs.append(F + nv)
        Ms.append(M)
        nv += len(V)
    me = mesh(name, np.concatenate(Vs), np.concatenate(Fs), mats[0])
    [me.materials.append(x) for x in mats[1:]]
    me.polygons.foreach_set('material_index', np.concatenate(Ms).astype(np.int32))
    return me


def erode(H, cell, drops=90000, steps=44, seed=1, inertia=0.06, capacity=5.0, dissolve=0.34, deposit=0.26, dry=0.018):
    """Parallel droplet erosion: rain runs downhill, cuts gullies, and drops its load in the hollows."""
    r = np.random.default_rng(seed)
    H = H.astype(float).copy()
    ny, nx = H.shape
    batch = 6000

    def sample(P):
        i = np.clip(P[:, 0].astype(int), 0, ny - 2)
        j = np.clip(P[:, 1].astype(int), 0, nx - 2)
        u, v = P[:, 0] - i, P[:, 1] - j
        a, b, c, d = H[i, j], H[i, j + 1], H[i + 1, j], H[i + 1, j + 1]
        return (
            i,
            j,
            u,
            v,
            a * (1 - u) * (1 - v) + b * (1 - u) * v + c * u * (1 - v) + d * u * v,
            np.stack([(c - a) * (1 - v) + (d - b) * v, (b - a) * (1 - u) + (d - c) * u], -1),
        )

    def add(i, j, u, v, q):
        np.add.at(H, (i, j), q * (1 - u) * (1 - v))
        np.add.at(H, (i, j + 1), q * (1 - u) * v)
        np.add.at(H, (i + 1, j), q * u * (1 - v))
        np.add.at(H, (i + 1, j + 1), q * u * v)

    for _ in range(drops // batch):
        P = r.random((batch, 2)) * [ny - 2, nx - 2]
        D = np.zeros((batch, 2))
        water = np.ones(batch)
        load = np.zeros(batch)
        speed = np.ones(batch)
        for _ in range(steps):
            i, j, u, v, h, g = sample(P)
            D = D * inertia - g * (1 - inertia)
            D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-9
            Q = P + D
            ok = (Q[:, 0] > 1) & (Q[:, 0] < ny - 2) & (Q[:, 1] > 1) & (Q[:, 1] < nx - 2)
            water = water * ok
            Q = np.where(ok[:, None], Q, P)
            dh = sample(Q)[4] - h
            cap = np.maximum(-dh / cell, 0.01) * speed * water * capacity * cell
            drop = np.where(dh > 0, np.minimum(dh, load), np.where(load > cap, (load - cap) * deposit, 0))
            cut = np.where((dh <= 0) & (load <= cap), np.minimum((cap - load) * dissolve, -dh), 0) * (water > 0)
            add(i, j, u, v, drop - cut)
            load += cut - drop
            speed = np.sqrt(np.maximum(speed**2 - dh / cell * 0.8, 0.01))
            water *= 1 - dry
            P = Q
    return H


def multifractal(x, y, seed, octaves=8, lac=2.03, gain=2.0, H=0.95):
    """Musgrave's ridged multifractal: crisp crests and smooth valleys, with detail only where the ground already rises."""
    out, w, amp = 0, 1.0, 1.0
    for o in range(octaves):
        n = 1 - np.abs(2 * vnoise(x * lac**o + 17.3 * o, y * lac**o - 9.1 * o, seed + o) - 1)
        n = n * n * w
        w = np.clip(n * gain, 0, 1)
        out = out + n * amp
        amp *= lac**-H
    return out / 1.9


def talus(H, cell, slope, n=60):
    """Slides loose rock down wherever the ground is steeper than `slope`."""
    H = H.copy()
    for _ in range(n):
        d = np.diff(H, axis=0)
        m = np.sign(d) * np.maximum(np.abs(d) - slope * cell, 0) * 0.25
        H[:-1] += m
        H[1:] -= m
        d = np.diff(H, axis=1)
        m = np.sign(d) * np.maximum(np.abs(d) - slope * cell, 0) * 0.25
        H[:, :-1] += m
        H[:, 1:] -= m
    return H


def massif(name, y, half, base, amp, peaks, seed, mat, floor=0.42, freq=0.040, depth=30, nx=1000, steep=1.25):
    """An alpine range along x: summits at `peaks` (x, width, height), carved by rain and settled by rockfall."""
    ny = int(nx * depth / half)
    xs, ys = np.meshgrid(np.linspace(-half, half, nx), np.linspace(y - depth, y + depth, ny))
    cell = 2 * half / nx
    wx = xs + 9 * (fbm(xs * 0.04, ys * 0.04, seed + 31, 4) - 0.5)
    wy = ys + 9 * (fbm(xs * 0.04 + 40, ys * 0.04, seed + 37, 4) - 0.5)
    crown = floor + sum(a * np.exp(-(((xs - c) / w) ** 2)) for c, w, a in peaks)
    H = base + amp * np.clip(1 - np.abs(ys - y) / depth, 0, 1) * crown * (
        0.42 + 0.72 * multifractal(wx * freq, wy * freq, seed)
    )
    H = talus(erode(H, cell, 60000, 40, seed, capacity=2.2, dissolve=0.25), cell, steep)
    return obj(name, mesh(name, np.stack([xs, ys, H], -1).reshape(-1, 3), quads(ny, nx), mat))
