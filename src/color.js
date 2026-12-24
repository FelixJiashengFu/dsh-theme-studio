export const PALETTE_SURFACES = ['bg', 'surface', 'raised', 'overlay', 'rail'];
export const PALETTE_ROLES = [
  'bg', 'surface', 'raised', 'overlay', 'rail', 'border', 'edge',
  'ink', 'muted', 'accent', 'success', 'warn', 'error',
];

export function validHex(value) {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);
}

export function normalizeHex(value, fallback = '#4176E6') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  const candidate = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return validHex(candidate) ? candidate.toUpperCase() : fallback;
}

export function hexChannels(hex) {
  return [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16));
}

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(channel => clampByte(channel).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function hexWithAlpha(hex, alpha) {
  const [r, g, b] = hexChannels(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${Number(clamped.toFixed(3))})`;
}

export function hexToHsl(hex) {
  const [r, g, b] = hexChannels(hex).map(channel => channel / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  if (delta === 0) return [0, 0, l];
  const s = delta / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === r) h = ((g - b) / delta) % 6;
  else if (max === g) h = (b - r) / delta + 2;
  else h = (r - g) / delta + 4;
  return [(h * 60 + 360) % 360, s, l];
}

export function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(1, s));
  const light = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function luminanceOf(hex) {
  const rgb = hexChannels(hex).map(channel => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

// WCAG 2.2 relative luminance for opaque sRGB: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
export function contrastRatio(a, b) {
  const first = luminanceOf(a);
  const second = luminanceOf(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export function wcagGrade(ratio) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  // 3:1 only satisfies WCAG AA for large text, so never label it as better than AA.
  if (ratio >= 3) return 'AA-L';
  return 'LOW';
}

export function blendHex(a, b, ratio) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const toward = hexChannels(b);
  return '#' + hexChannels(a).map((channel, index) =>
    Math.round(channel + (toward[index] - channel) * clamped).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function ensureContrast(seed, backgrounds, mode, minRatio = 4.5) {
  const toward = mode === 'light' ? '#000000' : '#FFFFFF';
  const levels = backgrounds.map(luminanceOf);
  const limit = mode === 'light'
    ? (Math.min(...levels) + 0.05) / minRatio - 0.05
    : minRatio * (Math.max(...levels) + 0.05) - 0.05;
  for (let step = 0; step <= 64; step++) {
    const candidate = blendHex(seed, toward, step / 64);
    const level = luminanceOf(candidate);
    if (mode === 'light' ? level <= limit : level >= limit) return candidate;
  }
  return toward;
}

export function tuneAccent(seed, palette, mode, minRatio = 4.5) {
  const onAccent = mode === 'light' ? '#FFFFFF' : '#000000';
  const surfaces = PALETTE_SURFACES.map(key => palette[key]);
  return ensureContrast(seed, [onAccent, ...surfaces], mode, minRatio);
}

export function accentHarmonies(seedHex, presetAccentHex) {
  const base = normalizeHex(seedHex ?? presetAccentHex ?? '#4176E6');
  const [h, s, l] = hexToHsl(base);
  const sat = s < 0.14 ? 0.56 : Math.max(0.42, Math.min(0.82, s));
  const light = Math.max(0.38, Math.min(0.56, l));
  const candidates = [
    presetAccentHex ? normalizeHex(presetAccentHex) : null,
    hslToHex(h + 28, sat, light),
    hslToHex(h - 32, sat, light),
    hslToHex(h + 180, sat, light),
    hslToHex(h + 145, sat, light),
    hslToHex(h + 215, sat, light),
    '#2E6CE6',
    '#0E7A6B',
    '#B5492B',
    '#7D3C98',
  ].filter(Boolean);
  return [...new Set(candidates)].slice(0, 7);
}

export function applySurfaceTransforms(basePalette, mode, options = {}) {
  const { surfaceTint = 'balanced', contrast = 'standard', sidebarStyle = 'tinted' } = options;
  if (surfaceTint === 'balanced' && contrast === 'standard' && sidebarStyle === 'tinted') {
    return basePalette;
  }
  const neutralLight = { bg: '#FFFFFF', surface: '#FBFBFD', raised: '#F1F3F6', overlay: '#FFFFFF', rail: '#F5F6F8', border: '#DFE3E8', edge: '#A8B0BA' };
  const neutralDark = { bg: '#151517', surface: '#202023', raised: '#2A2A2E', overlay: '#323237', rail: '#1A1A1D', border: '#383A40', edge: '#666B75' };
  const neutral = mode === 'light' ? neutralLight : neutralDark;
  const next = { ...basePalette };

  if (surfaceTint === 'neutral' || surfaceTint === 'subtle') {
    const pull = surfaceTint === 'neutral' ? 0.68 : 0.38;
    for (const key of ['bg', 'surface', 'raised', 'overlay', 'rail', 'border', 'edge']) {
      // Preserve true OLED black when canvas is already pure black.
      if (mode === 'dark' && basePalette[key] === '#000000' && (key === 'bg' || key === 'rail')) continue;
      next[key] = blendHex(basePalette[key], neutral[key], pull);
    }
  } else if (surfaceTint === 'vivid') {
    for (const key of PALETTE_SURFACES) {
      if (mode === 'dark' && basePalette[key] === '#000000') continue;
      const [h, s, l] = hexToHsl(basePalette[key]);
      const boostS = s > 0.02 ? Math.min(0.88, s * 1.32 + 0.06) : s;
      const candidate = hslToHex(h, boostS, l);
      const lum = luminanceOf(candidate);
      if (mode === 'light' ? lum > 0.54 : lum < 0.14) next[key] = candidate;
    }
  }

  if (sidebarStyle === 'matched') {
    next.rail = next.bg;
  } else if (sidebarStyle === 'elevated') {
    next.rail = mode === 'light'
      ? blendHex(next.rail, '#000000', 0.06)
      : blendHex(next.rail, '#FFFFFF', 0.05);
  }

  const surfaces = PALETTE_SURFACES.map(key => next[key]);
  const textTarget = contrast === 'high' ? 7 : 4.5;
  const accentTarget = contrast === 'high' ? 5.5 : 4.5;
  next.ink = ensureContrast(next.ink, surfaces, mode, textTarget);
  next.muted = ensureContrast(next.muted, surfaces, mode, textTarget);
  next.accent = tuneAccent(next.accent, next, mode, accentTarget);
  next.success = ensureContrast(next.success, [next.bg, next.surface], mode, contrast === 'high' ? 5.5 : 4.5);
  next.warn = ensureContrast(next.warn, [next.bg, next.surface], mode, contrast === 'high' ? 5.5 : 4.5);
  next.error = ensureContrast(next.error, [next.bg, next.surface], mode, contrast === 'high' ? 5.5 : 4.5);

  if (contrast === 'high') {
    next.border = blendHex(next.border, next.ink, 0.34);
    next.edge = blendHex(next.edge, next.ink, 0.45);
  }
  return next;
}

function synthesizeModePalette(bgSeed, accentSeed, mode) {
  const [rawH, rawS, rawL] = hexToHsl(normalizeHex(bgSeed, mode === 'light' ? '#F6F4EF' : '#161922'));
  const pureOled = mode === 'dark' && normalizeHex(bgSeed) === '#000000';
  const sat = pureOled ? 0 : Math.min(mode === 'light' ? 0.52 : 0.48, rawS);
  const bgL = mode === 'light'
    ? Math.max(0.89, Math.min(0.97, rawL))
    : (pureOled ? 0 : Math.max(0.07, Math.min(0.14, rawL)));

  const bg = pureOled ? '#000000' : hslToHex(rawH, sat, bgL);
  const surface = pureOled
    ? '#0C0D12'
    : hslToHex(rawH, sat * (mode === 'light' ? 0.85 : 0.96), mode === 'light' ? Math.min(0.99, bgL + 0.03) : Math.min(0.18, bgL + 0.04));
  const raised = pureOled
    ? '#161822'
    : hslToHex(rawH, Math.min(0.56, sat * 1.04), mode === 'light' ? Math.max(0.83, bgL - 0.05) : Math.min(0.24, bgL + 0.08));
  const overlay = pureOled
    ? '#1E2130'
    : hslToHex(rawH, sat * 0.9, mode === 'light' ? Math.min(0.995, bgL + 0.045) : Math.min(0.27, bgL + 0.11));
  const rail = pureOled
    ? '#000000'
    : hslToHex(rawH, Math.min(0.55, sat * 1.06), mode === 'light' ? Math.max(0.81, bgL - 0.075) : Math.min(0.16, bgL + 0.02));

  const border = hslToHex(rawH, Math.min(0.42, sat * 0.85 + 0.05), mode === 'light' ? 0.76 : 0.3);
  const edge = hslToHex(rawH, Math.min(0.45, sat * 0.9 + 0.08), mode === 'light' ? 0.54 : 0.48);

  const surfaces = [bg, surface, raised, overlay, rail];
  const inkBase = hslToHex(rawH, Math.min(0.32, sat * 0.7), mode === 'light' ? 0.14 : 0.94);
  const mutedBase = hslToHex(rawH, Math.min(0.24, sat * 0.55), mode === 'light' ? 0.34 : 0.76);
  const ink = ensureContrast(inkBase, surfaces, mode, 7);
  const muted = ensureContrast(mutedBase, surfaces, mode, 4.8);

  const tempPalette = { bg, surface, raised, overlay, rail };
  const accent = tuneAccent(normalizeHex(accentSeed, mode === 'light' ? '#2A5BD7' : '#8DB4FF'), tempPalette, mode, 4.6);
  const success = ensureContrast(mode === 'light' ? '#1E6B47' : '#7ADCA8', [bg, surface], mode, 4.6);
  const warn = ensureContrast(mode === 'light' ? '#84540A' : '#F4C96B', [bg, surface], mode, 4.6);
  const error = ensureContrast(mode === 'light' ? '#AE293B' : '#FF949A', [bg, surface], mode, 4.6);

  return { bg, surface, raised, overlay, rail, border, edge, ink, muted, accent, success, warn, error };
}

export function synthesizeCustomPalette({ lightBg = '#F6F4EE', darkBg = '#161A24', accent = '#3B6BE8' } = {}) {
  const seed = {
    lightBg: normalizeHex(lightBg, '#F6F4EE'),
    darkBg: normalizeHex(darkBg, '#161A24'),
    accent: normalizeHex(accent, '#3B6BE8'),
  };
  return {
    seed,
    light: synthesizeModePalette(seed.lightBg, seed.accent, 'light'),
    dark: synthesizeModePalette(seed.darkBg, seed.accent, 'dark'),
  };
}

export function deriveShikiTokens(palette, mode, codeBg, style = 'harmonized') {
  const [accentH, accentS] = hexToHsl(palette.accent);
  const isLight = mode === 'light';
  const sat = style === 'vivid' ? (isLight ? 0.78 : 0.85) : style === 'minimal' ? 0.18 : Math.max(0.45, Math.min(0.76, accentS * 0.85 + 0.2));
  const lum = isLight ? 0.36 : 0.74;
  const pick = (hue, s = sat, l = lum, minRatio = 4.5) => ensureContrast(hslToHex(hue, s, l), [codeBg], mode, minRatio);

  if (style === 'minimal') {
    return {
      constant: ensureContrast(palette.accent, [codeBg], mode, 4.5),
      string: ensureContrast(blendHex(palette.ink, palette.success, 0.52), [codeBg], mode, 4.5),
      comment: ensureContrast(palette.muted, [codeBg], mode, 4.5),
      keyword: ensureContrast(palette.accent, [codeBg], mode, 4.5),
      parameter: ensureContrast(blendHex(palette.ink, palette.warn, 0.45), [codeBg], mode, 4.5),
      function: ensureContrast(palette.ink, [codeBg], mode, 4.5),
      stringExpression: ensureContrast(blendHex(palette.ink, palette.success, 0.62), [codeBg], mode, 4.5),
      punctuation: ensureContrast(palette.muted, [codeBg], mode, 4.5),
      link: ensureContrast(palette.accent, [codeBg], mode, 4.5),
    };
  }

  return {
    constant: pick(accentH + 195),
    string: ensureContrast(palette.success, [codeBg], mode, 4.5),
    comment: ensureContrast(palette.muted, [codeBg], mode, 4.5),
    keyword: ensureContrast(palette.accent, [codeBg], mode, 4.5),
    parameter: ensureContrast(palette.warn, [codeBg], mode, 4.5),
    function: pick(accentH + 45),
    stringExpression: ensureContrast(blendHex(palette.success, palette.accent, 0.22), [codeBg], mode, 4.5),
    punctuation: ensureContrast(blendHex(palette.ink, palette.muted, 0.55), [codeBg], mode, 4.5),
    link: pick(accentH + 160),
  };
}
