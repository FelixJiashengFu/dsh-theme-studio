#!/usr/bin/env node
// Builds or installs Theme Studio themes for Antigravity App, CLI, and IDE.
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { PRESETS } from '../src/presets.js';
import { parseImportedTheme } from '../src/state.js';
import { ANTIGRAVITY_TARGETS, antigravityArchive, antigravityArtPaths, antigravityCliFiles, antigravityPluginFiles, antigravityPlugins } from '../src/antigravity.js';

const usage = `Usage: npm run antigravity -- [build | install | uninstall | list] [options]

  build       Write the App plugins, CLI schemes, and IDE .vsix to dist/antigravity (default)
  install     Copy the App plugins and CLI schemes into ~/.gemini
  uninstall   Remove what install added
  list        Show preset IDs and groups

  --only <names>      Comma-separated preset IDs or groups, such as christmas,festival
  --recipe <file>     Use a JSON recipe downloaded from Theme Studio, with its tuning
  --lang <en|zh>      Language of theme names (default: en)
  --target <targets>  app,cli,ide (install supports app and cli)
  --no-wallpapers     Leave out the Home and Chat backdrops
  --out <dir>         Build output directory
  --dry-run           Show the changes without writing anything
`;

const OWNER_FILE = '.theme-studio';
const root = fileURLToPath(new URL('../', import.meta.url));

function fail(message) {
  console.error(message);
  process.exit(1);
}

async function readOptions() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        only: { type: 'string' }, recipe: { type: 'string' }, lang: { type: 'string', default: 'en' },
        target: { type: 'string' }, 'no-wallpapers': { type: 'boolean' }, out: { type: 'string' },
        'dry-run': { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    fail(`${error.message}\n\n${usage}`);
  }
  const { values, positionals } = parsed;
  const command = positionals[0] ?? 'build';
  if (values.help) { console.log(usage); process.exit(0); }
  if (positionals.length > 1 || !['build', 'install', 'uninstall', 'list'].includes(command)) fail(usage);
  if (!['en', 'zh'].includes(values.lang)) fail('--lang must be en or zh.');
  if (values.only && values.recipe) fail('Use either --only or --recipe, not both.');

  const available = command === 'build' ? ANTIGRAVITY_TARGETS : ['app', 'cli'];
  const targets = values.target ? values.target.split(',') : available;
  const unknown = targets.filter(target => !available.includes(target));
  if (unknown.length) {
    fail(unknown.includes('ide')
      ? 'The IDE installs themes from a .vsix. Run build, then use “Extensions: Install from VSIX…” in Antigravity IDE.'
      : `Unknown target: ${unknown.join(', ')}. Choose from ${available.join(', ')}.`);
  }

  let choices = PRESETS.map(({ id }) => ({ id }));
  let customThemes = [];
  if (values.recipe) {
    const imported = parseImportedTheme(await readFile(resolve(values.recipe), 'utf8').catch(error => fail(error.message)));
    if (!imported.ok) fail(`${values.recipe} is not a usable Theme Studio recipe (${imported.error}).`);
    choices = [imported.choice];
    customThemes = imported.customThemes;
  } else if (values.only) {
    const ids = [...new Set(values.only.split(',').map(id => id.trim()).filter(Boolean))];
    const matches = name => PRESETS.filter(({ id, group }) => id === name || group === name);
    const missing = ids.filter(name => !matches(name).length);
    if (missing.length || !ids.length) fail(`Unknown preset or group: ${missing.join(', ') || values.only}. Run "list" to see them.`);
    choices = [...new Set(ids.flatMap(matches))].map(({ id }) => ({ id }));
  }
  const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  return {
    command, targets, choices, dryRun: Boolean(values['dry-run']), out: resolve(values.out ?? join(root, 'dist/antigravity')),
    theme: { customThemes, version, language: values.lang, wallpapers: !values['no-wallpapers'] },
  };
}

async function loadArt(choices, theme) {
  const paths = antigravityArtPaths(choices, theme);
  return Object.fromEntries(await Promise.all(paths.map(async path => [path, await readFile(join(root, 'assets', path))])));
}

async function writeAll(directory, files) {
  for (const { path, content } of files) {
    const target = join(directory, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }
}

async function build({ targets, choices, theme, out, dryRun }) {
  const art = targets.includes('app') ? await loadArt(choices, theme) : {};
  for (const target of targets) {
    const { filename, bytes } = antigravityArchive(target, choices, { ...theme, art });
    if (!dryRun) await writeAll(out, [{ path: filename, content: bytes }]);
    console.log(`${dryRun ? 'Would write' : 'Wrote'} ${relative(process.cwd(), join(out, filename))} (${Math.ceil(bytes.length / 1024)} KB)`);
  }
}

const listing = directory => readdir(directory).catch(error => {
  if (error.code === 'ENOENT') return null;
  throw error;
});

// Installs use a fixed set of plugin folders, so a new selection replaces the last one.
const pluginsDirectory = () => join(homedir(), '.gemini/config/plugins');
const isOurPluginName = name => /^theme-studio(-festivals)?(-\d+)?$/.test(name);
const cliDirectory = () => join(homedir(), '.gemini/antigravity-cli/themes');
const isOurScheme = name => /^theme-studio-[a-z0-9-]+-(light|dark)\.json$/.test(name);

async function installedPlugins() {
  const names = (await listing(pluginsDirectory()) ?? []).filter(isOurPluginName);
  for (const name of names) {
    const directory = join(pluginsDirectory(), name);
    const entries = await listing(directory);
    if (entries.length && !entries.includes(OWNER_FILE)) {
      fail(`${directory} exists but was not created by this script. Move it away first; nothing was changed.`);
    }
  }
  return names;
}

async function install({ targets, choices, theme, dryRun }) {
  if (targets.includes('app')) {
    const previous = await installedPlugins();
    const pictured = { ...theme, art: await loadArt(choices, theme) };
    const plugins = choices.length > 1
      ? antigravityPlugins(choices, pictured)
      : [{ name: 'theme-studio', files: antigravityPluginFiles(choices, { ...pictured, name: 'theme-studio' }) }];
    if (!dryRun) {
      // Stage beside the plugins folder: the App watches that folder and must never load half a plugin.
      const staging = join(homedir(), '.gemini/config', `.theme-studio-${process.pid}`);
      await rm(staging, { recursive: true, force: true });
      for (const { name, files } of plugins) {
        await writeAll(join(staging, name), [...files, { path: OWNER_FILE, content: 'Created by dsh-theme-studio. Safe to delete with this folder.\n' }]);
      }
      await mkdir(pluginsDirectory(), { recursive: true });
      for (const name of previous) await rm(join(pluginsDirectory(), name), { recursive: true });
      for (const { name } of plugins) await rename(join(staging, name), join(pluginsDirectory(), name));
      await rm(staging, { recursive: true });
    }
    const count = plugins.flatMap(({ files }) => files).filter(file => file.path.startsWith('themes/')).length;
    console.log(`${dryRun ? 'Would install' : 'Installed'} ${count} App themes in ${plugins.length} plugin${plugins.length > 1 ? 's' : ''} (${plugins.map(({ name }) => name).join(', ')}): ${pluginsDirectory()}`);
    console.log('  Next: Antigravity App 2.42+ > Settings > Appearance > Preset');
  }
  if (targets.includes('cli')) {
    const directory = cliDirectory();
    const files = antigravityCliFiles(choices, theme);
    const keep = new Set(files.map(file => file.path));
    const stale = (await listing(directory) ?? []).filter(name => isOurScheme(name) && !keep.has(name));
    if (!dryRun) {
      await writeAll(directory, files);
      for (const name of stale) await rm(join(directory, name));
    }
    console.log(`${dryRun ? 'Would install' : 'Installed'} ${files.length} CLI schemes${stale.length ? ` and ${dryRun ? 'remove' : 'removed'} ${stale.length} old ones` : ''}: ${directory}`);
    console.log('  Next: run /theme in Antigravity CLI 1.6.1+');
  }
}

async function uninstall({ targets, dryRun }) {
  if (targets.includes('app')) {
    const names = await installedPlugins();
    if (!dryRun) for (const name of names) await rm(join(pluginsDirectory(), name), { recursive: true });
    console.log(names.length ? `${dryRun ? 'Would remove' : 'Removed'} App plugins: ${names.join(', ')}` : 'No App plugins are installed.');
  }
  if (targets.includes('cli')) {
    const directory = cliDirectory();
    const ours = (await listing(directory) ?? []).filter(isOurScheme);
    if (!dryRun) for (const name of ours) await rm(join(directory, name));
    console.log(`${dryRun ? 'Would remove' : 'Removed'} ${ours.length} CLI schemes from ${directory}`);
  }
}

const options = await readOptions();
if (options.command === 'list') for (const { id, group, copy } of PRESETS) console.log(`${id.padEnd(22)} ${group.padEnd(11)} ${copy.en.name} / ${copy.zh.name}`);
else await ({ build, install, uninstall })[options.command](options);
