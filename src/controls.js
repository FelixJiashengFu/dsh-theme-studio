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
    undo: 'M9 14 4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
    redo: 'M15 14l5-5-5-5 M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
    dice: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z M9 9h.01 M15 9h.01 M12 12h.01 M9 15h.01 M15 15h.01',
    copy: 'M9 9h10v11H9z M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
    download: 'M12 3v12m0 0-4-4m4 4 4-4M4 18v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1',
    upload: 'M12 15V3m0 0-4 4m4-4 4 4M4 18v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1',
    plus: 'M12 5v14M5 12h14',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3',
    sunMoon: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9Z M12 3v18',
    code: 'm8 8-4 4 4 4m8-8 4 4-4 4m-3-9-2 10',
    sliders: 'M4 7h16M4 17h16M9 4v6M15 14v6',
    chevronDown: 'm6 9 6 6 6-6',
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
    icon && glyph(icon, variant === 'compact' ? 14 : 16), label);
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
