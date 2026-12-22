import { PRESETS } from './presets.js';

export const STORAGE_KEY = 'theme-studio:preferences:v2';
export const LEGACY_KEY = 'theme-studio:style';
export const DEFAULT_CHOICE = Object.freeze({ id: 'default', accent: null, radius: 'auto', density: 'balanced' });

const presetsById = new Map(PRESETS.map(preset => [preset.id, preset]));
const legacyIds = new Set(['default', 'sunset', 'forest', 'neon', 'pixel']);
export const RADIUS_OPTIONS = ['auto', 'square', 'soft', 'round'];
export const DENSITY_OPTIONS = ['compact', 'balanced', 'spacious'];

export function presetFor(id) {
  return presetsById.get(id) ?? presetsById.get('default');
}

export function validHex(value) {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);
}

export function normalizeChoice(value) {
  return Object.freeze({
    id: presetsById.has(value?.id) ? value.id : DEFAULT_CHOICE.id,
    accent: validHex(value?.accent) ? value.accent.toUpperCase() : DEFAULT_CHOICE.accent,
    radius: RADIUS_OPTIONS.includes(value?.radius) ? value.radius : DEFAULT_CHOICE.radius,
    density: DENSITY_OPTIONS.includes(value?.density) ? value.density : DEFAULT_CHOICE.density,
  });
}

export function equalChoices(a, b) {
  return a != null && b != null && a.id === b.id && a.accent === b.accent && a.radius === b.radius && a.density === b.density;
}

export function readPreferences(storage) {
  const empty = { applied: DEFAULT_CHOICE, favorites: Object.freeze([]), persistent: Boolean(storage) };
  if (!storage) return empty;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    let saved;
    if (raw && raw.length <= 8192) {
      try { saved = JSON.parse(raw); } catch { /* recover from unparseable local data */ }
    }
    if (saved?.version === 2 && saved.applied && typeof saved.applied === 'object' && !Array.isArray(saved.applied)) {
      const favorites = Array.isArray(saved.favorites) ? saved.favorites.filter(id => presetsById.has(id)) : [];
      return { ...empty, applied: normalizeChoice(saved.applied), favorites: Object.freeze([...new Set(favorites)]) };
    }
    const legacy = storage.getItem(LEGACY_KEY);
    return legacyIds.has(legacy) ? { ...empty, applied: normalizeChoice({ id: legacy }) } : empty;
  } catch {
    return { ...empty, persistent: false };
  }
}

/** Owns the applied choice and a single reversible in-memory trial. */
export function createStudio({ storage, runtime }) {
  let state = Object.freeze({ ...readPreferences(storage), trial: null, error: null });
  const listeners = new Set();
  const pendingFavorites = new Map();
  let unsavedAppearance = false;
  let disposed = false;

  try {
    runtime.render(state.applied);
  } catch {
    state = Object.freeze({ ...state, applied: DEFAULT_CHOICE, error: 'restore' });
  }

  function publish(patch) {
    state = Object.freeze({ ...state, ...patch });
    for (const listener of listeners) listener();
    return true;
  }

  function save(patch, favoriteChange) {
    // Re-read before a write: changing one kind of preference must not replace
    // newer edits to the other kind made by another open DSH page.
    const latest = readPreferences(storage);
    if (favoriteChange) pendingFavorites.set(favoriteChange.id, favoriteChange.starred);
    const selected = new Set(latest.persistent ? latest.favorites : state.favorites);
    for (const [id, starred] of pendingFavorites) {
      if (starred) selected.add(id);
      else selected.delete(id);
    }
    const favorites = Object.freeze([...selected]);
    let saved = false;
    if (latest.persistent) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, applied: patch.applied ?? latest.applied, favorites }));
        saved = true;
        pendingFavorites.clear();
      } catch { /* keep explicit favorite edits usable in this page */ }
    }
    if (patch.applied) unsavedAppearance = !saved;
    return publish({ ...patch, favorites, persistent: saved && !unsavedAppearance });
  }

  function display(next, error) {
    if (equalChoices(state.trial ?? state.applied, next)) return true;
    try {
      runtime.render(next);
      return true;
    } catch {
      publish({ error });
      return false;
    }
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      if (!disposed) listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    tryGlobally(value) {
      if (disposed) return false;
      const next = normalizeChoice(value);
      return display(next, 'trial') && publish({ trial: equalChoices(next, state.applied) ? null : next, error: null });
    },
    cancelTrial() {
      if (disposed || !state.trial) return !disposed;
      return display(state.applied, 'revert') && publish({ trial: null, error: null });
    },
    commit(value) {
      if (disposed) return false;
      const next = normalizeChoice(value);
      return display(next, 'apply') && save({ applied: next, trial: null, error: null });
    },
    toggleFavorite(id) {
      if (disposed || !presetsById.has(id)) return false;
      return save({}, { id, starred: !state.favorites.includes(id) });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      runtime.dispose();
    },
  };
}
