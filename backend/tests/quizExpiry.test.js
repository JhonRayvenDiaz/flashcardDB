import { test } from 'node:test';
import assert from 'node:assert/strict';
import QuizAttempt from '../models/QuizAttempt.js';
import { submitQuizAnswer, completeQuiz, getActiveQuiz } from '../controllers/quizController.js';
import { isAttemptExpired } from '../utils/quizExpiry.js';

const HOUR = 60 * 60 * 1000;
const NOW = Date.now(); // the controllers use the real clock, so the tests must too
const ago = (ms) => new Date(NOW - ms);
const ahead = (ms) => new Date(NOW + ms);

// Small fake response object, like Express's res
const mkRes = () => ({ code: 200, body: undefined, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });

// A fake unfinished attempt. "saves" counts how many times the controller tried to write it.
const mkAttempt = (overrides = {}) => {
  const attempt = {
    _id: 'A1',
    userId: 'U1',
    deckId: { _id: 'D1', title: 'Geo', category: 'Social' },
    status: 'in_progress',
    quizType: 'short_answer',
    difficulty: 'medium',
    createdAt: ago(2 * HOUR),
    expiresAt: ago(60 * 1000), // expired one minute ago by default
    completedAt: null,
    score: null,
    scorePercentage: null,
    saves: 0,
    questions: [
      { question: 'Capital of Japan?', expectedAnswer: 'Tokyo', options: [], answeredAt: null, isCorrect: null, userAnswer: null },
      { question: 'Largest planet?', expectedAnswer: 'Jupiter', options: [], answeredAt: null, isCorrect: null, userAnswer: null },
    ],
    async save() { this.saves += 1; return this; },
    ...overrides,
  };
  return attempt;
};

// Replace the database lookup for one test, then put it back
const withFindOne = async (attempt, fn) => {
  const original = QuizAttempt.findOne;
  QuizAttempt.findOne = async () => attempt;
  try { await fn(); } finally { QuizAttempt.findOne = original; }
};
const withActiveLookup = async (attempt, fn) => {
  const original = QuizAttempt.findOne;
  QuizAttempt.findOne = () => ({ sort() { return this; }, populate: async () => attempt });
  try { await fn(); } finally { QuizAttempt.findOne = original; }
};

const req = (attempt, extra = {}) => ({ params: { attemptId: 'A1' }, user: { _id: 'U1' }, body: {}, ...extra });

// ---------- the rule itself ----------

test('isAttemptExpired: an unfinished quiz with time left is not expired', () => {
  assert.equal(isAttemptExpired(mkAttempt({ expiresAt: ahead(HOUR) }), NOW), false);
});

test('isAttemptExpired: an unfinished quiz past its expiry time is expired', () => {
  assert.equal(isAttemptExpired(mkAttempt({ expiresAt: ago(1) }), NOW), true);
  assert.equal(isAttemptExpired(mkAttempt({ expiresAt: new Date(NOW) }), NOW), true, 'exactly at expiry counts as expired');
});

test('isAttemptExpired: an old unfinished quiz without expiresAt uses createdAt + TTL', () => {
  const oldOne = mkAttempt({ expiresAt: undefined, createdAt: ago(25 * HOUR) });
  const freshOne = mkAttempt({ expiresAt: undefined, createdAt: ago(1 * HOUR) });
  delete process.env.QUIZ_ATTEMPT_TTL_HOURS;
  assert.equal(isAttemptExpired(oldOne, NOW), true, '25 hours old with the default 24-hour limit');
  assert.equal(isAttemptExpired(freshOne, NOW), false);
});

test('isAttemptExpired: completed quizzes and missing records never count as expired', () => {
  assert.equal(isAttemptExpired(mkAttempt({ status: 'completed', expiresAt: ago(HOUR) }), NOW), false);
  assert.equal(isAttemptExpired(null, NOW), false);
});

// ---------- the three endpoints ----------

test('submit answer: an expired quiz is refused with 410 and nothing is saved', async () => {
  const attempt = mkAttempt();
  await withFindOne(attempt, async () => {
    const res = mkRes(); let err = null;
    await submitQuizAnswer(req(attempt, { body: { questionIndex: 0, answer: 'Tokyo' } }), res, (e) => { err = e; });
    assert.equal(res.code, 410);
    assert.match(err.message, /expired/i);
    assert.equal(attempt.saves, 0, 'the answer must not be saved');
    assert.equal(attempt.questions[0].answeredAt, null);
    assert.equal(attempt.questions[0].userAnswer, null);
  });
});

test('submit answer: a quiz with time left still accepts answers (control case)', async () => {
  const attempt = mkAttempt({ expiresAt: ahead(HOUR) });
  await withFindOne(attempt, async () => {
    const res = mkRes();
    await submitQuizAnswer(req(attempt, { body: { questionIndex: 0, answer: 'tokyo.' } }), res, (e) => { throw e; });
    assert.equal(res.body.isCorrect, true);
    assert.equal(attempt.saves, 1);
    assert.ok(attempt.expiresAt.getTime() > NOW + HOUR * 23, 'a new answer extends the time');
  });
});

test('complete quiz: an expired quiz cannot be completed, even if all answers were given', async () => {
  const attempt = mkAttempt({
    questions: [
      { question: 'Q1', expectedAnswer: 'Tokyo', options: [], answeredAt: ago(HOUR), isCorrect: true, userAnswer: 'Tokyo' },
      { question: 'Q2', expectedAnswer: 'Jupiter', options: [], answeredAt: ago(HOUR), isCorrect: true, userAnswer: 'Jupiter' },
    ],
  });
  await withFindOne(attempt, async () => {
    const res = mkRes(); let err = null;
    await completeQuiz(req(attempt), res, (e) => { err = e; });
    assert.equal(res.code, 410);
    assert.match(err.message, /expired/i);
    assert.equal(attempt.status, 'in_progress', 'the quiz stays unfinished');
    assert.equal(attempt.score, null, 'no score is recorded');
    assert.equal(attempt.saves, 0);
  });
});

test('get active quiz: an expired quiz is not offered for resuming', async () => {
  const attempt = mkAttempt();
  await withActiveLookup(attempt, async () => {
    const res = mkRes();
    await getActiveQuiz(req(attempt), res, (e) => { throw e; });
    assert.equal(res.body, null);
  });
});

test('get active quiz: an unfinished quiz with time left is still offered (control case)', async () => {
  const attempt = mkAttempt({ expiresAt: ahead(HOUR) });
  await withActiveLookup(attempt, async () => {
    const res = mkRes();
    await getActiveQuiz(req(attempt), res, (e) => { throw e; });
    assert.equal(res.body.totalQuestions, 2);
    assert.equal(res.body.answeredCount, 0);
  });
});
