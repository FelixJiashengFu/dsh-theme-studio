import {
  PALETTE_SURFACES, blendHex, ensureContrast, hexToHsl, hslToHex, luminanceOf, synthesizeCustomPalette, tuneAccent,
} from './color.js';
import { hashText } from './hash.js';

/** Antigravity theme files are JSONC: drop comments and trailing commas outside strings. */
export function stripJsonComments(text) {
  return text
    .replace(/("(?:\\.|[^"\\])*")|\/\/[^\n\r]*|\/\*[\s\S]*?\*\//g, (_match, string) => string ?? '')
    .replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (_match, string) => string ?? '');
}

/** Reads #rgb, #rrggbb, or #rrggbbaa, flattening transparency onto an opaque backdrop. */
function opaqueHex(value, backdrop) {
  const match = typeof value === 'string' && value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (!match) return null;
  const digits = match[1].length === 3 ? [...match[1]].map(digit => digit + digit).join('') : match[1];
  const color = `#${digits.slice(0, 6).toUpperCase()}`;
  if (digits.length === 6) return color;
  return backdrop ? blendHex(backdrop, color, Number.parseInt(digits.slice(6), 16) / 255) : null;
}

// The CLI matches keys without regard to case, underscores, hyphens, or spaces.
function looseMap(object) {
  return new Map(Object.entries(object).map(([key, value]) => [key.toLowerCase().replace(/[_\-\s]/g, ''), value]));
}

function readAppTheme({ label, id, mode, seeds }) {
  const color = (key, backdrop) => opaqueHex(seeds[key], backdrop);
  const bg = color('background');
  return {
    name: label ?? id, mode, bg, ink: color('foreground'), accent: color('primary'),
    surface: color('card', bg), raised: color('cardStrong', bg), rail: color('sidebar', bg),
    border: color('border', bg), edge: color('borderStrong', bg),
    success: color('success', bg), warn: color('warning', bg), error: color('error', bg),
  };
}

function readCliTheme({ name, light, colors, overrides }) {
  const map = looseMap(colors ?? overrides);
  const color = (backdrop, ...keys) => {
    for (const key of keys) {
      const found = opaqueHex(map.get(key), backdrop);
      if (found) return found;
    }
    return null;
  };
  const bg = color(null, 'bg', 'background');
  return {
    name, mode: typeof light === 'boolean' ? (light ? 'light' : 'dark') : undefined, bg,
    ink: color(bg, 'fg', 'foreground', 'text'), muted: color(bg, 'mutedfg', 'muted'), accent: color(bg, 'accent', 'primary'),
    raised: color(bg, 'hoverbg', 'hover'), edge: color(bg, 'border'),
    success: color(bg, 'agentfg', 'agent', 'success'), warn: color(bg, 'warningfg', 'warning'), error: color(bg, 'errorfg', 'error'),
  };
}

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function isAntigravityTheme(parsed) {
  return isObject(parsed) && (isObject(parsed.seeds) || isObject(parsed.colors) || isObject(parsed.overrides));
}

/**
 * Converts one Antigravity App or CLI theme into Studio's 13 roles. Files carry a
 * single mode, so the other one is synthesized until its counterpart is imported.
 * Returns null unless canvas, text, and accent are all plain hex colors.
 */
export function paletteFromAntigravity(parsed) {
  const read = isObject(parsed.seeds) ? readAppTheme(parsed) : readCliTheme(parsed);
  const { bg, ink, accent } = read;
  if (!bg || !ink || !accent) return null;
  const level = luminanceOf(bg);
  const mode = level > 0.18 ? 'light' : 'dark';
  if (read.mode && read.mode !== mode) return null;

  const [hue, saturation] = hexToHsl(bg);
  const seed = {
    lightBg: mode === 'light' ? bg : hslToHex(hue, Math.min(0.4, saturation), 0.95),
    darkBg: mode === 'dark' ? bg : hslToHex(hue, Math.min(0.36, saturation), 0.1),
    accent,
  };
  const synthesized = synthesizeCustomPalette(seed);
  const base = synthesized[mode];
  const palette = { ...base, bg };
  for (const role of ['surface', 'raised', 'rail', 'border', 'edge']) palette[role] = read[role] ?? base[role];
  palette.overlay = read.surface ?? base.overlay;

  const surfaces = PALETTE_SURFACES.map(role => palette[role]);
  palette.ink = ensureContrast(ink, surfaces, mode, 4.5);
  palette.muted = ensureContrast(read.muted ?? blendHex(ink, bg, 0.3), surfaces, mode, 4.5);
  palette.accent = tuneAccent(accent, palette, mode);
  for (const role of ['success', 'warn', 'error']) {
    palette[role] = ensureContrast(read[role] ?? base[role], [palette.bg, palette.surface], mode, 4.5);
  }

  const name = String(read.name ?? '').replace(/[\s·(-]*\b(light|dark)\b\)?\s*$/i, '').trim() || 'Antigravity';
  return {
    id: `custom-ag${hashText(name.toLowerCase()).toString(36)}`,
    name, mode, seed, light: synthesized.light, dark: synthesized.dark, [mode]: palette,
  };
}
