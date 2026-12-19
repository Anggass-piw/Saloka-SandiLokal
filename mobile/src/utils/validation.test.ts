import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  canAutoTranslateWith,
  getBackendConfigMessage,
  isValidDeviceId,
  isUsableBackendUrl,
  normalizeBackendUrl,
  validateTranslateInput,
} from './validation.ts';

test('isValidDeviceId menerima UUID dan kode acak 16-64 karakter', () => {
  assert.equal(isValidDeviceId('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isValidDeviceId('a'.repeat(16)), true);
  assert.equal(isValidDeviceId('a'.repeat(64)), true);
});

test('isValidDeviceId menolak nilai pendek, kosong, atau berkarakter aneh', () => {
  assert.equal(isValidDeviceId('pendek'), false);
  assert.equal(isValidDeviceId('a'.repeat(65)), false);
  assert.equal(isValidDeviceId('ada spasi di dalam kode ini'), false);
  assert.equal(isValidDeviceId('kode/dengan/slash/12345'), false);
  assert.equal(isValidDeviceId(null), false);
  assert.equal(isValidDeviceId(undefined), false);
});

test('normalizeBackendUrl membuang spasi dan garis miring di akhir', () => {
  assert.equal(normalizeBackendUrl('  https://api.contoh.id///  '), 'https://api.contoh.id');
  assert.equal(normalizeBackendUrl(''), '');
  assert.equal(normalizeBackendUrl(undefined), '');
});

test('isUsableBackendUrl hanya menerima http(s) non-placeholder', () => {
  assert.equal(isUsableBackendUrl('https://api.contoh.id'), true);
  assert.equal(isUsableBackendUrl('http://192.168.1.10:8000/'), true);
  assert.equal(isUsableBackendUrl(''), false);
  assert.equal(isUsableBackendUrl('https://example.com'), false);
  assert.equal(isUsableBackendUrl('192.168.1.10:8000'), false);
});

test('getBackendConfigMessage memberi pesan sesuai kondisi alamat', () => {
  assert.match(getBackendConfigMessage('') || '', /belum dikonfigurasi/);
  assert.match(getBackendConfigMessage('https://example.com') || '', /placeholder/);
  assert.match(getBackendConfigMessage('ftp://server') || '', /http/);
  assert.equal(getBackendConfigMessage('https://api.contoh.id'), null);
});

test('validateTranslateInput menolak teks kosong atau terlalu panjang', () => {
  assert.notEqual(validateTranslateInput('   '), null);
  assert.notEqual(validateTranslateInput('a'.repeat(2001)), null);
  assert.equal(validateTranslateInput('  Terima kasih  '), null);
  assert.equal(validateTranslateInput('a'.repeat(2000)), null);
});

test('canAutoTranslateWith hanya meloloskan status detected dengan bahasa', () => {
  assert.equal(canAutoTranslateWith({ status: 'detected', detected_language: 'jv' }), true);
  assert.equal(canAutoTranslateWith({ status: 'mixed', detected_language: 'jv' }), false);
  assert.equal(canAutoTranslateWith({ status: 'ambiguous', detected_language: null }), false);
  assert.equal(canAutoTranslateWith({ status: 'unrecognized', detected_language: null }), false);
  assert.equal(canAutoTranslateWith({ status: 'detected', detected_language: null }), false);
});
