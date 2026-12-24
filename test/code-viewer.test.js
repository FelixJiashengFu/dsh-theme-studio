import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appearanceFor, createAppearanceRuntime, previewPalette } from '../src/appearance.js';
import { codeViewerCss } from '../src/code-viewer.js';
import { contrastRatio } from '../src/color.js';
import { PRESETS } from '../src/presets.js';

// The two palettes DSH 0.4.0-alpha.1 hard-codes in dsh-client-ui-code-viewer.
const github = {
  light: ['207, 34, 46', '130, 80, 223', '5, 80, 174', '10, 48, 105', '149, 56, 0', '17, 99, 41', '110, 119, 129', '130, 7, 30', '31, 35, 40'],
  dark: ['255, 123, 114', '210, 168, 255', '121, 192, 255', '165, 214, 255', '255, 166, 87', '126, 231, 135', '139, 148, 158', '255, 161, 152', '230, 237, 243'],
};
const sheet = (rules, text = '.\u037C1 {}') => ({
  ownerNode: { textContent: text },
  cssRules: rules.map(([selectorText, color]) => ({ selectorText, style: { color } })),
});
const classes = colors => colors.map((color, index) => [`.\u037C${(index + 5).toString(36)}`, `rgb(${color})`]);

test('every fixed file-preview color follows a token that the theme overrides', () => {
  const { tokens } = appearanceFor({ id: 'dunhuang' });
  for (const colors of Object.values(github)) {
    const rules = codeViewerCss([sheet(classes(colors))]).split('\n');
    assert.equal(rules.length, colors.length);
    rules.forEach((rule, index) => {
      const [, name, token] = rule.match(/^\.cm-editor (\.\u037C\w+) \{ color: var\((--[\w-]+)\); \}$/);
      assert.equal(name, classes(colors)[index][0]);
      assert.ok(tokens[token], token);
    });
    assert.equal(new Set(rules.map(rule => rule.match(/var\((.+?)\)/)[1])).size, colors.length);
  }
});

test('unknown colors, nested viewer rules, and unrelated style sheets are left alone', () => {
  const keyword = `rgb(${github.light[0]})`;
  assert.equal(codeViewerCss([sheet([['.\u037C5', 'rgb(1, 2, 3)'], ['.\u037C2 .cm-panels', keyword], [undefined, keyword]])]), '');
  assert.equal(codeViewerCss([sheet([['.button', keyword]], '.button {}')]), '');
  // Reading the rules of a cross-origin sheet throws, so they must not be touched.
  assert.equal(codeViewerCss([{ ownerNode: { textContent: '' }, get cssRules() { throw new Error('SecurityError'); } }, { ownerNode: null }]), '');
});

test('syntax colors are readable on both the code block and the file-preview canvas', () => {
  for (const { id } of PRESETS) {
    for (const mode of ['light', 'dark']) {
      for (const codeTheme of ['harmonized', 'vivid', 'minimal']) {
        const palette = previewPalette({ id, codeTheme }, mode);
        for (const [name, color] of Object.entries(palette.shiki)) {
          for (const surface of ['bg', 'codeBg']) {
            assert.ok(contrastRatio(color, palette[surface]) >= 4.5, `${id}/${mode}/${codeTheme}/${name} on ${surface}`);
          }
        }
      }
    }
  }
});

test('file previews are recolored only while a theme owns the code colors', () => {
  const calls = [];
  const runtime = createAppearanceRuntime({ overrideTokens: () => () => {} }, (css, themesCode) => calls.push(themesCode));
  runtime.render({ id: 'default' });
  runtime.render({ id: 'christmas' });
  runtime.render({ id: 'aurora' });
  runtime.render({ id: 'default' });
  runtime.dispose();
  assert.deepEqual(calls, [true, false, false]);

  const rejected = [];
  const failing = createAppearanceRuntime({ overrideTokens() { throw new Error('rejected'); } }, (css, themesCode) => rejected.push(themesCode));
  assert.throws(() => failing.render({ id: 'christmas' }), /rejected/);
  assert.deepEqual(rejected, [true, false]);
});
