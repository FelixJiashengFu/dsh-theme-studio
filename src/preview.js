import { evaluateContrast, modePresetId, previewPalette, resolvedFont, resolvedRadius } from './appearance.js';
import { glyph } from './controls.js';
import { presetFor } from './state.js';
import { antigravityAppTheme } from './antigravity.js';
import { wallpaperSvg } from './wallpaper.js';
import { upcomingFestivals } from './festivals.js';

const festivalArtCache = new Map();

/** A festival scene as a CSS image. Only the featured card animates; the rest are stills. */
function festivalArt(preset, mode, still = true) {
  const key = `${preset.id}-${mode}-${still}`;
  if (!festivalArtCache.has(key)) {
    const svg = wallpaperSvg(previewPalette({ id: preset.id }, mode), { presetId: preset.id, slot: 'home', still });
    festivalArtCache.set(key, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  }
  return festivalArtCache.get(key);
}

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

// Color vision deficiency matrices at full severity (Machado, Oliveira & Fernandes, 2009).
// They apply in linear RGB, which is also the default space of SVG filters.
const visionMatrices = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
export const VISION_MODES = ['normal', ...Object.keys(visionMatrices)];

export function VisionFilters() {
  return h('svg', { className: 'tsw__visually-hidden', 'aria-hidden': true, focusable: false },
    Object.entries(visionMatrices).map(([id, m]) => h('filter', { key: id, id: `tsw-vision-${id}` },
      h('feColorMatrix', {
        type: 'matrix',
        values: [0, 3, 6].map(row => `${m[row]} ${m[row + 1]} ${m[row + 2]} 0 0`).join(' ') + ' 0 0 0 1 0',
      }))));
}

/** Mirrors the App's Home view using the very seeds and art that the export writes. */
function AntigravityScene({ value, mode, customThemes, wallpapers, t }) {
  const { seeds, art } = React.useMemo(() => {
    const palette = previewPalette(value, mode, customThemes);
    const svg = wallpapers && wallpaperSvg(palette, { presetId: modePresetId(value, mode), slot: 'home' });
    return {
      seeds: antigravityAppTheme(value, mode, { customThemes, wallpapers }).seeds,
      art: svg ? `url("data:image/svg+xml,${encodeURIComponent(svg)}")` : 'none',
    };
  }, [value, mode, customThemes, wallpapers]);
  const vars = Object.fromEntries(Object.entries(seeds).map(([key, color]) => [`--tsw-ag-${key}`, color]));
  return h('div', { className: 'tsw__ag', style: vars, 'aria-label': t('agSampleLabel') },
    h('div', { className: 'tsw__ag-side' },
      h('strong', null, 'Antigravity'),
      h('span', { className: 'tsw__ag-row tsw__ag-row--on' }, t('agSampleNew')),
      h('span', { className: 'tsw__ag-row' }, t('sampleProject')),
      h('span', { className: 'tsw__ag-row' }, t('railTools'))),
    h('div', { className: 'tsw__ag-main' },
      h('div', { className: 'tsw__ag-art', style: { backgroundImage: art }, 'aria-hidden': true }),
      h('div', { className: 'tsw__ag-hero' },
        h('strong', null, t('agSampleGreeting')),
        h('div', { className: 'tsw__ag-composer' },
          h('span', null, t('agSampleComposer')),
          h('b', null, glyph('arrow', 12))),
        h('div', { className: 'tsw__ag-chips' },
          h('span', { style: { color: seeds.success } }, t('sampleStatus')),
          h('span', { style: { color: seeds.warning } }, t('sampleWarn')),
          h('span', { style: { color: seeds.error } }, t('roleError')),
          h('code', null, 'themes/*.json')))));
}

export function PreviewSheet({ value, mode, scene = 'chat', customThemes = [], hostScheme, onCopyHex, wallpapers = true, t }) {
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
  scene !== 'antigravity' && presetFor(modePreset, customThemes).group === 'festival' && h('div', {
    className: 'tsw__sheet-art', 'aria-hidden': true, style: { backgroundImage: festivalArt(presetFor(modePreset), mode) },
  }),
  scene === 'controls'
    ? renderControlsScene(t)
    : scene === 'palette'
      ? renderPaletteScene(palette, report, t, onCopyHex)
      : scene === 'antigravity'
        ? h(AntigravityScene, { value, mode, customThemes, wallpapers, t })
        : renderChatScene(t));
}

const FEATURED_FESTIVALS = 5;

export function FestivalShelf({ t, mode, selectedId, onSelect }) {
  const [expanded, setExpanded] = React.useState(false);
  const festivals = React.useMemo(() => upcomingFestivals(), []);
  const dateFormat = React.useMemo(() => new Intl.DateTimeFormat(t('exportLanguage') === 'zh' ? 'zh-CN' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }), [t]);
  const listId = React.useId();
  const countdown = ({ active, daysUntil }) => {
    if (active) return t('festivalNow');
    return daysUntil === 1 ? t('festivalTomorrow') : t('festivalIn', { days: daysUntil });
  };
  return h('section', { className: 'tsw__festivals', 'aria-label': t('festivalTitle') },
    h('div', { className: 'tsw__library-heading' },
      h('div', null,
        h('h2', null, t('festivalTitle')),
        h('p', null, t('festivalHelp', { count: festivals.length }))),
      studioButton(expanded ? t('festivalLess') : t('festivalAll', { count: festivals.length }), {
        'aria-expanded': expanded, 'aria-controls': listId, onClick: () => setExpanded(!expanded),
      })),
    h('ul', { className: 'tsw__festival-grid', id: listId }, (expanded ? festivals : festivals.slice(0, FEATURED_FESTIVALS)).map(({ preset, observance }, index) =>
      h('li', { key: preset.id, 'data-featured': index === 0 ? '' : undefined },
        h('button', { type: 'button', className: 'tsw__festival', 'aria-pressed': selectedId === preset.id, onClick: event => onSelect(preset.id, event.currentTarget) },
          h('span', { className: 'tsw__festival-art', 'aria-hidden': true, style: { backgroundImage: festivalArt(preset, mode, index !== 0) } }),
          h('span', { className: 'tsw__festival-copy' },
            h('strong', null, t(`name.${preset.id}`)),
            observance && h('span', { className: 'tsw__festival-when', 'data-active': observance.active ? '' : undefined }, countdown(observance)),
            observance && h('span', { className: 'tsw__festival-date', title: preset.when.sighted ? t('festivalSighted') : undefined }, dateFormat.format(observance.date)),
            index === 0 && h('span', { className: 'tsw__festival-date' }, t(`description.${preset.id}`))))))));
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
