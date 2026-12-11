// Unit tests for auth helpers. Run after `npm run build -w @khs/api`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHmac } from 'node:crypto';

const require = createRequire(import.meta.url);
const crypto = require('../dist/src/auth/crypto.util.js');
const { normaliseIdentifier } = require('../dist/src/auth/auth.service.js');

test('password hashing round-trips and rejects wrong passwords', () => {
  const h = crypto.hashPassword('khs-demo');
  assert.ok(crypto.verifyPassword('khs-demo', h));
  assert.ok(!crypto.verifyPassword('wrong', h));
  assert.ok(!crypto.verifyPassword('khs-demo', null));
});

test('phone numbers and national IDs are normalised', () => {
  assert.equal(normaliseIdentifier('0750 000 0001'), normaliseIdentifier('+964 750 000 0001'));
  assert.equal(normaliseIdentifier('1979 4832 0177 65'), '19794832017765');
});

test('TOTP accepts the current code and rejects others', () => {
  const secret = 'JBSWY3DPEHPK3PXP';
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of secret) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const now = Date.UTC(2026, 11, 11, 12, 0, 0);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30000)));
  const h = createHmac('sha1', key).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  const code = String(((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000)).padStart(6, '0');
  assert.ok(crypto.verifyTotp(secret, code, now));
  assert.ok(!crypto.verifyTotp(secret, code === '000000' ? '111111' : '000000', now));
});
