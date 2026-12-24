import { PRESETS } from './presets.js';
import { PALETTE_ROLES, normalizeHex, synthesizeCustomPalette, validHex } from './color.js';
import { isAntigravityTheme, paletteFromAntigravity, stripJsonComments } from './interop.js';

export const STORAGE_KEY = 'theme-studio:preferences:v3';
export const V2_STORAGE_KEY = 'theme-studio:preferences:v2';
export const LEGACY_KEY = 'theme-studio:style';
export const MAX_CUSTOM_THEMES = 24;
export const MAX_RECENT = 6;
export const MAX_STORAGE_CHARS = 65536;
export const MAX_IMPORT_CHARS = 32768;

export const RADIUS_OPTIONS = ['auto', 'square', 'soft', 'round'];
export const CORNER_SHAPE_OPTIONS = ['auto', 'smooth', 'squircle', 'bevel'];
export const DENSITY_OPTIONS = ['compact', 'balanced', 'spacious'];
export const FONT_OPTIONS = ['inherit', 'sans', 'serif', 'mono'];
export const SURFACE_TINT_OPTIONS = ['neutral', 'subtle', 'balanced', 'vivid'];
export const CONTRAST_OPTIONS = ['standard', 'high'];
export const SIDEBAR_STYLE_OPTIONS = ['tinted', 'matched', 'elevated'];
export const CODE_THEME_OPTIONS = ['auto', 'harmonized', 'vivid', 'minimal'];

export const DEFAULT_CHOICE = Object.freeze({
  id: 'default',
  darkId: null,
  accent: null,
  radius: 'auto',
  cornerShape: 'auto',
  density: 'balanced',
  font: 'inherit',
  surfaceTint: 'balanced',
  contrast: 'standard',
  sidebarStyle: 'tinted',
  codeTheme: 'auto',
});

const presetsById = new Map(PRESETS.map(preset => [preset.id, preset]));
const legacyIds = new Set(['default', 'sunset', 'forest', 'neon', 'pixel']);
const customIdPattern = /^custom-[a-z0-9]{4,16}$/;
const forbiddenKeys = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeText(value, maxLength = 40) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidModePalette(palette) {
  return isPlainObject(palette) && PALETTE_ROLES.every(role => validHex(palette[role]));
}

export function normalizeCustomTheme(raw) {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !customIdPattern.test(raw.id) || presetsById.has(raw.id)) return null;
  const name = sanitizeText(raw.name, 40);
  if (!name) return null;
  const description = sanitizeText(raw.description ?? '', 120);
  const seed = {
    lightBg: normalizeHex(raw.seed?.lightBg ?? raw.light?.bg, '#F6F4EE'),
    darkBg: normalizeHex(raw.seed?.darkBg ?? raw.dark?.bg, '#161A24'),
    accent: normalizeHex(raw.seed?.accent ?? raw.light?.accent ?? raw.dark?.accent, '#3B6BE8'),
  };
  const synthesized = synthesizeCustomPalette(seed);
  const light = isValidModePalette(raw.light)
    ? Object.freeze(Object.fromEntries(PALETTE_ROLES.map(role => [role, raw.light[role].toUpperCase()])))
    : Object.freeze(synthesized.light);
  const dark = isValidModePalette(raw.dark)
    ? Object.freeze(Object.fromEntries(PALETTE_ROLES.map(role => [role, raw.dark[role].toUpperCase()])))
    : Object.freeze(synthesized.dark);
  const descText = description || `${seed.lightBg} · ${seed.darkBg}`;
  return Object.freeze({
    id: raw.id,
    group: 'custom',
    custom: true,
    name,
    description: descText,
    seed: Object.freeze(seed),
    light,
    dark,
    tags: Object.freeze(['custom', '我的主题', name.toLowerCase()]),
    copy: Object.freeze({
      en: Object.freeze({ name, description: descText }),
      zh: Object.freeze({ name, description: descText }),
    }),
  });
}

function randomCustomId(existing = []) {
  const used = new Set(existing.map(item => item.id));
  for (let attempt = 0; attempt < 24; attempt++) {
    const token = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
    const id = `custom-${token}`;
    if (!used.has(id)) return id;
  }
  return `custom-${Date.now().toString(36).slice(-8)}`;
}

export function createCustomTheme({ id, name, description = '', lightBg, darkBg, accent }, existing = []) {
  const synthesized = synthesizeCustomPalette({ lightBg, darkBg, accent });
  return normalizeCustomTheme({
    id: typeof id === 'string' && customIdPattern.test(id) ? id : randomCustomId(existing),
    name,
    description,
    seed: synthesized.seed,
    light: synthesized.light,
    dark: synthesized.dark,
  });
}

export function allPresets(customThemes = []) {
  return customThemes.length ? [...PRESETS, ...customThemes] : PRESETS;
}

export function presetExists(id, customThemes = []) {
  if (typeof id !== 'string') return false;
  return presetsById.has(id) || customThemes.some(item => item.id === id);
}

export function presetFor(id, customThemes = []) {
  if (presetsById.has(id)) return presetsById.get(id);
  const custom = customThemes.find(item => item.id === id);
  return custom ?? presetsById.get('default');
}

export function normalizeChoice(value, customThemes = []) {
  const id = presetExists(value?.id, customThemes) ? value.id : DEFAULT_CHOICE.id;
  const rawDarkId = typeof value?.darkId === 'string' && presetExists(value.darkId, customThemes) ? value.darkId : null;
  const darkId = rawDarkId && rawDarkId !== id ? rawDarkId : null;
  return Object.freeze({
    id,
    darkId,
    accent: validHex(value?.accent) ? value.accent.toUpperCase() : DEFAULT_CHOICE.accent,
    radius: RADIUS_OPTIONS.includes(value?.radius) ? value.radius : DEFAULT_CHOICE.radius,
    cornerShape: CORNER_SHAPE_OPTIONS.includes(value?.cornerShape) ? value.cornerShape : DEFAULT_CHOICE.cornerShape,
    density: DENSITY_OPTIONS.includes(value?.density) ? value.density : DEFAULT_CHOICE.density,
    font: FONT_OPTIONS.includes(value?.font) ? value.font : DEFAULT_CHOICE.font,
    surfaceTint: SURFACE_TINT_OPTIONS.includes(value?.surfaceTint) ? value.surfaceTint : DEFAULT_CHOICE.surfaceTint,
    contrast: CONTRAST_OPTIONS.includes(value?.contrast) ? value.contrast : DEFAULT_CHOICE.contrast,
    sidebarStyle: SIDEBAR_STYLE_OPTIONS.includes(value?.sidebarStyle) ? value.sidebarStyle : DEFAULT_CHOICE.sidebarStyle,
    codeTheme: CODE_THEME_OPTIONS.includes(value?.codeTheme) ? value.codeTheme : DEFAULT_CHOICE.codeTheme,
  });
}

export function equalChoices(a, b) {
  return a != null && b != null
    && a.id === b.id
    && a.darkId === b.darkId
    && a.accent === b.accent
    && a.radius === b.radius
    && a.cornerShape === b.cornerShape
    && a.density === b.density
    && a.font === b.font
    && a.surfaceTint === b.surfaceTint
    && a.contrast === b.contrast
    && a.sidebarStyle === b.sidebarStyle
    && a.codeTheme === b.codeTheme;
}

export function isAdjustedChoice(value) {
  if (!value) return false;
  return value.darkId !== null
    || value.accent !== null
    || value.radius !== DEFAULT_CHOICE.radius
    || value.cornerShape !== DEFAULT_CHOICE.cornerShape
    || value.density !== DEFAULT_CHOICE.density
    || value.font !== DEFAULT_CHOICE.font
    || value.surfaceTint !== DEFAULT_CHOICE.surfaceTint
    || value.contrast !== DEFAULT_CHOICE.contrast
    || value.sidebarStyle !== DEFAULT_CHOICE.sidebarStyle
    || value.codeTheme !== DEFAULT_CHOICE.codeTheme;
}

function normalizeCustomThemeList(list) {
  if (!Array.isArray(list)) return Object.freeze([]);
  const byId = new Map();
  for (const item of list) {
    if (byId.size >= MAX_CUSTOM_THEMES) break;
    const clean = normalizeCustomTheme(item);
    if (clean) byId.set(clean.id, clean);
  }
  return Object.freeze([...byId.values()]);
}

function serializeCustomTheme(theme) {
  return {
    id: theme.id,
    name: theme.name,
    description: theme.description,
    seed: { ...theme.seed },
    light: { ...theme.light },
    dark: { ...theme.dark },
  };
}

function normalizeRecentList(list, customThemes) {
  if (!Array.isArray(list)) return Object.freeze([]);
  const seen = [];
  for (const id of list) {
    if (presetExists(id, customThemes) && !seen.includes(id)) seen.push(id);
    if (seen.length >= MAX_RECENT) break;
  }
  return Object.freeze(seen);
}

export function exportThemePayload(choice, customThemes = []) {
  const normalized = normalizeChoice(choice, customThemes);
  const neededIds = new Set([normalized.id, normalized.darkId].filter(Boolean));
  const includedCustom = customThemes
    .filter(item => neededIds.has(item.id))
    .map(serializeCustomTheme);
  return {
    format: 'dsh-theme-studio',
    version: 3,
    choice: { ...normalized },
    ...(includedCustom.length ? { customThemes: includedCustom } : {}),
  };
}

function hasForbiddenKeys(node, depth = 0) {
  if (depth > 8 || node === null || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some(item => hasForbiddenKeys(item, depth + 1));
  for (const key of Object.keys(node)) {
    if (forbiddenKeys.has(key)) return true;
    if (hasForbiddenKeys(node[key], depth + 1)) return true;
  }
  return false;
}

function importAntigravityTheme(parsed, existingCustomThemes) {
  const converted = paletteFromAntigravity(parsed);
  if (!converted) return { ok: false, error: 'importNoColors' };
  const { mode, ...theme } = converted;
  const known = existingCustomThemes.find(item => item.id === theme.id);
  if (!known && existingCustomThemes.length >= MAX_CUSTOM_THEMES) return { ok: false, error: 'creatorLimit' };
  // The light and dark files of one theme share a name, so the second import completes the pair.
  const other = mode === 'light' ? 'dark' : 'light';
  const seedKey = `${other}Bg`;
  const merged = normalizeCustomTheme(known
    ? { ...theme, [other]: known[other], seed: { ...theme.seed, [seedKey]: known.seed[seedKey] } }
    : theme);
  return merged
    ? { ok: true, choice: normalizeChoice({ id: merged.id }, [merged]), customThemes: Object.freeze([merged]) }
    : { ok: false, error: 'importInvalid' };
}

export function parseImportedTheme(rawText, existingCustomThemes = []) {
  if (typeof rawText !== 'string' || !rawText.trim()) return { ok: false, error: 'importInvalid' };
  if (rawText.length > MAX_IMPORT_CHARS) return { ok: false, error: 'importTooLarge' };
  let parsed;
  try {
    parsed = JSON.parse(stripJsonComments(rawText));
  } catch {
    return { ok: false, error: 'importInvalid' };
  }
  if (!isPlainObject(parsed) || hasForbiddenKeys(parsed)) return { ok: false, error: 'importInvalid' };
  if (parsed.format === undefined && isAntigravityTheme(parsed)) return importAntigravityTheme(parsed, existingCustomThemes);
  if (parsed.format !== 'dsh-theme-studio' || (parsed.version !== 3 && parsed.version !== 2)) {
    return { ok: false, error: 'importUnsupported' };
  }
  const importedCustom = normalizeCustomThemeList(parsed.customThemes);
  const mergedCustom = normalizeCustomThemeList([...existingCustomThemes, ...importedCustom]);
  if (!isPlainObject(parsed.choice) && !importedCustom.length) return { ok: false, error: 'importInvalid' };
  const rawChoice = isPlainObject(parsed.choice)
    ? parsed.choice
    : { ...DEFAULT_CHOICE, id: importedCustom[0].id };
  if (typeof rawChoice.id === 'string' && !presetExists(rawChoice.id, mergedCustom)) {
    return { ok: false, error: 'importUnknownTheme' };
  }
  if (typeof rawChoice.darkId === 'string' && rawChoice.darkId && !presetExists(rawChoice.darkId, mergedCustom)) {
    return { ok: false, error: 'importUnknownTheme' };
  }
  const choice = normalizeChoice(rawChoice, mergedCustom);
  return { ok: true, choice, customThemes: importedCustom };
}

export function readPreferences(storage) {
  const empty = {
    applied: DEFAULT_CHOICE,
    favorites: Object.freeze([]),
    customThemes: Object.freeze([]),
    recent: Object.freeze([]),
    persistent: Boolean(storage),
  };
  if (!storage) return empty;
  try {
    const rawV3 = storage.getItem(STORAGE_KEY);
    let savedV3;
    if (rawV3 && rawV3.length <= MAX_STORAGE_CHARS) {
      try { savedV3 = JSON.parse(rawV3); } catch { /* recover from corrupt v3 data */ }
    }
    if (savedV3?.version === 3 && isPlainObject(savedV3.applied)) {
      const customThemes = normalizeCustomThemeList(savedV3.customThemes);
      const favorites = Array.isArray(savedV3.favorites)
        ? savedV3.favorites.filter(id => presetExists(id, customThemes))
        : [];
      const recent = normalizeRecentList(savedV3.recent, customThemes);
      return {
        ...empty,
        applied: normalizeChoice(savedV3.applied, customThemes),
        favorites: Object.freeze([...new Set(favorites)]),
        customThemes,
        recent,
      };
    }

    const rawV2 = storage.getItem(V2_STORAGE_KEY);
    let savedV2;
    if (rawV2 && rawV2.length <= 8192) {
      try { savedV2 = JSON.parse(rawV2); } catch { /* recover from corrupt v2 data */ }
    }
    if (savedV2?.version === 2 && isPlainObject(savedV2.applied)) {
      const favorites = Array.isArray(savedV2.favorites)
        ? savedV2.favorites.filter(id => presetsById.has(id))
        : [];
      const applied = normalizeChoice(savedV2.applied);
      const recent = applied.id === 'default' ? Object.freeze([]) : Object.freeze([applied.id]);
      return { ...empty, applied, favorites: Object.freeze([...new Set(favorites)]), recent };
    }

    const legacy = storage.getItem(LEGACY_KEY);
    if (legacyIds.has(legacy)) {
      const applied = normalizeChoice({ id: legacy });
      return { ...empty, applied, recent: legacy === 'default' ? Object.freeze([]) : Object.freeze([legacy]) };
    }
    return empty;
  } catch {
    return { ...empty, persistent: false };
  }
}

/** Owns the applied choice, favorites, custom themes, recent list, and a reversible in-memory trial. */
export function createStudio({ storage, runtime }) {
  let state = Object.freeze({ ...readPreferences(storage), trial: null, error: null });
  const listeners = new Set();
  const pendingFavorites = new Map();
  const pendingCustom = new Map();
  let unsavedAppearance = false;
  let disposed = false;

  try {
    runtime.render(state.applied, state.customThemes);
  } catch {
    state = Object.freeze({ ...state, applied: DEFAULT_CHOICE, error: 'restore' });
  }

  function publish(patch) {
    state = Object.freeze({ ...state, ...patch });
    for (const listener of listeners) listener();
    return true;
  }

  function mergeRecent(existing, applied, customThemes) {
    const ids = [];
    if (applied.id !== 'default') ids.push(applied.id);
    if (applied.darkId && applied.darkId !== 'default') ids.push(applied.darkId);
    return normalizeRecentList([...ids, ...existing], customThemes);
  }

  function save(patch, { favoriteChange, customChange, recordRecent = false } = {}) {
    // Re-read before write so concurrent DSH windows do not clobber each other's
    // independent edits to appearance, favorites, or custom themes.
    const latest = readPreferences(storage);
    if (favoriteChange) pendingFavorites.set(favoriteChange.id, favoriteChange.starred);
    if (customChange) pendingCustom.set(customChange.id, customChange.theme);

    const customMap = new Map((latest.persistent ? latest.customThemes : state.customThemes).map(item => [item.id, item]));
    for (const [id, theme] of pendingCustom) {
      if (theme) {
        if (customMap.has(id) || customMap.size < MAX_CUSTOM_THEMES) customMap.set(id, theme);
      } else {
        customMap.delete(id);
      }
    }
    const customThemes = Object.freeze([...customMap.values()]);

    const selected = new Set((latest.persistent ? latest.favorites : state.favorites).filter(id => presetExists(id, customThemes)));
    for (const [id, starred] of pendingFavorites) {
      if (starred && presetExists(id, customThemes)) selected.add(id);
      else selected.delete(id);
    }
    const favorites = Object.freeze([...selected]);

    const durableApplied = normalizeChoice(patch.applied ?? latest.applied, customThemes);
    const baseRecent = latest.persistent ? latest.recent : state.recent;
    const recent = recordRecent && patch.applied
      ? mergeRecent(baseRecent, patch.applied, customThemes)
      : normalizeRecentList(baseRecent, customThemes);

    let saved = false;
    if (latest.persistent) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify({
          version: 3,
          applied: durableApplied,
          favorites,
          recent,
          customThemes: customThemes.map(serializeCustomTheme),
        }));
        saved = true;
        pendingFavorites.clear();
        pendingCustom.clear();
      } catch { /* keep edits usable in memory for this window */ }
    }
    if (patch.applied) unsavedAppearance = !saved;
    return publish({ ...patch, favorites, customThemes, recent, persistent: saved && !unsavedAppearance });
  }

  function display(next, error, customThemes = state.customThemes) {
    if (equalChoices(state.trial ?? state.applied, next) && customThemes === state.customThemes) return true;
    try {
      runtime.render(next, customThemes);
      return true;
    } catch {
      publish({ error });
      return false;
    }
  }

  /** Repaints when the theme on screen was just edited or completed by an import. */
  function refreshIfShown(id) {
    const shown = state.trial ?? state.applied;
    if (shown.id !== id && shown.darkId !== id) return;
    try { runtime.render(shown, state.customThemes); } catch { /* surface on next explicit render */ }
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      if (!disposed) listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    tryGlobally(value, extraCustomThemes) {
      if (disposed) return false;
      const themes = extraCustomThemes ? normalizeCustomThemeList([...state.customThemes, ...extraCustomThemes]) : state.customThemes;
      const next = normalizeChoice(value, themes);
      return display(next, 'trial', themes) && publish({
        trial: equalChoices(next, state.applied) && themes === state.customThemes ? null : next,
        error: null,
      });
    },
    cancelTrial() {
      if (disposed || !state.trial) return !disposed;
      return display(state.applied, 'revert', state.customThemes) && publish({ trial: null, error: null });
    },
    commit(value) {
      if (disposed) return false;
      const next = normalizeChoice(value, state.customThemes);
      return display(next, 'apply', state.customThemes) && save({ applied: next, trial: null, error: null }, { recordRecent: true });
    },
    toggleFavorite(id) {
      if (disposed || !presetExists(id, state.customThemes)) return false;
      return save({}, { favoriteChange: { id, starred: !state.favorites.includes(id) } });
    },
    saveCustomTheme(input) {
      if (disposed) return null;
      const theme = input?.light && input?.dark && input?.seed
        ? normalizeCustomTheme(input)
        : createCustomTheme(input, state.customThemes);
      if (!theme) return null;
      const alreadyExists = state.customThemes.some(item => item.id === theme.id);
      if (!alreadyExists && state.customThemes.length >= MAX_CUSTOM_THEMES) return null;
      save({}, { customChange: { id: theme.id, theme } });
      refreshIfShown(theme.id);
      return theme;
    },
    deleteCustomTheme(id) {
      if (disposed || !state.customThemes.some(item => item.id === id)) return false;
      const remaining = state.customThemes.filter(item => item.id !== id);
      const needsFallback = state.applied.id === id || state.applied.darkId === id;
      const fallbackApplied = needsFallback
        ? normalizeChoice({
            ...state.applied,
            id: state.applied.id === id ? 'default' : state.applied.id,
            darkId: state.applied.darkId === id ? null : state.applied.darkId,
          }, remaining)
        : null;
      if (fallbackApplied && !display(fallbackApplied, 'apply', remaining)) return false;
      const clearTrial = state.trial && (state.trial.id === id || state.trial.darkId === id);
      if (clearTrial && !fallbackApplied) {
        try { runtime.render(state.applied, remaining); } catch { /* keep going */ }
      }
      return save({
        ...(fallbackApplied ? { applied: fallbackApplied } : {}),
        ...(clearTrial || fallbackApplied ? { trial: null } : {}),
        error: null,
      }, { customChange: { id, theme: null } });
    },
    importThemeJson(rawText) {
      if (disposed) return { ok: false, error: 'importInvalid' };
      const parsed = parseImportedTheme(rawText, state.customThemes);
      if (!parsed.ok) return parsed;
      for (const theme of parsed.customThemes) {
        save({}, { customChange: { id: theme.id, theme } });
        refreshIfShown(theme.id);
      }
      return { ok: true, choice: normalizeChoice(parsed.choice, state.customThemes), importedCustom: parsed.customThemes };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      runtime.dispose();
    },
  };
}
