import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRESETS } from '../src/presets.js';

const ids = [
  'default', 'sunset', 'forest', 'neon', 'pixel', 'parchment', 'enamel', 'rose-ink',
  'glacier', 'graphite', 'deep-space', 'aurora', 'amber-terminal', 'high-contrast',
  'sakura', 'desert-dusk', 'kyoto-matcha', 'nordic-fjord', 'terracotta', 'lavender-dusk',
  'monokai-craft', 'cyber-jade', 'blueprint', 'ink-wash', 'dunhuang', 'celadon',
  'palace-gold', 'navy-brass', 'cherry-cola', 'lemon-soda', 'synthwave', 'coral-reef',
  'christmas', 'spring-festival-2027', 'lantern-festival', 'new-year', 'valentines-day', 'carnival', 'holi', 'st-patricks-day',
  'eid', 'nowruz', 'easter', 'songkran', 'vesak', 'dragon-boat', 'midsummer', 'inti-raymi', 'qixi', 'mid-autumn', 'diwali',
  'halloween', 'dia-de-muertos', 'thanksgiving', 'hanukkah', 'kwanzaa',
];
const groups = ['cool', 'expressive', 'festival', 'native', 'studio', 'warm'];
const modes = ['light', 'dark'];
const surfaces = ['bg', 'surface', 'raised', 'overlay', 'rail'];
const statusColors = ['success', 'warn', 'error'];
const paletteKeys = [...surfaces, 'border', 'edge', 'ink', 'muted', 'accent', ...statusColors].sort();

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function assertContrast(preset, mode, foreground, background, minimum = 4.5) {
  const palette = preset[mode];
  const ratio = contrast(palette[foreground], palette[background] ?? background);
  assert.ok(ratio >= minimum, `${preset.id}/${mode} ${foreground} on ${background}: ${ratio.toFixed(3)} < ${minimum}`);
}

test('ships all 56 ordered preset IDs, preserving the 24 IDs from 3.0 in exact order', () => {
  assert.ok(Array.isArray(PRESETS));
  assert.deepEqual(PRESETS.map(({ id }) => id), ids);
  assert.equal(PRESETS[0].group, 'native');
  assert.deepEqual([...new Set(PRESETS.map(({ group }) => group))].sort(), groups);
});

test('gives every preset distinct, nonempty English and Chinese names, descriptions, and search tags', () => {
  for (const [locale, script] of [['en', /[A-Za-z]/], ['zh', /\p{Script=Han}/u]]) {
    const names = new Set();
    const descriptions = new Set();

    for (const { id, copy, tags } of PRESETS) {
      const { name, description } = copy[locale];
      assert.match(name, script, `${id}/${locale} name must be localized`);
      assert.match(description, script, `${id}/${locale} description must be localized`);
      assert.ok(Array.isArray(tags) && tags.length >= 3, `${id} should include search tags`);
      names.add(name.trim().toLowerCase());
      descriptions.add(description.trim().toLowerCase());
    }

    assert.equal(names.size, ids.length, `${locale} names must be distinct`);
    assert.equal(descriptions.size, ids.length, `${locale} descriptions must be distinct`);
  }
});

test('uses the same complete role schema and uppercase opaque hex in both modes', () => {
  for (const preset of PRESETS) {
    for (const mode of modes) {
      const palette = preset[mode];
      assert.deepEqual(Object.keys(palette).sort(), paletteKeys, `${preset.id}/${mode} role set`);
      for (const [role, color] of Object.entries(palette)) {
        assert.match(color, /^#[0-9A-F]{6}$/, `${preset.id}/${mode} invalid ${role}`);
      }
    }
  }
});

test('gives each mode its own surface treatment and coherent light or dark polarity', () => {
  for (const mode of modes) {
    const surfaceSignatures = new Set();

    for (const { id, [mode]: palette } of PRESETS) {
      surfaceSignatures.add(surfaces.map((role) => palette[role]).join(':'));
      for (const role of surfaces) {
        const level = luminance(palette[role]);
        assert.ok(mode === 'light' ? level > 0.5 : level < 0.15, `${id}/${mode} unexpected ${role} tone`);
      }
    }

    assert.equal(surfaceSignatures.size, ids.length, `${mode} palettes must differ beyond their accents`);
  }
});

test('meets 4.5:1 for primary and muted text against all five surfaces', () => {
  for (const preset of PRESETS) {
    for (const mode of modes) {
      for (const surface of surfaces) {
        assertContrast(preset, mode, 'ink', surface);
        assertContrast(preset, mode, 'muted', surface);
      }
    }
  }
});

test('keeps accent text legible on every surface and filled accents legible with mode-appropriate ink', () => {
  for (const preset of PRESETS) {
    for (const mode of modes) {
      for (const surface of surfaces) {
        assertContrast(preset, mode, 'accent', surface);
      }
      assertContrast(preset, mode, 'accent', mode === 'light' ? '#FFFFFF' : '#000000');
    }
  }
});

test('keeps success, warning, and error colors legible on both primary surfaces', () => {
  for (const preset of PRESETS) {
    for (const mode of modes) {
      for (const role of statusColors) {
        assertContrast(preset, mode, role, 'bg');
        assertContrast(preset, mode, role, 'surface');
      }
    }
  }
});

test('uses true black for Deep Space OLED and at least 7:1 text contrast in High Contrast', () => {
  const oled = PRESETS.find(({ id }) => id === 'deep-space');
  const highContrast = PRESETS.find(({ id }) => id === 'high-contrast');
  assert.equal(oled.dark.bg, '#000000');
  assert.equal(oled.dark.rail, '#000000');
  for (const mode of modes) {
    for (const surface of surfaces) {
      assertContrast(highContrast, mode, 'ink', surface, 7);
      assertContrast(highContrast, mode, 'muted', surface, 7);
    }
  }
});
