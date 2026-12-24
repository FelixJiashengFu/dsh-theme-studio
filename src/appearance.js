import {
  PALETTE_SURFACES, applySurfaceTransforms, blendHex, contrastRatio, deriveShikiTokens,
  ensureContrast, hexWithAlpha, tuneAccent, wcagGrade,
} from './color.js';
import { normalizeChoice, presetFor } from './state.js';

export const PACKAGE_ID = '@local/theme-studio';
export const MODES = ['light', 'dark'];

// Official DSH --dsw-* tokens from design-platform.css & base.css, checked against
// 0.3.0-rc.4 and 0.4.0-alpha.1.
// Every token carries both light and dark values via ctx.theme.overrideTokens.
const fullSurfaceAliases = {
  '--dsw-alias-bg-base': 'bg',
  '--dsw-alias-bg-layer-1': 'surface',
  '--dsw-alias-bg-layer-2': 'raised',
  '--dsw-alias-bg-layer-3': 'overlay',
  '--dsw-alias-bg-overlay': 'overlay',
  '--dsw-alias-bg-module-platform': 'raised',
  '--dsw-alias-bg-multi-select': 'accentSoft',
  '--dsw-alias-card-fill': 'surface',
  '--dsw-alias-card-fill-hover': 'raised',
  '--dsw-alias-card-tile-fill': 'cardTile',
  '--dsw-alias-settings-card-fill': 'surface',
  '--dsw-alias-settings-card-stroke': 'border',
  '--dsw-alias-border-l1': 'borderSoft',
  '--dsw-alias-border-l2': 'border',
  '--dsw-alias-border-l2-darkmode-thin': 'borderSoft',
  '--dsw-alias-border-l3': 'border',
  '--dsw-alias-border-l4': 'edge',
  '--dsw-alias-label-primary': 'ink',
  '--dsw-alias-label-primary-bluish': 'ink',
  '--dsw-alias-label-primary-dimmed': 'inkDimmed',
  '--dsw-alias-label-secondary': 'muted',
  '--dsw-alias-label-tertiary': 'muted',
  '--dsw-alias-label-caption': 'muted',
  '--dsw-alias-menu-icon': 'ink',
  '--dsw-alias-interactive-bg-hover': 'hoverBg',
  '--dsw-alias-interactive-bg-active': 'activeBg',
  '--dsw-alias-interactive-bg-hover-solid': 'raised',
  '--dsw-alias-turn-trigger-bg': 'surface',
  '--dsw-alias-turn-trigger-bg-hover': 'raised',
  '--dsw-alias-button-elevated-fill': 'surface',
  '--dsw-alias-button-floating-fill': 'surface',
  '--dsw-alias-button-floating-hover': 'raised',
  '--dsw-alias-button-primary-dimmed': 'raised',
  '--dsw-alias-markdown-code-block': 'codeBg',
  '--dsw-alias-markdown-code-block-banner': 'codeBanner',
  '--dsw-alias-markdown-inline-code': 'inlineCodeBg',
  '--dsw-alias-markdown-tag': 'raised',
  '--dsw-alias-markdown-code-segment-selected': 'surface',
  '--dsw-alias-markdown-code-segment-unselected': 'raised',
  '--dsw-alias-scrollbar-bg-l1': 'scrollThumb',
  '--dsw-alias-scrollbar-bg-l2': 'scrollThumb',
  '--dsw-alias-scrollbar-hover-l1': 'scrollHover',
  '--dsw-alias-scrollbar-hover-l2': 'scrollHover',
  '--dsw-alias-state-success-primary': 'success',
  '--dsw-alias-state-success-secondary': 'success',
  '--dsw-alias-state-success-tertiary': 'successSoft',
  '--dsw-alias-state-warn-primary': 'warn',
  '--dsw-alias-state-warn-secondary': 'warn',
  '--dsw-alias-state-warn-tertiary': 'warnSoft',
  '--dsw-alias-state-warn-label': 'warn',
  '--dsw-alias-state-error-primary': 'error',
  '--dsw-alias-state-error-secondary': 'error',
  '--dsw-alias-state-idle-primary': 'muted',
  '--dsw-alias-toast-bg': 'toastBg',
  '--dsw-alias-toast-label': 'toastLabel',
  '--dsw-alias-toast-action': 'toastAction',
  '--dsw-alias-tooltip-bg': 'toastBg',
  '--dsw-alias-tooltip-label': 'toastLabel',
  '--dsw-specific-bubble': 'bubble',
  '--dsw-specific-bubble-highlight': 'bubbleHighlight',
  '--dsw-specific-input-major': 'surface',
  '--dsw-specific-login-input': 'surface',
  '--dsw-specific-selector': 'raised',
  '--dsw-specific-tip': 'raised',
  '--dsw-menu-surface-fill': 'menuSurface',
  '--dsw-specific-menu': 'menuSurface',
  '--dsw-alias-menu-group-header-fill': 'overlay',
  '--dsw-specific-sidebar-fill': 'rail',
  '--dsw-specific-sidebar-tint': 'rail',
  '--dsw-specific-sidebar-nav-item-active': 'sidebarActive',
  '--dsw-specific-sidebar-glass-fill': 'sidebarGlass',
  '--dsw-specific-sidebar-glass-hover': 'sidebarGlassHover',
  '--dsw-specific-sidebar-glass-collapsed-hover': 'hoverBg',

  // Diffs, hover cards, JSON trees, loading states, and illustrations. Each one
  // is both declared and consumed by the DSH client.
  '--dsw-alias-bg-skeleton': 'skeleton',
  '--dsw-alias-bg-mask-drop': 'dropMask',
  '--dsw-alias-bg-document-preview': 'documentBg',
  '--dsw-alias-label-document-preview': 'muted',
  '--dsw-alias-label-dimmed': 'inkFaint',
  '--dsw-alias-label-primary-inverted': 'bg',
  '--dsw-alias-label-shimmer': 'shimmer',
  '--dsw-alias-button-contrast-fill': 'ink',
  '--dsw-alias-interactive-bg-hover-danger': 'dangerHover',
  '--dsw-alias-file-diff-added-bg': 'diffAddedBg',
  '--dsw-alias-file-diff-added-gutter': 'diffAddedGutter',
  '--dsw-alias-file-diff-added-marker': 'success',
  '--dsw-alias-file-diff-deleted-bg': 'diffDeletedBg',
  '--dsw-alias-file-diff-deleted-gutter': 'diffDeletedGutter',
  '--dsw-alias-file-diff-deleted-marker': 'error',
  '--dsw-alias-code-diff-added': 'codeDiffAdded',
  '--dsw-alias-code-diff-deleted': 'codeDiffDeleted',
  '--dsw-alias-hovercard-bg': 'toastBg',
  '--dsw-alias-hovercard-label-primary': 'toastLabel',
  '--dsw-alias-hovercard-label-secondary': 'hovercardMuted',
  '--dsw-alias-hovercard-label-tertiary': 'hovercardMuted',
  '--dsw-alias-hovercard-state-done': 'hovercardDone',
  '--dsw-alias-hovercard-state-error': 'hovercardError',
  '--dsw-alias-illustration-background': 'raised',
  '--dsw-alias-illustration-surface': 'artSurface',
  '--dsw-alias-illustration-backing': 'artBacking',
  '--dsw-alias-illustration-detail': 'artDetail',
  '--dsw-specific-file-upload-track': 'hoverBg',
};

const accentAliases = {
  '--dsw-alias-brand-primary': 'accent',
  '--dsw-alias-brand-text': 'accent',
  '--dsw-alias-brand-primary-invert': 'accent',
  '--dsw-alias-link': 'accent',
  '--dsw-focus-ring-color': 'accent',
  '--dsw-alias-label-primary-foreground': 'onAccent',
  '--dsw-alias-label-on-color': 'onAccent',
  '--dsw-alias-button-primary-fill': 'accent',
  '--dsw-alias-button-primary-hover': 'accentHover',
  '--dsw-alias-button-info-fill': 'accent',
  '--dsw-alias-button-info-hover': 'accentHover',
  '--dsw-alias-button-ghost-active-border': 'accent',
  '--dsw-alias-button-ghost-active-fill': 'accentSoft',
  '--dsw-alias-button-ghost-active-hover': 'accentMid',
  '--dsw-alias-border-selected': 'accent',
  '--dsw-alias-appearance-selected-border': 'accent',
  '--dsw-alias-appearance-selected-fill': 'accentSoft',
  '--dsw-alias-interactive-bg-hover-accent': 'accentSoft',
  '--dsw-alias-markdown-citation': 'accentSoft',
  '--dsw-alias-state-business-primary': 'accent',
  '--dsw-alias-state-business-tertiary': 'accentSoft',
  '--dsw-alias-trajectory-accent': 'accent',
  '--dsw-specific-sidebar-nav-item-active-accent': 'accentSoft',
  '--dsw-alias-brand-primary-new-colorprimary-new-color': 'accent',
  '--dsw-specific-sidebar-right-flash': 'accent',
  '--dsw-alias-bg-document-selection': 'selection',
  '--dsw-alias-label-deep-diving': 'accent',
  '--dsw-alias-label-deep-diving-shimmer': 'accentFaint',
  '--dsw-alias-chart-messages': 'accent',
};

const shikiAliases = {
  '--shiki-token-constant': 'constant',
  '--shiki-token-string': 'string',
  '--shiki-token-comment': 'comment',
  '--shiki-token-keyword': 'keyword',
  '--shiki-token-parameter': 'parameter',
  '--shiki-token-function': 'function',
  '--shiki-token-string-expression': 'stringExpression',
  '--shiki-token-punctuation': 'punctuation',
  '--shiki-token-link': 'link',
  '--dsw-alias-json-tree-property': 'keyword',
  '--dsw-alias-json-tree-string': 'string',
  '--dsw-alias-json-tree-number': 'constant',
  '--dsw-alias-json-tree-keyword': 'function',
  '--dsw-alias-json-tree-punctuation': 'punctuation',
  '--dsw-alias-json-tree-icon': 'comment',
  '--dsw-alias-chart-tools': 'constant',
  '--dsw-alias-chart-system': 'comment',
  '--dsw-alias-state-done-primary': 'constant',
};

const radiusScales = {
  square: [0, 0, 0, 0, 0, 0],
  soft: [3, 6, 9, 12, 16, 21],
  round: [8, 14, 20, 24, 30, 36],
};
const radiusNames = ['xs', 'sm', 'md', 'lg', 'xl', 'panel'];

const cornerShapes = {
  smooth: 'superellipse(1.5)',
  squircle: 'superellipse(2)',
  bevel: 'bevel',
};

const fontStacks = {
  sans: '"Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  serif: '"Iowan Old Style", "Palatino Linotype", Georgia, "Songti SC", "Noto Serif CJK SC", serif',
  mono: 'ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace',
};

export function modePresetId(choice, mode) {
  return mode === 'dark' && choice.darkId ? choice.darkId : choice.id;
}

export function resolvedCodeTheme(choice) {
  if (choice.codeTheme !== 'auto') return choice.codeTheme;
  return (choice.id !== 'default' || choice.darkId !== null) ? 'harmonized' : 'auto';
}

export function previewPalette(value, mode, customThemes = []) {
  const choice = normalizeChoice(value, customThemes);
  const preset = presetFor(modePresetId(choice, mode), customThemes);
  const transformed = applySurfaceTransforms(preset[mode], mode, choice);
  const onAccent = mode === 'light' ? '#FFFFFF' : '#000000';
  const accentMin = choice.contrast === 'high' ? 5.5 : 4.5;
  const accent = choice.accent ? tuneAccent(choice.accent, transformed, mode, accentMin) : transformed.accent;
  const accentHover = blendHex(accent, mode === 'light' ? '#000000' : '#FFFFFF', 0.12);
  const isLight = mode === 'light';
  const codeBg = blendHex(transformed.surface, transformed.bg, isLight ? 0.52 : 0.65);
  const codeStyle = resolvedCodeTheme(choice);
  const shiki = deriveShikiTokens({ ...transformed, accent }, mode, codeBg, codeStyle === 'auto' ? 'harmonized' : codeStyle);
  // DSH paints toasts and hover cards as dark plates in both modes.
  const toastBg = isLight ? transformed.ink : transformed.overlay;
  const toastLabel = isLight ? transformed.bg : transformed.ink;
  const onPlate = (color, amount) => ensureContrast(blendHex(color, '#FFFFFF', amount), [toastBg], 'dark', 4.5);

  return {
    ...transformed,
    accent,
    accentHover,
    onAccent,
    accentSoft: hexWithAlpha(accent, isLight ? 0.12 : 0.2),
    accentMid: hexWithAlpha(accent, isLight ? 0.2 : 0.3),
    borderSoft: hexWithAlpha(transformed.border, isLight ? 0.58 : 0.52),
    inkDimmed: blendHex(transformed.ink, transformed.muted, 0.28),
    hoverBg: hexWithAlpha(transformed.ink, isLight ? 0.06 : 0.09),
    activeBg: hexWithAlpha(transformed.ink, isLight ? 0.11 : 0.16),
    bubble: blendHex(transformed.raised, accent, isLight ? 0.08 : 0.11),
    bubbleHighlight: blendHex(transformed.raised, accent, isLight ? 0.18 : 0.22),
    codeBg,
    codeBanner: blendHex(transformed.raised, transformed.surface, 0.45),
    inlineCodeBg: blendHex(transformed.raised, transformed.bg, 0.35),
    menuSurface: hexWithAlpha(transformed.overlay, isLight ? 0.94 : 0.92),
    cardTile: hexWithAlpha(transformed.surface, isLight ? 0.72 : 0.58),
    sidebarActive: blendHex(transformed.surface, accent, isLight ? 0.08 : 0.14),
    sidebarGlass: hexWithAlpha(transformed.surface, isLight ? 0.64 : 0.24),
    sidebarGlassHover: hexWithAlpha(transformed.surface, isLight ? 0.84 : 0.34),
    scrollThumb: blendHex(transformed.edge, transformed.border, 0.45),
    scrollHover: transformed.edge,
    successSoft: blendHex(transformed.bg, transformed.success, isLight ? 0.12 : 0.18),
    warnSoft: blendHex(transformed.bg, transformed.warn, isLight ? 0.14 : 0.2),
    toastBg,
    toastLabel,
    toastAction: isLight ? blendHex(accent, '#FFFFFF', 0.44) : accent,
    skeleton: hexWithAlpha(transformed.ink, isLight ? 0.06 : 0.1),
    dropMask: hexWithAlpha(transformed.bg, 0.7),
    documentBg: blendHex(transformed.bg, transformed.raised, 0.5),
    inkFaint: blendHex(transformed.muted, transformed.bg, 0.5),
    shimmer: hexWithAlpha(transformed.ink, isLight ? 0.3 : 0.45),
    dangerHover: hexWithAlpha(transformed.error, isLight ? 0.08 : 0.16),
    diffAddedBg: blendHex(transformed.bg, transformed.success, isLight ? 0.13 : 0.17),
    diffAddedGutter: blendHex(transformed.bg, transformed.success, isLight ? 0.08 : 0.1),
    diffDeletedBg: blendHex(transformed.bg, transformed.error, isLight ? 0.13 : 0.17),
    diffDeletedGutter: blendHex(transformed.bg, transformed.error, isLight ? 0.08 : 0.1),
    codeDiffAdded: hexWithAlpha(transformed.success, isLight ? 0.1 : 0.14),
    codeDiffDeleted: hexWithAlpha(transformed.error, isLight ? 0.1 : 0.14),
    hovercardMuted: ensureContrast(blendHex(toastLabel, toastBg, 0.28), [toastBg], 'dark', 4.5),
    hovercardDone: onPlate(shiki.constant, isLight ? 0.44 : 0),
    hovercardError: onPlate(transformed.error, isLight ? 0.44 : 0),
    artSurface: isLight ? blendHex(transformed.raised, transformed.border, 0.5) : blendHex(transformed.border, transformed.edge, 0.45),
    artBacking: isLight ? blendHex(transformed.border, transformed.edge, 0.5) : transformed.border,
    artDetail: isLight ? blendHex(transformed.border, transformed.edge, 0.5) : transformed.edge,
    selection: hexWithAlpha(accent, isLight ? 0.26 : 0.36),
    accentFaint: blendHex(accent, transformed.bg, 0.5),
    shiki,
  };
}

export function evaluateContrast(value, mode, customThemes = []) {
  const palette = previewPalette(value, mode, customThemes);
  const minSurface = fg => Math.min(...PALETTE_SURFACES.map(surface => contrastRatio(fg, palette[surface])));
  const text = minSurface(palette.ink);
  const muted = minSurface(palette.muted);
  const accent = minSurface(palette.accent);
  const button = contrastRatio(palette.onAccent, palette.accent);
  const code = contrastRatio(palette.ink, palette.codeBg);
  return {
    text: { ratio: text, grade: wcagGrade(text) },
    muted: { ratio: muted, grade: wcagGrade(muted) },
    accent: { ratio: accent, grade: wcagGrade(accent) },
    button: { ratio: button, grade: wcagGrade(button) },
    code: { ratio: code, grade: wcagGrade(code) },
  };
}

export function resolvedRadius(choice) {
  return choice.radius === 'auto' && choice.id === 'pixel' ? 'square' : choice.radius;
}

export function resolvedFont(choice) {
  if (choice.font !== 'inherit') return choice.font;
  return choice.id === 'pixel' ? 'mono' : 'inherit';
}

function structureCss(choice) {
  const scale = radiusScales[resolvedRadius(choice)];
  const declarations = scale ? scale.map((value, index) => `--dsw-radius-${radiusNames[index]}:${value}px;`) : [];
  const shape = cornerShapes[choice.cornerShape];
  if (shape) declarations.push(`--dsw-corner-shape:${shape};`);
  const font = resolvedFont(choice);
  if (font !== 'inherit') declarations.push(`--dsw-font-family:${fontStacks[font]};`);
  if (!declarations.length) return '';
  const pixelShadow = choice.id === 'pixel'
    ? '\nbody :is(dialog[open], [data-menu-material]) { box-shadow: 4px 4px 0 var(--dsw-alias-border-l4); }'
    : '';
  return `body { ${declarations.join(' ')} }${pixelShadow}`;
}

export function appearanceFor(value, customThemes = []) {
  const choice = normalizeChoice(value, customThemes);
  const hasSurfaceChanges = choice.id !== 'default'
    || choice.darkId !== null
    || choice.surfaceTint !== 'balanced'
    || choice.contrast !== 'standard'
    || choice.sidebarStyle !== 'tinted';
  const codeMode = resolvedCodeTheme(choice);
  const hasCodeTokens = codeMode !== 'auto';
  const css = structureCss(choice);

  if (!hasSurfaceChanges && !choice.accent && !hasCodeTokens) return { tokens: null, css };

  const light = previewPalette(choice, 'light', customThemes);
  const dark = previewPalette(choice, 'dark', customThemes);
  const tokens = {};

  if (hasSurfaceChanges) {
    for (const [token, role] of Object.entries(fullSurfaceAliases)) {
      tokens[token] = { light: light[role], dark: dark[role] };
    }
    for (const layer of ['top', 'top-clear', 'bottom-clear', 'bottom']) {
      tokens[`--dsw-specific-sidebar-wash-${layer}`] = { light: 'transparent', dark: 'transparent' };
    }
  }
  if (hasSurfaceChanges || choice.accent) {
    for (const [token, role] of Object.entries(accentAliases)) {
      tokens[token] = { light: light[role], dark: dark[role] };
    }
  }
  if (hasCodeTokens) {
    for (const [token, role] of Object.entries(shikiAliases)) {
      tokens[token] = { light: light.shiki[role], dark: dark.shiki[role] };
    }
  }
  return { tokens, css };
}

export function exportCssSnippet(value, customThemes = []) {
  const choice = normalizeChoice(value, customThemes);
  const { tokens, css } = appearanceFor(choice, customThemes);
  const lightLines = [];
  const darkLines = [];
  if (tokens) {
    for (const [name, modes] of Object.entries(tokens)) {
      lightLines.push(`  ${name}: ${modes.light};`);
      darkLines.push(`  ${name}: ${modes.dark};`);
    }
  }
  const parts = [`/* DeepSeek Harness Theme Studio — ${choice.id}${choice.darkId ? ` + ${choice.darkId}` : ''} */`];
  if (lightLines.length) parts.push(`body {\n${lightLines.join('\n')}\n}`);
  if (darkLines.length) parts.push(`body[data-ds-dark-theme] {\n${darkLines.join('\n')}\n}`);
  if (css) parts.push(css);
  if (parts.length === 1) parts.push('/* Native DSH default — no overrides active. */');
  return parts.join('\n\n');
}

function tokenSignature(tokens) {
  if (!tokens) return '';
  return JSON.stringify(tokens);
}

/** Keeps the previous layer in place if the service rejects a new layer. */
export function createAppearanceRuntime(theme, setCss) {
  let removeLayer;
  let previousSig = '';
  let previousCss = '';
  let previousCode = false;
  return {
    render(value, customThemes = []) {
      const choice = normalizeChoice(value, customThemes);
      const { tokens, css } = appearanceFor(choice, customThemes);
      const sig = tokenSignature(tokens);
      const needsColor = sig !== previousSig;
      // Native themes keep DSH's own code colors, so only a themed palette recolors file previews.
      const code = Boolean(tokens?.['--shiki-token-keyword']);
      const needsCss = css !== previousCss || code !== previousCode;
      if (needsCss) setCss(css, code);
      try {
        if (needsColor) {
          if (tokens) removeLayer = theme.overrideTokens(PACKAGE_ID, tokens);
          else if (removeLayer) { removeLayer(); removeLayer = undefined; }
        }
      } catch (error) {
        if (needsCss) setCss(previousCss, previousCode);
        throw error;
      }
      previousCss = css;
      previousCode = code;
      previousSig = sig;
    },
    dispose() {
      try { removeLayer?.(); }
      finally {
        removeLayer = undefined;
        previousCss = '';
        previousCode = false;
        previousSig = '';
        setCss('', false);
      }
    },
  };
}
