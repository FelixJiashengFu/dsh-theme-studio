"""Turns graded masters into the artwork that ships.

    python art/bake.py <masters folder> <repository root> [festival id ...]

Reads <id>-<light|dark>.png and writes three files to assets/festivals/ for each:

  -home.webp   the full picture, for the Antigravity Home view
  -chat.webp   a soft, muted copy that keeps secondary text at 4.5:1 or better
  -card.webp   a small copy for the Studio shelf

The colors and measurements behind them go to src/festival-art.js.
"""

import io
import json
import re
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

AA = 4.5
HOME, CHAT, CARD = (2560, 1440), (1600, 900), (800, 450)
LIST_PRESETS = """
import('./src/festivals.js').then(({ FESTIVAL_PRESETS }) =>
  console.log(JSON.stringify(FESTIVAL_PRESETS.map(({ id, light, dark }) => ({ id, light, dark })))))
"""


def rgb(value):
    return np.array([int(value[i : i + 2], 16) for i in (1, 3, 5)], float) / 255


def luminance(color):
    linear = np.where(color <= 0.04045, color / 12.92, ((color + 0.055) / 1.055) ** 2.4)
    return linear @ np.array([0.2126, 0.7152, 0.0722])


def contrast(a, b):
    a, b = luminance(a), luminance(b)
    return (np.maximum(a, b) + 0.05) / (np.minimum(a, b) + 0.05)


def pixels(image):
    return np.asarray(image.convert('RGB'), float) / 255


def picture(array):
    return Image.fromarray((np.clip(array, 0, 1) * 255 + 0.5).astype(np.uint8))


def webp(image, quality, limit):
    """Encodes under `limit` KB; a million grains of powder need a lower quality than a clear sky."""
    while True:
        out = io.BytesIO()
        image.save(out, 'WEBP', quality=quality, method=6)
        if out.tell() <= limit * 1024 or quality <= 60:
            return out.getvalue()
        quality -= 4


def chat_art(master, canvas, muted):
    """Blurs, fades toward the canvas, clears the reading column, then pulls back every pixel that muted text cannot sit on."""
    art = pixels(master.resize(CHAT, Image.LANCZOS).filter(ImageFilter.GaussianBlur(5)))
    x = np.linspace(-1, 1, CHAT[0])[None, :, None]
    column = np.clip((np.abs(x) - 0.42) / 0.42, 0, 1)
    strength = 0.10 + 0.42 * column * column * (3 - 2 * column)
    keep = np.ones((CHAT[1], CHAT[0], 1))
    for _ in range(40):
        mixed = canvas + (art - canvas) * strength * keep
        # The margin above 4.5 absorbs the softening below and WebP rounding.
        weak = contrast(mixed, muted)[..., None] < AA + 0.25
        if not weak.any():
            break
        keep = np.where(weak, keep * 0.9, keep)
    return picture(mixed).filter(ImageFilter.GaussianBlur(3))


def home_opacity(home, canvas, ink):
    """Antigravity fades Home art from full strength at the top to nothing near the bottom.

    Picks the strongest opacity that keeps the greeting, which sits in the middle, at 4.5:1
    on 98% of the pixels behind it.
    """
    art = pixels(home)[::4, ::4]
    height, width = art.shape[:2]
    fade = np.clip((0.90 - np.linspace(0, 1, height)[:, None, None]) / 0.78, 0, 1)
    greeting = (slice(int(height * 0.38), int(height * 0.62)), slice(int(width * 0.28), int(width * 0.72)))
    for percent in range(95, 40, -5):
        shown = canvas + (art - canvas) * fade * percent / 100
        if np.quantile(contrast(shown[greeting], ink), 0.02) >= AA:
            return percent / 100
    return 0.4


def bake(source, folder, name, mode, tone):
    canvas, muted, ink = (rgb(tone[role]) for role in ('bg', 'muted', 'ink'))
    master = Image.open(source).convert('RGB')
    home = master if master.size == HOME else master.resize(HOME, Image.LANCZOS)
    files = {
        'home': webp(home, 88, 1100),
        'chat': webp(chat_art(master, canvas, muted), 84, 80),
        'card': webp(master.resize(CARD, Image.LANCZOS), 82, 120),
    }
    worst = contrast(pixels(Image.open(io.BytesIO(files['chat']))), muted).min()
    if worst < AA:
        raise SystemExit(f'{name}/{mode}: muted text falls to {worst:.2f}:1 on the chat art')
    for slot, data in files.items():
        (folder / f'{name}-{mode}-{slot}.webp').write_bytes(data)
    opacity = home_opacity(home, canvas, ink)
    sizes = '  '.join(f'{slot} {len(data) // 1024} KB' for slot, data in files.items())
    print(f'{name:22}{mode:6} {sizes}  chat text {worst:.2f}:1  home opacity {opacity}', flush=True)
    return name, mode, {'canvas': tone['bg'], 'muted': tone['muted'], 'opacity': opacity}


def main():
    masters, root, only = Path(sys.argv[1]), Path(sys.argv[2]).resolve(), set(sys.argv[3:])
    folder = root / 'assets/festivals'
    folder.mkdir(parents=True, exist_ok=True)
    listing = subprocess.run(['node', '-e', LIST_PRESETS], cwd=root, check=True, capture_output=True, text=True)
    presets = json.loads(listing.stdout)
    record_path = root / 'src/festival-art.js'
    record = {}
    if record_path.exists():
        record = json.loads(re.search(r'FESTIVAL_ART = (\{.*\});', record_path.read_text(), re.S)[1])

    jobs = [
        (masters / f"{preset['id']}-{mode}.png", folder, preset['id'], mode, preset[mode])
        for preset in presets
        for mode in ('light', 'dark')
        if not only or preset['id'] in only
    ]
    with ProcessPoolExecutor(3) as pool:
        for name, mode, measured in pool.map(bake, *zip(*[job for job in jobs if job[0].exists()])):
            record.setdefault(name, {})[mode] = measured

    order = [preset['id'] for preset in presets if preset['id'] in record]
    rows = ',\n'.join(f'  {json.dumps(name)}: {json.dumps(record[name])}' for name in order)
    record_path.write_text(
        '// Written by art/bake.py. For each picture: the canvas and secondary text color that\n'
        '// its Chat version was muted against, and the Home opacity that keeps the greeting at 4.5:1.\n'
        f'export const FESTIVAL_ART = {{\n{rows}\n}};\n'
    )


if __name__ == '__main__':
    main()
