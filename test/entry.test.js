import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { registerStudio } from '../src/entry.js';
import { LEGACY_KEY, STORAGE_KEY } from '../src/state.js';

const root = new URL('../', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8');

test('the packed Client is a lazy factory for the manifest package name with zero dependencies', async () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build.mjs', root))]);
  const manifest = JSON.parse(await read('package.json'));
  const loaded = [];
  runInNewContext(await read('client.js'), { window: { __ModuleLoader__: { load: entry => loaded.push(entry) } } });
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, manifest.name);
  assert.equal(typeof loaded[0].factory, 'function');
  assert.equal(manifest.version, '4.1.0');
  assert.equal(manifest.exports['./client'], './client.js');

  // DSH resolves artwork through the package's own "./assets/*" export and caches it forever, so names carry a digest.
  const references = [];
  const plugin = loaded[0].factory(Object.assign(() => ({ createElement() {} }), { asset: reference => { references.push(reference); return reference; } }));
  assert.equal(typeof plugin.apply, 'function');
  assert.equal(references.length, 24 * 2 * 3);
  for (const reference of references) {
    const [, name, revision] = reference.match(/^plugins\/@local\/theme-studio\/assets\/festivals\/([\w-]+)-([0-9a-f]{12})\.webp$/);
    const bytes = await readFile(new URL(manifest.exports['./assets/*'].replace('*', `festivals/${name}-${revision}.webp`), root));
    assert.equal(createHash('sha1').update(bytes).digest('hex').slice(0, 12), revision);
  }
  assert.equal(Object.keys(manifest.dependencies ?? {}).length, 0);
});

test('the original slot keys are registered and removing the plugin disposes its owned effects', () => {
  const effects = [];
  const slots = new Map();
  const layers = new Map([['other-plugin', 'retained']]);
  const data = new Map([[LEGACY_KEY, 'pixel']]);
  let pageHide, panelMounted, appearance, dictionary;
  const ctx = {
    effect: install => effects.push(install()),
    locale: {
      register(namespace, texts) {
        assert.equal(namespace, 'themeStudio');
        dictionary = texts;
        return () => { dictionary = undefined; };
      },
      bind: () => key => dictionary.zh[key],
    },
    slots: {
      inject(key, install) { install(); effects.push(() => slots.delete(key)); },
      register: spec => slots.set(spec.name, spec),
    },
    theme: {
      overrideTokens(owner, map) {
        layers.set(owner, map);
        return () => { if (layers.get(owner) === map) layers.delete(owner); };
      },
    },
  };
  registerStudio(ctx, {
    storage: { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) },
    subscribeToPageHide(listener) { pageHide = listener; return () => { pageHide = undefined; }; },
    mountStyles() {
      panelMounted = true;
      return { setAppearance: css => { appearance = css; }, dispose: () => { panelMounted = false; } };
    },
  });
  assert.equal(slots.get('main').key, 'theme-studio');
  assert.equal(slots.get('sidebar.panellist').id, 'theme-studio');
  assert.equal(slots.get('sidebar.panellist').label(), '主题');
  const { studio } = slots.get('main').inject();
  const original = studio.getSnapshot().applied;
  assert.equal(original.id, 'pixel');
  assert.match(appearance, /--dsw-radius-md/);
  assert.ok(panelMounted);
  studio.tryGlobally({ id: 'ink-wash', darkId: 'deep-space' });
  assert.equal(studio.getSnapshot().trial.id, 'ink-wash');
  assert.equal(studio.getSnapshot().trial.darkId, 'deep-space');
  pageHide();
  assert.equal(studio.getSnapshot().trial, null);
  assert.deepEqual(studio.getSnapshot().applied, original);
  assert.equal(data.has(STORAGE_KEY), false);
  studio.tryGlobally({ id: 'aurora' });
  for (const cleanup of effects.reverse()) cleanup();
  assert.deepEqual([...layers.entries()], [['other-plugin', 'retained']]);
  assert.equal(panelMounted, false);
  assert.equal(appearance, '');
  assert.equal(dictionary, undefined);
  assert.equal(pageHide, undefined);
  assert.equal(slots.size, 0);
});

test('both installed locales point at a single portable illustration with strict SVG hygiene', async () => {
  for (const language of ['zh', 'en']) {
    const { meta } = JSON.parse(await read(`locale/${language}.json`));
    assert.ok(meta.title && meta.description);
    const image = (await read(meta.detail)).trim().match(/^!\[[^\]\n]+\]\((preview\.svg)\)$/);
    assert.ok(image);
    const imageFile = await realpath(new URL(image[1], new URL(meta.detail, root)));
    assert.equal(imageFile, await realpath(resolve(fileURLToPath(root), 'docs', basename(image[1]))));
  }
  assert.match(await read('docs/preview.svg'), /width="640" height="300" viewBox="0 0 640 300"/);
  assert.match(await read('icon.svg'), /width="36" height="36" viewBox="0 0 36 36"/);
  for (const name of ['docs/preview.svg', 'icon.svg']) {
    assert.doesNotMatch(await read(name), /<\/?(?:script|foreignObject|style|text|image)\b|\b(?:href|onload)\s*=/i);
  }
});
