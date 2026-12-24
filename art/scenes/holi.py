import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

W, H, SPP, OUT, DAY = args()
rng = np.random.default_rng(322)
s = reset(SPP, W, H)
cam = camera((0, -20, 0), (0, 0, 0), 50, 0.9, 20)
sky, u, v = sky_canvas(
    [(0, (1.0, 0.93, 0.85)), (1, (1.0, 0.97, 0.92))]
    if DAY
    else [(0, (0.014, 0.012, 0.030)), (0.55, (0.030, 0.022, 0.060)), (1, (0.008, 0.008, 0.022))]
)
add_glow(sky, u, v, 0.5, 0.55, 0.5, (1.0, 0.92, 0.80) if DAY else (0.20, 0.08, 0.24), 0.10 if DAY else 0.30)
backdrop(sky, cam, 40)
# --- gulal: over a million grains carried through a curl-noise wind
GRID = {}


def curl_grid(f, sd):
    from scipy.ndimage import gaussian_filter

    if (f, sd) not in GRID:
        r = np.random.default_rng(sd)
        n = np.array([72, 36, 48])
        k = 3.4 / f / 0.34 * 0.115
        A = [gaussian_filter(r.normal(0, 1, n), max(1.0, 1.55 / f * 0.72), mode='wrap') for _ in range(3)]
        A = [a / a.std() for a in A]
        G = lambda a, ax: np.gradient(a, axis=ax)
        C = np.stack([G(A[2], 1) - G(A[1], 2), G(A[0], 2) - G(A[2], 0), G(A[1], 0) - G(A[0], 1)], -1)
        GRID[(f, sd)] = C / np.linalg.norm(C, axis=-1).mean()
    return GRID[(f, sd)]


def field(P, f, sd):
    from scipy.ndimage import map_coordinates

    C = curl_grid(f, sd)
    q = (P / np.array([24, 12, 16]) + 0.5) * np.array(C.shape[:3])
    return np.stack([map_coordinates(C[..., k], q.T, order=1, mode='wrap') for k in range(3)], -1) * 1.25


def plume(src, vel, n, spread, color, sd, steps=26):
    r = np.random.default_rng(sd)
    life = r.random(n) ** 0.60
    P = np.array(src) + r.normal(0, 1, (n, 3)) * np.array(spread) * 0.16
    V0 = np.array(vel) * (1 + r.normal(0, 0.16, (n, 1))) + r.normal(0, 1, (n, 3)) * np.array(spread) * 0.62
    for i in range(steps):
        t = i / steps
        k = np.exp(-2.1 * t)
        c = field(P, 0.34, sd) * 0.92 + field(P, 1.05, sd + 40) * 0.26
        P += (V0 * k + c * (0.35 + 1.5 * t)) * life[:, None] / steps * 1.55 + np.array([0, 0, -0.10]) * t * life[
            :, None
        ] / steps * 6
    den = np.exp(-life * 1.2)
    R = ((0.0095 if W > 1200 else 0.0125) + 0.010 * r.random(n) ** 6) * (1.25 - 0.55 * life)
    cl = r.random(n) < 0.012
    R[cl] *= r.uniform(1.8, 4.2, cl.sum())
    m = Mat('gulal')
    q = m.mixc(m.noise(0.8, 4), tuple(c * 0.62 for c in color), color)
    cloud_points(P, R, m.done(m.mix(0.30, m.bsdf(q, 0.95, Sheen_Weight=0.3), m.n('BsdfTranslucent', Color=q))))


N = int(1.05e5 if W > 1200 else 4.2e4)
G = dict(
    m=(0.88, 0.008, 0.30),
    y=(1.0, 0.52, 0.010),
    c=(0.008, 0.46, 0.70),
    g=(0.22, 0.62, 0.025),
    v=(0.32, 0.035, 0.72),
    o=(1.0, 0.20, 0.012),
)
for src, vel, n, sp, c, sd in [
    ((-8.6, 0, -2.0), (8.0, -0.4, 4.3), 2.4, (2.2, 1.2, 1.9), 'm', 1),
    ((8.6, 0.4, -2.0), (-8.0, 0.2, 4.1), 2.4, (2.2, 1.2, 1.9), 'c', 2),
    ((-7.6, 0.8, 3.0), (6.4, 0.2, -0.6), 1.6, (1.8, 1.1, 1.5), 'y', 3),
    ((7.6, 0.8, 3.2), (-6.4, 0, -0.8), 1.6, (1.8, 1.1, 1.5), 'v', 4),
    ((-2.6, 1.0, -5.0), (1.0, 0.2, 6.6), 1.5, (1.8, 1.1, 1.4), 'o', 5),
    ((3.0, 1.0, -5.0), (-0.8, 0.2, 6.2), 1.4, (1.7, 1.1, 1.4), 'g', 6),
]:
    plume(src, vel, int(N * n), sp, G[c], sd)
for c in 'mycgvo':
    n = 260
    cloud_points(
        np.stack([rng.uniform(-8, 8, n), rng.uniform(-9, 3, n), rng.uniform(-4.4, 4.4, n)], -1),
        0.010 + 0.055 * rng.random(n) ** 7,
        one(lambda m: m.bsdf(G[c], 0.9), 'fleck'),
    )
sun((0.55, 0.62, -0.55), (1.0, 0.95, 0.88), 4.2 if DAY else 3.4, 0.05)
area((7, 6, 5), (0, 0, 0), (1.0, 0.86, 0.72), 900 if DAY else 1500, 3)
area((-8, 5, -1), (0, 0, 0), (1.0, 0.80, 0.86), 600 if DAY else 900, 3)
world((0.95, 0.90, 0.86) if DAY else (0.10, 0.085, 0.13), 1.0)
finish_scene(OUT)
