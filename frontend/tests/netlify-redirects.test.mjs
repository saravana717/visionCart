import test from 'node:test';
import assert from 'node:assert/strict';
import { createNetlifyRedirects } from '../scripts/netlify-redirects.mjs';

test('adds API and image proxies before the SPA fallback', () => {
  const rules = createNetlifyRedirects('https://api.example.com', true).split('\n');
  assert.deepEqual(rules, [
    '/api/* https://api.example.com/api/:splat 200',
    '/images/* https://api.example.com/images/:splat 200',
    '/* /index.html 200',
    '',
  ]);
});

test('requires an API URL for Netlify builds', () => {
  assert.throws(() => createNetlifyRedirects('', true), /Set VITE_API_BASE_URL/);
});

test('permits HTTP only for a local API', () => {
  assert.match(createNetlifyRedirects('http://localhost:8080', false), /http:\/\/localhost:8080\/api/);
  assert.throws(() => createNetlifyRedirects('http://api.example.com', true), /must use HTTPS/);
});

test('gives a clear error for placeholder or malformed URLs', () => {
  assert.throws(
    () => createNetlifyRedirects('https://<your-railway-api-domain>', true),
    /actual Railway HTTPS domain/,
  );
});

test('rejects API URLs containing paths, credentials, or query strings', () => {
  for (const url of [
    'https://user:pass@api.example.com',
    'https://api.example.com/v1',
    'https://api.example.com?token=secret',
  ]) {
    assert.throws(() => createNetlifyRedirects(url, true), /only the API origin/);
  }
});
