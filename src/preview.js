import { evaluateContrast, modePresetId, previewPalette, resolvedFont, resolvedRadius } from './appearance.js';
import { glyph } from './controls.js';
import { presetFor } from './state.js';

function paletteVariables(palette) {
  const vars = {};
  for (const role of [
    'bg', 'surface', 'rail', 'raised', 'overlay', 'edge', 'border', 'borderSoft',
    'ink', 'muted', 'accent', 'accentSoft', 'success', 'successSoft', 'warn', 'warnSoft', 'error',
    'onAccent', 'bubble', 'codeBg', 'codeBanner', 'inlineCodeBg', 'sidebarActive',
    'scrollThumb', 'toastBg', 'toastLabel', 'toastAction', 'hoverBg',
  ]) {
    if (palette[role] !== undefined) vars[`--tsw-sample-${role}`] = palette[role];
  }
  if (palette.shiki) {
    for (const [token, color] of Object.entries(palette.shiki)) {
      vars[`--tsw-shiki-${token}`] = color;
    }
  }
  return vars;
}

export function themeDisplayName(presetOrId, t, customThemes = []) {
  const preset = typeof presetOrId === 'string' ? presetFor(presetOrId, customThemes) : presetOrId;
  return preset.custom ? preset.name : t(`name.${preset.id}`);
}

export function themeDescription(presetOrId, t, customThemes = []) {
  const preset = typeof presetOrId === 'string' ? presetFor(presetOrId, customThemes) : presetOrId;
  return preset.custom ? preset.description : t(`description.${preset.id}`);
}

function renderChatScene(t) {
  return h('div', { className: 'tsw__sample', 'aria-label': t('sampleLabel') },
    h('div', { className: 'tsw__sample-rail' },
      h('span', { className: 'tsw__sample-mark' }, glyph('swatches', 13)),
      h('span', { className: 'tsw__sample-home' }, t('railHome')),
      h('span', null, t('railNotes')),
      h('span', null, t('railTools'))),
    h('div', { className: 'tsw__sample-body' },
      h('div', { className: 'tsw__sample-title' }, t('sampleProject')),
      h('div', { className: 'tsw__sample-prompt' }, t('samplePrompt')),
      h('div', { className: 'tsw__sample-answer' },
        t('sampleAnswer'), ' ',
        h('span', { className: 'tsw__sample-inline-code' }, '--dsw-*'), ' ',
        h('span', { className: 'tsw__sample-link' }, t('sampleLink'))),
      h('div', { className: 'tsw__sample-codeblock' },
        h('div', { className: 'tsw__sample-code-banner' }, h('span', null, 'theme.ts'), h('span', null, 'TS')),
        h('pre', { className: 'tsw__sample-code' },
          h('span', { className: 'tsw__tok-kw' }, 'const '),
          h('span', { className: 'tsw__tok-fn' }, 'apply'),
          h('span', { className: 'tsw__tok-punc' }, ' = ('),
          h('span', { className: 'tsw__tok-param' }, 'mode'),
          h('span', { className: 'tsw__tok-punc' }, ') => '),
          h('span', { className: 'tsw__tok-str' }, '"ready"'),
          h('span', { className: 'tsw__tok-punc' }, '; '),
          h('span', { className: 'tsw__tok-const' }, '4.5'))),
      h('div', { className: 'tsw__sample-composer' },
        h('span', { className: 'tsw__sample-composer-hint' }, t('sampleComposer')),
        h('span', { className: 'tsw__sample-action' }, t('sampleAction'), glyph('next', 11))),
      h('div', { className: 'tsw__sample-actions' },
        h('span', { className: 'tsw__sample-status' }, glyph('check', 11), t('sampleStatus')),
        h('span', { className: 'tsw__sample-warn' }, t('sampleWarn')))));
}

function renderControlsScene(t) {
  return h('div', { className: 'tsw__sample-ui', 'aria-label': t('sampleLabel') },
    h('div', { className: 'tsw__sample-card tsw__sample-card--active' },
      h('div', { className: 'tsw__sample-card-head' },
        h('strong', null, t('sampleCardTitle')),
        h('span', { className: 'tsw__sample-badge' }, t('sampleStatus'))),
      h('p', null, t('sampleCardBody')),
      h('div', { className: 'tsw__sample-seg' },
        h('span', { className: 'tsw__sample-seg--on' }, t('sampleTabA')),
        h('span', null, t('sampleTabB')))),
    h('div', { className: 'tsw__sample-ui-row' },
      h('span', { className: 'tsw__sample-action' }, t('sampleAction')),
      h('span', { className: 'tsw__sample-ghost' }, t('sampleLink')),
      h('span', { className: 'tsw__sample-scroll-track', 'aria-hidden': true },
        h('i', { className: 'tsw__sample-scroll-thumb' }))),
    h('div', { className: 'tsw__sample-toast' },
      h('span', null, t('sampleToast'))));
}

function renderPaletteScene(palette, report, t, onCopyHex) {
  const roles = [
    ['bg', 'roleBg'], ['surface', 'roleSurface'], ['raised', 'roleRaised'], ['rail', 'roleRail'],
    ['bubble', 'roleBubble'], ['codeBg', 'roleCode'], ['ink', 'roleInk'], ['muted', 'roleMuted'],
    ['accent', 'roleAccent'], ['success', 'roleSuccess'], ['warn', 'roleWarn'], ['error', 'roleError'],
  ];
  return h('div', { className: 'tsw__sample-palette', 'aria-label': t('sampleLabel') },
    h('div', { className: 'tsw__swatch-grid' }, roles.map(([role, labelKey]) =>
      h('button', {
        key: role, type: 'button', className: 'tsw__swatch-chip',
        title: `${t(labelKey)} ${palette[role]}`,
        onClick: () => onCopyHex?.(palette[role]),
      },
      h('i', { 'aria-hidden': true, style: { backgroundColor: palette[role] } }),
      h('span', { className: 'tsw__swatch-meta' },
        h('b', null, t(labelKey)),
        h('code', null, palette[role]))))),
    h('div', { className: 'tsw__contrast-pills' }, [
      ['contrastText', report.text],
      ['contrastMuted', report.muted],
      ['contrastAccent', report.accent],
      ['contrastButton', report.button],
    ].map(([labelKey, stat]) =>
      h('span', { key: labelKey, className: 'tsw__contrast-pill', 'data-grade': stat.grade },
        h('span', null, t(labelKey)),
        h('strong', null, `${stat.ratio.toFixed(1)}:1 ${stat.grade}`)))));
}

export function PreviewSheet({ value, mode, scene = 'chat', customThemes = [], hostScheme, onCopyHex, t }) {
  const palette = previewPalette(value, mode, customThemes);
  const report = evaluateContrast(value, mode, customThemes);
  const modePreset = modePresetId(value, mode);
  const isSplit = Boolean(value.darkId);
  const isLive = hostScheme === mode;
  return h('figure', {
    className: 'tsw__sheet',
    style: paletteVariables(palette),
    'data-radius': resolvedRadius(value),
    'data-corner-shape': value.cornerShape,
    'data-font': resolvedFont(value),
    'data-pixel': modePreset === 'pixel' ? '' : undefined,
  },
  h('figcaption', { className: 'tsw__sheet-caption' },
    h('span', { className: 'tsw__sheet-title' },
      h('strong', null, t(mode)),
      isSplit && h('span', { className: 'tsw__sheet-pair' }, themeDisplayName(modePreset, t, customThemes)),
      isLive && h('span', { className: 'tsw__sheet-live' }, t('hostActive'))),
    h('div', { className: 'tsw__sheet-swatches' },
      [['bg', 'canvas'], ['raised', 'surface'], ['accent', 'sampleAccent']].map(([role, label]) =>
        h('span', { key: role, title: `${t(label)} ${palette[role]}` },
          h('i', { 'aria-hidden': true, style: { backgroundColor: palette[role] } }),
          role === 'accent'
            ? h('code', null, palette[role])
            : h('span', { className: 'tsw__visually-hidden' }, `${t(label)} ${palette[role]}`))),
      h('span', { className: 'tsw__sheet-grade', title: `${t('contrastText')} ${report.text.ratio.toFixed(1)}:1` },
        report.text.grade))),
  scene === 'controls'
    ? renderControlsScene(t)
    : scene === 'palette'
      ? renderPaletteScene(palette, report, t, onCopyHex)
      : renderChatScene(t));
}

export function ThemeCard({ item, t, selected, pairedDark, applied, favorite, onSelect, onFavorite, onDelete }) {
  const name = item.custom ? item.name : t(`name.${item.id}`);
  const desc = item.custom ? item.description : t(`description.${item.id}`);
  const descId = React.useId();
  const modeStrips = ['light', 'dark'].map(mode => {
    const color = item[mode];
    return h('span', { className: 'tsw__card-half', key: mode, style: paletteVariables(color) },
      h('i', { className: 'tsw__card-mini' }, h('i', null), h('i', null), h('i', null)));
  });
  return h('li', { className: 'tsw__tile', 'data-selected': selected ? '' : undefined, 'data-paired': pairedDark ? '' : undefined, 'data-custom': item.custom ? '' : undefined },
    h('button', {
      type: 'button', className: 'tsw__tile-select', 'aria-pressed': selected, 'aria-label': name,
      'aria-describedby': descId, onClick: event => onSelect(item.id, event.currentTarget),
    },
    h('span', { className: 'tsw__card-art', 'aria-hidden': true }, modeStrips),
    h('span', { className: 'tsw__tile-content' },
      h('strong', null, name, item.custom && h('em', { className: 'tsw__custom-tag' }, t('customBadge'))),
      h('span', { id: descId, className: 'tsw__tile-description' }, desc,
        applied && h('span', { className: 'tsw__visually-hidden' }, ` · ${t('applied')}`)),
      (applied || selected || pairedDark) && h('span', { className: 'tsw__tile-status', 'aria-hidden': true },
        glyph(applied ? 'check' : pairedDark ? 'sunMoon' : 'swatches', 13),
        t(applied ? 'applied' : pairedDark ? 'pairedDarkBadge' : 'selected')))),
    h('div', { className: 'tsw__tile-tools' },
      item.custom && onDelete && h('button', {
        type: 'button', className: 'tsw__tile-icon', 'aria-label': `${t('deleteCustom')}: ${name}`,
        title: `${t('deleteCustom')}: ${name}`, onClick: () => onDelete(item),
      }, glyph('trash', 14)),
      h('button', {
        type: 'button', className: 'tsw__star', 'aria-label': `${t('star')}: ${name}`,
        'aria-pressed': favorite, title: `${t('star')}: ${name}`, onClick: () => onFavorite(item.id),
      }, glyph('star', 16, favorite))));
}
