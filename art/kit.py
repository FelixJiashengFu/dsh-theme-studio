"""Small Blender/numpy toolkit shared by the festival renders."""

import bpy, math, numpy as np, os
from mathutils import Vector
from PIL import Image


def reset(engine_samples, w, h):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = engine_samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.015
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.transparent_max_bounces = 32
    s.cycles.max_bounces = 7
    s.cycles.diffuse_bounces = 3
    s.cycles.glossy_bounces = 4
    s.cycles.transmission_bounces = 5
    s.cycles.sample_clamp_indirect = 6
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.render.threads_mode = 'FIXED'
    s.render.threads = 4
    s.view_settings.view_transform = 'Raw'
    s.render.image_settings.file_format = 'OPEN_EXR'
    s.render.image_settings.color_depth = '32'
    return s


def render(path):
    s = bpy.context.scene
    s.render.filepath = path
    if os.environ.get('CROP'):  # x0,x1,y0,y1 as fractions, y up: renders just that part, at full detail
        s.render.use_border = s.render.use_crop_to_border = True
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = map(
            float, os.environ['CROP'].split(',')
        )
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    return px.reshape(h, w, 4)[::-1, :, :3].copy()


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def mesh(name, verts, faces, mat=None, smooth=True):
    m = bpy.data.meshes.new(name)
    m.from_pydata(np.asarray(verts, float).tolist(), [], [tuple(int(i) for i in f) for f in faces])
    m.update()
    if smooth:
        m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    if mat:
        m.materials.append(mat)
    return m


def obj(name, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    o = bpy.data.objects.new(name, m)
    o.location = loc
    o.rotation_euler = rot
    o.scale = (scale,) * 3 if np.isscalar(scale) else scale
    return link(o)


# ---- noise -------------------------------------------------------------------
def _hash(ix, iy, seed):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + seed * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def vnoise(x, y, seed=0):
    ix, iy = np.floor(x), np.floor(y)
    fx, fy = x - ix, y - iy
    ux, uy = fx * fx * fx * (fx * (fx * 6 - 15) + 10), fy * fy * fy * (fy * (fy * 6 - 15) + 10)
    a, b, c, d = (_hash(ix + i, iy + j, seed) for j in (0, 1) for i in (0, 1))
    return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy


def fbm(x, y, seed=0, octaves=5, gain=0.5, ridged=False):
    out, amp, tot = 0, 1.0, 0
    for o in range(octaves):
        n = vnoise(x * 2**o + 17.3 * o, y * 2**o - 9.1 * o, seed + o)
        out = out + amp * ((1 - np.abs(2 * n - 1)) ** 2 if ridged else n)
        tot += amp
        amp *= gain
    return out / tot


def grid(name, x0, x1, y0, y1, nx, ny, height, mat):
    xs, ys = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny))
    zs = height(xs, ys)
    v = np.stack([xs, ys, zs], -1).reshape(-1, 3)
    i = np.arange(nx * ny).reshape(ny, nx)
    f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    return obj(name, mesh(name, v, f, mat))


# ---- materials ---------------------------------------------------------------
class Mat:
    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new('ShaderNodeOutputMaterial')

    def n(self, kind, **inputs):
        node = self.t.nodes.new('ShaderNode' + kind)
        for k, v in inputs.items():
            if hasattr(node, k) and k not in node.inputs:
                setattr(node, k, v)
            else:
                key = k.replace('_', ' ') if k not in node.inputs else k
                self.put(node.inputs[key], v)
        return node

    def put(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif isinstance(v, bpy.types.Node):
            self.t.links.new(v.outputs[0], sock)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == 'RGBA':
            sock.default_value = (*v, 1)
        else:
            sock.default_value = v

    def bsdf(self, color, rough=0.6, **kw):
        b = self.t.nodes.new('ShaderNodeBsdfPrincipled')
        self.put(b.inputs['Base Color'], color)
        self.put(b.inputs['Roughness'], rough)
        for k, v in kw.items():
            self.put(b.inputs[k.replace('_', ' ')], v)
        return b

    def emit(self, color, strength=1):
        return self.n('Emission', Color=color, Strength=strength)

    def math(self, op, a, b=0.0, c=0.0, clamp=False):
        m = self.t.nodes.new('ShaderNodeMath')
        m.operation = op
        m.use_clamp = clamp
        for s, v in zip(m.inputs, (a, b, c)):
            self.put(s, v)
        return m.outputs[0]

    def mix(self, fac, a, b):
        m = self.t.nodes.new('ShaderNodeMixShader')
        self.put(m.inputs[0], fac)
        self.t.links.new(a.outputs[0], m.inputs[1])
        self.t.links.new(b.outputs[0], m.inputs[2])
        return m

    def mixc(self, fac, a, b):
        m = self.t.nodes.new('ShaderNodeMix')
        m.data_type = 'RGBA'
        self.put(m.inputs[0], fac)
        self.put(m.inputs[6], a)
        self.put(m.inputs[7], b)
        return m.outputs[2]

    def noise(self, scale, detail=4, coord='Object', rough=0.55):
        c = self.t.nodes.new('ShaderNodeTexCoord')
        x = self.t.nodes.new('ShaderNodeTexNoise')
        x.inputs['Scale'].default_value = scale
        x.inputs['Detail'].default_value = detail
        x.inputs['Roughness'].default_value = rough
        self.t.links.new(c.outputs[coord], x.inputs['Vector'])
        return x.outputs[0]

    def bump(self, height, strength, dist=0.05):
        b = self.t.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = strength
        b.inputs['Distance'].default_value = dist
        self.put(b.inputs['Height'], height)
        return b.outputs[0]

    def fog(self, shader, color, density, start=0.0):
        """Aerial perspective: distance to the camera fades a surface into the air color."""
        d = self.t.nodes.new('ShaderNodeCameraData').outputs['View Distance']
        fac = self.math(
            'SUBTRACT',
            1.0,
            self.math(
                'EXPONENT', self.math('MULTIPLY', self.math('MAXIMUM', self.math('SUBTRACT', d, start), 0.0), -density)
            ),
        )
        return self.mix(fac, shader, self.emit(color))

    def done(self, shader):
        self.t.links.new(shader.outputs[0], self.out.inputs[0])
        return self.m


def point(loc, color, watts, radius=0.05):
    l = bpy.data.lights.new('p', 'POINT')
    l.energy = watts
    l.color = color
    l.shadow_soft_size = radius
    o = bpy.data.objects.new('p', l)
    o.location = loc
    o.visible_glossy = False
    return link(o)


def sun(direction, color, strength, angle=0.02):
    l = bpy.data.lights.new('s', 'SUN')
    l.energy = strength
    l.color = color
    l.angle = angle
    o = bpy.data.objects.new('s', l)
    o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    return link(o)


def area(loc, target, color, watts, size):
    l = bpy.data.lights.new('a', 'AREA')
    l.energy = watts
    l.color = color
    l.size = size
    o = bpy.data.objects.new('a', l)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return link(o)


def camera(loc, target, lens, fstop=None, focus=None):
    c = bpy.data.cameras.new('c')
    c.lens = lens
    c.clip_end = 2000
    o = link(bpy.data.objects.new('c', c))
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    if fstop:
        c.dof.use_dof = True
        c.dof.aperture_fstop = fstop
        c.dof.focus_distance = focus
        c.dof.aperture_blades = 0
    return o


def world(color, strength=1):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    b.inputs[0].default_value = (*color, 1)
    b.inputs[1].default_value = strength
    out = next((n for n in w.node_tree.nodes if n.type == 'OUTPUT_WORLD'), None) or w.node_tree.nodes.new(
        'ShaderNodeOutputWorld'
    )
    w.node_tree.links.new(b.outputs[0], out.inputs[0])


# ---- finishing -----------------------------------------------------------------
def blur(a, sigma):
    """Separable gaussian on float images, downsampled for wide kernels."""
    k = max(1, int(sigma // 6))
    h, w = a.shape[:2]
    small = a[: h - h % k, : w - w % k].reshape(h // k, k, w // k, k, -1).mean((1, 3)) if k > 1 else a.reshape(h, w, -1)
    s = sigma / k
    r = int(3 * s) + 1
    g = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    g /= g.sum()
    for ax in (0, 1):
        p = np.pad(small, [(r, r) if i == ax else (0, 0) for i in range(3)], 'edge')
        small = np.apply_along_axis(lambda v: np.convolve(v, g, 'valid'), ax, p)
    if k > 1:
        small = np.stack(
            [
                np.asarray(Image.fromarray(small[..., c].astype(np.float32)).resize((w, h), Image.BICUBIC))
                for c in range(small.shape[2])
            ],
            -1,
        )
    return small.reshape(a.shape)


def bloom(a, threshold, amount, sigmas):
    lum = a.max(-1, keepdims=True)
    hi = a * np.clip((lum - threshold) / (lum + 1e-6), 0, 1)
    hi = np.minimum(hi, 40)
    return a + amount * sum(blur(hi, s) for s in sigmas) / len(sigmas)


def aces(x):
    m1 = np.array([[0.59719, 0.35458, 0.04823], [0.076, 0.90834, 0.01566], [0.0284, 0.13383, 0.83777]])
    m2 = np.array([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]])
    v = x @ m1.T
    v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081)
    return np.clip(v @ m2.T, 0, 1)


def finish(a, path, exposure=1.0, grain=0.008, vignette=0.25, sat=1.0, gamma=1.0, white=0):
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    r = np.hypot((x / w - 0.5) * 1.1, (y / h - 0.5)) / 0.75
    v = aces(np.maximum(a, 0) * exposure * (1 - vignette * np.clip(r, 0, 1)[..., None] ** 2.2))
    v = np.clip(v / (aces(np.full((1, 3), white)).mean() if white else 1), 0, 1)
    l = (v @ [0.2126, 0.7152, 0.0722])[..., None]
    v = np.clip(l + (v - l) * sat, 0, 1) ** gamma
    s = np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055)
    s += np.random.default_rng(1).normal(0, grain, (h, w, 1))
    Image.fromarray((np.clip(s, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path)


def texture(arr, name):
    h, w = arr.shape[:2]
    im = bpy.data.images.new(name, w, h, float_buffer=True, alpha=False)
    im.colorspace_settings.name = 'Non-Color'
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = arr[::-1]
    im.pixels.foreach_set(px.ravel())
    im.pack()
    return im
