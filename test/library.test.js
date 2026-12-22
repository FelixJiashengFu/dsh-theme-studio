import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterPresets } from '../src/page.js';
import { studioDictionaries } from '../src/messages.js';
import { PRESETS } from '../src/presets.js';

const select = options => filterPresets({ category: 'all', favoritesOnly: false, favorites: [], query: '', ...options }).map(item => item.id);

test('theme search supports the names and accents of either locale', () => {
  assert.deepEqual(select({ query: '  DeEp    SpAcE oled ' }), ['deep-space']);
  assert.deepEqual(select({ query: '北极光' }), ['aurora']);
  assert.deepEqual(select({ query: 'deep-space' }), ['deep-space']);
  assert.deepEqual(select({ query: '#593c90' }), ['aurora']);
});

test('favorites intersect with the selected category and search term', () => {
  assert.equal(select().length, 16);
  assert.deepEqual(select({ favoritesOnly: true, favorites: ['aurora', 'forest'], category: 'expressive' }), ['aurora']);
  assert.deepEqual(select({ favoritesOnly: true, favorites: ['aurora'], query: '森林静绿' }), []);
});

test('each locale exposes the same UI keys and all preset messages', () => {
  assert.deepEqual(Object.keys(studioDictionaries.en), Object.keys(studioDictionaries.zh));
  for (const { id, copy } of PRESETS) {
    for (const language of ['en', 'zh']) {
      assert.equal(studioDictionaries[language][`name.${id}`], copy[language].name);
      assert.equal(studioDictionaries[language][`description.${id}`], copy[language].description);
    }
  }
});
