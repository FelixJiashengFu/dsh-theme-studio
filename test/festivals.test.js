import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { FESTIVAL_PRESETS, nextObservance, upcomingFestivals } from '../src/festivals.js';
import { FESTIVAL_ART } from '../src/festival-art.js';
import { festivalArtPath } from '../src/wallpaper.js';

const DAY = 86400000;
const datesOf = id => FESTIVAL_PRESETS.find(preset => preset.id === id).when.dates;
const iso = time => new Date(time).toISOString().slice(0, 10);
const daysIn = (calendar, matches) => {
  const format = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { timeZone: 'UTC', month: 'long', day: 'numeric' });
  const found = [];
  for (let time = Date.UTC(2027, 0, 1); time < Date.UTC(2031, 0, 1); time += DAY) if (matches(format.format(time))) found.push(iso(time));
  return found;
};
const shift = (dates, days) => dates.map(date => iso(Date.parse(date) + days * DAY));

function easterSunday(year) {
  const [a, b, c] = [year % 19, Math.floor(year / 100), year % 100];
  const h = (19 * a + b - (b >> 2) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return iso(Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1));
}

/** Reads the size from a lossy WebP header: https://datatracker.ietf.org/doc/html/rfc9649#section-2.5 */
function webpSize(bytes) {
  assert.equal(bytes.toString('latin1', 0, 4) + bytes.toString('latin1', 8, 16), 'RIFFWEBPVP8 ');
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, 'the file is complete');
  return [bytes.readUInt16LE(26) & 0x3FFF, bytes.readUInt16LE(28) & 0x3FFF];
}

test('every festival ships a day and a night picture, baked for the canvas it has today', async () => {
  const folder = new URL('../assets/', import.meta.url);
  const expected = [];
  for (const { id, ...preset } of FESTIVAL_PRESETS) {
    for (const mode of ['light', 'dark']) {
      const { canvas, muted, opacity } = FESTIVAL_ART[id][mode];
      assert.deepEqual([canvas, muted], [preset[mode].bg, preset[mode].muted], `${id}/${mode} changed color: run art/bake.py again`);
      assert.ok(opacity >= 0.4 && opacity <= 0.95, `${id}/${mode}`);
      for (const [slot, size, limit] of [['home', [2560, 1440], 1200], ['chat', [1600, 900], 80], ['card', [800, 450], 160]]) {
        const path = festivalArtPath(id, mode, slot);
        const bytes = await readFile(new URL(path, folder));
        assert.deepEqual(webpSize(bytes), size, path);
        assert.ok(bytes.length <= limit * 1024, `${path} is ${Math.ceil(bytes.length / 1024)} KB`);
        expected.push(path.replace('festivals/', ''));
      }
    }
  }
  assert.deepEqual((await readdir(new URL('festivals/', folder))).sort(), expected.sort(), 'no stray artwork');
});

test('every festival has a well-formed schedule', () => {
  assert.equal(FESTIVAL_PRESETS.length, 24);
  assert.deepEqual(Object.keys(FESTIVAL_ART), FESTIVAL_PRESETS.map(({ id }) => id));
  for (const { id, group, when } of FESTIVAL_PRESETS) {
    assert.equal(group, 'festival');
    assert.ok(Number.isInteger(when.days) && when.days >= 1, id);
    if (when.dates) {
      assert.deepEqual(when.dates, [...when.dates].sort(), `${id} dates are in order`);
      for (const date of when.dates) assert.equal(iso(Date.parse(date)), date, `${id} ${date} is a real day`);
    } else {
      const day = new Date(Date.UTC(2027, when.month - 1, when.day));
      assert.deepEqual([day.getUTCMonth() + 1, day.getUTCDate()], [when.month, when.day], id);
    }
  }
});

test('movable dates agree with independent calendars', () => {
  const years = [2027, 2028, 2029, 2030];
  assert.deepEqual(datesOf('easter'), years.map(easterSunday));
  assert.deepEqual(datesOf('carnival'), shift(years.map(easterSunday), -51), 'carnival opens the Friday before Ash Wednesday');
for (const [id, day] of [['dragon-boat', 'Fifth Month 5'], ['qixi', 'Seventh Month 7'], ['mid-autumn', 'Eighth Month 15']]) {
    assert.deepEqual(datesOf(id), daysIn('chinese', text => text === day), id);
  }
  assert.deepEqual(datesOf('hanukkah'), shift(daysIn('hebrew', text => /25 Kislev|Kislev 25/.test(text)), -1), 'Hanukkah starts the evening before 25 Kislev');
  assert.deepEqual(datesOf('eid'), daysIn('islamic-umalqura', text => /^(1 Shawwal|Shawwal 1|10 Dhu\S*[- ]?\S*Hijj\S*|Dhu\S*[- ]?\S*Hijj\S* 10)( AH)?$/.test(text)));
  for (const date of datesOf('thanksgiving')) assert.deepEqual([new Date(date).getUTCDay(), Math.ceil(new Date(date).getUTCDate() / 7)], [4, 4], `${date} is the fourth Thursday`);
  for (const date of datesOf('midsummer')) assert.equal(new Date(date).getUTCDay(), 5, `${date} is a Friday`);
});

test('the 2027 lunar new year is February 6, and the lantern festival follows two weeks later', () => {
  // The new moon falls at 23:56 Beijing time on February 6. ICU rounds it into the next day, so do not "fix" this from Intl.
  assert.deepEqual(datesOf('spring-festival-2027'), ['2027-02-06']);
  assert.equal(datesOf('lantern-festival')[0], shift(['2027-02-06'], 14)[0]);
});

test('countdowns handle running, upcoming, year-spanning, and finished observances', () => {
  const on = (id, date) => nextObservance(FESTIVAL_PRESETS.find(preset => preset.id === id).when, new Date(`${date}T23:30:00`));
  const brief = value => value && [iso(value.date), value.daysUntil, value.active];
  assert.deepEqual(brief(on('christmas', '2026-12-23')), ['2026-12-24', 1, false]);
  assert.deepEqual(brief(on('christmas', '2026-12-26')), ['2026-12-24', 0, true]);
  assert.deepEqual(brief(on('christmas', '2026-12-27')), ['2027-12-24', 362, false]);
  assert.deepEqual(brief(on('kwanzaa', '2027-01-01')), ['2026-12-26', 0, true], 'Kwanzaa runs into January');
  assert.deepEqual(brief(on('eid', '2027-03-12')), ['2027-05-16', 65, false], 'the second Eid follows the first');
  assert.equal(on('spring-festival-2027', '2027-02-21'), null, 'the Year of the Goat theme does not count down to the Monkey');

  const eve = upcomingFestivals(new Date('2026-12-24T09:00:00'));
  assert.equal(eve.length, 24);
  assert.equal(eve[0].preset.id, 'christmas');
  const spans = eve.map(({ observance }) => observance?.daysUntil ?? Infinity);
  assert.deepEqual(spans, [...spans].sort((a, b) => a - b));
  assert.equal(upcomingFestivals(new Date('2029-06-01T09:00:00')).at(-1).preset.id, 'spring-festival-2027');
});
