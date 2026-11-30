import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inviteCode, isAndroid, openInLucento } from './join-link.ts';

const CODE = 'AbCdEfGhIjKlMnOpQrStUv'; // 22 characters, the usual length

test('reads a code from the fragment, with or without its "#"', () => {
  assert.equal(inviteCode(`#${CODE}`), CODE);
  assert.equal(inviteCode(CODE), CODE);
  assert.equal(inviteCode('#abc_DEF-123_ghi-456'), 'abc_DEF-123_ghi-456');
});

test('accepts 16 to 64 URL-safe characters and nothing else', () => {
  assert.equal(inviteCode(`#${'a'.repeat(16)}`), 'a'.repeat(16));
  assert.equal(inviteCode(`#${'a'.repeat(64)}`), 'a'.repeat(64));
  for (const bad of ['', '#', '#main', `#${'a'.repeat(15)}`, `#${'a'.repeat(65)}`, `#${CODE};end`, `#${CODE}#x`, `#${CODE} `,
    `#${CODE}%20`, `#${CODE}&x=1`, `#${CODE}/`, '#AbCdEfGhIjKlMnOpé', '#code=AbCdEfGhIjKlMnOpQrStUv']) {
    assert.equal(inviteCode(bad), null, JSON.stringify(bad));
  }
});

test('knows Android from the user agent or from Client Hints', () => {
  const pixel = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
  const desktopMode = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  assert.equal(isAndroid(pixel), true);
  assert.equal(isAndroid(pixel, 'Android'), true);
  assert.equal(isAndroid(desktopMode, 'Android'), true); // the platform hint alone is enough
  assert.equal(isAndroid(windows, 'Windows'), false);
  assert.equal(isAndroid(iphone), false);
  assert.equal(isAndroid(desktopMode, 'Linux'), false);
});

test('builds the app’s intent exactly, with Google Play as the fallback', () => {
  assert.equal(
    openInLucento(CODE),
    'intent://www.lucentoapp.com/join?code=AbCdEfGhIjKlMnOpQrStUv#Intent;scheme=https;package=com.lucento.app;' +
      'S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.lucento.app;end',
  );
});

test('refuses anything that is not a code, so nothing else reaches the intent', () => {
  for (const bad of ['', 'short', `${CODE};component=x`, `${CODE}#Intent`, 'a'.repeat(65)]) {
    assert.throws(() => openInLucento(bad), TypeError, JSON.stringify(bad));
  }
});
