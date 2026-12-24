import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRESETS } from '../src/presets.js';
import {
  PALETTE_SURFACES, accentHarmonies, applySurfaceTransforms, contrastRatio,
  deriveShikiTokens, synthesizeCustomPalette, wcagGrade,
} from '../src/color.js';

test('synthesized custom palettes guarantee WCAG AA contrast across extreme user seeds', () => {
  const seeds = [
    { lightBg: '#FFFFFF', darkBg: '#000000', accent: '#FFFF00' },
    { lightBg: '#050505', darkBg: '#FFFFFF', accent: '#000000' },
    { lightBg: '#FFE8D8', darkBg: '#1D1426', accent: '#FF4F9A' },
    { lightBg: '#E4F7F0', darkBg: '#0C1C1B', accent: '#00C896' },
    { lightBg: '#F4F1EA', darkBg: '#191A1C', accent: '#B8332A' },
  ];
  for (const seed of seeds) {
    const result = synthesizeCustomPalette(seed);
    if (seed.darkBg === '#000000') {
      assert.equal(result.dark.bg, '#000000');
      assert.equal(result.dark.rail, '#000000');
    }
    for (const mode of ['light', 'dark']) {
      const palette = result[mode];
      for (const surface of PALETTE_SURFACES) {
        assert.ok(contrastRatio(palette.ink, palette[surface]) >= 4.5);
        assert.ok(contrastRatio(palette.muted, palette[surface]) >= 4.5);
        assert.ok(contrastRatio(palette.accent, palette[surface]) >= 4.5);
      }
      const onAccent = mode === 'light' ? '#FFFFFF' : '#000000';
      assert.ok(contrastRatio(palette.accent, onAccent) >= 4.5);
      for (const status of ['success', 'warn', 'error']) {
        assert.ok(contrastRatio(palette[status], palette.bg) >= 4.5);
        assert.ok(contrastRatio(palette[status], palette.surface) >= 4.5);
      }
    }
  }
});

test('surface transforms are identity at defaults and guarantee AAA 7:1 when contrast is boosted', () => {
  for (const preset of PRESETS) {
    for (const mode of ['light', 'dark']) {
      const unchanged = applySurfaceTransforms(preset[mode], mode, {
        surfaceTint: 'balanced', contrast: 'standard', sidebarStyle: 'tinted',
      });
      assert.equal(unchanged, preset[mode]);

      for (const surfaceTint of ['neutral', 'subtle', 'vivid']) {
        const tinted = applySurfaceTransforms(preset[mode], mode, { surfaceTint, contrast: 'standard', sidebarStyle: 'tinted' });
        for (const surface of PALETTE_SURFACES) {
          assert.ok(contrastRatio(tinted.ink, tinted[surface]) >= 4.5, `${preset.id}/${mode}/${surfaceTint} ink`);
          assert.ok(contrastRatio(tinted.muted, tinted[surface]) >= 4.5, `${preset.id}/${mode}/${surfaceTint} muted`);
        }
      }

      const boosted = applySurfaceTransforms(preset[mode], mode, {
        surfaceTint: 'balanced', contrast: 'high', sidebarStyle: 'elevated',
      });
      for (const surface of PALETTE_SURFACES) {
        assert.ok(contrastRatio(boosted.ink, boosted[surface]) >= 7, `${preset.id}/${mode} high ink`);
        assert.ok(contrastRatio(boosted.muted, boosted[surface]) >= 7, `${preset.id}/${mode} high muted`);
        assert.ok(contrastRatio(boosted.accent, boosted[surface]) >= 5.5, `${preset.id}/${mode} high accent`);
      }
    }
  }
});

test('shiki syntax tokens stay legible against code backgrounds in all styles', () => {
  for (const preset of PRESETS.slice(0, 8)) {
    for (const mode of ['light', 'dark']) {
      const palette = preset[mode];
      for (const style of ['harmonized', 'vivid', 'minimal']) {
        const tokens = deriveShikiTokens(palette, mode, palette.surface, style);
        for (const [name, hex] of Object.entries(tokens)) {
          assert.ok(contrastRatio(hex, palette.surface) >= 4.5, `${preset.id}/${mode}/${style}/${name}`);
        }
      }
    }
  }
});

test('accent harmonies and WCAG grade labels return valid normalized outputs', () => {
  const picks = accentHarmonies('#3B6BE8', '#176471');
  assert.equal(picks.length, 7);
  assert.equal(picks[0], '#176471');
  assert.ok(picks.every(hex => /^#[0-9A-F]{6}$/.test(hex)));
  assert.equal(wcagGrade(7.5), 'AAA');
  assert.equal(wcagGrade(5.0), 'AA');
  assert.equal(wcagGrade(3.2), 'AA-L', '3:1 is only enough for large text');
  assert.equal(wcagGrade(2.0), 'LOW');
});
