import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createStudio, normalizeChoice, readPreferences, DEFAULT_CHOICE, LEGACY_KEY, STORAGE_KEY,
} from '../src/state.js';

const choice = (id, options) => ({ ...DEFAULT_CHOICE, id, ...options });

function harness(legacy = 'forest') {
  const data = new Map([[LEGACY_KEY, legacy]]);
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); },
  };
  const renders = [];
  const runtime = {
    render: value => { renders.push(value); },
    dispose: () => { renders.push(null); },
  };
  return { data, storage, renders, runtime };
}

test('only known legacy IDs migrate and the old key remains available for downgrade', () => {
  for (const id of ['sunset', 'forest', 'neon', 'pixel', 'default']) {
    const { storage, data, runtime, renders } = harness(id);
    const studio = createStudio({ storage, runtime });
    assert.deepEqual(studio.getSnapshot().applied, choice(id));
    assert.deepEqual(renders, [choice(id)]);
    assert.ok(studio.commit(choice('pixel', { accent: '#34A9BC' })));
    assert.equal(data.get(LEGACY_KEY), id);
    assert.deepEqual(readPreferences(storage).applied, choice('pixel', { accent: '#34A9BC' }));
  }
  assert.deepEqual(readPreferences(harness('glacier').storage).applied, DEFAULT_CHOICE);
});

test('bounded, versioned storage rejects arbitrary CSS, unknown themes and fields', () => {
  assert.deepEqual(normalizeChoice({
    id: '__proto__', accent: '#FAAAAB; background: url(x)', radius: '1rem', density: 'wide', extra: 2,
  }), DEFAULT_CHOICE);
  assert.deepEqual(normalizeChoice(choice('neon', { accent: '#1b3a4f' })), choice('neon', { accent: '#1B3A4F' }));
  const { storage, data } = harness('forest');
  for (const saved of ['{oops', 'x'.repeat(9000), '{"version":3}', '{"version":2,"applied":null}', '[]']) {
    data.set(STORAGE_KEY, saved);
    assert.deepEqual(readPreferences(storage).applied, choice('forest'));
  }
  data.set(STORAGE_KEY, JSON.stringify({ version: 2, applied: choice('pixel'), favorites: ['pixel', '__proto__', 'pixel'] }));
  assert.deepEqual(readPreferences(storage).favorites, ['pixel']);
});

test('trial stays in memory, cancellation reapplies saved style, and commit updates the durable choice', () => {
  const { storage, runtime, renders, data } = harness();
  const studio = createStudio({ storage, runtime });
  const next = choice('neon', { radius: 'soft', density: 'compact' });
  assert.ok(studio.tryGlobally(next));
  assert.deepEqual(studio.getSnapshot().trial, next);
  assert.equal(data.has(STORAGE_KEY), false);
  assert.ok(studio.cancelTrial());
  assert.deepEqual(renders, [choice('forest'), next, choice('forest')]);
  assert.equal(studio.getSnapshot().trial, null);
  studio.tryGlobally(next);
  studio.commit(next);
  assert.equal(renders.length, 4, 'committing an identical trial does not reinstall it');
  assert.deepEqual(readPreferences(storage).applied, next);
  assert.equal(studio.getSnapshot().trial, null);
});

test('favorites are independent of trial and survive restoring DSH defaults', () => {
  const { storage, runtime } = harness();
  const studio = createStudio({ storage, runtime });
  studio.tryGlobally(choice('neon'));
  studio.toggleFavorite('neon');
  studio.toggleFavorite('forest');
  assert.deepEqual(readPreferences(storage).applied, choice('forest'));
  studio.commit(DEFAULT_CHOICE);
  assert.deepEqual(readPreferences(storage).favorites, ['neon', 'forest']);
  assert.deepEqual(readPreferences(storage).applied, DEFAULT_CHOICE);
  studio.toggleFavorite('neon');
  assert.deepEqual(readPreferences(storage).favorites, ['forest']);
});

test('an open Studio cannot overwrite another Studio’s appearance by starring a preset', () => {
  const { storage, runtime } = harness();
  const first = createStudio({ storage, runtime });
  const second = createStudio({ storage, runtime });
  first.commit(choice('neon'));
  first.toggleFavorite('forest');
  second.toggleFavorite('pixel');
  assert.deepEqual(readPreferences(storage).applied, choice('neon'));
  assert.deepEqual(readPreferences(storage).favorites, ['forest', 'pixel']);
  assert.deepEqual(second.getSnapshot().applied, choice('forest'), 'a star does not install a new look in this window');
  first.commit(choice('sunset'));
  assert.deepEqual(first.getSnapshot().favorites, ['forest', 'pixel']);
  second.toggleFavorite('pixel');
  assert.deepEqual(readPreferences(storage).favorites, ['forest']);
  assert.deepEqual(readPreferences(storage).applied, choice('sunset'));
});

test('rejected render preserves the previous effective and durable choices', () => {
  const { storage, runtime, data } = harness();
  const studio = createStudio({ storage, runtime });
  runtime.render = () => { throw new Error('unavailable'); };
  assert.equal(studio.commit(choice('neon')), false);
  assert.deepEqual(studio.getSnapshot().applied, choice('forest'));
  assert.equal(studio.getSnapshot().error, 'apply');
  assert.equal(data.has(STORAGE_KEY), false);
});

test('failed startup surfaces the saved theme error and keeps the document in its default state', () => {
  const { storage } = harness('pixel');
  const studio = createStudio({ storage, runtime: { render() { throw new Error('unavailable'); }, dispose() {} } });
  assert.deepEqual(studio.getSnapshot().applied, DEFAULT_CHOICE);
  assert.equal(studio.getSnapshot().error, 'restore');
  studio.toggleFavorite('neon');
  assert.deepEqual(readPreferences(storage).applied, choice('pixel'));
});

test('storage denial does not prevent a local apply, and unsubscribe and disposal are idempotent', () => {
  const { storage, runtime, renders } = harness();
  storage.setItem = () => { throw new Error('denied'); };
  const studio = createStudio({ storage, runtime });
  let rendersNotified = 0;
  const unsubscribe = studio.subscribe(() => { rendersNotified++; });
  studio.commit(choice('sunset'));
  assert.equal(rendersNotified, 1);
  assert.equal(studio.getSnapshot().persistent, false);
  assert.deepEqual(studio.getSnapshot().applied, choice('sunset'));
  unsubscribe();
  unsubscribe();
  studio.dispose();
  studio.dispose();
  assert.equal(studio.tryGlobally(choice('forest')), false);
  assert.equal(renders.filter(item => item === null).length, 1);
  assert.equal(rendersNotified, 1);
});

test('when writes fail favorites stay usable and later recover without losing another page’s edits', () => {
  const { storage, runtime } = harness();
  const write = storage.setItem;
  storage.setItem = () => { throw new Error('denied'); };
  const studio = createStudio({ storage, runtime });
  studio.toggleFavorite('aurora');
  studio.toggleFavorite('pixel');
  assert.deepEqual(studio.getSnapshot().favorites, ['aurora', 'pixel']);
  storage.setItem = write;
  const other = createStudio({ storage, runtime });
  other.toggleFavorite('forest');
  studio.toggleFavorite('deep-space');
  assert.deepEqual(readPreferences(storage).favorites, ['forest', 'aurora', 'pixel', 'deep-space']);
});

test('recovered favorite saving never persists an earlier unsaved appearance by surprise', () => {
  const { storage, runtime } = harness();
  const write = storage.setItem;
  storage.setItem = () => { throw new Error('denied'); };
  const studio = createStudio({ storage, runtime });
  studio.commit(choice('pixel'));
  storage.setItem = write;
  studio.toggleFavorite('neon');
  assert.equal(studio.getSnapshot().persistent, false);
  assert.deepEqual(readPreferences(storage).applied, choice('forest'));
  studio.commit(studio.getSnapshot().applied);
  assert.equal(studio.getSnapshot().persistent, true);
  assert.deepEqual(readPreferences(storage).applied, choice('pixel'));
});
