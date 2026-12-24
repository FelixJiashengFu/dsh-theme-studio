"""Renders festival scenes, grades them, and writes PNG masters to art/out/.

    python art/render.py                        every scene, day and night
    python art/render.py christmas qixi --mode dark
    python art/render.py eid --size 800x450 --samples 20    a quick look

Run art/bake.py afterwards to turn the masters into the WebP files that ship.
"""
import argparse
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent

# Exposure, bloom threshold, and vignette for the night and day version of each scene.
GRADES = {
    'christmas': {'dark': (2.3, 0.9, 0.35), 'light': (1.0, 2.6, 0.08)},
    'spring-festival-2027': {'dark': (1.25, 1.6, 0.3), 'light': (0.88, 2.6, 0.06)},
    'lantern-festival': {'dark': (1.6, 1.4, 0.3), 'light': (0.95, 2.6, 0.08)},
    'new-year': {'dark': (1.5, 1.4, 0.3), 'light': (1.0, 2.4, 0.08)},
    'valentines-day': {'dark': (1.5, 1.5, 0.3), 'light': (0.9, 2.6, 0.08)},
    'carnival': {'dark': (1.35, 1.8, 0.35), 'light': (0.95, 2.8, 0.08)},
    'holi': {'dark': (1.2, 2.5, 0.2), 'light': (0.9, 3.0, 0.05)},
    'st-patricks-day': {'dark': (1.5, 1.6, 0.3), 'light': (0.9, 2.6, 0.08)},
    'eid': {'dark': (1.6, 1.2, 0.3), 'light': (0.9, 2.6, 0.08)},
    'nowruz': {'dark': (1.5, 1.6, 0.3), 'light': (0.85, 2.6, 0.08)},
    'easter': {'dark': (1.6, 1.6, 0.3), 'light': (0.85, 2.6, 0.08)},
    'songkran': {'dark': (1.5, 1.5, 0.3), 'light': (0.88, 2.6, 0.08)},
    'vesak': {'dark': (1.6, 1.4, 0.3), 'light': (0.9, 2.6, 0.08)},
    'dragon-boat': {'dark': (1.5, 1.6, 0.3), 'light': (0.9, 2.8, 0.08)},
    'midsummer': {'dark': (1.3, 1.8, 0.3), 'light': (0.95, 2.8, 0.08)},
    'inti-raymi': {'dark': (1.15, 2.0, 0.3), 'light': (0.88, 2.8, 0.08)},
    'qixi': {'dark': (1.25, 1.6, 0.3), 'light': (0.95, 2.6, 0.06)},
    'mid-autumn': {'dark': (1.6, 1.4, 0.3), 'light': (0.95, 2.6, 0.08)},
    'diwali': {'dark': (1.6, 1.4, 0.35), 'light': (0.85, 2.6, 0.08)},
    'halloween': {'dark': (1.6, 1.3, 0.35), 'light': (0.95, 2.6, 0.1)},
    'dia-de-muertos': {'dark': (1.6, 1.4, 0.35), 'light': (0.9, 2.6, 0.08)},
    'thanksgiving': {'dark': (1.5, 1.6, 0.3), 'light': (0.95, 2.6, 0.08)},
    'hanukkah': {'dark': (1.4, 1.4, 0.3), 'light': (0.9, 2.6, 0.08)},
    'kwanzaa': {'dark': (1.5, 1.6, 0.3), 'light': (0.95, 2.6, 0.08)},
}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('ids', nargs='*', metavar='id', help='festival preset IDs; all of them by default')
    parser.add_argument('--mode', choices=['dark', 'light'], help='render only the night or the day version')
    parser.add_argument('--size', default='2560x1440')
    parser.add_argument('--samples', default='56')
    options = parser.parse_args()
    unknown = set(options.ids) - set(GRADES)
    if unknown:
        parser.error(f'unknown festival: {", ".join(sorted(unknown))}')
    width, height = options.size.split('x')
    out = HERE / 'out'
    out.mkdir(exist_ok=True)
    for name in options.ids or GRADES:
        for mode in [options.mode] if options.mode else ['dark', 'light']:
            started = time.time()
            base = out / f'{name}-{mode}'
            scene = [sys.executable, HERE / 'scenes' / f'{name}.py', width, height, options.samples, base, mode]
            subprocess.run(scene, check=True, stdout=subprocess.DEVNULL)
            subprocess.run([sys.executable, HERE / 'grade.py', base, *map(str, GRADES[name][mode]), mode], check=True)
            for leftover in ('.npy', '.exr'):
                base.with_name(base.name + leftover).unlink(missing_ok=True)
            print(f'{base.name}.png  {time.time() - started:.0f} s', flush=True)


if __name__ == '__main__':
    main()
