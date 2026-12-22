import { previewPalette, resolvedRadius } from './appearance.js';
import { glyph } from './controls.js';

function paletteVariables(palette) {
  return Object.fromEntries(['bg', 'surface', 'rail', 'raised', 'edge', 'border', 'ink', 'muted', 'accent', 'success', 'onAccent']
    .filter(role => palette[role] !== undefined).map(role => [`--tsw-sample-${role}`, palette[role]]));
}

export function PreviewSheet({ value, mode, t }) {
  const palette = previewPalette(value, mode);
  return h('figure', {
    className: 'tsw__sheet', style: paletteVariables(palette), 'data-radius': resolvedRadius(value),
    'data-pixel': value.id === 'pixel' ? '' : undefined,
  },
  h('figcaption', { className: 'tsw__sheet-caption' },
    h('strong', null, t(mode)),
    h('div', { className: 'tsw__sheet-swatches' },
      [['bg', 'canvas'], ['raised', 'surface'], ['accent', 'sampleAccent']].map(([role, label]) =>
        h('span', { key: role, title: `${t(label)} ${palette[role]}` },
          h('i', { 'aria-hidden': true, style: { backgroundColor: palette[role] } }),
          role === 'accent' ? h('code', null, palette[role]) : h('span', { className: 'tsw__visually-hidden' }, `${t(label)} ${palette[role]}`))))),
  h('div', { className: 'tsw__sample', 'aria-label': t('sampleLabel') },
    h('div', { className: 'tsw__sample-rail' },
      h('span', { className: 'tsw__sample-mark' }, glyph('swatches', 13)),
      h('span', { className: 'tsw__sample-home' }, t('railHome')),
      h('span', null, t('railNotes'))),
    h('div', { className: 'tsw__sample-body' },
      h('div', { className: 'tsw__sample-title' }, t('sampleProject')),
      h('div', { className: 'tsw__sample-prompt' }, t('samplePrompt')),
      h('div', { className: 'tsw__sample-answer' }, t('sampleAnswer')),
      h('code', { className: 'tsw__sample-code' }, 'studio: ', h('b', null, 'ready')),
      h('div', { className: 'tsw__sample-actions' },
        h('span', { className: 'tsw__sample-status' }, glyph('check', 12), t('sampleStatus')),
        h('span', { className: 'tsw__sample-action' }, t('sampleAction'), glyph('next', 12))))));
}

export function ThemeCard({ item, t, selected, applied, favorite, onSelect, onFavorite }) {
  const name = t(`name.${item.id}`);
  const descId = React.useId();
  const modeStrips = ['light', 'dark'].map(mode => {
    const color = item[mode];
    return h('span', { className: 'tsw__card-half', key: mode, style: paletteVariables(color) },
      h('i', { className: 'tsw__card-mini' }, h('i', null), h('i', null), h('i', null)));
  });
  return h('li', { className: 'tsw__tile', 'data-selected': selected ? '' : undefined },
    h('button', {
      type: 'button', className: 'tsw__tile-select', 'aria-pressed': selected, 'aria-label': name,
      'aria-describedby': descId, onClick: event => onSelect(item.id, event.currentTarget),
    },
    h('span', { className: 'tsw__card-art', 'aria-hidden': true }, modeStrips),
    h('span', { className: 'tsw__tile-content' },
      h('strong', null, name),
      h('span', { id: descId, className: 'tsw__tile-description' }, t(`description.${item.id}`),
        applied && h('span', { className: 'tsw__visually-hidden' }, ` · ${t('applied')}`)),
      (applied || selected) && h('span', { className: 'tsw__tile-status', 'aria-hidden': true },
        glyph(applied ? 'check' : 'swatches', 13), t(applied ? 'applied' : 'selected')))),
    h('button', {
      type: 'button', className: 'tsw__star', 'aria-label': `${t('star')}: ${name}`,
      'aria-pressed': favorite, title: `${t('star')}: ${name}`, onClick: () => onFavorite(item.id),
    }, glyph('star', 16, favorite)));
}
