import { accentHarmonies, normalizeHex, synthesizeCustomPalette, validHex } from './color.js';
import {
  CODE_THEME_OPTIONS, CONTRAST_OPTIONS, CORNER_SHAPE_OPTIONS, DEFAULT_CHOICE, DENSITY_OPTIONS,
  FONT_OPTIONS, MAX_CUSTOM_THEMES, RADIUS_OPTIONS, SIDEBAR_STYLE_OPTIONS, SURFACE_TINT_OPTIONS,
  allPresets, equalChoices, exportThemePayload, isAdjustedChoice, presetFor,
} from './state.js';
import { MODES, appearanceFor, evaluateContrast, exportCssSnippet, modePresetId, previewPalette } from './appearance.js';
import { GROUPS } from './messages.js';
import { Segment, glyph, studioButton } from './controls.js';
import { ANTIGRAVITY_CLI_DIR, ANTIGRAVITY_PLUGIN_DIR, ANTIGRAVITY_TARGETS, antigravityArchive, antigravityArtPaths } from './antigravity.js';
import { FestivalShelf, PreviewSheet, ThemeCard, VISION_MODES, VisionFilters, themeDescription, themeDisplayName } from './preview.js';

const SCENES = ['chat', 'controls', 'palette', 'antigravity'];
const TUNER_TABS = ['color', 'style', 'craft', 'antigravity'];
const HISTORY_LIMIT = 30;
const HISTORY_MERGE_MS = 900;

/**
 * Adds a draft to the undo stack. Edits that share a mergeKey in quick succession,
 * such as one drag across the color picker, collapse into a single undo step.
 */
export function pushHistory(stack, next, { mergeKey = null, now = Date.now() } = {}) {
  if (equalChoices(stack.entries[stack.index], next)) return stack;
  const kept = stack.entries.slice(0, stack.index + 1);
  if (mergeKey && stack.mergeKey === mergeKey && now - stack.at < HISTORY_MERGE_MS && kept.length > 1) kept.pop();
  const entries = [...kept, next].slice(-HISTORY_LIMIT);
  return { entries, index: entries.length - 1, mergeKey, at: now };
}

const freshHistory = choice => ({ entries: [choice], index: 0, mergeKey: null, at: 0 });

export function filterPresets({ category, favoritesOnly, favorites, query, customThemes = [] }) {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return allPresets(customThemes).filter(preset => {
    if (category !== 'all' && category !== preset.group) return false;
    if (favoritesOnly && !favorites.includes(preset.id)) return false;
    const text = [
      preset.id.replaceAll('-', ' '),
      ...Object.values(preset.copy).flatMap(Object.values),
      ...(preset.tags ?? []),
      preset.light.accent,
      preset.dark.accent,
    ].join(' ').toLowerCase();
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

function isEditableTarget(target) {
  if (!target || typeof target.tagName !== 'string') return false;
  const tag = target.tagName.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

async function writeClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

/** Reads shipped artwork back as bytes, so that an exported plugin carries the full-size pictures. */
async function loadArt(paths) {
  return Object.fromEntries(await Promise.all(paths.map(async path => {
    const response = await fetch(STUDIO_ART[path]);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return [path, new Uint8Array(await response.arrayBuffer())];
  })));
}

function triggerDownload(filename, content, type) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') return false;
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Some engines read the blob after click() returns.
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

function ColorTab({ panel, value, baseMode, customThemes, t, edit, rawHex, setHex, invalidHex, hexErrorId }) {
  const hexId = React.useId();
  const baseAccent = presetFor(modePresetId(value, baseMode), customThemes)[baseMode].accent;
  const harmonies = accentHarmonies(value.accent ?? baseAccent, baseAccent);
  const lightPalette = previewPalette(value, 'light', customThemes);
  const darkPalette = previewPalette(value, 'dark', customThemes);
  const lightStats = evaluateContrast(value, 'light', customThemes);
  const darkStats = evaluateContrast(value, 'dark', customThemes);

  return h('div', { className: 'tsw__tab-panel', role: 'tabpanel', ...panel },
    h('div', { className: 'tsw__accent-control' },
      h('div', { className: 'tsw__field-label' }, t('accent')),
      h('div', { className: 'tsw__accent-inputs' },
        h('input', {
          type: 'color', value: value.accent ?? baseAccent, 'aria-label': t('pick'),
          onChange: event => {
            edit({ accent: event.target.value.toUpperCase() }, 'accent');
            setHex(null);
          },
        }),
        h('label', { className: 'tsw__visually-hidden', htmlFor: hexId }, t('seed')),
        h('input', {
          id: hexId, className: 'tsw__hex', type: 'text', value: rawHex ?? value.accent ?? baseAccent,
          maxLength: 7, autoComplete: 'off', autoCapitalize: 'characters', spellCheck: false,
          'aria-invalid': invalidHex || undefined, 'aria-describedby': invalidHex ? hexErrorId : undefined,
          onChange: event => {
            const raw = event.target.value;
            const hex = raw.startsWith('#') ? raw : `#${raw}`;
            if (validHex(hex)) edit({ accent: hex.toUpperCase() });
            setHex(raw);
          },
          onBlur: () => { if (!invalidHex) setHex(null); },
          onKeyDown: event => { if (event.key === 'Enter' && !invalidHex) setHex(null); },
        })),
      h('div', { className: 'tsw__harmonies', 'aria-label': t('harmonies') },
        harmonies.map(hex => h('button', {
          key: hex, type: 'button', className: 'tsw__harmony-dot',
          'aria-label': `${t('accent')} ${hex}`,
          'aria-pressed': value.accent === hex,
          title: hex,
          style: { backgroundColor: hex },
          onClick: () => { edit({ accent: hex }); setHex(null); },
        }))),
      invalidHex
        ? h('p', { className: 'tsw__field-error', id: hexErrorId }, t('hexError'))
        : h('p', { className: 'tsw__hint' }, t('colorHelp')),
      value.accent && h('div', { className: 'tsw__tuned-readout' },
        h('span', { className: 'tsw__tuned-title' }, t('tunedReadout')),
        h('div', { className: 'tsw__tuned-pair' },
          h('span', null,
            h('i', { style: { backgroundColor: lightPalette.accent } }),
            t('light'), ' ', h('code', null, lightPalette.accent), ' ',
            h('em', null, `${lightStats.accent.ratio.toFixed(1)}:1`)),
          h('span', null,
            h('i', { style: { backgroundColor: darkPalette.accent } }),
            t('dark'), ' ', h('code', null, darkPalette.accent), ' ',
            h('em', null, `${darkStats.accent.ratio.toFixed(1)}:1`)))),
      studioButton(t('baseAccent'), {
        variant: 'quiet', icon: 'reset', disabled: value.accent === null && rawHex === null,
        onClick: () => { edit({ accent: null }); setHex(null); },
      })),
    h(Segment, {
      label: t('surfaceTint'), value: value.surfaceTint,
      options: tuneOptions(SURFACE_TINT_OPTIONS, 'surfaceTint', t),
      onChange: surfaceTint => edit({ surfaceTint }), legend: true, variant: 'field',
    }),
    h(Segment, {
      label: t('contrast'), value: value.contrast,
      options: tuneOptions(CONTRAST_OPTIONS, 'contrast', t),
      onChange: contrast => edit({ contrast }), legend: true, variant: 'field',
    }),
    h(Segment, {
      label: t('codeTheme'), value: value.codeTheme,
      options: tuneOptions(CODE_THEME_OPTIONS, 'codeTheme', t),
      onChange: codeTheme => edit({ codeTheme }), legend: true, variant: 'field',
    }));
}

function StyleTab({ panel, value, t, edit }) {
  return h('div', { className: 'tsw__tab-panel', role: 'tabpanel', ...panel },
    h(Segment, {
      label: t('radius'), value: value.radius, options: tuneOptions(RADIUS_OPTIONS, 'radius', t),
      onChange: radius => edit({ radius }), legend: true, variant: 'field',
    }),
    h(Segment, {
      label: t('cornerShape'), value: value.cornerShape, options: tuneOptions(CORNER_SHAPE_OPTIONS, 'cornerShape', t),
      onChange: cornerShape => edit({ cornerShape }), legend: true, variant: 'field',
    }),
    h(Segment, {
      label: t('font'), value: value.font, options: tuneOptions(FONT_OPTIONS, 'font', t),
      onChange: font => edit({ font }), legend: true, variant: 'field',
    }),
    h(Segment, {
      label: t('sidebarStyle'), value: value.sidebarStyle, options: tuneOptions(SIDEBAR_STYLE_OPTIONS, 'sidebarStyle', t),
      onChange: sidebarStyle => edit({ sidebarStyle }), legend: true, variant: 'field',
    }),
    h(Segment, {
      label: t('density'), value: value.density, options: tuneOptions(DENSITY_OPTIONS, 'density', t),
      onChange: density => edit({ density }), legend: true, variant: 'field',
    }));
}

function CraftTab({
  panel, value, customThemes, t, edit, onSaveCustom, onCopyJson, onDownloadJson, onCopyCss, onImportJson, craftNotice,
}) {
  const [name, setName] = React.useState('');
  const [lightBg, setLightBg] = React.useState('#F5F2EA');
  const [darkBg, setDarkBg] = React.useState('#151924');
  const [seedAccent, setSeedAccent] = React.useState('#3867D6');
  const [nameError, setNameError] = React.useState(false);
  const [showImport, setShowImport] = React.useState(false);
  const [importText, setImportText] = React.useState('');
  const [editingId, setEditingId] = React.useState(null);
  const nameId = React.useId();
  const darkSelectId = React.useId();
  const presets = allPresets(customThemes);
  const splitActive = value.darkId !== null;
  const synthesized = synthesizeCustomPalette({ lightBg, darkBg, accent: seedAccent });
  const current = presetFor(value.id, customThemes);
  const editing = customThemes.find(item => item.id === editingId) ?? null;
  const atLimit = !editing && customThemes.length >= MAX_CUSTOM_THEMES;

  function loadSeeds(theme, id) {
    setEditingId(id);
    setName(id ? theme.name : '');
    setLightBg(id ? theme.seed.lightBg : theme.light.bg);
    setDarkBg(id ? theme.seed.darkBg : presetFor(value.darkId ?? value.id, customThemes).dark.bg);
    setSeedAccent(id ? theme.seed.accent : value.accent ?? theme.light.accent);
    setNameError(false);
  }

  function toggleSplit() {
    if (splitActive) {
      edit({ darkId: null });
    } else {
      const suggestedDark = value.id === 'deep-space' ? 'nordic-fjord' : 'deep-space';
      edit({ darkId: suggestedDark });
    }
  }

  function submitCreator(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) { setNameError(true); return; }
    setNameError(false);
    const saved = onSaveCustom({ ...(editing ? { id: editing.id } : {}), name: trimmed, lightBg, darkBg, accent: seedAccent });
    if (saved) { setName(''); setEditingId(null); }
  }

  function submitImport() {
    if (onImportJson(importText)) {
      setImportText('');
      setShowImport(false);
    }
  }

  return h('div', { className: 'tsw__tab-panel tsw__craft-panel', role: 'tabpanel', ...panel },
    h('div', { className: 'tsw__craft-block' },
      h('div', { className: 'tsw__field-label' }, t('splitTitle')),
      h('p', { className: 'tsw__hint' }, t('splitHelp')),
      h('div', { className: 'tsw__split-controls' },
        studioButton(t(splitActive ? 'splitReset' : 'splitEnable'), {
          variant: 'compact',
          icon: splitActive ? 'reset' : 'sunMoon',
          'aria-pressed': splitActive,
          onClick: toggleSplit,
        }),
        splitActive && h('div', { className: 'tsw__split-select-wrap' },
          h('label', { htmlFor: darkSelectId, className: 'tsw__hint' }, t('splitDarkLabel')),
          h('span', { className: 'tsw__select-wrap' },
            h('select', {
              id: darkSelectId, className: 'tsw__select',
              value: value.darkId ?? value.id,
              onChange: event => edit({ darkId: event.target.value === value.id ? null : event.target.value }),
            }, presets.map(preset => h('option', { key: preset.id, value: preset.id }, themeDisplayName(preset, t, customThemes)))),
            glyph('chevronDown', 14))))),

    h('form', { className: 'tsw__craft-block', onSubmit: submitCreator },
      h('div', { className: 'tsw__field-label' }, editing ? t('creatorEditing', { name: editing.name }) : t('creatorTitle')),
      h('p', { className: 'tsw__hint' }, t(editing ? 'creatorEditHelp' : 'creatorHelp')),
      h('div', { className: 'tsw__share-actions' },
        studioButton(t('creatorFromCurrent'), { variant: 'compact', icon: 'swatches', onClick: () => loadSeeds(current, null) }),
        editing
          ? studioButton(t('creatorCancelEdit'), { variant: 'compact', icon: 'close', onClick: () => { setEditingId(null); setName(''); } })
          : studioButton(t('creatorEdit'), {
              variant: 'compact', icon: 'sliders', disabled: !current.custom,
              title: current.custom ? undefined : t('creatorEditOnlyCustom'), onClick: () => loadSeeds(current, current.id),
            })),
      h('label', { className: 'tsw__visually-hidden', htmlFor: nameId }, t('creatorName')),
      h('input', {
        id: nameId, className: 'tsw__text-input', type: 'text', maxLength: 40,
        placeholder: t('creatorNamePlaceholder'), value: name,
        onChange: event => { setName(event.target.value); if (nameError) setNameError(false); },
      }),
      nameError && h('p', { className: 'tsw__field-error' }, t('creatorNameError')),
      h('div', { className: 'tsw__seed-row' },
        [['creatorLightBg', lightBg, setLightBg], ['creatorDarkBg', darkBg, setDarkBg], ['creatorAccent', seedAccent, setSeedAccent]].map(([labelKey, color, setter]) =>
          h('label', { key: labelKey, className: 'tsw__seed-pick' },
            h('input', { type: 'color', value: normalizeHex(color), onChange: event => setter(event.target.value.toUpperCase()) }),
            h('span', null, t(labelKey))))),
      h('div', { className: 'tsw__seed-preview', 'aria-hidden': true },
        h('span', { style: { background: synthesized.light.bg, color: synthesized.light.ink, borderColor: synthesized.light.edge } },
          h('i', { style: { background: synthesized.light.accent } }), 'Aa'),
        h('span', { style: { background: synthesized.dark.bg, color: synthesized.dark.ink, borderColor: synthesized.dark.edge } },
          h('i', { style: { background: synthesized.dark.accent } }), 'Aa')),
      h('button', {
        type: 'submit', className: 'tsw__button tsw__button--compact', disabled: atLimit,
      }, glyph(editing ? 'check' : 'plus', 14), t(editing ? 'creatorUpdate' : 'creatorSave')),
      atLimit && h('p', { className: 'tsw__hint' }, t('creatorLimit'))),

    h('div', { className: 'tsw__craft-block' },
      h('div', { className: 'tsw__field-label' }, t('shareTitle')),
      h('p', { className: 'tsw__hint' }, t('shareHelp')),
      h('div', { className: 'tsw__share-actions' },
        studioButton(t('copyJson'), { variant: 'compact', icon: 'copy', onClick: onCopyJson }),
        studioButton(t('downloadJson'), { variant: 'compact', icon: 'download', onClick: onDownloadJson }),
        studioButton(t('copyCss'), { variant: 'compact', icon: 'code', onClick: onCopyCss }),
        studioButton(t(showImport ? 'importCancel' : 'importToggle'), {
          variant: 'compact', icon: 'upload', 'aria-expanded': showImport,
          onClick: () => setShowImport(!showImport),
        })),
      showImport && h('div', { className: 'tsw__import-box' },
        h('textarea', {
          className: 'tsw__textarea', rows: 4, value: importText,
          placeholder: t('importPlaceholder'),
          onChange: event => setImportText(event.target.value),
        }),
        studioButton(t('importSubmit'), {
          variant: 'compact', icon: 'check', disabled: !importText.trim(), onClick: submitImport,
        })),
      craftNotice && h('p', {
        className: craftNotice.error ? 'tsw__field-error' : 'tsw__hint', role: 'status',
      }, craftNotice.text)));
}

const ANTIGRAVITY_PATHS = { app: ANTIGRAVITY_PLUGIN_DIR, cli: ANTIGRAVITY_CLI_DIR };

function AntigravityTab({ panel, t, wallpapers, onWallpapers, onDownload, notice }) {
  return h('div', { className: 'tsw__tab-panel tsw__craft-panel', role: 'tabpanel', ...panel },
    h('div', { className: 'tsw__craft-block' },
      h('div', { className: 'tsw__field-label' }, t('agTitle')),
      h('p', { className: 'tsw__hint' }, t('agHelp')),
      notice && h('p', { className: notice.error ? 'tsw__field-error' : 'tsw__hint tsw__hint--strong', role: 'status' }, notice.text)),
    ANTIGRAVITY_TARGETS.map(target => h('div', { className: 'tsw__craft-block', key: target },
      h('div', { className: 'tsw__field-label' }, t(`ag.${target}.title`)),
      h('p', { className: 'tsw__hint' }, t(`ag.${target}.help`),
        ANTIGRAVITY_PATHS[target] && h('code', { className: 'tsw__path' }, ANTIGRAVITY_PATHS[target])),
      target === 'app' && h('label', { className: 'tsw__check' },
        h('input', { type: 'checkbox', checked: wallpapers, onChange: event => onWallpapers(event.target.checked) }),
        h('span', null, t('agWallpapers'))),
      studioButton(t(`ag.${target}.download`), { variant: 'compact', icon: 'download', onClick: () => onDownload(target) }))),
    h('p', { className: 'tsw__hint' }, t('agLimits')));
}

export function ThemeStudioPage({ studio, t, useTheme }) {
  const state = React.useSyncExternalStore(studio.subscribe, studio.getSnapshot);
  const hostScheme = typeof useTheme === 'function' ? useTheme(s => s?.active?.colorScheme ?? null) : null;
  const [history, setHistory] = React.useState(() => freshHistory(state.applied));
  const draft = history.entries[history.index];
  const [rawHex, setHex] = React.useState(null);
  const [previewMode, setPreviewMode] = React.useState('compare');
  const [scene, setScene] = React.useState('chat');
  const [tunerTab, setTunerTab] = React.useState('color');
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [favoritesOnly, setFavoritesOnly] = React.useState(false);
  const [feedback, setFeedback] = React.useState(null);
  const [restoreFeedback, setRestoreFeedback] = React.useState(null);
  const [craftNotice, setCraftNotice] = React.useState(null);
  const [favoriteTouched, setFavoriteTouched] = React.useState(false);
  const [vision, setVision] = React.useState('normal');
  const [wallpapers, setWallpapers] = React.useState(true);
  const [antigravityNotice, setAntigravityNotice] = React.useState(null);

  const previewRef = React.useRef(null);
  const libraryRef = React.useRef(null);
  const searchRef = React.useRef(null);
  const lastCard = React.useRef(null);
  const favoritesRef = React.useRef(null);
  const trialRef = React.useRef(null);
  const focusPreview = React.useRef(false);
  const galleryHint = React.useId();
  const hexErrorId = React.useId();
  const tabsId = React.useId();
  const panelProps = { id: `${tabsId}-panel`, 'aria-labelledby': `${tabsId}-${tunerTab}` };

  const allItems = allPresets(state.customThemes);
  const filtered = filterPresets({ category, favoritesOnly, favorites: state.favorites, query, customThemes: state.customThemes });
  const hasDraft = !equalChoices(state.applied, draft);
  const isTrialDraft = equalChoices(state.trial, draft);
  const invalidHex = rawHex !== null && !validHex(rawHex.startsWith('#') ? rawHex : `#${rawHex}`);
  const canApply = hasDraft || !state.persistent || state.error === 'restore' || state.error === 'apply';
  const canRestore = !equalChoices(state.applied, DEFAULT_CHOICE) || Boolean(state.trial || state.error) || !state.persistent;
  const canTrial = hasDraft && !invalidHex;
  const canUndo = history.index > 0;
  const canRedo = history.index < history.entries.length - 1;
  const visibleModes = previewMode === 'compare' ? MODES : [previewMode];
  const appliedAppearance = appearanceFor(state.applied, state.customThemes);
  const activeTokenCount = appliedAppearance.tokens ? Object.keys(appliedAppearance.tokens).length : 0;
  const lightContrast = evaluateContrast(draft, 'light', state.customThemes);
  const darkContrast = evaluateContrast(draft, 'dark', state.customThemes);

  React.useLayoutEffect(() => () => { studio.cancelTrial(); }, [studio]);
  React.useLayoutEffect(() => {
    if (focusPreview.current) {
      focusPreview.current = false;
      focusSection(previewRef);
    }
  }, [draft.id]);

  function pushDraft(next, { reset = false, mergeKey } = {}) {
    setHistory(stack => (reset ? freshHistory(next) : pushHistory(stack, next, { mergeKey })));
    if (!reset && !equalChoices(next, draft)) setFeedback(null);
  }

  function editDraft(patch, mergeKey) {
    pushDraft({ ...draft, ...patch }, { mergeKey });
  }

  function stepHistory(offset) {
    setHistory(stack => ({
      ...stack, index: Math.max(0, Math.min(stack.entries.length - 1, stack.index + offset)), mergeKey: null,
    }));
    setHex(null);
    setFeedback(null);
  }

  function undoDraft() {
    if (canUndo) stepHistory(-1);
  }

  function redoDraft() {
    if (canRedo) stepHistory(1);
  }

  function endTrial() {
    if (!state.trial) return true;
    if (!studio.cancelTrial()) return false;
    setFeedback({ key: 'ended' });
    return true;
  }

  function select(id, card) {
    if (card) lastCard.current = card;
    if (id === draft.id) { focusSection(previewRef); return; }
    focusPreview.current = true;
    pushDraft(id === state.applied.id ? state.applied : { ...DEFAULT_CHOICE, id, density: draft.density });
    setHex(null);
  }

  function surpriseMe() {
    const candidates = allItems.filter(item => item.id !== draft.id && item.id !== 'default');
    if (!candidates.length) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    pushDraft({ ...DEFAULT_CHOICE, id: pick.id, density: draft.density });
    setHex(null);
  }

  function discardDraft() {
    pushDraft(state.applied);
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
    pushDraft(value, { reset: true });
    setHex(null);
    setFeedback(restore ? null : { key: 'saved' });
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

  function handleSaveCustom(input) {
    const saved = studio.saveCustomTheme(input);
    if (!saved) {
      setCraftNotice({ error: true, text: t('creatorLimit') });
      return null;
    }
    if (draft.id !== saved.id) pushDraft({ ...DEFAULT_CHOICE, id: saved.id, density: draft.density });
    setHex(null);
    setCraftNotice({ error: false, text: t('creatorSaved', { name: saved.name }) });
    return saved;
  }

  function handleDeleteCustom(item) {
    if (!studio.deleteCustomTheme(item.id)) return;
    if (draft.id === item.id || draft.darkId === item.id) {
      pushDraft(studio.getSnapshot().applied, { reset: true });
    }
    setCraftNotice({ error: false, text: t('creatorDeleted', { name: item.name }) });
  }

  async function handleCopyJson() {
    const payload = JSON.stringify(exportThemePayload(draft, state.customThemes), null, 2);
    try {
      const ok = await writeClipboard(payload);
      setCraftNotice({ error: !ok, text: t(ok ? 'copiedJson' : 'copyFailed') });
    } catch {
      setCraftNotice({ error: true, text: t('copyFailed') });
    }
  }

  function handleDownloadJson() {
    const payload = exportThemePayload(draft, state.customThemes);
    const ok = triggerDownload(`dsh-theme-${draft.id}.json`, JSON.stringify(payload, null, 2), 'application/json');
    setCraftNotice({ error: !ok, text: t(ok ? 'downloadedJson' : 'copyFailed') });
  }

  async function handleCopyCss() {
    const cssText = exportCssSnippet(draft, state.customThemes);
    try {
      const ok = await writeClipboard(cssText);
      setCraftNotice({ error: !ok, text: t(ok ? 'copiedCss' : 'copyFailed') });
    } catch {
      setCraftNotice({ error: true, text: t('copyFailed') });
    }
  }

  async function handleAntigravityDownload(target) {
    const options = { customThemes: state.customThemes, version: STUDIO_VERSION, wallpapers, language: t('exportLanguage') };
    try {
      const art = target === 'app' ? await loadArt(antigravityArtPaths([draft], options)) : {};
      const { filename, bytes } = antigravityArchive(target, [draft], { ...options, art });
      const ok = triggerDownload(filename, bytes, 'application/octet-stream');
      setAntigravityNotice({ error: !ok, text: t(ok ? `ag.${target}.next` : 'downloadFailed', { file: filename }) });
    } catch {
      setAntigravityNotice({ error: true, text: t('agArtFailed') });
    }
  }

  async function handleCopyHex(hex) {
    try {
      const ok = await writeClipboard(hex);
      setFeedback({ key: ok ? 'copiedHex' : 'copyFailed', params: { hex } });
    } catch {
      setFeedback({ key: 'copyFailed' });
    }
  }

  function handleImportJson(rawText) {
    const result = studio.importThemeJson(rawText);
    if (!result.ok) {
      setCraftNotice({ error: true, text: t(result.error) });
      return false;
    }
    pushDraft(result.choice);
    setHex(null);
    setCraftNotice({ error: false, text: t('importedOk') });
    return true;
  }

  function onTabKeyDown(event) {
    const last = TUNER_TABS.length - 1;
    const index = TUNER_TABS.indexOf(tunerTab);
    const target = {
      ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setTunerTab(TUNER_TABS[target]);
    event.currentTarget.children[target].focus();
  }

  function onPageKeyDown(event) {
    if (event.key === 'Escape' && state.trial && !event.defaultPrevented) {
      event.preventDefault();
      endTrial();
      return;
    }
    if (isEditableTarget(event.target)) return;
    if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      searchRef.current?.focus();
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) redoDraft();
      else undoDraft();
    }
  }

  let message = null;
  if (state.error) message = restoreFeedback === `error.${state.error}` ? null : t(`error.${state.error}`);
  else if (state.trial) message = t('trialActive', { name: themeDisplayName(state.trial.id, t, state.customThemes) });
  else if (feedback) message = t(feedback.key, feedback.params);

  const appliedLabel = themeDisplayName(state.applied.id, t, state.customThemes);
  const appliedDarkLabel = state.applied.darkId ? themeDisplayName(state.applied.darkId, t, state.customThemes) : null;

  return h('div', {
    className: 'tsw',
    'data-density': (state.trial ?? state.applied).density,
    'data-theme-studio-version': STUDIO_VERSION,
    onKeyDown: onPageKeyDown,
  }, h('div', { className: 'tsw__container' },
    h('header', { className: 'tsw__header' },
      h('div', { className: 'tsw__header-copy' },
        h('div', { className: 'tsw__mark', 'aria-hidden': true }, glyph('swatches', 24)),
        h('h1', null, t('heading')),
        h('p', null, t('lead')),
        h('div', { className: 'tsw__header-links' },
          studioButton(t('browse'), { variant: 'quiet', icon: 'next', onClick: browseLibrary }),
          studioButton(t('createNew'), {
            variant: 'quiet', icon: 'plus',
            onClick: () => { setTunerTab('craft'); focusSection(previewRef); },
          }))),
      h('div', { className: 'tsw__header-current' },
        h('span', { className: 'tsw__current-label' }, glyph('check', 14), t('applied')),
        h('strong', null, appliedLabel,
          appliedDarkLabel && h('small', null, ' ', t('pairedWith', { dark: appliedDarkLabel })),
          isAdjustedChoice(state.applied) && !appliedDarkLabel && h('small', null, ' ', t('adjusted'))),
        h('span', { className: 'tsw__token-pill' },
          activeTokenCount > 0 ? t('tokenCoverage', { count: activeTokenCount }) : t('tokenDefault')),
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
              hasDraft && h('span', { className: 'tsw__draft-label' }, t(isTrialDraft ? 'trialBadge' : 'draft')),
              draft.darkId && h('span', { className: 'tsw__pair-pill' },
                glyph('sunMoon', 12), themeDisplayName(draft.darkId, t, state.customThemes))),
            h('h2', { tabIndex: -1, ref: previewRef }, themeDisplayName(draft.id, t, state.customThemes)),
            h('p', null, themeDescription(draft.id, t, state.customThemes))),
          h('div', { className: 'tsw__preview-switches' },
            h(Segment, {
              label: t('scene'), value: scene,
              options: SCENES.map(id => [id, t(`scene.${id}`)]),
              onChange: setScene, variant: 'mode',
            }),
            h(Segment, {
              label: t('mode'), value: previewMode,
              options: ['compare', ...MODES].map(mode => [mode, t(mode)]),
              onChange: setPreviewMode, variant: 'mode',
            }),
            h('span', { className: 'tsw__select-wrap' },
              h('select', {
                className: 'tsw__select tsw__select--small', value: vision, 'aria-label': t('vision'), title: t('vision'),
                onChange: event => setVision(event.target.value),
              }, VISION_MODES.map(id => h('option', { key: id, value: id }, t(`vision.${id}`)))),
              glyph('chevronDown', 14)))),
        h(VisionFilters),
        h('div', { className: 'tsw__sheets', 'data-mode': previewMode, 'data-sample-density': draft.density, 'data-vision': vision },
          visibleModes.map(mode => h(PreviewSheet, {
            key: mode, mode, value: draft, scene, customThemes: state.customThemes,
            hostScheme, onCopyHex: handleCopyHex, wallpapers, t,
          }))),
        h('div', { className: 'tsw__contrast-bar', 'aria-label': t('contrastBarLabel') },
          h('span', { className: 'tsw__contrast-summary' },
            h('b', null, t('light')),
            ` ${t('contrastText')} ${lightContrast.text.ratio.toFixed(1)}:1 (${lightContrast.text.grade}) · ${t('contrastAccent')} ${lightContrast.accent.ratio.toFixed(1)}:1`),
          h('span', { className: 'tsw__contrast-summary' },
            h('b', null, t('dark')),
            ` ${t('contrastText')} ${darkContrast.text.ratio.toFixed(1)}:1 (${darkContrast.text.grade}) · ${t('contrastAccent')} ${darkContrast.accent.ratio.toFixed(1)}:1`)),
        h('p', { className: 'tsw__hint tsw__hint--mode' }, t('settingsHint')),
        h('div', { className: 'tsw__action-bar', 'data-trial': state.trial ? '' : undefined },
          h('div', { className: 'tsw__buttons' },
            studioButton(t(canApply ? 'apply' : 'appliedButton'), {
              variant: canApply ? 'primary' : 'applied', icon: 'check', 'aria-disabled': invalidHex || !canApply,
              onClick: () => { if (canApply && !invalidHex) applyDraft(draft); },
            }),
            (state.trial || canTrial) && studioButton(t(state.trial ? 'cancelTrial' : 'trial'), {
              ref: trialRef, icon: state.trial ? 'close' : 'sparkle', 'aria-disabled': !state.trial && !canTrial,
              onClick: state.trial ? endTrial : startTrial,
            }),
            state.trial && hasDraft && !isTrialDraft && studioButton(t('switchTrial'), {
              icon: 'sparkle', disabled: invalidHex, onClick: event => startTrial(event, true),
            }),
            studioButton(t('surprise'), { variant: 'quiet', icon: 'dice', onClick: surpriseMe }),
            h('button', {
              type: 'button', className: 'tsw__icon-btn', disabled: !canUndo,
              'aria-label': t('undo'), title: t('undo'), onClick: undoDraft,
            }, glyph('undo', 15)),
            h('button', {
              type: 'button', className: 'tsw__icon-btn', disabled: !canRedo,
              'aria-label': t('redo'), title: t('redo'), onClick: redoDraft,
            }, glyph('redo', 15)),
            (hasDraft || invalidHex) && studioButton(t('discard'), { variant: 'quiet', onClick: discardDraft }),
            studioButton(t('gallery'), { variant: 'quiet', icon: 'next', onClick: browseLibrary })),
          h('div', { className: 'tsw__feedback', 'data-error': state.error ? '' : undefined, role: 'status' },
            message && h('div', null, message),
            !state.persistent && h('div', null, t('storageWarning'))))),

      h('aside', { className: 'tsw__tuner', 'aria-label': t('customize') },
        h('div', { className: 'tsw__tuner-head' },
          h('h2', null, t('customize')),
          h('div', { className: 'tsw__tabs', role: 'tablist', 'aria-label': t('tunerTabs'), onKeyDown: onTabKeyDown },
            TUNER_TABS.map(id => h('button', {
              key: id, type: 'button', role: 'tab', className: 'tsw__tab', id: `${tabsId}-${id}`,
              'aria-selected': tunerTab === id, 'aria-controls': `${tabsId}-panel`, tabIndex: tunerTab === id ? 0 : -1,
              onClick: () => setTunerTab(id),
            }, t(`tab.${id}`))))),
        tunerTab === 'color' && h(ColorTab, {
          value: draft, baseMode: previewMode === 'dark' ? 'dark' : previewMode === 'light' ? 'light' : (hostScheme ?? 'light'),
          customThemes: state.customThemes, t, rawHex, setHex, invalidHex, hexErrorId, panel: panelProps,
          edit: editDraft,
        }),
        tunerTab === 'style' && h(StyleTab, {
          value: draft, t, edit: editDraft, panel: panelProps,
        }),
        tunerTab === 'craft' && h(CraftTab, {
          value: draft, customThemes: state.customThemes, t, panel: panelProps,
          edit: editDraft,
          onSaveCustom: handleSaveCustom,
          onCopyJson: handleCopyJson,
          onDownloadJson: handleDownloadJson,
          onCopyCss: handleCopyCss,
          onImportJson: handleImportJson,
          craftNotice,
        }),
        tunerTab === 'antigravity' && h(AntigravityTab, {
          t, panel: panelProps, wallpapers, onWallpapers: setWallpapers,
          onDownload: handleAntigravityDownload, notice: antigravityNotice,
        }))),

    h(FestivalShelf, { t, mode: hostScheme === 'dark' ? 'dark' : 'light', selectedId: draft.id, onSelect: select }),

    h('section', { className: 'tsw__library', 'aria-label': t('gallery') },
      h('div', { className: 'tsw__library-heading' },
        h('div', null,
          h('h2', { tabIndex: -1, ref: libraryRef }, t('gallery')),
          h('p', { id: galleryHint }, t('libraryCount', { count: filtered.length, total: allItems.length }))),
        studioButton(hasDraft ? t('previewNamed', { name: themeDisplayName(draft.id, t, state.customThemes) }) : t('currentPreview'), {
          icon: 'arrow', variant: hasDraft ? '' : 'quiet', onClick: () => focusSection(previewRef),
        })),
      state.recent.length > 0 && h('div', { className: 'tsw__recent' },
        h('span', { className: 'tsw__recent-label' }, t('recentLabel')),
        h('div', { className: 'tsw__recent-list' }, state.recent.map(id => {
          const item = presetFor(id, state.customThemes);
          return h('button', {
            key: id, type: 'button', className: 'tsw__recent-chip',
            'aria-pressed': draft.id === id,
            onClick: () => select(id),
          },
          h('i', { className: 'tsw__recent-dot', style: { background: `linear-gradient(135deg, ${item.light.bg} 50%, ${item.dark.bg} 50%)`, borderColor: item.light.accent } }),
          themeDisplayName(item, t, state.customThemes));
        }))),
      h('div', { className: 'tsw__filters' },
        h('label', { className: 'tsw__search' }, glyph('search'),
          h('span', { className: 'tsw__visually-hidden' }, t('search')),
          h('input', {
            ref: searchRef, type: 'search', value: query, maxLength: 100,
            placeholder: t('searchPrompt', { count: allItems.length }), onChange: event => setQuery(event.target.value),
          })),
        h('span', { className: 'tsw__select-wrap' },
          h('select', { value: category, 'aria-label': t('category'), onChange: event => setCategory(event.target.value) },
            h('option', { value: 'all' }, t('all')),
            GROUPS.map(id => h('option', { key: id, value: id }, t(`group.${id}`)))),
          glyph('chevronDown', 14)),
        studioButton(t('favorites'), {
          ref: favoritesRef, icon: 'star', 'aria-pressed': favoritesOnly,
          onClick: () => setFavoritesOnly(!favoritesOnly),
        })),
      h('div', { className: 'tsw__gallery-status', role: 'status' }, favoriteTouched && !state.persistent ? t('storageWarning') : ''),
      filtered.length ? h('ul', { className: 'tsw__tiles', 'aria-describedby': galleryHint }, filtered.map(item => h(ThemeCard, {
        key: item.id, item, t,
        selected: draft.id === item.id,
        pairedDark: draft.darkId === item.id,
        applied: state.applied.id === item.id || state.applied.darkId === item.id,
        favorite: state.favorites.includes(item.id),
        onSelect: select, onFavorite: favorite,
        onDelete: item.custom ? handleDeleteCustom : undefined,
      }))) : h('div', { className: 'tsw__empty' },
        h('p', { role: 'status' }, t(
          favoritesOnly && state.favorites.length === 0 ? 'noFavorites'
            : category === 'custom' && state.customThemes.length === 0 ? 'noCustom' : 'noMatches',
        )),
        studioButton(t('clear'), { variant: 'quiet', icon: 'reset', onClick: clearFilters })))));
}
