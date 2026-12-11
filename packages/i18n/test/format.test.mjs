// Run after `npm run build -w @khs/i18n`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const i18n = require('../dist/index.js');

test('Eastern Arabic digits for Sorani and Arabic, but IDs and doses stay Latin', () => {
  assert.equal(i18n.localizeDigits('12 days', 'ckb'), '١٢ days');
  assert.equal(i18n.localizeDigits('KHS ID KH-100234', 'ar'), 'KHS ID KH-100234');
  assert.equal(i18n.localizeDigits('5mg', 'ar'), '5mg');
  assert.equal(i18n.localizeDigits('12', 'en'), '12');
});

test('grouped ID and phone numbers keep their left-to-right order in RTL text', () => {
  assert.equal(i18n.localizeDigits('Use 1979 4832 0177 65', 'ckb'), 'Use \u2066\u202D١٩٧٩ ٤٨٣٢ ٠١٧٧ ٦٥\u202C\u2069');
  assert.equal(i18n.localizeDigits('+964 750', 'ar'), '\u2066\u202D+٩٦٤ ٧٥٠\u202C\u2069');
  assert.equal(i18n.localizeDigits('code 123456', 'ar'), 'code ١٢٣٤٥٦');
  const once = i18n.localizeDigits('Call 066 507 2007', 'ar');
  assert.equal(i18n.localizeDigits(once, 'ar'), once);
});

test('RTL languages', () => {
  assert.ok(i18n.isRTL('ckb'));
  assert.ok(i18n.isRTL('ar'));
  assert.ok(!i18n.isRTL('en'));
});

test('times are shown in Iraq time (UTC+3)', () => {
  assert.equal(i18n.iraqDateKey('2026-12-11T22:30:00Z'), '2026-12-12');
});
