import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler } from '../middleware/errorMiddleware.js';

const makeRes = (statusCode = 200) => ({
  statusCode,
  headersSent: false,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

// Runs the handler with a chosen NODE_ENV and hides the expected console.error noise
const run = (err, { env = 'test', status = 200, res = makeRes(status) } = {}) => {
  const oldEnv = process.env.NODE_ENV;
  const oldError = console.error;
  process.env.NODE_ENV = env;
  console.error = () => {};
  let passedOn = null;
  try { errorHandler(err, {}, res, (e) => { passedOn = e; }); } finally { process.env.NODE_ENV = oldEnv; console.error = oldError; }
  return { res, passedOn };
};

test('a controller error keeps its status and message and never shows a stack', () => {
  const { res } = run(new Error('Deck not found'), { env: 'development', status: 404 });
  assert.equal(res.statusCode, 404);
  assert.equal(res.body.message, 'Deck not found');
  assert.equal(res.body.stack, undefined);
});

test('an unexpected error is a 500: stack only in development, hidden message in production', () => {
  const dev = run(new Error('boom'), { env: 'development' });
  assert.equal(dev.res.statusCode, 500);
  assert.ok(dev.res.body.stack);
  const prod = run(new Error('boom'), { env: 'production' });
  assert.equal(prod.res.body.message, 'Something went wrong on the server');
  assert.equal(prod.res.body.stack, undefined);
});

test('invalid ids, validation errors and duplicates become 400 with friendly messages', () => {
  assert.equal(run(Object.assign(new Error('x'), { name: 'CastError' })).res.body.message, 'Invalid ID format');
  const validation = Object.assign(new Error('x'), { name: 'ValidationError', errors: { a: { message: 'Title is required' }, b: { message: 'Bad category' } } });
  assert.equal(run(validation).res.body.message, 'Title is required, Bad category');
  const duplicate = Object.assign(new Error('x'), { code: 11000, keyValue: { email: 'a@b.c' } });
  const { res } = run(duplicate);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, 'That email is already in use');
});

test('library errors use their own status (bad JSON, too large, other 4xx)', () => {
  assert.equal(run(Object.assign(new Error('x'), { type: 'entity.parse.failed', status: 400 })).res.statusCode, 400);
  assert.equal(run(Object.assign(new Error('x'), { type: 'entity.too.large', status: 413 })).res.statusCode, 413);
  assert.equal(run(Object.assign(new Error('Forbidden'), { status: 403 })).res.statusCode, 403);
});

test('a database outage returns 503 with a clear message', () => {
  const { res } = run(Object.assign(new Error('timeout'), { name: 'MongooseServerSelectionError' }));
  assert.equal(res.statusCode, 503);
  assert.match(res.body.message, /database is temporarily unavailable/i);
});

test('if the response already started, the error is passed to Express', () => {
  const res = makeRes(); res.headersSent = true;
  const err = new Error('late');
  const { passedOn } = run(err, { res });
  assert.equal(passedOn, err);
  assert.equal(res.body, undefined);
});
