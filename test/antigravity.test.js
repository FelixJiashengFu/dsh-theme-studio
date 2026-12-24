import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../src/presets.js';
import { contrastRatio, validHex } from '../src/color.js';
import { DEFAULT_CHOICE, createCustomTheme, parseImportedTheme } from '../src/state.js';
import { previewPalette } from '../src/appearance.js';
import {
  antigravityAppTheme, antigravityArchive, antigravityArtPaths, antigravityCliFiles, antigravityCliTheme, antigravityIdeTheme,
  MAX_PLUGIN_THEMES, antigravityLabel, antigravityPluginFiles, antigravityPlugins, antigravityVsixFiles,
} from '../src/antigravity.js';
import { WALLPAPER_SLOTS, festivalArtPath, motifFor, renderedWallpaper, wallpaperSvg } from '../src/wallpaper.js';

const modes = ['light', 'dark'];
const everyTheme = PRESETS.flatMap(({ id }) => modes.map(mode => ({ id, mode, choice: { ...DEFAULT_CHOICE, id } })));
const readable = (foreground, background, label, minimum = 4.5) => {
  const ratio = contrastRatio(foreground, background);
  assert.ok(ratio >= minimum, `${label}: ${foreground} on ${background} is ${ratio.toFixed(2)}, below ${minimum}`);
};

const seedKeys = [
  'background', 'border', 'borderStrong', 'card', 'cardBorder', 'cardBorderStrong', 'cardStrong', 'codeForeground', 'error',
  'foreground', 'homeGlow', 'link', 'primary', 'primaryForeground', 'sidebar', 'sidebarStrong', 'success', 'warning',
];
const syntaxKeys = [
  'attrName', 'attrValue', 'builtin', 'className', 'comment', 'constant', 'deleted', 'function', 'inserted', 'keyword',
  'number', 'operator', 'property', 'punctuation', 'regex', 'string', 'tag', 'variable',
];
// The complete key tables from https://antigravity.google/docs/themes#native-json-format
const cliColorKeys = [
  'accent', 'addBg', 'addFg', 'addWordBg', 'agentFg', 'bg', 'border', 'dimFg', 'errorFg', 'fg', 'hoverBg', 'lineNumFg', 'linkFg',
  'mutedFg', 'removeBg', 'removeFg', 'removeWordBg', 'searchActiveBg', 'searchBg', 'taskFg', 'toolFg', 'userFg', 'warningFg',
];
const cliCodeKeys = ['atom', 'builtin', 'comment', 'func', 'keyword', 'meta', 'number', 'operator', 'property', 'string', 'tag', 'type', 'variable'];

test('App themes carry the full seed and syntax sets and stay readable on every canvas and card', () => {
  for (const { id, mode, choice } of everyTheme) {
    const theme = antigravityAppTheme(choice, mode);
    const label = `${id}/${mode}`;
    assert.equal(theme.id, `theme-studio-${id}-${mode}`);
    assert.equal(theme.mode, mode);
    assert.deepEqual(Object.keys(theme.seeds).sort(), seedKeys);
    assert.deepEqual(Object.keys(theme.syntax).sort(), syntaxKeys);
    for (const [key, color] of Object.entries(theme.seeds)) {
      if (key === 'homeGlow') assert.match(color, /^#[0-9A-F]{8}$/);
      else assert.ok(validHex(color), `${label} ${key} must be opaque`);
    }
    const { background, card, cardStrong, sidebar } = theme.seeds;
    for (const surface of [background, card, cardStrong, sidebar]) {
      readable(theme.seeds.foreground, surface, `${label} foreground`);
      readable(theme.seeds.link, surface, `${label} link`);
    }
    readable(theme.seeds.primaryForeground, theme.seeds.primary, `${label} button`);
    for (const surface of [background, card, cardStrong]) {
      for (const key of ['success', 'warning', 'error', 'codeForeground']) readable(theme.seeds[key], surface, `${label} ${key}`);
      for (const key of syntaxKeys) readable(theme.syntax[key], surface, `${label} syntax.${key}`);
    }
  }
});

test('CLI schemes use exactly the documented keys and keep text readable on diff and search tints', () => {
  for (const { id, mode, choice } of everyTheme) {
    const theme = antigravityCliTheme(choice, mode);
    const label = `${id}/${mode}`;
    assert.equal(theme.light, mode === 'light');
    assert.deepEqual(Object.keys(theme.colors).sort(), cliColorKeys);
    assert.deepEqual(Object.keys(theme.code).sort(), cliCodeKeys);
    assert.ok([...Object.values(theme.colors), ...Object.values(theme.code), theme.cursor].every(validHex));
    const { bg, fg, addBg, removeBg } = theme.colors;
    for (const key of cliColorKeys.filter(name => name.endsWith('Bg'))) readable(fg, theme.colors[key], `${label} fg on ${key}`);
    for (const key of cliColorKeys.filter(name => name.endsWith('Fg'))) readable(theme.colors[key], bg, `${label} ${key}`);
    for (const key of cliCodeKeys) for (const tint of [bg, addBg, removeBg]) readable(theme.code[key], tint, `${label} code.${key}`);
    assert.notEqual(addBg, bg);
    assert.notEqual(addBg, removeBg);
  }
});

test('IDE themes are valid VS Code colors with readable chrome, selections, code, and ANSI output', () => {
  const pairs = [
    ['editor.foreground', 'editor.background'], ['sideBar.foreground', 'sideBar.background'], ['statusBar.foreground', 'statusBar.background'],
    ['tab.activeForeground', 'tab.activeBackground'], ['tab.inactiveForeground', 'tab.inactiveBackground'], ['button.foreground', 'button.background'],
    ['list.activeSelectionForeground', 'list.activeSelectionBackground'], ['menu.selectionForeground', 'menu.selectionBackground'],
    ['quickInputList.focusForeground', 'quickInputList.focusBackground'], ['input.placeholderForeground', 'input.background'],
    ['badge.foreground', 'badge.background'], ['chat.slashCommandForeground', 'chat.requestBackground'],
    ['statusBarItem.errorForeground', 'statusBarItem.errorBackground'], ['inputValidation.warningForeground', 'inputValidation.warningBackground'],
  ];
  for (const { id, mode, choice } of everyTheme) {
    const theme = antigravityIdeTheme(choice, mode);
    const label = `${id}/${mode}`;
    assert.equal(theme.type, mode);
    for (const [key, color] of Object.entries(theme.colors)) assert.match(color ?? 'missing', /^#[0-9A-F]{6}([0-9A-F]{2})?$/, `${label} ${key}`);
    for (const [foreground, background] of pairs) readable(theme.colors[foreground], theme.colors[background], `${label} ${foreground}`);
    for (const name of ['Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan']) {
      for (const prefix of ['ansi', 'ansiBright']) readable(theme.colors[`terminal.${prefix}${name}`], theme.colors['terminal.background'], `${label} ${prefix}${name}`);
    }
    for (const { settings } of theme.tokenColors) readable(settings.foreground, theme.colors['editor.background'], `${label} token`);
  }
  assert.ok(antigravityIdeTheme({ ...DEFAULT_CHOICE, id: 'neon', contrast: 'high' }, 'dark').colors.contrastBorder);
});

test('exports follow tuning, split pairing, and custom themes, and never reuse a built-in preset name', () => {
  const custom = createCustomTheme({ id: 'custom-nord01', name: 'Nord', lightBg: '#ECEFF4', darkBg: '#2E3440', accent: '#5E81AC' });
  assert.equal(antigravityLabel(custom), 'Nord · Theme Studio');
  assert.equal(antigravityLabel(PRESETS[0]), 'DSH Native');
  assert.equal(antigravityLabel(PRESETS.find(({ id }) => id === 'dunhuang'), 'zh'), '敦煌飞天');

  const choice = { ...DEFAULT_CHOICE, id: 'ink-wash', darkId: custom.id, accent: '#B8332A' };
  const options = { customThemes: [custom], version: '4.0.0' };
  const files = antigravityPluginFiles([choice], options);
  const themes = files.filter(({ path }) => path.startsWith('themes/')).map(({ content }) => JSON.parse(content));
  assert.deepEqual(themes.map(({ id }) => id), ['theme-studio-ink-wash-light', 'theme-studio-custom-nord01-dark']);
  assert.equal(themes[0].seeds.primary, previewPalette(choice, 'light', [custom]).accent);
  assert.equal(themes[1].seeds.background, custom.dark.bg);

  const manifest = JSON.parse(files.find(({ path }) => path === 'plugin.json').content);
  assert.equal(manifest.name, 'theme-studio-ink-wash-custom-nord01');
  assert.match(manifest.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.equal(manifest.version, '4.0.0');
  const paths = new Set(files.map(({ path }) => path));
  assert.ok(paths.has(manifest.logo));
  for (const theme of themes) for (const slot of WALLPAPER_SLOTS) assert.ok(paths.has(theme.wallpapers[slot].src));

  const plain = antigravityPluginFiles([choice], { ...options, wallpapers: false });
  assert.ok(plain.every(({ path, content }) => !/-(home|chat)\./.test(path) && !content.includes('"wallpapers"')));
});

test('the App library is split so that no plugin exceeds the 32 themes Antigravity loads', () => {
  const everything = PRESETS.map(({ id }) => ({ id }));
  const art = Object.fromEntries(antigravityArtPaths(everything).map(path => [path, new Uint8Array(1)]));
  assert.equal(Object.keys(art).length, 96, '24 festivals, two modes, two slots');
  const plugins = antigravityPlugins(everything, { art });
  assert.deepEqual(plugins.map(({ name }) => name), ['theme-studio', 'theme-studio-2', 'theme-studio-festivals', 'theme-studio-festivals-2']);
  const themes = plugins.map(({ files }) => files.filter(({ path }) => path.startsWith('themes/')).map(({ path }) => path));
  assert.ok(themes.every(paths => paths.length <= MAX_PLUGIN_THEMES));
  assert.equal(new Set(themes.flat()).size, 112);
  for (const { name, files } of plugins) assert.equal(JSON.parse(files[0].content).name, name);
  assert.equal(new Set(plugins.map(({ files }) => JSON.parse(files[0].content).displayName)).size, 4);
  assert.throws(() => antigravityPluginFiles(PRESETS.map(({ id }) => ({ id }))), /a plugin can hold 32/);
  assert.deepEqual(antigravityPlugins([{ id: 'christmas' }], { art }).map(({ name }) => name), ['theme-studio-christmas']);
});

test('the CLI and IDE library exports hold all 112 themes without duplicate files', () => {
  const choices = PRESETS.map(({ id }) => ({ id }));
  assert.equal(antigravityCliFiles(choices).length, 112);
  const names = antigravityCliFiles(choices).map(({ content }) => JSON.parse(content).name);
  assert.equal(new Set(names).size, 112, 'the CLI saves the active scheme by name, so names must be unique');

  const vsix = antigravityVsixFiles(choices, { version: '4.0.0' });
  const paths = new Set(vsix.map(({ path }) => path));
  const { contributes, publisher, name, version } = JSON.parse(vsix.find(({ path }) => path === 'extension/package.json').content);
  assert.equal(contributes.themes.length, 112);
  for (const theme of contributes.themes) {
    assert.ok(paths.has(theme.path.replace('./', 'extension/')));
    assert.equal(theme.uiTheme, theme.id.endsWith('-light') ? 'vs' : 'vs-dark');
  }
  const xml = vsix.find(({ path }) => path === 'extension.vsixmanifest').content;
  assert.match(xml, new RegExp(`Id="${name}" Version="${version}" Publisher="${publisher}"`));
});

test('a hostile custom theme name cannot break out of the VSIX manifest or archive paths', () => {
  const custom = createCustomTheme({ id: 'custom-evil01', name: '"/><x a="../..', lightBg: '#FFFFFF', darkBg: '#101010', accent: '#336699' });
  const files = antigravityVsixFiles([{ id: custom.id }], { customThemes: [custom] });
  const xml = files.find(({ path }) => path === 'extension.vsixmanifest').content;
  assert.doesNotMatch(xml, /<x a=/);
  assert.ok(files.every(({ path }) => /^[\w\[\]. /-]+$/.test(path) && !path.includes('..')));
  assert.throws(() => antigravityArchive('desktop', [{ id: 'neon' }]), /Unknown Antigravity target/);
});

test('festival exports carry the rendered pictures and fall back to vector art on a retuned canvas', () => {
  const choice = { ...DEFAULT_CHOICE, id: 'christmas' };
  const paths = antigravityArtPaths([choice]);
  assert.deepEqual(paths, ['light', 'dark'].flatMap(mode => ['home', 'chat'].map(slot => festivalArtPath('christmas', mode, slot))));
  assert.deepEqual(antigravityArtPaths([choice], { wallpapers: false }), []);
  assert.deepEqual(antigravityArtPaths([{ ...DEFAULT_CHOICE, id: 'neon' }]), []);
  assert.throws(() => antigravityPluginFiles([choice]), /Missing artwork: festivals\/christmas-light-home\.webp/);

  const art = Object.fromEntries(paths.map((path, index) => [path, Uint8Array.of(index)]));
  const files = new Map(antigravityPluginFiles([choice], { art }).map(({ path, content }) => [path, content]));
  for (const mode of modes) {
    const { wallpapers } = JSON.parse(files.get(`themes/theme-studio-christmas-${mode}.json`));
    for (const slot of WALLPAPER_SLOTS) {
      assert.equal(wallpapers[slot].src, `assets/theme-studio-christmas-${mode}-${slot}.webp`);
      assert.equal(files.get(wallpapers[slot].src), art[festivalArtPath('christmas', mode, slot)]);
    }
  }

  const retuned = { ...choice, surfaceTint: 'neutral' };
  const palette = previewPalette(retuned, 'dark');
  assert.notEqual(palette.bg, previewPalette(choice, 'dark').bg);
  assert.equal(renderedWallpaper(palette, { presetId: 'christmas', mode: 'dark', slot: 'chat' }), null);
  assert.ok(renderedWallpaper(palette, { presetId: 'christmas', mode: 'dark', slot: 'home' }), 'Home keeps the picture');
  const mixed = antigravityPluginFiles([retuned], { art }).map(({ path }) => path);
  assert.ok(mixed.includes('assets/theme-studio-christmas-dark-home.webp') && mixed.includes('assets/theme-studio-christmas-dark-chat.svg'));
  assert.equal(renderedWallpaper(palette, { presetId: 'constructor', mode: 'dark', slot: 'home' }), null);
});

test('vector wallpapers are small, stable, and self-contained, and hold still when asked', () => {
  const seen = new Set();
  for (const { id, mode, choice } of everyTheme) {
    for (const slot of WALLPAPER_SLOTS) {
      const palette = previewPalette(choice, mode);
      const svg = wallpaperSvg(palette, { presetId: id, slot });
      assert.equal(svg, wallpaperSvg(palette, { presetId: id, slot }), 'the same theme always draws the same art');
      assert.ok(svg.length < 128 * 1024, `${id}/${mode}/${slot} is ${svg.length} characters`);
      assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 1600 900"/);
      assert.equal(svg.includes('@keyframes'), svg.includes('prefers-reduced-motion:reduce'), `${id} can hold still`);
      assert.doesNotMatch(svg, /<script|<foreignObject|<iframe|<image|@import|\bon\w+=|href=|NaN|undefined/i);
      assert.doesNotMatch(svg.replace('http://www.w3.org/2000/svg', ''), /https?:/);
      if (slot === 'chat') for (const [color] of svg.matchAll(/#[0-9A-F]{6}/g)) readable(palette.muted, color, `${id}/${mode} text on chat art`);
      const used = [...svg.matchAll(/class="([\w-]+)/g)].map(match => match[1]);
      for (const name of used) assert.ok(svg.includes(`.${name}{`), `${id} animates .${name}`);
      seen.add(svg);
    }
  }
  assert.equal(seen.size, everyTheme.length * WALLPAPER_SLOTS.length);
  assert.equal(motifFor('custom-abcd1234'), motifFor('custom-abcd1234'));
});

test('App and CLI themes import back, and a light and dark file with one name become one theme', () => {
  let customThemes = [];
  for (const mode of modes) {
    const source = antigravityAppTheme({ id: 'dunhuang' }, mode);
    const result = parseImportedTheme(`// JSONC is allowed\n${JSON.stringify(source, null, 2).replace(/\n}$/, ',\n}')}`, customThemes);
    assert.equal(result.ok, true);
    customThemes = [...result.customThemes];
    assert.equal(result.choice.id, customThemes[0].id);
  }
  const original = PRESETS.find(({ id }) => id === 'dunhuang');
  assert.equal(customThemes.length, 1);
  for (const mode of modes) {
    for (const role of ['bg', 'surface', 'raised', 'rail', 'border', 'edge', 'ink', 'accent']) {
      assert.equal(customThemes[0][mode][role], original[mode][role], `${mode} ${role}`);
    }
  }
  const cli = parseImportedTheme(JSON.stringify(antigravityCliTheme({ id: 'coral-reef' }, 'dark')));
  assert.equal(cli.customThemes[0].name, 'Coral Reef');
  assert.equal(cli.customThemes[0].dark.bg, '#0C2127');
});

test('imported Antigravity themes are corrected for contrast, and unusable ones are refused', () => {
  const faint = { label: 'Faint', mode: 'dark', seeds: { background: '#202020', foreground: '#555', primary: '#333333', card: '#FFFFFF10' } };
  const { customThemes: [theme] } = parseImportedTheme(JSON.stringify(faint));
  for (const surface of ['bg', 'surface', 'raised', 'overlay', 'rail']) {
    for (const role of ['ink', 'muted', 'accent']) readable(theme.dark[role], theme.dark[surface], `${role} on ${surface}`);
  }
  const error = value => parseImportedTheme(JSON.stringify(value)).error;
  assert.equal(error({ name: 'Base only', base: 'dark', colors: { accent: '#FF79C6' } }), 'importNoColors');
  assert.equal(error({ name: 'ANSI', colors: { bg: 'ansi:black', fg: '15', accent: '#FF79C6' } }), 'importNoColors');
  assert.equal(error({ label: 'Mismatch', mode: 'light', seeds: { background: '#000000', foreground: '#FFFFFF', primary: '#88AAFF' } }), 'importNoColors');
  assert.equal(parseImportedTheme('{"seeds":{"__proto__":{"x":1}}}').error, 'importInvalid');
  const full = Array.from({ length: 24 }, (_, i) => createCustomTheme({ id: `custom-full${i}`, name: `T${i}` }));
  assert.equal(parseImportedTheme(JSON.stringify(faint), full).error, 'creatorLimit');
});
