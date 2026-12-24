import { readFile, writeFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { PACKAGE_ID } from '../src/appearance.js';

const root = new URL('../', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8');
const manifest = JSON.parse(await read('package.json'));
if (manifest.name !== PACKAGE_ID) throw new Error(`The override owner must be ${manifest.name}`);
const css = await read('src/studio.css');
const order = [
  'festivals', 'presets', 'color', 'hash', 'interop', 'state', 'appearance', 'zip', 'festival-art', 'wallpaper', 'antigravity',
  'messages', 'controls', 'preview', 'page', 'entry',
];

// These Client units use top-level named imports and exported const/functions
// only. Inline in dependency order into one DSH factory (no runtime loader/CDN).
const units = [];
for (const name of order) {
  const source = await read(`src/${name}.js`);
  const inner = source.replace(/^import \{[^}]+\} from '\.\/([\w-]+)\.js';\n/gm, (_line, dep) => {
    if (!order.slice(0, order.indexOf(name)).includes(dep)) throw new Error(`Invalid dependency: ${name} → ${dep}`);
    return '';
  }).replace(/^export (?=(const|function) )/gm, '');
  if (/^import\s/m.test(inner)) throw new Error(`Unresolved import left in src/${name}.js`);
  units.push(`\n// src/${name}.js\n${inner.trimEnd()}\n`);
}

const artifact = `// Generated with npm run build. Do not edit directly.\nwindow.__ModuleLoader__.load({\n  id: ${JSON.stringify(manifest.name)},\n  factory(require) {\n    'use strict';\n    const React = require('react');\n    const h = React.createElement;\n    const STUDIO_VERSION = ${JSON.stringify(manifest.version)};\n    const STUDIO_CSS = ${JSON.stringify(css)};\n${units.join('')}\n    return studioPlugin;\n  },\n});\n`;
new Script(artifact, { filename: 'client.js' });
await writeFile(new URL('client.js', root), artifact);
