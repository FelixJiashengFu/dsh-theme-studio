import { blendHex, ensureContrast, hexToHsl, hslToHex } from './color.js';
import { normalizeChoice, presetFor } from './state.js';
import { MODES, modePresetId, previewPalette } from './appearance.js';
import { createZip } from './zip.js';
import { WALLPAPER_SLOTS, renderedWallpaper, wallpaperSvg } from './wallpaper.js';

// Three Antigravity surfaces, three formats:
// - App 2.42+  theme plugin: plugin.json + themes/<id>.json + assets/
// - CLI 1.6.1+ native JSON color scheme in ~/.gemini/antigravity-cli/themes/
// - IDE        VS Code color theme extension (.vsix)
// Plugin and CLI formats: https://antigravity.google/docs/themes
export const ANTIGRAVITY_TARGETS = ['app', 'cli', 'ide'];
export const ANTIGRAVITY_PLUGIN_DIR = '~/.gemini/config/plugins/';
export const ANTIGRAVITY_CLI_DIR = '~/.gemini/antigravity-cli/themes/';
const PLUGIN_SCHEMA = 'https://antigravity.google/schemas/v1/plugin.json';
// The App loads only the first 32 themes of a plugin, sorted by ID, and drops the rest.
// `agy plugin validate` 1.6.4 reports this; the documentation does not mention it.
export const MAX_PLUGIN_THEMES = 32;

// Names already taken by built-in App presets or CLI schemes. Reusing one would
// make two identical entries in the picker, or shadow the built-in scheme.
const reservedLabels = new Set([
  'default', 'default light', 'default dark', 'legacy light', 'legacy dark', 'onyx', 'darcula', 'dracula',
  'monokai', 'nord', 'vesper', 'one light', 'one dark pro', 'catppuccin', 'everforest', 'everforest light',
  'everforest dark', 'gruvbox material', 'solarized light', 'solarized dark', 'tokyo night', 'light', 'dark',
  'adaptive', 'terminal', 'colorblind-friendly light', 'colorblind-friendly dark',
]);

export function antigravityLabel(preset, language = 'en') {
  const name = preset.id === 'default' ? 'DSH Native' : (preset.copy[language] ?? preset.copy.en).name;
  return reservedLabels.has(name.toLowerCase()) ? `${name} · Theme Studio` : name;
}

const alphaHex = (hex, alpha) => `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0').toUpperCase()}`;

// Prefixed so files and picker entries never collide with another plugin's themes.
const variantId = (presetId, mode) => `theme-studio-${presetId}-${mode}`;

function choiceSlug(choice) {
  return choice.darkId ? `${choice.id}-${choice.darkId}` : choice.id;
}

/** Diff and search tints shared by the CLI and IDE themes; body text must stay readable on all of them. */
function interactionTints(palette, mode) {
  const steps = mode === 'light' ? [0.12, 0.24] : [0.15, 0.28];
  const [soft, strong] = steps;
  return {
    added: blendHex(palette.bg, palette.success, soft),
    addedWord: blendHex(palette.bg, palette.success, strong),
    removed: blendHex(palette.bg, palette.error, soft),
    removedWord: blendHex(palette.bg, palette.error, strong),
    search: blendHex(palette.bg, palette.warn, strong),
    searchActive: blendHex(palette.bg, palette.warn, strong + 0.08),
  };
}

/** The full syntax set, corrected against every background code can appear on. */
export function antigravitySyntax(palette, mode) {
  const { shiki } = palette;
  const tints = interactionTints(palette, mode);
  const backgrounds = [palette.bg, palette.surface, palette.raised, palette.codeBg, tints.added, tints.removed];
  const legible = color => ensureContrast(color, backgrounds, mode, 4.5);
  return {
    comment: legible(shiki.comment),
    punctuation: legible(shiki.punctuation),
    property: legible(shiki.stringExpression),
    deleted: legible(palette.error),
    inserted: legible(palette.success),
    tag: legible(palette.error),
    constant: legible(shiki.constant),
    number: legible(shiki.constant),
    string: legible(shiki.string),
    attrName: legible(shiki.parameter),
    builtin: legible(shiki.link),
    operator: legible(blendHex(shiki.keyword, palette.ink, 0.4)),
    variable: legible(palette.ink),
    attrValue: legible(shiki.string),
    keyword: legible(shiki.keyword),
    function: legible(shiki.function),
    className: legible(shiki.parameter),
    regex: legible(shiki.link),
  };
}

export function antigravityAppTheme(value, mode, { customThemes = [], wallpapers = true, language = 'en' } = {}) {
  const choice = normalizeChoice(value, customThemes);
  const presetId = modePresetId(choice, mode);
  const palette = previewPalette(choice, mode, customThemes);
  const syntax = antigravitySyntax(palette, mode);
  const id = variantId(presetId, mode);
  const onCards = color => ensureContrast(color, [palette.bg, palette.surface, palette.raised], mode, 4.5);
  return {
    id,
    label: antigravityLabel(presetFor(presetId, customThemes), language),
    mode,
    seeds: {
      background: palette.bg,
      foreground: palette.ink,
      primary: palette.accent,
      primaryForeground: palette.onAccent,
      codeForeground: syntax.property,
      sidebar: palette.rail,
      card: palette.surface,
      homeGlow: alphaHex(palette.accent, mode === 'light' ? 0.14 : 0.18),
      border: palette.border,
      cardBorder: palette.border,
      sidebarStrong: palette.sidebarActive,
      cardStrong: palette.raised,
      borderStrong: palette.edge,
      cardBorderStrong: palette.edge,
      link: palette.accent,
      success: onCards(palette.success),
      warning: onCards(palette.warn),
      error: onCards(palette.error),
    },
    syntax,
    ...(wallpapers ? {
      wallpapers: Object.fromEntries(WALLPAPER_SLOTS.map(slot => {
        const picture = renderedWallpaper(palette, { presetId, mode, slot });
        return [slot, {
          src: `assets/${id}-${slot}.${picture ? 'webp' : 'svg'}`, rendering: 'auto', opacity: picture?.opacity ?? (slot === 'home' ? 0.95 : 0.8),
        }];
      })),
    } : {}),
  };
}

export function antigravityCliTheme(value, mode, { customThemes = [], language = 'en' } = {}) {
  const choice = normalizeChoice(value, customThemes);
  const palette = previewPalette(choice, mode, customThemes);
  const syntax = antigravitySyntax(palette, mode);
  const tints = interactionTints(palette, mode);
  const legible = color => ensureContrast(color, [palette.bg, palette.raised], mode, 4.5);
  // Text can sit on any tint, so soften a tint before letting it swallow the text.
  const under = tint => {
    for (let keep = 1; keep > 0; keep -= 0.1) {
      const candidate = blendHex(palette.bg, tint, keep);
      if (ensureContrast(palette.ink, [candidate], mode, 4.5) === palette.ink) return candidate;
    }
    return palette.bg;
  };
  return {
    name: `${antigravityLabel(presetFor(modePresetId(choice, mode), customThemes), language)} ${mode === 'light' ? 'Light' : 'Dark'}`,
    light: mode === 'light',
    paintScreen: true,
    cursor: palette.accent,
    colors: {
      bg: palette.bg,
      fg: palette.ink,
      accent: palette.accent,
      border: palette.edge,
      userFg: palette.accent,
      agentFg: legible(palette.success),
      addFg: syntax.inserted,
      addBg: under(tints.added),
      addWordBg: under(tints.addedWord),
      removeFg: syntax.deleted,
      removeBg: under(tints.removed),
      removeWordBg: under(tints.removedWord),
      lineNumFg: legible(palette.muted),
      toolFg: legible(palette.shiki.constant),
      taskFg: legible(palette.shiki.function),
      errorFg: legible(palette.error),
      warningFg: legible(palette.warn),
      linkFg: legible(palette.shiki.link),
      mutedFg: legible(palette.muted),
      dimFg: legible(blendHex(palette.muted, palette.bg, 0.16)),
      hoverBg: palette.raised,
      searchBg: under(tints.search),
      searchActiveBg: under(tints.searchActive),
    },
    code: {
      keyword: syntax.keyword,
      string: syntax.string,
      comment: syntax.comment,
      number: syntax.number,
      type: syntax.className,
      func: syntax.function,
      atom: syntax.constant,
      variable: syntax.variable,
      builtin: syntax.builtin,
      operator: syntax.operator,
      meta: syntax.regex,
      property: syntax.property,
      tag: syntax.tag,
    },
  };
}

function ansiColors(palette, mode) {
  const isLight = mode === 'light';
  const accentSaturation = Math.max(0.45, Math.min(0.8, hexToHsl(palette.accent)[1]));
  const hue = degrees => ensureContrast(hslToHex(degrees, accentSaturation, isLight ? 0.36 : 0.72), [palette.bg, palette.surface], mode, 4.5);
  const bright = color => blendHex(color, isLight ? '#000000' : '#FFFFFF', 0.16);
  const base = {
    Red: palette.error, Green: palette.success, Yellow: palette.warn,
    Blue: hue(216), Magenta: hue(304), Cyan: hue(186),
  };
  return {
    // ANSI "black" is a dark ink and "white" a light one in both polarities.
    'terminal.ansiBlack': isLight ? palette.ink : palette.border,
    'terminal.ansiBrightBlack': isLight ? palette.muted : palette.edge,
    'terminal.ansiWhite': isLight ? palette.edge : palette.muted,
    'terminal.ansiBrightWhite': isLight ? palette.border : palette.ink,
    ...Object.fromEntries(Object.entries(base).flatMap(([name, color]) => [
      [`terminal.ansi${name}`, color], [`terminal.ansiBright${name}`, bright(color)],
    ])),
  };
}

export function antigravityIdeTheme(value, mode, { customThemes = [], language = 'en' } = {}) {
  const choice = normalizeChoice(value, customThemes);
  const p = previewPalette(choice, mode, customThemes);
  const isLight = mode === 'light';
  const syntax = antigravitySyntax(p, mode);
  const tint = (color, light, dark = light) => alphaHex(color, isLight ? light : dark);
  const flat = alphaHex(p.bg, 0);
  const selected = blendHex(p.raised, p.accent, isLight ? 0.12 : 0.18);
  const onSelected = ensureContrast(p.ink, [selected], mode, 4.5);
  const badge = { background: p.accent, foreground: p.onAccent };
  const highContrast = choice.contrast === 'high' ? { contrastBorder: p.edge, contrastActiveBorder: p.accent } : {};
  const colors = {
    ...highContrast,
    foreground: p.ink, descriptionForeground: p.muted, disabledForeground: p.inkFaint, errorForeground: p.error,
    'icon.foreground': p.muted, focusBorder: p.accent, 'widget.border': p.border, 'widget.shadow': tint('#000000', 0.12, 0.4),
    'selection.background': tint(p.accent, 0.26, 0.36), 'sash.hoverBorder': p.accent,
    'textLink.foreground': p.accent, 'textLink.activeForeground': p.accentHover, 'textPreformat.foreground': syntax.property,
    'textPreformat.background': p.inlineCodeBg, 'textCodeBlock.background': p.codeBg, 'textBlockQuote.background': p.surface,
    'textBlockQuote.border': p.accent, 'textSeparator.foreground': p.border,

    'button.background': p.accent, 'button.foreground': p.onAccent, 'button.hoverBackground': p.accentHover,
    'button.secondaryBackground': p.raised, 'button.secondaryForeground': p.ink, 'button.secondaryHoverBackground': selected,
    'button.border': flat, 'checkbox.background': p.surface, 'checkbox.foreground': p.ink, 'checkbox.border': p.edge,
    'dropdown.background': p.overlay, 'dropdown.listBackground': p.overlay, 'dropdown.foreground': p.ink, 'dropdown.border': p.border,
    'input.background': p.surface, 'input.foreground': p.ink, 'input.border': p.border, 'input.placeholderForeground': p.muted,
    'inputOption.activeBackground': tint(p.accent, 0.16, 0.26), 'inputOption.activeForeground': p.ink, 'inputOption.activeBorder': p.accent,
    'inputValidation.errorBackground': p.diffDeletedBg, 'inputValidation.errorBorder': p.error, 'inputValidation.errorForeground': p.ink,
    'inputValidation.warningBackground': p.warnSoft, 'inputValidation.warningBorder': p.warn, 'inputValidation.warningForeground': p.ink,
    'inputValidation.infoBackground': p.surface, 'inputValidation.infoBorder': p.accent, 'inputValidation.infoForeground': p.ink,
    'badge.background': badge.background, 'badge.foreground': badge.foreground, 'progressBar.background': p.accent,
    'scrollbar.shadow': tint('#000000', 0.08, 0.3), 'scrollbarSlider.background': tint(p.edge, 0.35, 0.4),
    'scrollbarSlider.hoverBackground': tint(p.edge, 0.55, 0.6), 'scrollbarSlider.activeBackground': tint(p.edge, 0.75, 0.8),

    'list.activeSelectionBackground': selected, 'list.activeSelectionForeground': onSelected, 'list.activeSelectionIconForeground': onSelected,
    'list.inactiveSelectionBackground': p.raised, 'list.inactiveSelectionForeground': p.ink,
    'list.hoverBackground': tint(p.ink, 0.06, 0.09), 'list.hoverForeground': p.ink, 'list.focusOutline': p.accent,
    'list.focusBackground': selected, 'list.focusForeground': onSelected, 'list.highlightForeground': p.accent,
    'list.dropBackground': tint(p.accent, 0.16, 0.24), 'list.errorForeground': p.error, 'list.warningForeground': p.warn,
    'tree.indentGuidesStroke': p.edge, 'listFilterWidget.background': p.overlay, 'listFilterWidget.outline': p.accent,

    'titleBar.activeBackground': p.rail, 'titleBar.activeForeground': p.ink, 'titleBar.inactiveBackground': p.rail,
    'titleBar.inactiveForeground': p.muted, 'titleBar.border': p.border, 'commandCenter.background': p.surface,
    'commandCenter.foreground': p.muted, 'commandCenter.border': p.border, 'commandCenter.activeBackground': p.raised,
    'commandCenter.activeForeground': p.ink, 'menubar.selectionBackground': tint(p.ink, 0.08, 0.12),
    'menu.background': p.overlay, 'menu.foreground': p.ink, 'menu.selectionBackground': selected, 'menu.selectionForeground': onSelected,
    'menu.separatorBackground': p.border, 'menu.border': p.border,
    'activityBar.background': p.rail, 'activityBar.foreground': p.accent, 'activityBar.inactiveForeground': p.muted,
    'activityBar.border': p.border, 'activityBar.activeBorder': p.accent, 'activityBarBadge.background': badge.background,
    'activityBarBadge.foreground': badge.foreground, 'activityBarTop.foreground': p.accent, 'activityBarTop.inactiveForeground': p.muted,
    'activityBarTop.activeBorder': p.accent,
    'sideBar.background': p.rail, 'sideBar.foreground': p.ink, 'sideBar.border': p.border, 'sideBarTitle.foreground': p.muted,
    'sideBarSectionHeader.background': p.rail, 'sideBarSectionHeader.foreground': p.ink, 'sideBarSectionHeader.border': p.border,
    'statusBar.background': p.rail, 'statusBar.foreground': p.muted, 'statusBar.border': p.border, 'statusBar.noFolderBackground': p.rail,
    'statusBar.debuggingBackground': p.accent, 'statusBar.debuggingForeground': p.onAccent,
    'statusBarItem.hoverBackground': tint(p.ink, 0.08, 0.12), 'statusBarItem.hoverForeground': p.ink,
    'statusBarItem.remoteBackground': p.accent, 'statusBarItem.remoteForeground': p.onAccent,
    'statusBarItem.prominentBackground': p.raised, 'statusBarItem.prominentForeground': p.ink,
    'statusBarItem.errorBackground': p.diffDeletedBg, 'statusBarItem.errorForeground': p.ink,
    'statusBarItem.warningBackground': p.warnSoft, 'statusBarItem.warningForeground': p.ink,

    'editorGroup.border': p.border, 'editorGroup.dropBackground': tint(p.accent, 0.12, 0.18), 'editorGroupHeader.tabsBackground': p.rail,
    'editorGroupHeader.noTabsBackground': p.bg, 'editorGroupHeader.tabsBorder': p.border,
    'tab.activeBackground': p.bg, 'tab.activeForeground': p.ink, 'tab.activeBorderTop': p.accent, 'tab.border': p.border,
    'tab.inactiveBackground': p.rail, 'tab.inactiveForeground': p.muted, 'tab.hoverBackground': p.raised, 'tab.hoverForeground': p.ink,
    'tab.unfocusedActiveBorderTop': p.edge, 'breadcrumb.background': p.bg, 'breadcrumb.foreground': p.muted,
    'breadcrumb.focusForeground': p.ink, 'breadcrumb.activeSelectionForeground': p.accent, 'breadcrumbPicker.background': p.overlay,

    'editor.background': p.bg, 'editor.foreground': p.ink, 'editorLineNumber.foreground': ensureContrast(blendHex(p.muted, p.bg, 0.35), [p.bg], mode, 3),
    'editorLineNumber.activeForeground': p.accent, 'editorCursor.foreground': p.accent, 'editorCursor.background': p.bg,
    'editor.selectionBackground': tint(p.accent, 0.24, 0.32), 'editor.inactiveSelectionBackground': tint(p.accent, 0.13, 0.18),
    'editor.selectionHighlightBackground': tint(p.accent, 0.13, 0.18), 'editor.wordHighlightBackground': tint(p.ink, 0.09, 0.13),
    'editor.wordHighlightStrongBackground': tint(p.accent, 0.16, 0.22), 'editor.findMatchBackground': tint(p.warn, 0.4, 0.42),
    'editor.findMatchHighlightBackground': tint(p.warn, 0.2, 0.24), 'editor.findRangeHighlightBackground': tint(p.warn, 0.08, 0.1),
    'editor.hoverHighlightBackground': tint(p.accent, 0.12, 0.18), 'editor.lineHighlightBackground': tint(p.ink, 0.04, 0.055),
    'editor.rangeHighlightBackground': tint(p.accent, 0.07, 0.1), 'editorLink.activeForeground': p.accent,
    'editorWhitespace.foreground': tint(p.edge, 0.4), 'editorIndentGuide.background1': p.border, 'editorIndentGuide.activeBackground1': p.edge,
    'editorRuler.foreground': p.border, 'editorCodeLens.foreground': p.muted, 'editorBracketMatch.background': tint(p.accent, 0.12, 0.18),
    'editorBracketMatch.border': p.accent, 'editorOverviewRuler.border': p.border, 'editorGutter.background': p.bg,
    'editorGutter.addedBackground': p.success, 'editorGutter.modifiedBackground': p.accent, 'editorGutter.deletedBackground': p.error,
    'editorError.foreground': p.error, 'editorWarning.foreground': p.warn, 'editorInfo.foreground': p.accent, 'editorHint.foreground': p.success,
    'editorInlayHint.background': p.raised, 'editorInlayHint.foreground': p.muted, 'editorGhostText.foreground': ensureContrast(p.inkFaint, [p.bg], mode, 3),
    'editorBracketHighlight.foreground1': syntax.keyword, 'editorBracketHighlight.foreground2': syntax.constant,
    'editorBracketHighlight.foreground3': syntax.className, 'editorBracketHighlight.foreground4': syntax.function,
    'editorBracketHighlight.foreground5': syntax.string, 'editorBracketHighlight.foreground6': syntax.builtin,
    'editorBracketHighlight.unexpectedBracket.foreground': p.error,
    'editorWidget.background': p.overlay, 'editorWidget.foreground': p.ink, 'editorWidget.border': p.border,
    'editorHoverWidget.background': p.overlay, 'editorHoverWidget.foreground': p.ink, 'editorHoverWidget.border': p.border,
    'editorSuggestWidget.background': p.overlay, 'editorSuggestWidget.foreground': p.ink, 'editorSuggestWidget.border': p.border,
    'editorSuggestWidget.highlightForeground': p.accent, 'editorSuggestWidget.focusHighlightForeground': ensureContrast(p.accent, [selected], mode, 4.5),
    'editorSuggestWidget.selectedBackground': selected, 'editorSuggestWidget.selectedForeground': onSelected,
    'editorStickyScroll.background': p.bg, 'editorStickyScrollHover.background': p.raised,
    'peekView.border': p.accent, 'peekViewEditor.background': p.surface, 'peekViewResult.background': p.raised,
    'peekViewResult.selectionBackground': selected, 'peekViewResult.selectionForeground': onSelected, 'peekViewTitle.background': p.raised,
    'peekViewTitleLabel.foreground': p.ink, 'peekViewTitleDescription.foreground': p.muted,
    'peekViewEditor.matchHighlightBackground': tint(p.warn, 0.3), 'peekViewResult.matchHighlightBackground': tint(p.warn, 0.3),

    'diffEditor.insertedTextBackground': tint(p.success, 0.14, 0.18), 'diffEditor.removedTextBackground': tint(p.error, 0.14, 0.18),
    'diffEditor.insertedLineBackground': tint(p.success, 0.1, 0.12), 'diffEditor.removedLineBackground': tint(p.error, 0.1, 0.12),
    'diffEditor.border': p.border, 'multiDiffEditor.headerBackground': p.raised, 'multiDiffEditor.border': p.border,
    'gitDecoration.addedResourceForeground': p.success, 'gitDecoration.untrackedResourceForeground': p.success,
    'gitDecoration.modifiedResourceForeground': p.warn, 'gitDecoration.deletedResourceForeground': p.error,
    'gitDecoration.conflictingResourceForeground': p.error, 'gitDecoration.renamedResourceForeground': p.accent,
    'gitDecoration.ignoredResourceForeground': p.inkFaint, 'gitDecoration.submoduleResourceForeground': p.muted,

    'panel.background': p.bg, 'panel.border': p.border, 'panelTitle.activeBorder': p.accent, 'panelTitle.activeForeground': p.ink,
    'panelTitle.inactiveForeground': p.muted, 'panelInput.border': p.border,
    'terminal.background': p.bg, 'terminal.foreground': p.ink, 'terminalCursor.foreground': p.accent, 'terminalCursor.background': p.bg,
    'terminal.selectionBackground': tint(p.accent, 0.26, 0.34), 'terminal.border': p.border, ...ansiColors(p, mode),
    'notifications.background': p.overlay, 'notifications.foreground': p.ink, 'notifications.border': p.border,
    'notificationCenterHeader.background': p.raised, 'notificationCenterHeader.foreground': p.ink, 'notificationToast.border': p.border,
    'notificationLink.foreground': p.accent, 'notificationsErrorIcon.foreground': p.error, 'notificationsWarningIcon.foreground': p.warn,
    'notificationsInfoIcon.foreground': p.accent, 'banner.background': p.raised, 'banner.foreground': p.ink,
    'quickInput.background': p.overlay, 'quickInput.foreground': p.ink, 'quickInputTitle.background': p.raised,
    'quickInputList.focusBackground': selected, 'quickInputList.focusForeground': onSelected, 'pickerGroup.border': p.border,
    'pickerGroup.foreground': p.accent, 'keybindingLabel.background': p.raised, 'keybindingLabel.foreground': p.ink,
    'keybindingLabel.border': p.border, 'keybindingLabel.bottomBorder': p.edge,
    'settings.headerForeground': p.ink, 'settings.modifiedItemIndicator': p.accent, 'settings.focusedRowBackground': tint(p.ink, 0.04, 0.05),
    'welcomePage.tileBackground': p.surface, 'welcomePage.tileHoverBackground': p.raised, 'walkThrough.embeddedEditorBackground': p.codeBg,
    'minimap.background': p.bg, 'minimap.selectionHighlight': tint(p.accent, 0.5), 'minimap.findMatchHighlight': tint(p.warn, 0.6),
    'charts.foreground': p.ink, 'charts.lines': p.edge, 'charts.red': p.error, 'charts.green': p.success, 'charts.yellow': p.warn,
    'charts.blue': p.accent, 'charts.purple': syntax.constant, 'charts.orange': syntax.builtin,
    'chat.requestBackground': p.bubble, 'chat.requestBorder': p.border, 'chat.slashCommandBackground': tint(p.accent, 0.14, 0.24),
    'chat.slashCommandForeground': ensureContrast(p.accent, [p.bubble], mode, 4.5), 'chat.avatarBackground': p.raised, 'chat.avatarForeground': p.ink,
    'inlineChat.background': p.overlay, 'inlineChat.border': p.border, 'debugToolBar.background': p.overlay, 'debugToolBar.border': p.border,
    'editor.stackFrameHighlightBackground': tint(p.warn, 0.18), 'editor.focusedStackFrameHighlightBackground': tint(p.success, 0.18),
    'testing.iconPassed': p.success, 'testing.iconFailed': p.error, 'testing.iconQueued': p.warn,
  };
  const rule = (scope, foreground, fontStyle) => ({ scope, settings: { foreground, ...(fontStyle ? { fontStyle } : {}) } });
  return {
    $schema: 'vscode://schemas/color-theme',
    name: ideThemeLabel(choice, mode, customThemes, language),
    type: mode,
    semanticHighlighting: true,
    colors,
    tokenColors: [
      rule(['comment', 'punctuation.definition.comment', 'string.quoted.docstring'], syntax.comment, 'italic'),
      rule(['keyword', 'storage.type', 'storage.modifier', 'keyword.control', 'variable.language'], syntax.keyword),
      rule(['keyword.operator', 'storage.type.function.arrow'], syntax.operator),
      rule(['string', 'string.template', 'markup.inline.raw', 'markup.fenced_code.block'], syntax.string),
      rule(['string.regexp', 'constant.character.escape', 'meta.decorator', 'entity.name.function.decorator', 'punctuation.decorator'], syntax.regex),
      rule(['constant.numeric', 'constant.language', 'variable.other.constant', 'support.constant'], syntax.constant),
      rule(['entity.name.function', 'support.function', 'meta.function-call.generic', 'variable.function'], syntax.function),
      rule(['support.function.builtin', 'support.type.builtin', 'support.variable'], syntax.builtin),
      rule(['entity.name.type', 'entity.name.class', 'entity.other.inherited-class', 'support.class', 'support.type', 'entity.name.namespace'], syntax.className),
      rule(['variable', 'variable.parameter', 'meta.definition.variable'], syntax.variable),
      rule(['variable.other.property', 'variable.other.object.property', 'support.type.property-name', 'meta.object-literal.key', 'entity.name.tag.yaml'], syntax.property),
      rule(['entity.name.tag', 'punctuation.definition.tag'], syntax.tag),
      rule(['entity.other.attribute-name'], syntax.attrName, 'italic'),
      rule(['punctuation', 'meta.brace', 'meta.delimiter'], syntax.punctuation),
      rule(['markup.heading', 'markup.heading entity.name', 'entity.name.section'], syntax.keyword, 'bold'),
      rule(['markup.bold'], syntax.variable, 'bold'),
      rule(['markup.italic'], syntax.variable, 'italic'),
      rule(['markup.underline.link', 'string.other.link'], syntax.builtin, 'underline'),
      rule(['markup.quote'], syntax.comment, 'italic'),
      rule(['markup.inserted', 'meta.diff.header.to-file'], syntax.inserted),
      rule(['markup.deleted', 'meta.diff.header.from-file'], syntax.deleted),
      rule(['markup.changed'], syntax.attrName),
      rule(['invalid', 'invalid.illegal'], syntax.deleted, 'underline'),
    ],
    semanticTokenColors: {
      class: syntax.className, interface: syntax.className, enum: syntax.className, type: syntax.className, typeParameter: syntax.className,
      namespace: syntax.className, function: syntax.function, method: syntax.function, decorator: syntax.regex, macro: syntax.regex,
      property: syntax.property, enumMember: syntax.constant, 'variable.readonly': syntax.constant, 'variable.defaultLibrary': syntax.builtin,
      'function.defaultLibrary': syntax.builtin, parameter: { foreground: syntax.variable, italic: true },
    },
  };
}

function ideThemeLabel(choice, mode, customThemes, language) {
  const name = antigravityLabel(presetFor(modePresetId(choice, mode), customThemes), language);
  return `Theme Studio: ${name} (${mode === 'light' ? 'Light' : 'Dark'})`;
}

const json = value => `${JSON.stringify(value, null, 2)}\n`;

function uniqueVariants(choices, customThemes) {
  const seen = new Map();
  for (const value of choices) {
    const choice = normalizeChoice(value, customThemes);
    for (const mode of MODES) {
      const id = variantId(modePresetId(choice, mode), mode);
      if (!seen.has(id)) seen.set(id, { id, choice, mode });
    }
  }
  return [...seen.values()];
}

function pluginLogo(value, customThemes) {
  const light = previewPalette(value, 'light', customThemes);
  const dark = previewPalette(value, 'dark', customThemes);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect x="26" y="26" width="204" height="204" rx="52" fill="${dark.bg}" stroke="${light.edge}" stroke-width="6"/>`
    + `<path d="M78 29h50v198H78a49 49 0 0 1-49-49V78a49 49 0 0 1 49-49Z" fill="${light.bg}"/><path d="M128 70a58 58 0 0 0 0 116Z" fill="${light.accent}"/><path d="M128 70a58 58 0 0 1 0 116Z" fill="${dark.accent}"/></svg>\n`;
}

function bundleName(choices, customThemes) {
  return choices.length === 1 ? `theme-studio-${choiceSlug(normalizeChoice(choices[0], customThemes))}` : 'theme-studio';
}

function bundleTitle(choices, customThemes, language) {
  if (choices.length > 1) return 'Theme Studio';
  const choice = normalizeChoice(choices[0], customThemes);
  return [...new Set(MODES.map(mode => antigravityLabel(presetFor(modePresetId(choice, mode), customThemes), language)))].join(' + ');
}

/** Paths under assets/ that an App export of these choices needs its caller to load. */
export function antigravityArtPaths(choices, { customThemes = [], wallpapers = true } = {}) {
  if (!wallpapers) return [];
  return uniqueVariants(choices, customThemes).flatMap(({ choice, mode }) => WALLPAPER_SLOTS.map(slot =>
    renderedWallpaper(previewPalette(choice, mode, customThemes), { presetId: modePresetId(choice, mode), mode, slot })?.path)).filter(Boolean);
}

/**
 * Files of one App theme plugin, with paths relative to the plugin root.
 * `art` holds the bytes of every path that antigravityArtPaths lists.
 */
export function antigravityPluginFiles(choices, {
  customThemes = [], version = '1.0.0', wallpapers = true, language = 'en', art = {},
  name = bundleName(choices, customThemes), title = bundleTitle(choices, customThemes, language),
} = {}) {
  const variants = uniqueVariants(choices, customThemes);
  if (variants.length > MAX_PLUGIN_THEMES) throw new Error(`${name} has ${variants.length} themes; a plugin can hold ${MAX_PLUGIN_THEMES}.`);
  const files = [
    { path: 'plugin.json', content: json({
      $schema: PLUGIN_SCHEMA,
      name,
      displayName: title,
      version,
      description: `${variants.length} light and dark themes from Theme Studio, with matching syntax colors${wallpapers ? ' and Home and Chat wallpapers' : ''}.`,
      logo: 'assets/logo.svg',
      keywords: ['theme', 'light', 'dark', 'wcag'],
    }) },
    { path: 'README.md', content: `# ${title}\n\nGenerated by Theme Studio ${version} for Antigravity App 2.42 or later.\n\n1. Put this folder in \`${ANTIGRAVITY_PLUGIN_DIR}\`, or run \`agy plugin install <this folder>\`.\n2. Open **Plugins > Installed > ${title}** and select **Apply** on a theme card, or pick it under **Settings > Appearance > Preset**.\n3. Choose **Default** in the same menu to go back.\n` },
    { path: 'assets/logo.svg', content: pluginLogo(choices[0], customThemes) },
  ];
  for (const { id, choice, mode } of variants) {
    files.push({ path: `themes/${id}.json`, content: json(antigravityAppTheme(choice, mode, { customThemes, wallpapers, language })) });
    if (!wallpapers) continue;
    const palette = previewPalette(choice, mode, customThemes);
    const presetId = modePresetId(choice, mode);
    for (const slot of WALLPAPER_SLOTS) {
      const picture = renderedWallpaper(palette, { presetId, mode, slot });
      if (picture && !art[picture.path]) throw new Error(`Missing artwork: ${picture.path}`);
      files.push(picture
        ? { path: `assets/${id}-${slot}.webp`, content: art[picture.path] }
        : { path: `assets/${id}-${slot}.svg`, content: wallpaperSvg(palette, { presetId, slot }) });
    }
  }
  return files;
}

/** Splits a selection into as many plugins as the theme limit needs, with festivals kept together. */
export function antigravityPlugins(choices, options = {}) {
  const { customThemes = [], language = 'en' } = options;
  if (choices.length === 1) return [{ name: bundleName(choices, customThemes), files: antigravityPluginFiles(choices, options) }];
  const isFestival = choice => presetFor(choice.id, customThemes).group === 'festival';
  const size = MAX_PLUGIN_THEMES / MODES.length;
  return [
    ['theme-studio', 'Theme Studio', choices.filter(choice => !isFestival(choice))],
    ['theme-studio-festivals', language === 'zh' ? 'Theme Studio 节日专题' : 'Theme Studio Festivals', choices.filter(isFestival)],
  ].flatMap(([base, label, members]) => Array.from({ length: Math.ceil(members.length / size) }, (_, index) => {
    const name = index ? `${base}-${index + 1}` : base;
    const title = index ? `${label} ${index + 1}` : label;
    return { name, files: antigravityPluginFiles(members.slice(index * size, (index + 1) * size), { ...options, name, title }) };
  }));
}

export function antigravityCliFiles(choices, { customThemes = [], language = 'en' } = {}) {
  return uniqueVariants(choices, customThemes).map(({ id, choice, mode }) => ({
    path: `${id}.json`,
    content: json(antigravityCliTheme(choice, mode, { customThemes, language })),
  }));
}

const escapeXml = text => text.replace(/[<>&"']/g, char => `&#${char.charCodeAt(0)};`);

/** Files of a VS Code extension package: the .vsix is a ZIP with an OPC manifest. */
export function antigravityVsixFiles(choices, { customThemes = [], version = '1.0.0', language = 'en' } = {}) {
  const variants = uniqueVariants(choices, customThemes);
  const name = bundleName(choices, customThemes);
  const title = `${choices.length > 1 ? '' : 'Theme Studio: '}${bundleTitle(choices, customThemes, language)}`;
  const description = 'WCAG-checked light and dark color themes from Theme Studio.';
  return [
    { path: '[Content_Types].xml', content: '<?xml version="1.0" encoding="utf-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension=".json" ContentType="application/json"/><Default Extension=".md" ContentType="text/markdown"/><Default Extension=".vsixmanifest" ContentType="text/xml"/></Types>\n' },
    { path: 'extension.vsixmanifest', content: `<?xml version="1.0" encoding="utf-8"?>\n<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">\n  <Metadata>\n    <Identity Language="en-US" Id="${name}" Version="${escapeXml(version)}" Publisher="local"/>\n    <DisplayName>${escapeXml(title)}</DisplayName>\n    <Description xml:space="preserve">${description}</Description>\n    <Tags>theme,color-theme</Tags>\n    <Categories>Themes</Categories>\n    <Properties>\n      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="^1.80.0"/>\n      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui,workspace,web"/>\n    </Properties>\n  </Metadata>\n  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>\n  <Dependencies/>\n  <Assets>\n    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>\n    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>\n  </Assets>\n</PackageManifest>\n` },
    { path: 'extension/package.json', content: json({
      name,
      displayName: title,
      description,
      version,
      publisher: 'local',
      engines: { vscode: '^1.80.0' },
      categories: ['Themes'],
      contributes: { themes: variants.map(({ id, choice, mode }) => ({
        id,
        label: ideThemeLabel(choice, mode, customThemes, language),
        uiTheme: mode === 'light' ? 'vs' : 'vs-dark',
        path: `./themes/${id}.json`,
      })) },
    }) },
    { path: 'extension/README.md', content: `# ${title}\n\n${description}\n\nRun **Preferences: Color Theme** and search for “Theme Studio”.\n` },
    ...variants.map(({ id, choice, mode }) => ({
      path: `extension/themes/${id}.json`, content: json(antigravityIdeTheme(choice, mode, { customThemes, language })),
    })),
  ];
}

/** One downloadable archive per target: { filename, bytes }. */
export function antigravityArchive(target, choices, options = {}) {
  const name = bundleName(choices, options.customThemes ?? []);
  if (target === 'app') {
    const files = antigravityPlugins(choices, options).flatMap(plugin => plugin.files.map(file => ({ ...file, path: `${plugin.name}/${file.path}` })));
    return { filename: `${name}-antigravity-app.zip`, bytes: createZip(files) };
  }
  if (target === 'cli') return { filename: `${name}-antigravity-cli.zip`, bytes: createZip(antigravityCliFiles(choices, options)) };
  if (target === 'ide') return { filename: `${name}-antigravity-ide.vsix`, bytes: createZip(antigravityVsixFiles(choices, options)) };
  throw new Error(`Unknown Antigravity target: ${target}`);
}
