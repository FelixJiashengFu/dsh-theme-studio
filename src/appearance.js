import { normalizeChoice, presetFor } from './state.js';

export const PACKAGE_ID = '@local/theme-studio';
export const MODES = ['light', 'dark'];
const paletteSurfaces = ['bg', 'surface', 'raised', 'overlay', 'rail'];

// CSS aliases in the rc.4 theme sheet and layout sidebar. No selectors into a plugin or slot.
const colorAliases = {
  '--dsw-alias-bg-base': 'bg',
  '--dsw-alias-bg-layer-1': 'surface',
  '--dsw-alias-bg-layer-2': 'raised',
  '--dsw-alias-bg-layer-3': 'overlay',
  '--dsw-alias-bg-overlay': 'overlay',
  '--dsw-alias-border-l1': 'border',
  '--dsw-alias-border-l2': 'border',
  '--dsw-alias-border-l3': 'border',
  '--dsw-alias-border-l4': 'edge',
  '--dsw-alias-label-primary': 'ink',
  '--dsw-alias-label-secondary': 'muted',
  '--dsw-alias-state-success-primary': 'success',
  '--dsw-alias-state-warn-primary': 'warn',
  '--dsw-alias-state-error-primary': 'error',
  '--dsw-alias-state-idle-primary': 'muted',
  '--dsw-specific-sidebar-fill': 'rail',
};

const accentAliases = {
  '--dsw-alias-brand-primary': 'accent',
  '--dsw-alias-brand-text': 'accent',
  '--dsw-focus-ring-color': 'accent',
  '--dsw-alias-label-primary-foreground': 'onAccent',
  '--dsw-alias-button-primary-hover': 'accentHover',
};

const radiusScales = {
  square: [0, 0, 0, 0, 0, 0],
  soft: [3, 6, 9, 12, 16, 21],
  round: [8, 14, 20, 24, 30, 36],
};
const radiusNames = ['xs', 'sm', 'md', 'lg', 'xl', 'panel'];

function hexChannels(hex) {
  return [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16));
}

function luminanceOf(hex) {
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

function blendHex(a, b, ratio) {
  const toward = hexChannels(b);
  return '#' + hexChannels(a).map((channel, index) =>
    Math.round(channel + (toward[index] - channel) * ratio).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function tuneAccent(seed, palette, mode) {
  const onAccent = mode === 'light' ? '#FFFFFF' : '#000000';
  const toward = mode === 'light' ? '#000000' : '#FFFFFF';
  const backgrounds = [luminanceOf(onAccent), ...paletteSurfaces.map(key => luminanceOf(palette[key]))];
  const limit = mode === 'light'
    ? (Math.min(...backgrounds) + 0.05) / 4.5 - 0.05
    : 4.5 * (Math.max(...backgrounds) + 0.05) - 0.05;
  // Keep as much of the requested sRGB color as possible, darkening/lightening in small steps only as needed.
  for (let step = 0; step <= 32; step++) {
    const candidate = blendHex(seed, toward, step / 32);
    const level = luminanceOf(candidate);
    if (mode === 'light' ? level <= limit : level >= limit) return candidate;
  }
  return toward;
}

export function previewPalette(value, mode) {
  const choice = normalizeChoice(value);
  const palette = presetFor(choice.id)[mode];
  const onAccent = mode === 'light' ? '#FFFFFF' : '#000000';
  const accent = choice.accent ? tuneAccent(choice.accent, palette, mode) : palette.accent;
  const accentHover = blendHex(accent, mode === 'light' ? '#000000' : '#FFFFFF', 0.12);
  return { ...palette, accent, accentHover, onAccent };
}

export function resolvedRadius(choice) {
  return choice.radius === 'auto' && choice.id === 'pixel' ? 'square' : choice.radius;
}

function structureCss(choice) {
  const scale = radiusScales[resolvedRadius(choice)];
  const declarations = scale ? scale.map((value, index) => `--dsw-radius-${radiusNames[index]}:${value}px;`) : [];
  if (choice.id === 'pixel') {
    declarations.push('--dsw-font-family: ui-monospace, Menlo, Consolas, monospace;');
  }
  if (!declarations.length) return '';
  const pixelShadow = choice.id === 'pixel'
    ? '\nbody :is(dialog[open], [data-menu-material]) { box-shadow: 4px 4px 0 var(--dsw-alias-border-l4); }'
    : '';
  return `body { ${declarations.join(' ')} }${pixelShadow}`;
}

export function appearanceFor(value) {
  const choice = normalizeChoice(value);
  const colored = choice.id !== 'default';
  const css = structureCss(choice);
  if (!colored && !choice.accent) return { tokens: null, css };
  const light = previewPalette(choice, 'light');
  const dark = previewPalette(choice, 'dark');
  const aliases = colored ? { ...colorAliases, ...accentAliases } : accentAliases;
  const tokens = Object.fromEntries(Object.entries(aliases).map(([token, role]) => [token, { light: light[role], dark: dark[role] }]));
  if (colored) {
    // The Desktop windowed sidebar uses tint and washes, not the web sidebar's fill token.
    tokens['--dsw-specific-sidebar-tint'] = { light: light.rail, dark: dark.rail };
    for (const layer of ['top', 'top-clear', 'bottom-clear', 'bottom']) {
      tokens[`--dsw-specific-sidebar-wash-${layer}`] = { light: 'transparent', dark: 'transparent' };
    }
  }
  return { tokens, css };
}

/** Keeps the previous layer in place if the service rejects a new layer. */
export function createAppearanceRuntime(theme, setCss) {
  let removeLayer;
  let previousChoice;
  let previousCss = '';
  return {
    render(value) {
      const choice = normalizeChoice(value);
      const needsColor = previousChoice?.id !== choice.id || previousChoice?.accent !== choice.accent;
      const { tokens, css } = appearanceFor(choice);
      if (css !== previousCss) setCss(css);
      try {
        if (needsColor) {
          if (tokens) removeLayer = theme.overrideTokens(PACKAGE_ID, tokens);
          else if (removeLayer) { removeLayer(); removeLayer = undefined; }
        }
      } catch (error) {
        if (css !== previousCss) setCss(previousCss);
        throw error;
      }
      previousCss = css;
      previousChoice = choice;
    },
    dispose() {
      try { removeLayer?.(); }
      finally {
        removeLayer = undefined;
        previousCss = '';
        previousChoice = undefined;
        setCss('');
      }
    },
  };
}
