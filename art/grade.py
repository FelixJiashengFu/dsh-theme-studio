"""Develops a linear render into a PNG: bloom, filmic tone curve, vignette, and a trace of grain.

    python grade.py <base path> <exposure> <bloom threshold> <vignette> <dark|light>
"""
import sys

import numpy as np

from kit import bloom, finish

base, mode = sys.argv[1], sys.argv[5]
exposure, threshold, vignette = map(float, sys.argv[2:5])
image = np.load(base + '.npy')
scale = image.shape[1] / 1600
image = bloom(image, threshold, 0.55, [3 * scale, 11 * scale, 38 * scale, 95 * scale])
# Day pictures get a white point, so that paper and sky reach a clean white.
finish(image, base + '.png', exposure, vignette=vignette, sat=1.06, grain=0.004, white=1.5 if mode == 'light' else 0)
