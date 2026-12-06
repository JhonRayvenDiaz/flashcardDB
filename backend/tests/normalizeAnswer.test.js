import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAnswer, answersMatch } from '../utils/normalizeAnswer.js';

test('ignores letter case, extra spaces and line breaks', () => {
  assert.ok(answersMatch('  TOKYO ', 'tokyo'));
  assert.ok(answersMatch('new   york\ncity', 'New York City'));
});

test('ignores punctuation around the answer', () => {
  assert.ok(answersMatch('Tokyo.', 'Tokyo'));
  assert.ok(answersMatch('"Tokyo"', 'Tokyo'));
  assert.ok(answersMatch('(Tokyo)!', 'Tokyo'));
});

test('ignores a leading "the", "a" or "an"', () => {
  assert.ok(answersMatch('The mitochondria', 'mitochondria'));
  assert.ok(answersMatch('an apple', 'Apple'));
  assert.equal(normalizeAnswer('A'), 'a', 'a lone article is kept');
});

test('treats & and "and" the same, and curly quotes like straight quotes', () => {
  assert.ok(answersMatch('Rock & Roll', 'rock and roll'));
  assert.ok(answersMatch('don\u2019t', "don't"));
});

test('accepts the same text typed in different Unicode forms', () => {
  assert.ok(answersMatch('e\u0301', '\u00e9'), 'decomposed vs composed é');
  assert.ok(answersMatch('\uFF21\uFF22\uFF23', 'abc'), 'full-width letters');
});

test('does NOT accept answers that really are different', () => {
  assert.ok(!answersMatch('3.14', '314'));
  assert.ok(!answersMatch('-5', '5'));
  assert.ok(!answersMatch('C++', 'C'));
  assert.ok(!answersMatch('año', 'ano'), 'accents matter for language decks');
  assert.ok(!answersMatch('cat', 'cats'));
  assert.ok(!answersMatch('mitosis', 'meiosis'));
});

test('handles empty and missing values safely', () => {
  assert.equal(normalizeAnswer(null), '');
  assert.equal(normalizeAnswer(undefined), '');
  assert.equal(normalizeAnswer(42), '42');
});
