import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 as nodeCrc32 } from 'node:zlib';
import { crc32, createZip } from '../src/zip.js';
import { DEFAULT_CHOICE, exportThemePayload } from '../src/state.js';
import { pushHistory } from '../src/page.js';

/** Minimal independent reader: walks the central directory, then checks each local entry against it. */
function readZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054B50);
  let cursor = view.getUint32(end + 16, true);
  const files = {};
  for (let index = 0; index < view.getUint16(end + 10, true); index++) {
    assert.equal(view.getUint32(cursor, true), 0x02014B50);
    const [crc, size, nameLength, start] = [[16, 32], [24, 32], [28, 16], [42, 32]].map(([at, bits]) => view[`getUint${bits}`](cursor + at, true));
    const name = new TextDecoder().decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    assert.equal(view.getUint32(start, true), 0x04034B50);
    assert.equal(view.getUint32(start + 14, true), crc);
    const data = bytes.subarray(start + 30 + nameLength, start + 30 + nameLength + size);
    assert.equal(nodeCrc32(data), crc);
    files[name] = new TextDecoder().decode(data);
    cursor += 46 + nameLength;
  }
  assert.equal(cursor, end);
  return files;
}

test('ZIP archives are valid, UTF-8 safe, reproducible, and refuse unsafe paths', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
  const files = [{ path: 'a/主题.json', content: '{"name":"敦煌飞天"}' }, { path: 'empty.txt', content: '' }];
  assert.deepEqual(readZip(createZip(files)), { 'a/主题.json': '{"name":"敦煌飞天"}', 'empty.txt': '' });
  assert.deepEqual(createZip(files), createZip(files));
  for (const path of ['../x', '/x', 'a//b', 'a/./b', 'a\\b', '']) assert.throws(() => createZip([{ path, content: '' }]), /Unsafe/);
  assert.throws(() => createZip([files[0], files[0]]), /Duplicate/);
});

test('undo merges one continuous color drag but keeps separate edits apart', () => {
  const choice = patch => ({ ...DEFAULT_CHOICE, id: 'neon', ...patch });
  let stack = { entries: [choice()], index: 0, mergeKey: null, at: 0 };
  for (let i = 0; i < 40; i++) stack = pushHistory(stack, choice({ accent: `#3366${(16 + i).toString(16)}`.toUpperCase() }), { mergeKey: 'accent', now: 1000 + i * 16 });
  assert.equal(stack.entries.length, 2);
  assert.equal(stack.entries[0].accent, null, 'the starting point survives the drag');
  stack = pushHistory(stack, choice({ accent: '#AA0000' }), { mergeKey: 'accent', now: 9000 });
  stack = pushHistory(stack, choice({ accent: '#AA0000', radius: 'soft' }), { now: 9001 });
  assert.equal(stack.entries.length, 4);
  assert.equal(pushHistory(stack, stack.entries[3]), stack, 'an unchanged draft adds nothing');
  const branched = pushHistory({ ...stack, index: 1 }, choice({ font: 'serif' }), { now: 9002 });
  assert.equal(branched.entries.length, 3, 'a new edit after undo drops the redo branch');
  for (let i = 0; i < 50; i++) stack = pushHistory(stack, choice({ accent: `#1111${(16 + i).toString(16)}`.toUpperCase() }));
  assert.equal(stack.entries.length, 30);
  assert.equal(stack.index, 29);
});

test('the installer only touches its own files and honors recipes, selections, and dry runs', async t => {
  const home = await mkdtemp(join(tmpdir(), 'theme-studio-'));
  t.after(() => rm(home, { recursive: true, force: true }));
  const script = fileURLToPath(new URL('../scripts/antigravity.mjs', import.meta.url));
  const run = (...args) => new Promise(done => {
    execFile(process.execPath, [script, ...args], { env: { ...process.env, HOME: home, USERPROFILE: home }, cwd: home }, (error, stdout, stderr) => done({ code: error?.code ?? 0, stdout, stderr }));
  });
  const plugins = join(home, '.gemini/config/plugins');
  const plugin = join(plugins, 'theme-studio');
  const schemes = join(home, '.gemini/antigravity-cli/themes');

  assert.equal((await run('install', '--dry-run')).code, 0);
  assert.deepEqual(await readdir(home), [], 'a dry run writes nothing');

  await mkdir(schemes, { recursive: true });
  await writeFile(join(schemes, 'mine.json'), '{}');
  assert.equal((await run('install', '--only', 'ink-wash,neon')).code, 0);
  assert.equal((await readdir(join(plugin, 'themes'))).length, 4);
  assert.equal((await readdir(schemes)).length, 5);

  assert.equal((await run('install', '--only', 'festival,neon,neon', '--target', 'app')).code, 0);
  assert.deepEqual((await readdir(plugins)).sort(), ['theme-studio', 'theme-studio-festivals', 'theme-studio-festivals-2']);
  const counts = await Promise.all((await readdir(plugins)).map(async name => (await readdir(join(plugins, name, 'themes'))).length));
  assert.equal(counts.reduce((total, count) => total + count), 50, 'a group name selects all of its themes');

  const recipe = join(home, 'recipe.json');
  await writeFile(recipe, JSON.stringify(exportThemePayload({ ...DEFAULT_CHOICE, id: 'celadon', darkId: 'deep-space' })));
  assert.equal((await run('install', '--recipe', recipe, '--lang', 'zh')).code, 0);
  assert.deepEqual((await readdir(join(plugin, 'themes'))).sort(), ['theme-studio-celadon-light.json', 'theme-studio-deep-space-dark.json']);
  assert.deepEqual((await readdir(schemes)).sort(), ['mine.json', 'theme-studio-celadon-light.json', 'theme-studio-deep-space-dark.json']);
  assert.deepEqual(await readdir(plugins), ['theme-studio'], 'plugins from the previous selection are gone');
  assert.equal(JSON.parse(await readFile(join(plugin, 'plugin.json'), 'utf8')).name, 'theme-studio');
  assert.equal(JSON.parse(await readFile(join(schemes, 'theme-studio-celadon-light.json'), 'utf8')).name, '雨过天青 Light');
  assert.deepEqual(await readdir(join(home, '.gemini/config')), ['plugins'], 'no staging folder is left behind');

  assert.equal((await run('uninstall')).code, 0);
  assert.deepEqual(await readdir(schemes), ['mine.json']);
  assert.deepEqual(await readdir(plugins), []);

  await mkdir(plugin);
  await writeFile(join(plugin, 'plugin.json'), '{"name":"someone-else"}');
  for (const command of ['install', 'uninstall']) {
    const refused = await run(command);
    assert.equal(refused.code, 1);
    assert.match(refused.stderr, /was not created by this script/);
  }
  assert.equal(await readFile(join(plugin, 'plugin.json'), 'utf8'), '{"name":"someone-else"}');
  for (const args of [['install', '--target', 'ide'], ['--only', 'nope'], ['paint'], ['--recipe', join(home, 'missing.json')], ['--only', 'neon', '--recipe', recipe]]) {
    assert.equal((await run(...args)).code, 1, args.join(' '));
  }
});
