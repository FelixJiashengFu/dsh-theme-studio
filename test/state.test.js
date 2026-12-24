import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CHOICE, LEGACY_KEY, MAX_CUSTOM_THEMES, STORAGE_KEY, V2_STORAGE_KEY,
  createCustomTheme, createStudio, exportThemePayload, normalizeChoice,
  parseImportedTheme, readPreferences,
} from '../src/state.js';

const choice = (id, options) => ({ ...DEFAULT_CHOICE, id, ...options });

function harness(legacy = 'forest', extra = []) {
  const data = new Map([[LEGACY_KEY, legacy], ...extra]);
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); },
  };
  const renders = [];
  const runtime = {
    render: (value, customThemes) => { renders.push({ value, customCount: customThemes?.length ?? 0 }); },
    dispose: () => { renders.push(null); },
  };
  return { data, storage, renders, runtime };
}

test('v1 legacy IDs migrate cleanly to v3 without modifying the legacy key', () => {
  for (const id of ['sunset', 'forest', 'neon', 'pixel', 'default']) {
    const { storage, data, runtime, renders } = harness(id);
    const studio = createStudio({ storage, runtime });
    assert.deepEqual(studio.getSnapshot().applied, choice(id));
    assert.deepEqual(renders.map(r => r.value), [choice(id)]);
    assert.ok(studio.commit(choice('pixel', { accent: '#34A9BC', darkId: 'deep-space' })));
    assert.equal(data.get(LEGACY_KEY), id);
    assert.deepEqual(readPreferences(storage).applied, choice('pixel', { accent: '#34A9BC', darkId: 'deep-space' }));
  }
  assert.deepEqual(readPreferences(harness('glacier').storage).applied, DEFAULT_CHOICE);
});

test('v2 preferences migrate cleanly to v3 while leaving v2 storage untouched', () => {
  const v2Payload = JSON.stringify({
    version: 2,
    applied: { id: 'aurora', accent: '#1B7B6B', radius: 'soft', density: 'compact' },
    favorites: ['aurora', 'forest'],
  });
  const { storage, data, runtime } = harness('pixel', [[V2_STORAGE_KEY, v2Payload]]);
  const studio = createStudio({ storage, runtime });
  assert.deepEqual(studio.getSnapshot().applied, choice('aurora', { accent: '#1B7B6B', radius: 'soft', density: 'compact' }));
  assert.deepEqual(studio.getSnapshot().favorites, ['aurora', 'forest']);
  studio.commit(choice('ink-wash', { darkId: 'blueprint' }));
  assert.equal(data.get(V2_STORAGE_KEY), v2Payload, 'v2 storage remains intact for downgrade');
  assert.deepEqual(readPreferences(storage).applied, choice('ink-wash', { darkId: 'blueprint' }));
});

test('bounded, versioned storage rejects arbitrary CSS, unknown themes, and invalid enums', () => {
  assert.deepEqual(normalizeChoice({
    id: '__proto__', darkId: 'nonexistent', accent: '#FAAAAB; background: url(x)',
    radius: '1rem', cornerShape: 'triangle', density: 'wide', font: 'comic',
    surfaceTint: 'neon', contrast: 'ultra', sidebarStyle: 'floating', codeTheme: 'rainbow', extra: 2,
  }), DEFAULT_CHOICE);
  assert.deepEqual(normalizeChoice(choice('neon', { darkId: 'neon', accent: '#1b3a4f' })), choice('neon', { accent: '#1B3A4F' }));
  const { storage, data } = harness('forest');
  for (const saved of ['{oops', 'x'.repeat(70000), '{"version":9}', '{"version":3,"applied":null}', '[]']) {
    data.set(STORAGE_KEY, saved);
    assert.deepEqual(readPreferences(storage).applied, choice('forest'));
  }
});

test('trial stays in memory, cancellation reapplies saved style, and commit updates recent list', () => {
  const { storage, runtime, renders, data } = harness();
  const studio = createStudio({ storage, runtime });
  const next = choice('ink-wash', { darkId: 'deep-space', radius: 'soft', density: 'compact' });
  assert.ok(studio.tryGlobally(next));
  assert.deepEqual(studio.getSnapshot().trial, next);
  assert.equal(data.has(STORAGE_KEY), false);
  assert.ok(studio.cancelTrial());
  assert.deepEqual(renders.map(r => r.value), [choice('forest'), next, choice('forest')]);
  assert.equal(studio.getSnapshot().trial, null);
  studio.tryGlobally(next);
  studio.commit(next);
  assert.equal(renders.length, 4, 'committing an identical trial does not reinstall it');
  assert.deepEqual(readPreferences(storage).applied, next);
  assert.deepEqual(studio.getSnapshot().recent.slice(0, 2), ['ink-wash', 'deep-space']);
});

test('custom themes can be saved, applied, favorited, deleted with safe fallback, and capped at 24', () => {
  const { storage, runtime } = harness();
  const studio = createStudio({ storage, runtime });
  const created = studio.saveCustomTheme({ name: 'Kyoto Midnight', lightBg: '#F6F4EC', darkBg: '#111622', accent: '#3A66D6' });
  assert.ok(created && created.id.startsWith('custom-'));
  studio.toggleFavorite(created.id);
  studio.commit(choice(created.id, { contrast: 'high' }));
  assert.equal(studio.getSnapshot().applied.id, created.id);
  assert.deepEqual(readPreferences(storage).favorites, [created.id]);

  // Deleting the active custom theme safely restores default and clears favorites/recent references.
  assert.ok(studio.deleteCustomTheme(created.id));
  assert.equal(studio.getSnapshot().applied.id, 'default');
  assert.equal(studio.getSnapshot().customThemes.length, 0);
  assert.deepEqual(studio.getSnapshot().favorites, []);

  for (let i = 0; i < MAX_CUSTOM_THEMES; i++) {
    assert.ok(studio.saveCustomTheme({ id: `custom-slot${String(i).padStart(2, '0')}`, name: `Theme ${i}`, lightBg: '#F5F5F5', darkBg: '#161618', accent: '#3366CC' }));
  }
  assert.equal(studio.saveCustomTheme({ name: 'Overflow' }), null, 'enforces 24 custom theme cap');
});

test('JSON export and import round-trip custom themes and reject malicious or malformed inputs', () => {
  const { storage, runtime } = harness();
  const studio = createStudio({ storage, runtime });
  const custom = createCustomTheme({ id: 'custom-share01', name: 'Matcha Ink', lightBg: '#F3F2E7', darkBg: '#181E16', accent: '#3F6A2E' });
  const exported = exportThemePayload(choice(custom.id, { darkId: 'blueprint', font: 'serif', contrast: 'high' }), [custom]);
  const json = JSON.stringify(exported);

  const imported = studio.importThemeJson(json);
  assert.equal(imported.ok, true);
  assert.equal(imported.choice.id, 'custom-share01');
  assert.equal(imported.choice.darkId, 'blueprint');
  assert.equal(imported.choice.font, 'serif');
  assert.equal(imported.choice.contrast, 'high');
  assert.equal(studio.getSnapshot().customThemes.length, 1);

  assert.equal(parseImportedTheme('').ok, false);
  assert.equal(parseImportedTheme('{bad json').ok, false);
  assert.equal(parseImportedTheme('x'.repeat(40000)).error, 'importTooLarge');
  assert.equal(parseImportedTheme(JSON.stringify({ format: 'other', version: 3 })).error, 'importUnsupported');
  assert.equal(parseImportedTheme('{"format":"dsh-theme-studio","version":3,"__proto__":{"polluted":true}}').error, 'importInvalid');
  assert.equal(parseImportedTheme(JSON.stringify({ format: 'dsh-theme-studio', version: 3, choice: { id: 'missing-id' } })).error, 'importUnknownTheme');
});

test('editing or completing the theme on screen repaints it, including during a trial', () => {
  const { storage, runtime, renders } = harness();
  const studio = createStudio({ storage, runtime });
  const file = (mode, background, foreground, primary) => JSON.stringify({ label: 'Dusk', mode, seeds: { background, foreground, primary } });
  const { choice: imported } = studio.importThemeJson(file('light', '#F5F0E6', '#2A2119', '#8A4B12'));
  studio.commit(imported);
  let before = renders.length;
  studio.importThemeJson(file('dark', '#181410', '#F3E9DC', '#F0B070'));
  assert.equal(renders.length, before + 1, 'the imported dark half reaches the applied theme');
  assert.equal(studio.getSnapshot().customThemes.length, 1);
  assert.equal(studio.getSnapshot().customThemes[0].light.bg, '#F5F0E6');
  assert.equal(studio.getSnapshot().customThemes[0].dark.bg, '#181410');

  const draft = studio.saveCustomTheme({ id: 'custom-trial01', name: 'Trial', lightBg: '#F0F4F8', darkBg: '#10161C', accent: '#2266AA' });
  studio.tryGlobally(choice(draft.id));
  before = renders.length;
  studio.saveCustomTheme({ id: draft.id, name: 'Trial', lightBg: '#F0F4F8', darkBg: '#10161C', accent: '#AA2266' });
  assert.equal(renders.length, before + 1, 'editing the theme under trial repaints it');
  assert.equal(renders.at(-1).value.id, draft.id);
});

test('favorites and custom themes survive restoring DSH defaults and concurrent window edits', () => {
  const { storage, runtime } = harness();
  const first = createStudio({ storage, runtime });
  const second = createStudio({ storage, runtime });
  first.commit(choice('neon'));
  first.toggleFavorite('forest');
  second.toggleFavorite('pixel');
  assert.deepEqual(readPreferences(storage).applied, choice('neon'));
  assert.deepEqual(readPreferences(storage).favorites, ['forest', 'pixel']);
  const savedCustom = second.saveCustomTheme({ id: 'custom-peer01', name: 'Peer Theme', lightBg: '#F7F1E8', darkBg: '#1F1916', accent: '#9B4222' });
  assert.ok(savedCustom);
  first.commit(DEFAULT_CHOICE);
  assert.deepEqual(readPreferences(storage).favorites, ['forest', 'pixel']);
  assert.equal(readPreferences(storage).customThemes.length, 1);
  assert.deepEqual(readPreferences(storage).applied, DEFAULT_CHOICE);
});

test('rejected render, startup failure, storage denial, and idempotent disposal behave safely', () => {
  const { storage, runtime, data } = harness();
  const studio = createStudio({ storage, runtime });
  runtime.render = () => { throw new Error('unavailable'); };
  assert.equal(studio.commit(choice('neon')), false);
  assert.deepEqual(studio.getSnapshot().applied, choice('forest'));
  assert.equal(studio.getSnapshot().error, 'apply');
  assert.equal(data.has(STORAGE_KEY), false);

  const failedStartup = createStudio({ storage: harness('pixel').storage, runtime: { render() { throw new Error('boom'); }, dispose() {} } });
  assert.deepEqual(failedStartup.getSnapshot().applied, DEFAULT_CHOICE);
  assert.equal(failedStartup.getSnapshot().error, 'restore');

  const denied = harness();
  denied.storage.setItem = () => { throw new Error('denied'); };
  const s = createStudio({ storage: denied.storage, runtime: denied.runtime });
  let count = 0;
  const unsub = s.subscribe(() => { count++; });
  s.commit(choice('sunset'));
  assert.equal(count, 1);
  assert.equal(s.getSnapshot().persistent, false);
  unsub();
  unsub();
  s.dispose();
  s.dispose();
  assert.equal(s.tryGlobally(choice('forest')), false);
  assert.equal(denied.renders.filter(item => item === null).length, 1);
});
