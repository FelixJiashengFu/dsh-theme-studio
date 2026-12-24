import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../src/presets.js';
import { contrastRatio } from '../src/color.js';
import { DEFAULT_CHOICE, createCustomTheme } from '../src/state.js';
import {
  appearanceFor, createAppearanceRuntime, evaluateContrast, exportCssSnippet, previewPalette,
} from '../src/appearance.js';

test('native default installs neither a color nor a structure override', () => {
  assert.deepEqual(appearanceFor(DEFAULT_CHOICE), { tokens: null, css: '' });
  assert.deepEqual(appearanceFor({ ...DEFAULT_CHOICE, density: 'compact' }), { tokens: null, css: '' });
});

test('the same palette populates the full live token set (surfaces, bubbles, code, shiki) and preview', () => {
  for (const { id } of PRESETS.slice(1)) {
    const value = { ...DEFAULT_CHOICE, id, accent: '#9C6400' };
    const { tokens } = appearanceFor(value);
    assert.ok(Object.keys(tokens).length >= 90, `${id} should emit full-surface DSH token set`);
    for (const mode of ['light', 'dark']) {
      const sample = previewPalette(value, mode);
      assert.equal(tokens['--dsw-alias-bg-base'][mode], sample.bg);
      assert.equal(tokens['--dsw-alias-brand-primary'][mode], sample.accent);
      assert.equal(tokens['--dsw-alias-button-primary-fill'][mode], sample.accent);
      assert.equal(tokens['--dsw-alias-label-primary'][mode], sample.ink);
      assert.equal(tokens['--dsw-alias-label-primary-foreground'][mode], sample.onAccent);
      assert.equal(tokens['--dsw-specific-bubble'][mode], sample.bubble);
      assert.equal(tokens['--dsw-specific-input-major'][mode], sample.surface);
      assert.equal(tokens['--dsw-alias-markdown-code-block'][mode], sample.codeBg);
      assert.equal(tokens['--shiki-token-keyword'][mode], sample.shiki.keyword);
    }
    assert.ok(Object.values(tokens).every(pair => Object.keys(pair).join() === 'light,dark'));
  }
});

test('diffs, hover cards, JSON trees, and loading states follow the theme and stay readable', () => {
  for (const { id } of PRESETS.slice(1)) {
    const { tokens } = appearanceFor({ ...DEFAULT_CHOICE, id });
    assert.ok(Object.keys(tokens).length >= 150, `${id} should cover the full DSH token set`);
    for (const mode of ['light', 'dark']) {
      const color = name => tokens[`--dsw-alias-${name}`][mode];
      for (const [foreground, background] of [
        ['label-primary', 'file-diff-added-bg'], ['label-primary', 'file-diff-deleted-bg'], ['label-primary', 'bg-document-preview'],
        ['label-document-preview', 'bg-document-preview'], ['label-primary-inverted', 'button-contrast-fill'],
        ['hovercard-label-primary', 'hovercard-bg'], ['hovercard-label-secondary', 'hovercard-bg'],
        ['hovercard-state-error', 'hovercard-bg'], ['hovercard-state-done', 'hovercard-bg'],
        ['json-tree-string', 'markdown-code-block'], ['json-tree-property', 'markdown-code-block'], ['json-tree-icon', 'markdown-code-block'],
      ]) {
        const ratio = contrastRatio(color(foreground), color(background));
        assert.ok(ratio >= 4.5, `${id}/${mode} ${foreground} on ${background}: ${ratio.toFixed(2)}`);
      }
      assert.notEqual(color('file-diff-added-bg'), color('file-diff-deleted-bg'));
    }
  }
});

test('split day/night pairing maps light tokens from light preset and dark tokens from darkId', () => {
  const paired = { ...DEFAULT_CHOICE, id: 'ink-wash', darkId: 'deep-space' };
  const { tokens } = appearanceFor(paired);
  assert.equal(tokens['--dsw-alias-bg-base'].light, '#F4F1EA');
  assert.equal(tokens['--dsw-alias-bg-base'].dark, '#000000');
  assert.equal(tokens['--dsw-specific-sidebar-fill'].dark, '#000000');
  assert.equal(tokens['--dsw-alias-brand-primary'].light, '#A62B24');
  assert.equal(tokens['--dsw-alias-brand-primary'].dark, '#ABA4FF');
});

test('custom themes render through appearanceFor, evaluateContrast, and exportCssSnippet', () => {
  const custom = createCustomTheme({
    id: 'custom-kyoto01', name: 'Kyoto Tea', lightBg: '#F4F3E8', darkBg: '#121A15', accent: '#2A7B56',
  });
  const choice = { ...DEFAULT_CHOICE, id: custom.id, cornerShape: 'squircle', font: 'serif' };
  const { tokens, css } = appearanceFor(choice, [custom]);
  assert.equal(tokens['--dsw-alias-bg-base'].light, custom.light.bg);
  assert.equal(tokens['--dsw-alias-bg-base'].dark, custom.dark.bg);
  assert.match(css, /--dsw-corner-shape:superellipse\(2\)/);
  assert.match(css, /--dsw-font-family:.*Georgia/);

  const report = evaluateContrast(choice, 'dark', [custom]);
  assert.ok(report.text.ratio >= 4.5);
  assert.ok(report.accent.ratio >= 4.5);

  const snippet = exportCssSnippet(choice, [custom]);
  assert.match(snippet, /body \{/);
  assert.match(snippet, /body\[data-ds-dark-theme\] \{/);
  assert.match(snippet, /--dsw-alias-bg-base:/);
});

test('custom accents retain 4.5:1 on all edit surfaces and on filled buttons', () => {
  for (const { id } of PRESETS) {
    for (const mode of ['light', 'dark']) {
      for (const accent of ['#000000', '#FFFFFF', '#FAFA06', '#FFD9EE', '#333333', '#00B969', '#878787']) {
        const sample = previewPalette({ ...DEFAULT_CHOICE, id, accent }, mode);
        for (const role of ['bg', 'surface', 'raised', 'overlay', 'rail', 'onAccent']) {
          assert.ok(contrastRatio(sample[role], sample.accent) >= 4.5, `${id}/${mode}/${accent}/${role}`);
        }
      }
    }
  }
});

test('a native custom accent leaves all base colors and other fonts untouched', () => {
  const { tokens, css } = appearanceFor({ ...DEFAULT_CHOICE, accent: '#D61F57' });
  assert.ok(tokens['--dsw-alias-brand-primary']);
  assert.ok(tokens['--dsw-alias-button-primary-fill']);
  assert.ok(tokens['--dsw-alias-link']);
  assert.ok(!tokens['--dsw-alias-bg-base']);
  assert.ok(!tokens['--dsw-specific-sidebar-fill']);
  assert.ok(!css.includes('font-family'));
});

test('shape, curvature, and font choices use host variables without !important or bitmap hacks', () => {
  const pixel = appearanceFor({ ...DEFAULT_CHOICE, id: 'pixel' });
  assert.match(pixel.css, /--dsw-radius-md:0px/);
  assert.match(pixel.css, /--dsw-font-family:/);
  assert.doesNotMatch(pixel.css, /!important|image-rendering|font-size/);
  const tuned = appearanceFor({ ...DEFAULT_CHOICE, id: 'pixel', radius: 'round', cornerShape: 'bevel', font: 'sans' });
  assert.match(tuned.css, /--dsw-radius-md:20px/);
  assert.match(tuned.css, /--dsw-corner-shape:bevel/);
  assert.match(tuned.css, /--dsw-font-family:"Inter"/);
});

test('runtime only replaces its source layer after validation, and cleans its own layer and CSS', () => {
  const layers = new Map([['other', 'outside']]);
  const trace = [];
  let css = '';
  let reject = false;
  const theme = {
    overrideTokens(source, tokens) {
      if (reject) throw new Error('invalid');
      layers.set(source, tokens);
      trace.push(source);
      return () => { if (layers.get(source) === tokens) layers.delete(source); };
    },
  };
  const runtime = createAppearanceRuntime(theme, value => { css = value; });
  const pixel = { ...DEFAULT_CHOICE, id: 'pixel' };
  const forest = { ...DEFAULT_CHOICE, id: 'forest' };
  runtime.render(pixel);
  assert.match(css, /--dsw-radius-md:0px/);
  const pixelLayer = layers.get('@local/theme-studio');
  reject = true;
  assert.throws(() => runtime.render(forest), /invalid/);
  assert.equal(layers.get('@local/theme-studio'), pixelLayer);
  assert.match(css, /--dsw-radius-md:0px/);
  reject = false;
  runtime.render(forest);
  runtime.render({ ...forest, density: 'spacious' });
  assert.equal(trace.length, 2, 'density-only changes do not restack the color layer');
  assert.notEqual(layers.get('@local/theme-studio'), pixelLayer);
  runtime.render(DEFAULT_CHOICE);
  assert.deepEqual([...layers.keys()], ['other']);
  runtime.render(pixel);
  runtime.dispose();
  assert.deepEqual([...layers.keys()], ['other']);
  assert.equal(css, '');
});
