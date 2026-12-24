import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterPresets } from '../src/page.js';
import { studioDictionaries } from '../src/messages.js';
import { PRESETS } from '../src/presets.js';
import { createCustomTheme } from '../src/state.js';

const select = options => filterPresets({ category: 'all', favoritesOnly: false, favorites: [], query: '', ...options }).map(item => item.id);

test('theme search supports names, descriptions, mood tags, and accents of either locale', () => {
  assert.deepEqual(select({ query: '  DeEp    SpAcE oled ' }), ['deep-space']);
  assert.deepEqual(select({ query: '北极光' }), ['aurora']);
  assert.deepEqual(select({ query: 'deep-space' }), ['deep-space']);
  assert.deepEqual(select({ query: '#593c90' }), ['aurora']);
  assert.deepEqual(select({ query: '朱砂' }), ['ink-wash']);
  assert.deepEqual(select({ query: 'nord' }), ['nordic-fjord']);
  assert.deepEqual(select({ query: '抹茶' }), ['kyoto-matcha']);
});

test('favorites, categories, and custom themes intersect cleanly', () => {
  assert.equal(select().length, 56);
  assert.equal(select({ category: 'festival' }).length, 24);
  assert.deepEqual(select({ query: '羊年' }), ['spring-festival-2027']);
  assert.deepEqual(select({ query: 'chuseok' }), ['mid-autumn']);
  assert.deepEqual(select({ favoritesOnly: true, favorites: ['aurora', 'forest'], category: 'expressive' }), ['aurora']);
  assert.deepEqual(select({ favoritesOnly: true, favorites: ['aurora'], query: '森林静绿' }), []);

  const custom = createCustomTheme({ id: 'custom-tea001', name: 'Oolong Velvet', lightBg: '#F6F2E9', darkBg: '#1B1815', accent: '#8E4B2A' });
  assert.deepEqual(select({ category: 'custom', customThemes: [custom] }), ['custom-tea001']);
  assert.deepEqual(select({ query: 'oolong', customThemes: [custom] }), ['custom-tea001']);
});

test('each locale exposes the exact same UI keys and all 56 preset messages', () => {
  assert.deepEqual(Object.keys(studioDictionaries.en), Object.keys(studioDictionaries.zh));
  for (const { id, copy } of PRESETS) {
    for (const language of ['en', 'zh']) {
      assert.equal(studioDictionaries[language][`name.${id}`], copy[language].name);
      assert.equal(studioDictionaries[language][`description.${id}`], copy[language].description);
    }
  }
});
