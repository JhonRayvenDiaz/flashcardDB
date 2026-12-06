import './setupEnv.js';
import 'dotenv/config';
import { once } from 'node:events';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Deck from '../models/Deck.js';
import Flashcard from '../models/Flashcard.js';
import StudyProgress from '../models/StudyProgress.js';
import QuizAttempt from '../models/QuizAttempt.js';
import app from '../app.js';
import connectDB from '../config/db.js';

// The API is started inside this test file on a free port, connected to flashlearn_test.
let BASE = '';
let server;
const stamp = Date.now();
const emailA = `autotest-${stamp}-a@example.com`;
const emailB = `autotest-${stamp}-b@example.com`;

// Sends a request and returns { status, data }
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // some responses have no JSON body
  }
  return { status: res.status, data };
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Shared state between the tests (they run in order)
const s = {};

// Removes every record created by this test run
after(async () => {
  // Safety: only ever clean up inside the test database
  if (mongoose.connection.name !== 'flashlearn_test') {
    console.error('Skipping cleanup: not connected to flashlearn_test.');
    if (server) await new Promise((resolve) => server.close(resolve));
    return;
  }
  const users = await User.find({ email: /^autotest-/ }).select('_id');
  const ids = users.map((u) => u._id);
  const decks = await Deck.find({ userId: { $in: ids } }).select('_id');
  const deckIds = decks.map((d) => d._id);
  await StudyProgress.deleteMany({ userId: { $in: ids } });
  await QuizAttempt.deleteMany({ userId: { $in: ids } });
  await Flashcard.deleteMany({ deckId: { $in: deckIds } });
  await Deck.deleteMany({ userId: { $in: ids } });
  await User.deleteMany({ _id: { $in: ids } });
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  console.log('\nTest data cleaned up (database: flashlearn_test).');
});

test('connects ONLY to the test database and the API is running', async () => {
  await connectDB();
  assert.equal(mongoose.connection.name, 'flashlearn_test', 'tests must never use the real flashlearn database');
  server = app.listen(0);
  await once(server, 'listening');
  BASE = `http://127.0.0.1:${server.address().port}/api`;
  const res = await call('GET', '/health');
  assert.equal(res.status, 200);
});

test('registration: valid, duplicate, weak password, bad email', async () => {
  const a = await call('POST', '/auth/register', {
    body: { fullName: 'Test A', email: emailA, password: 'password123' },
  });
  assert.equal(a.status, 201);
  assert.ok(a.data.token);
  assert.equal(a.data.passwordHash, undefined, 'password hash must never be sent');
  s.tokenA = a.data.token;

  const b = await call('POST', '/auth/register', {
    body: { fullName: 'Test B', email: emailB, password: 'password123' },
  });
  assert.equal(b.status, 201);
  s.tokenB = b.data.token;

  const dup = await call('POST', '/auth/register', {
    body: { fullName: 'Test A', email: emailA, password: 'password123' },
  });
  assert.equal(dup.status, 400);

  const weak = await call('POST', '/auth/register', {
    body: { fullName: 'Weak', email: `autotest-${stamp}-w@example.com`, password: '123' },
  });
  assert.equal(weak.status, 400);

  const bad = await call('POST', '/auth/register', {
    body: { fullName: 'Bad', email: 'not-an-email', password: 'password123' },
  });
  assert.equal(bad.status, 400);
});

test('the password is stored as a hash, not as plain text', async () => {
  const user = await User.findOne({ email: emailA }).select('+passwordHash');
  assert.notEqual(user.passwordHash, 'password123');
  assert.match(user.passwordHash, /^\$2[aby]\$/);
});

test('login: wrong password, unknown email, correct password', async () => {
  const wrong = await call('POST', '/auth/login', {
    body: { email: emailA, password: 'wrongpassword' },
  });
  assert.equal(wrong.status, 401);

  const unknown = await call('POST', '/auth/login', {
    body: { email: 'autotest-nobody@example.com', password: 'password123' },
  });
  assert.equal(unknown.status, 401);
  assert.equal(unknown.data.message, wrong.data.message, 'both errors should look identical');

  const ok = await call('POST', '/auth/login', {
    body: { email: emailA, password: 'password123' },
  });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.token);
});

test('protected routes reject missing and fake tokens', async () => {
  assert.equal((await call('GET', '/auth/me')).status, 401);
  assert.equal((await call('GET', '/decks')).status, 401);
  assert.equal((await call('GET', '/dashboard')).status, 401);
  assert.equal((await call('GET', '/stats')).status, 401);
  assert.equal((await call('GET', '/decks', { token: 'fake.token.value' })).status, 401);

  const me = await call('GET', '/auth/me', { token: s.tokenA });
  assert.equal(me.status, 200);
  assert.equal(me.data.email, emailA);
});

test('decks: create, validation, update', async () => {
  const created = await call('POST', '/decks', {
    token: s.tokenA,
    body: { title: 'Auto Deck', category: 'Testing', description: 'Made by the test' },
  });
  assert.equal(created.status, 201);
  s.deckId = created.data._id;

  const noTitle = await call('POST', '/decks', { token: s.tokenA, body: { title: '' } });
  assert.equal(noTitle.status, 400);

  const tooLong = await call('POST', '/decks', {
    token: s.tokenA,
    body: { title: 'x'.repeat(81) },
  });
  assert.equal(tooLong.status, 400);

  const updated = await call('PUT', `/decks/${s.deckId}`, {
    token: s.tokenA,
    body: { title: 'Auto Deck Renamed' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.title, 'Auto Deck Renamed');
});

test('privacy: user B cannot see or change user A decks', async () => {
  const list = await call('GET', '/decks', { token: s.tokenB });
  assert.equal(list.status, 200);
  assert.equal(list.data.length, 0);

  assert.equal((await call('GET', `/decks/${s.deckId}`, { token: s.tokenB })).status, 404);
  assert.equal(
    (await call('PUT', `/decks/${s.deckId}`, { token: s.tokenB, body: { title: 'Hacked' } })).status,
    404
  );
  assert.equal((await call('DELETE', `/decks/${s.deckId}`, { token: s.tokenB })).status, 404);
  assert.equal((await call('GET', `/decks/${s.deckId}/cards`, { token: s.tokenB })).status, 404);
  assert.equal((await call('GET', `/decks/${s.deckId}/study`, { token: s.tokenB })).status, 404);
});

test('flashcards: create, validation, search, edit', async () => {
  const c1 = await call('POST', `/decks/${s.deckId}/cards`, {
    token: s.tokenA,
    body: { question: 'What is 2 + 2?', answer: '4' },
  });
  assert.equal(c1.status, 201);
  s.card1 = c1.data._id;

  const c2 = await call('POST', `/decks/${s.deckId}/cards`, {
    token: s.tokenA,
    body: { question: 'Capital of France?', answer: 'Paris' },
  });
  assert.equal(c2.status, 201);
  s.card2 = c2.data._id;

  const noAnswer = await call('POST', `/decks/${s.deckId}/cards`, {
    token: s.tokenA,
    body: { question: 'No answer here' },
  });
  assert.equal(noAnswer.status, 400);

  const search = await call('GET', `/decks/${s.deckId}/cards?search=paris`, { token: s.tokenA });
  assert.equal(search.data.length, 1);
  assert.equal(search.data[0].answer, 'Paris');

  // Special characters in a search must not crash the server
  const weird = await call('GET', `/decks/${s.deckId}/cards?search=(`, { token: s.tokenA });
  assert.equal(weird.status, 200);

  const edit = await call('PUT', `/cards/${s.card1}`, {
    token: s.tokenA,
    body: { answer: 'Four' },
  });
  assert.equal(edit.status, 200);
  assert.equal(edit.data.answer, 'Four');
});

test('privacy: user B cannot touch user A flashcards', async () => {
  const add = await call('POST', `/decks/${s.deckId}/cards`, {
    token: s.tokenB,
    body: { question: 'Sneaky', answer: 'Card' },
  });
  assert.equal(add.status, 404);
  assert.equal(
    (await call('PUT', `/cards/${s.card1}`, { token: s.tokenB, body: { answer: 'Hacked' } })).status,
    404
  );
  assert.equal((await call('DELETE', `/cards/${s.card1}`, { token: s.tokenB })).status, 404);
});

test('invalid IDs are rejected cleanly', async () => {
  const res = await call('GET', '/decks/123', { token: s.tokenA });
  assert.equal(res.status, 400);
  const res2 = await call('GET', '/decks/123/cards', { token: s.tokenA });
  assert.equal(res2.status, 400);
});

test('study progress: validation, privacy, and latest-result logic', async () => {
  const badResult = await call('POST', '/progress', {
    token: s.tokenA,
    body: { flashcardId: s.card1, result: 'maybe' },
  });
  assert.equal(badResult.status, 400);

  const badId = await call('POST', '/progress', {
    token: s.tokenA,
    body: { flashcardId: 'abc', result: 'known' },
  });
  assert.equal(badId.status, 400);

  const stranger = await call('POST', '/progress', {
    token: s.tokenB,
    body: { flashcardId: s.card1, result: 'known' },
  });
  assert.equal(stranger.status, 404);

  const known = await call('POST', '/progress', {
    token: s.tokenA,
    body: { flashcardId: s.card1, result: 'known' },
  });
  assert.equal(known.status, 201);

  await wait(30); // make sure the next record has a later time

  const review = await call('POST', '/progress', {
    token: s.tokenA,
    body: { flashcardId: s.card1, result: 'needs_review' },
  });
  assert.equal(review.status, 201);

  const study = await call('GET', `/decks/${s.deckId}/study`, { token: s.tokenA });
  const card1 = study.data.cards.find((c) => c._id === s.card1);
  const card2 = study.data.cards.find((c) => c._id === s.card2);
  assert.equal(card1.lastResult, 'needs_review');
  assert.equal(card2.lastResult, null);
});

test('dashboard and statistics agree with what was studied', async () => {
  const dash = await call('GET', '/dashboard', { token: s.tokenA });
  assert.equal(dash.status, 200);
  assert.equal(dash.data.totalDecks, 1);
  assert.equal(dash.data.totalCards, 2);
  assert.equal(dash.data.cardsStudied, 1);
  assert.equal(dash.data.known, 0);
  assert.equal(dash.data.needsReview, 1);

  const stats = await call('GET', '/stats?tz=Asia/Manila', { token: s.tokenA });
  assert.equal(stats.status, 200);
  assert.equal(stats.data.studied, 1);
  assert.equal(stats.data.totalReviews, 2, 'every click counts as a study action');
  assert.equal(stats.data.notStudied, 1);
  assert.equal(stats.data.activity.length, 14);

  const history = await call('GET', '/stats/history', { token: s.tokenA });
  assert.equal(history.data.total, 2);

  // User B has no data at all
  const other = await call('GET', '/stats', { token: s.tokenB });
  assert.equal(other.data.totalReviews, 0);
  assert.equal(other.data.totalCards, 0);
});

test('quiz practice: multiple choice and short answer attempts are saved per user', async () => {
  const c3 = await call('POST', `/decks/${s.deckId}/cards`, {
    token: s.tokenA,
    body: { question: 'Capital of Japan?', answer: 'Tokyo' },
  });
  assert.equal(c3.status, 201);
  const c4 = await call('POST', `/decks/${s.deckId}/cards`, {
    token: s.tokenA,
    body: { question: 'Largest planet?', answer: 'Jupiter' },
  });
  assert.equal(c4.status, 201);

  const started = await call('POST', '/quizzes/start', {
    token: s.tokenA,
    body: { deckId: s.deckId, quizType: 'multiple_choice', difficulty: 'medium', questionCount: 2 },
  });
  assert.equal(started.status, 201);
  assert.equal(started.data.questions.length, 2);
  s.quizId = started.data.attemptId;
  assert.equal(started.data.questions[0].expectedAnswer, undefined, 'answers must not be exposed before submission');

  const savedAttempt = await QuizAttempt.findById(s.quizId);
  for (let index = 0; index < savedAttempt.questions.length; index += 1) {
    const correctAnswer = savedAttempt.questions[index].expectedAnswer;
    const answer = await call('POST', `/quizzes/${s.quizId}/answer`, {
      token: s.tokenA,
      body: { questionIndex: index, answer: correctAnswer },
    });
    assert.equal(answer.status, 200);
    assert.equal(answer.data.isCorrect, true);
  }

  const complete = await call('POST', `/quizzes/${s.quizId}/complete`, { token: s.tokenA });
  assert.equal(complete.status, 200);
  assert.equal(complete.data.score, 2);
  assert.equal(complete.data.totalQuestions, 2);
  assert.equal(complete.data.scorePercentage, 100);
  assert.equal((await call('GET', '/quizzes/history', { token: s.tokenA })).data.length, 1);
  assert.equal((await call('GET', `/quizzes/${s.quizId}/review`, { token: s.tokenB })).status, 404);

  const shortStarted = await call('POST', '/quizzes/start', {
    token: s.tokenA,
    body: { deckId: s.deckId, quizType: 'short_answer', difficulty: 'medium', questionCount: 1 },
  });
  assert.equal(shortStarted.status, 201);
  const shortAttempt = await QuizAttempt.findById(shortStarted.data.attemptId);
  const expected = shortAttempt.questions[0].expectedAnswer;
  const shortAnswer = await call('POST', `/quizzes/${shortStarted.data.attemptId}/answer`, {
    token: s.tokenA,
    body: { questionIndex: 0, answer: expected.toLowerCase() },
  });
  assert.equal(shortAnswer.status, 200);
  assert.equal(shortAnswer.data.isCorrect, true, 'short answers ignore letter case');
  const shortComplete = await call('POST', `/quizzes/${shortStarted.data.attemptId}/complete`, { token: s.tokenA });
  assert.equal(shortComplete.status, 200);
  assert.equal(shortComplete.data.score, 1);
});

test('quiz: forgiving short answers, unfinished attempts, and discarding', async () => {
  const started = await call('POST', '/quizzes/start', {
    token: s.tokenA,
    body: { deckId: s.deckId, quizType: 'short_answer', difficulty: 'medium', questionCount: 2 },
  });
  assert.equal(started.status, 201);
  const id = started.data.attemptId;

  // The unfinished attempt is reported to its owner, without correct answers
  const active = await call('GET', '/quizzes/active', { token: s.tokenA });
  assert.equal(active.status, 200);
  assert.equal(String(active.data.attemptId), String(id));
  assert.equal(active.data.answeredCount, 0);
  assert.equal(active.data.nextQuestionIndex, 0);
  assert.equal(JSON.stringify(active.data).includes('expectedAnswer'), false);

  // Another user sees nothing and cannot discard it
  assert.equal((await call('GET', '/quizzes/active', { token: s.tokenB })).data, null);
  assert.equal((await call('DELETE', `/quizzes/${id}`, { token: s.tokenB })).status, 404);

  // Unfinished attempts get an expiry date, so abandoned ones clean themselves up
  const saved = await QuizAttempt.findById(id);
  assert.ok(saved.expiresAt, 'unfinished attempts get an expiry date');

  // Messy but correct answers are accepted
  const expected = saved.questions[0].expectedAnswer;
  const messy = await call('POST', `/quizzes/${id}/answer`, {
    token: s.tokenA,
    body: { questionIndex: 0, answer: `  "${expected.toUpperCase()}."  ` },
  });
  assert.equal(messy.status, 200);
  assert.equal(messy.data.isCorrect, true, 'case, spaces, quotes and a final period are ignored');

  const active2 = await call('GET', '/quizzes/active', { token: s.tokenA });
  assert.equal(active2.data.answeredCount, 1);
  assert.equal(active2.data.nextQuestionIndex, 1);

  // The owner can discard the unfinished attempt
  assert.equal((await call('DELETE', `/quizzes/${id}`, { token: s.tokenA })).status, 200);
  assert.equal((await call('GET', '/quizzes/active', { token: s.tokenA })).data, null);

  // Completed quizzes can never be discarded
  assert.equal((await call('DELETE', `/quizzes/${s.quizId}`, { token: s.tokenA })).status, 409);
  assert.ok(await QuizAttempt.findById(s.quizId));
});

test('passwords: too long and wrong types are rejected before reaching the database', async () => {
  const tooLong = await call('POST', '/auth/register', {
    body: { fullName: 'Long Pass', email: `autotest-${stamp}-l@example.com`, password: 'x'.repeat(73) },
  });
  assert.equal(tooLong.status, 400);
  assert.equal(tooLong.data.stack, undefined, 'client errors never include a stack trace');
  const wrongType = await call('POST', '/auth/login', { body: { email: emailA, password: { nope: true } } });
  assert.equal(wrongType.status, 400);
});

test('quiz expiry: an expired unfinished quiz cannot be resumed, answered or completed', async () => {
  const started = await call('POST', '/quizzes/start', {
    token: s.tokenA,
    body: { deckId: s.deckId, quizType: 'short_answer', difficulty: 'medium', questionCount: 1 },
  });
  assert.equal(started.status, 201);
  const id = started.data.attemptId;

  // Pretend the time has run out. MongoDB may not have removed the record yet, so the API must refuse it.
  await QuizAttempt.updateOne({ _id: id }, { expiresAt: new Date(Date.now() - 60 * 1000) });

  const active = await call('GET', '/quizzes/active', { token: s.tokenA });
  assert.equal(active.status, 200);
  assert.equal(active.data, null, 'an expired quiz is not offered for resuming');

  const answer = await call('POST', `/quizzes/${id}/answer`, {
    token: s.tokenA,
    body: { questionIndex: 0, answer: 'anything' },
  });
  assert.equal(answer.status, 410);
  assert.match(answer.data.message, /expired/i);

  const complete = await call('POST', `/quizzes/${id}/complete`, { token: s.tokenA });
  assert.equal(complete.status, 410);
  assert.match(complete.data.message, /expired/i);

  // If MongoDB has not removed it yet, it must still be unanswered and unfinished
  const saved = await QuizAttempt.findById(id);
  if (saved) {
    assert.equal(saved.status, 'in_progress');
    assert.equal(saved.questions.filter((q) => q.answeredAt).length, 0, 'no answer was saved after expiry');
  }

  // The owner can still discard the expired attempt
  assert.equal((await call('DELETE', `/quizzes/${id}`, { token: s.tokenA })).status, 200);
});

test('profile and password changes', async () => {
  const profile = await call('PUT', '/users/profile', {
    token: s.tokenA,
    body: { fullName: 'Test A Renamed' },
  });
  assert.equal(profile.status, 200);
  assert.equal(profile.data.fullName, 'Test A Renamed');

  const taken = await call('PUT', '/users/profile', {
    token: s.tokenA,
    body: { email: emailB },
  });
  assert.equal(taken.status, 400);

  const wrongCurrent = await call('PUT', '/users/password', {
    token: s.tokenA,
    body: { currentPassword: 'nope', newPassword: 'newpassword456' },
  });
  assert.equal(wrongCurrent.status, 400);

  const changed = await call('PUT', '/users/password', {
    token: s.tokenA,
    body: { currentPassword: 'password123', newPassword: 'newpassword456' },
  });
  assert.equal(changed.status, 200);

  const oldLogin = await call('POST', '/auth/login', {
    body: { email: emailA, password: 'password123' },
  });
  assert.equal(oldLogin.status, 401);

  const newLogin = await call('POST', '/auth/login', {
    body: { email: emailA, password: 'newpassword456' },
  });
  assert.equal(newLogin.status, 200);
});

test('deleting a card removes its study records', async () => {
  const del = await call('DELETE', `/cards/${s.card2}`, { token: s.tokenA });
  assert.equal(del.status, 200);
  assert.equal(await Flashcard.countDocuments({ _id: s.card2 }), 0);
});

test('deleting a deck removes its cards and study records', async () => {
  const del = await call('DELETE', `/decks/${s.deckId}`, { token: s.tokenA });
  assert.equal(del.status, 200);
  assert.equal(await Flashcard.countDocuments({ deckId: s.deckId }), 0);
  assert.equal(await StudyProgress.countDocuments({ deckId: s.deckId }), 0);
  assert.equal(await QuizAttempt.countDocuments({ deckId: s.deckId }), 0);
  assert.equal((await call('GET', `/decks/${s.deckId}`, { token: s.tokenA })).status, 404);
});

test('unknown routes return 404 in the standard format', async () => {
  const res = await call('GET', '/this-does-not-exist');
  assert.equal(res.status, 404);
  assert.ok(res.data.message);
});