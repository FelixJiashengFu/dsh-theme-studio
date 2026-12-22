import { PRESETS } from './presets.js';
import { DEFAULT_CHOICE, DENSITY_OPTIONS, RADIUS_OPTIONS, equalChoices, presetFor, validHex } from './state.js';
import { MODES } from './appearance.js';
import { GROUPS } from './messages.js';
import { glyph, Segment, studioButton } from './controls.js';
import { PreviewSheet, ThemeCard } from './preview.js';

export function filterPresets({ category, favoritesOnly, favorites, query }) {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return PRESETS.filter(preset => {
    if (category !== 'all' && category !== preset.group) return false;
    if (favoritesOnly && !favorites.includes(preset.id)) return false;
    const text = [preset.id.replaceAll('-', ' '), ...Object.values(preset.copy).flatMap(Object.values), preset.light.accent, preset.dark.accent].join(' ').toLowerCase();
    return tokens.every(token => text.includes(token.replaceAll('-', ' ')));
  });
}

function tuneOptions(values, type, t) {
  return values.map(id => [id, t(`${type}.${id}`)]);
}

function focusSection(ref) {
  ref.current?.focus({ preventScroll: true });
  ref.current?.scrollIntoView({ block: 'start' });
}

function Tuner({ value, baseMode, t, edit, rawHex, setHex, invalidHex, hexErrorId }) {
  const hexId = React.useId();
  const base = presetFor(value.id)[baseMode].accent;
  return h('section', { className: 'tsw__tuner', 'aria-label': t('customize') },
    h('h2', null, t('customize')),
    h('div', { className: 'tsw__accent-control' },
      h('div', { className: 'tsw__field-label' }, t('accent')),
      h('div', { className: 'tsw__accent-inputs' },
        h('input', {
          type: 'color', value: value.accent ?? base, 'aria-label': t('pick'),
          onChange: event => {
            edit({ accent: event.target.value.toUpperCase() });
            setHex(null);
          },
        }),
        h('label', { className: 'tsw__visually-hidden', htmlFor: hexId }, t('seed')),
        h('input', {
          id: hexId, className: 'tsw__hex', type: 'text', value: rawHex ?? value.accent ?? base,
          maxLength: 7, autoComplete: 'off', autoCapitalize: 'characters', spellCheck: false,
          'aria-invalid': invalidHex || undefined, 'aria-describedby': invalidHex ? hexErrorId : undefined,
          onChange: event => {
            const raw = event.target.value;
            const hex = raw.startsWith('#') ? raw : `#${raw}`;
            if (validHex(hex)) edit({ accent: hex.toUpperCase() });
            setHex(raw);
          },
          onBlur: () => { if (!invalidHex) setHex(null); },
          onKeyDown: event => { if (event.key === 'Enter') { if (!invalidHex) setHex(null); } },
        })),
      invalidHex ? h('p', { className: 'tsw__field-error', id: hexErrorId }, t('hexError'))
        : h('p', { className: 'tsw__hint' }, t('colorHelp')),
      studioButton(t('baseAccent'), {
        variant: 'quiet', icon: 'reset', disabled: value.accent === null && rawHex === null,
        onClick: () => { edit({ accent: null }); setHex(null); },
      })),
    h(Segment, { label: t('radius'), value: value.radius, options: tuneOptions(RADIUS_OPTIONS, 'radius', t),
      onChange: radius => edit({ radius }), legend: true, variant: 'field' }),
    h(Segment, { label: t('density'), value: value.density, options: tuneOptions(DENSITY_OPTIONS, 'density', t),
      onChange: density => edit({ density }), legend: true, variant: 'field' }));
}

export function ThemeStudioPage({ studio, t }) {
  const state = React.useSyncExternalStore(studio.subscribe, studio.getSnapshot);
  const [draft, setDraft] = React.useState(state.applied);
  const [rawHex, setHex] = React.useState(null);
  const [previewMode, setPreviewMode] = React.useState('compare');
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [favoritesOnly, setFavoritesOnly] = React.useState(false);
  const [feedback, setFeedback] = React.useState(null);
  const [restoreFeedback, setRestoreFeedback] = React.useState(null);
  const [favoriteTouched, setFavoriteTouched] = React.useState(false);
  const previewRef = React.useRef(null);
  const libraryRef = React.useRef(null);
  const lastCard = React.useRef(null);
  const favoritesRef = React.useRef(null);
  const trialRef = React.useRef(null);
  const focusPreview = React.useRef(false);
  const galleryHint = React.useId();
  const hexErrorId = React.useId();
  const filtered = filterPresets({ category, favoritesOnly, favorites: state.favorites, query });
  const adjusted = (value) => value.accent !== null || value.radius !== 'auto' || value.density !== 'balanced';
  const hasDraft = !equalChoices(state.applied, draft);
  const isTrialDraft = equalChoices(state.trial, draft);
  const invalidHex = rawHex !== null && !validHex(rawHex.startsWith('#') ? rawHex : `#${rawHex}`);
  const canApply = hasDraft || !state.persistent || state.error === 'restore' || state.error === 'apply';
  const canRestore = !equalChoices(state.applied, DEFAULT_CHOICE) || Boolean(state.trial || state.error) || !state.persistent;
  const canTrial = hasDraft && !invalidHex;
  const visibleModes = previewMode === 'compare' ? MODES : [previewMode];

  React.useLayoutEffect(() => () => { studio.cancelTrial(); }, [studio]);
  React.useLayoutEffect(() => {
    if (focusPreview.current) {
      focusPreview.current = false;
      focusSection(previewRef);
    }
  }, [draft.id]);

  function endTrial() {
    if (!state.trial) return true;
    if (!studio.cancelTrial()) return false;
    setFeedback('ended');
    return true;
  }

  function changeDraft(next) {
    if (!equalChoices(next, draft)) {
      setDraft(next);
      setFeedback(null);
    }
  }

  function select(id, card) {
    lastCard.current = card;
    if (id === draft.id) { focusSection(previewRef); return; }
    focusPreview.current = true;
    changeDraft(id === state.applied.id ? state.applied : { ...DEFAULT_CHOICE, id });
    setHex(null);
  }

  function discardDraft() {
    changeDraft(state.applied);
    setHex(null);
    focusSection(previewRef);
  }

  function applyDraft(value, restore = false) {
    setRestoreFeedback(null);
    if (!studio.commit(value)) {
      setFeedback(null);
      if (restore) setRestoreFeedback('error.apply');
      return;
    }
    setDraft(value);
    setHex(null);
    setFeedback(restore ? null : 'saved');
    if (restore) setRestoreFeedback(studio.getSnapshot().persistent ? 'restored' : 'storageWarning');
  }

  function startTrial(event, swap = false) {
    if (!canTrial) return;
    setRestoreFeedback(null);
    if (studio.tryGlobally(draft)) {
      setFeedback(null);
      if (swap && event.detail === 0) trialRef.current?.focus({ preventScroll: true });
    }
  }

  function clearFilters() {
    setQuery('');
    setCategory('all');
    setFavoritesOnly(false);
    focusSection(libraryRef);
  }

  function browseLibrary() {
    focusSection(lastCard.current?.isConnected ? lastCard : libraryRef);
  }

  function favorite(id) {
    if (favoritesOnly && state.favorites.includes(id)) focusSection(favoritesRef);
    if (studio.toggleFavorite(id)) setFavoriteTouched(true);
  }

  let message = null;
  if (state.error) message = restoreFeedback === `error.${state.error}` ? null : t(`error.${state.error}`);
  else if (state.trial) message = t('trialActive', { name: t(`name.${state.trial.id}`) });
  else if (feedback) message = t(feedback);

  return h('div', {
    className: 'tsw', 'data-density': (state.trial ?? state.applied).density, 'data-theme-studio-version': STUDIO_VERSION,
    onKeyDown: event => {
      if (event.key === 'Escape' && state.trial && !event.defaultPrevented) { event.preventDefault(); endTrial(); }
    },
  }, h('div', { className: 'tsw__container' },
    h('header', { className: 'tsw__header' },
      h('div', { className: 'tsw__header-copy' },
        h('div', { className: 'tsw__mark', 'aria-hidden': true }, glyph('swatches', 24)),
        h('h1', null, t('heading')),
        h('p', null, t('lead')),
        studioButton(t('browse'), { variant: 'quiet', icon: 'next', onClick: browseLibrary })),
      h('div', { className: 'tsw__header-current' },
        h('span', { className: 'tsw__current-label' }, glyph('check', 14), t('applied')),
         h('strong', null, t(`name.${state.applied.id}`), adjusted(state.applied) && h('small', null, ' ', t('adjusted'))),
         studioButton(t('restore'), {
          variant: 'quiet', icon: 'reset', 'aria-disabled': !canRestore,
          onClick: () => { if (canRestore) applyDraft(DEFAULT_CHOICE, true); },
        }),
        h('div', { className: 'tsw__restore-status', role: 'status' }, restoreFeedback ? t(restoreFeedback) : ''))),
    h('section', { className: 'tsw__bench', 'aria-label': t('preview') },
      h('div', { className: 'tsw__bench-main' },
        h('div', { className: 'tsw__preview-head' },
          h('div', null,
            h('div', { className: 'tsw__preview-label' }, t('preview'),
              hasDraft && h('span', { className: 'tsw__draft-label' }, t(isTrialDraft ? 'trialBadge' : 'draft'))),
            h('h2', { tabIndex: -1, ref: previewRef }, t(`name.${draft.id}`)),
            h('p', null, t(`description.${draft.id}`))),
          h(Segment, { label: t('mode'), value: previewMode, options: ['compare', ...MODES].map(mode => [mode, t(mode)]),
            onChange: setPreviewMode, variant: 'mode' })),
        h('div', { className: 'tsw__sheets', 'data-mode': previewMode, 'data-sample-density': draft.density },
          visibleModes.map(mode => h(PreviewSheet, { key: mode, mode, value: draft, t }))),
        h('p', { className: 'tsw__hint tsw__hint--mode' }, t('settingsHint')),
        h('div', { className: 'tsw__action-bar', 'data-trial': state.trial ? '' : undefined },
          h('div', { className: 'tsw__buttons' },
            studioButton(t(canApply ? 'apply' : 'appliedButton'), { variant: 'primary', icon: 'check',
              'aria-disabled': invalidHex || !canApply, onClick: () => { if (canApply && !invalidHex) applyDraft(draft); } }),
            studioButton(t(state.trial ? 'cancelTrial' : 'trial'), {
              ref: trialRef, icon: state.trial ? 'close' : 'sparkle', 'aria-disabled': !state.trial && !canTrial,
              onClick: state.trial ? endTrial : startTrial,
            }),
            state.trial && hasDraft && !isTrialDraft && studioButton(t('switchTrial'), {
              icon: 'sparkle', disabled: invalidHex, onClick: event => startTrial(event, true),
            }),
            (hasDraft || invalidHex) && studioButton(t('discard'), { variant: 'quiet', onClick: discardDraft }),
            studioButton(t('gallery'), { variant: 'quiet', icon: 'next', onClick: browseLibrary })),
          h('div', { className: 'tsw__feedback', 'data-error': state.error ? '' : undefined, role: 'status' },
            message && h('div', null, message),
            !state.persistent && h('div', null, t('storageWarning'))))),
      h(Tuner, { value: draft, baseMode: previewMode === 'dark' ? 'dark' : 'light', t, rawHex, setHex,
        invalidHex, hexErrorId, edit: patch => changeDraft({ ...draft, ...patch }) })),
    h('section', { className: 'tsw__library', 'aria-label': t('gallery') },
      h('div', { className: 'tsw__library-heading' },
        h('div', null, h('h2', { tabIndex: -1, ref: libraryRef }, t('gallery')),
          h('p', { id: galleryHint }, t('libraryCount', { count: filtered.length, total: PRESETS.length }))),
        studioButton(hasDraft ? t('previewNamed', { name: t(`name.${draft.id}`) }) : t('currentPreview'), {
          icon: 'arrow', variant: hasDraft ? '' : 'quiet', onClick: () => focusSection(previewRef),
        })),
      h('div', { className: 'tsw__filters' },
        h('label', { className: 'tsw__search' }, glyph('search'),
          h('span', { className: 'tsw__visually-hidden' }, t('search')),
          h('input', { type: 'search', value: query, maxLength: 100, placeholder: t('searchPrompt'), onChange: event => setQuery(event.target.value) })),
        h('select', { value: category, 'aria-label': t('category'), onChange: event => setCategory(event.target.value) },
          h('option', { value: 'all' }, t('all')),
          GROUPS.map(id => h('option', { key: id, value: id }, t(`group.${id}`)))),
        studioButton(t('favorites'), { ref: favoritesRef, icon: 'star', 'aria-pressed': favoritesOnly, onClick: () => setFavoritesOnly(!favoritesOnly) })),
      h('div', { className: 'tsw__gallery-status', role: 'status' }, favoriteTouched && !state.persistent ? t('storageWarning') : ''),
      filtered.length ? h('ul', { className: 'tsw__tiles', 'aria-describedby': galleryHint }, filtered.map(item => h(ThemeCard, {
        key: item.id, item, t, selected: draft.id === item.id, applied: state.applied.id === item.id,
        favorite: state.favorites.includes(item.id), onSelect: select, onFavorite: favorite,
      }))) : h('div', { className: 'tsw__empty' },
        h('p', { role: 'status' }, t(favoritesOnly && state.favorites.length === 0 ? 'noFavorites' : 'noMatches')),
        studioButton(t('clear'), { variant: 'quiet', icon: 'reset', onClick: clearFilters })))));
}
