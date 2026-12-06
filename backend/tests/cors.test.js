import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseOrigins, buildAllowedOrigins, buildCorsOptions } from '../config/cors.js';

const ask = (options, origin) => new Promise((resolve) => options.origin(origin, (error, allowed) => resolve(allowed)));
const quiet = (fn) => async () => {
  const warn = console.warn;
  console.warn = () => {};
  try { await fn(); } finally { console.warn = warn; }
};

test('CLIENT_URL can hold several addresses and trailing slashes are removed', () => {
  assert.deepEqual(parseOrigins('http://localhost:5173/, http://192.168.1.20:5173'), ['http://localhost:5173', 'http://192.168.1.20:5173']);
  assert.deepEqual(parseOrigins(''), []);
});

test('in development localhost and 127.0.0.1 are both allowed', () => {
  const allowed = buildAllowedOrigins({ CLIENT_URL: 'http://localhost:5173', NODE_ENV: 'development' });
  assert.ok(allowed.has('http://localhost:5173'));
  assert.ok(allowed.has('http://127.0.0.1:5173'));
});

test('in production only the listed addresses are allowed', () => {
  const allowed = buildAllowedOrigins({ CLIENT_URL: 'https://flashlearn.example.com', NODE_ENV: 'production' });
  assert.deepEqual([...allowed], ['https://flashlearn.example.com']);
});

test('the CORS check allows listed origins and non-browser requests, and blocks others', quiet(async () => {
  const options = buildCorsOptions({ CLIENT_URL: 'http://localhost:5173', NODE_ENV: 'development' });
  assert.equal(await ask(options, 'http://localhost:5173'), true);
  assert.equal(await ask(options, 'http://127.0.0.1:5173'), true);
  assert.equal(await ask(options, undefined), true, 'no Origin header (curl, tests)');
  assert.equal(await ask(options, 'http://evil.example'), false);
  assert.equal(await ask(options, 'http://localhost:9999'), false, 'wrong port');
}));
