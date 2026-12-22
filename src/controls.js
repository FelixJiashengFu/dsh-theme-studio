export function glyph(name, size = 16, filled = false) {
  const paths = {
    sparkle: 'M12 2.8l2.16 6.33 6.34 2.17-6.34 2.17L12 19.8l-2.17-6.33L3.5 11.3l6.33-2.17L12 2.8Z M19 4v4 M17 6h4',
    star: 'm12 3 2.73 5.54 6.12.89-4.42 4.31 1.04 6.09L12 16.95l-5.47 2.88 1.04-6.09-4.42-4.31 6.12-.89L12 3Z',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm4.7-1.8 4.3 4.3',
    reset: 'M4 10a8 8 0 1 1 2.05 7.28M4 4v6h6',
    check: 'm5 12 4.5 4.5L19 7',
    arrow: 'M12 19V5m-5 5 5-5 5 5',
    next: 'M4 12h15m-5-5 5 5-5 5',
    close: 'm6 6 12 12M18 6 6 18',
    swatches: 'M4 6h16v12H4z M9 6v12 M14 6v12',
  };
  return h('svg', {
    width: size, height: size, viewBox: '0 0 24 24', fill: filled ? 'currentColor' : 'none',
    stroke: 'currentColor', strokeWidth: 1.65, strokeLinecap: 'round', strokeLinejoin: 'round',
    'aria-hidden': true, focusable: false,
  }, h('path', { d: paths[name] }));
}

export function PanelIcon({ size = 20 }) {
  return glyph('swatches', size);
}

export function studioButton(label, { variant = '', icon, ...props } = {}) {
  return h('button', { type: 'button', className: `tsw__button${variant ? ` tsw__button--${variant}` : ''}`, ...props },
    icon && glyph(icon), label);
}

export function Segment({ label, value, options, onChange, variant = '', legend = false }) {
  const name = React.useId();
  return h('fieldset', { className: `tsw__segment${variant ? ` tsw__segment--${variant}` : ''}` },
    h('legend', { className: legend ? 'tsw__field-label' : 'tsw__visually-hidden' }, label),
    h('div', { className: 'tsw__segment-track' }, options.map(([id, text]) =>
      h('label', { className: 'tsw__segment-choice', key: id },
        h('input', { type: 'radio', name, value: id, checked: id === value, onChange: () => onChange(id) }),
        h('span', null, text)))));
}
