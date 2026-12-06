import Deck from '../models/Deck.js';
import Flashcard from '../models/Flashcard.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { normalizeAnswer } from '../utils/normalizeAnswer.js';
import { attemptExpiry, isAttemptExpired, EXPIRED_QUIZ_MESSAGE } from '../utils/quizExpiry.js';

const shuffle = (items) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const toReviewQuestion = (question, index) => ({
  questionIndex: index,
  flashcardId: question.flashcardId,
  question: question.question,
  options: question.options,
  userAnswer: question.userAnswer,
  correctAnswer: question.expectedAnswer,
  isCorrect: question.isCorrect,
});

const toHistoryItem = (attempt) => ({
  _id: attempt._id,
  deckId: attempt.deckId?._id || attempt.deckId,
  deckTitle: attempt.deckId?.title || 'Deleted deck',
  deckCategory: attempt.deckId?.category || 'General',
  quizType: attempt.quizType,
  difficulty: attempt.difficulty || 'medium',
  totalQuestions: attempt.questions.length,
  score: attempt.score,
  scorePercentage: attempt.scorePercentage,
  completedAt: attempt.completedAt,
});

// POST /api/quizzes/start
export const startQuiz = async (req, res, next) => {
  try {
    const { deckId, quizType, difficulty = 'medium', questionCount } = req.body;
    const count = Number(questionCount);

    if (!['multiple_choice', 'short_answer'].includes(quizType)) {
      res.status(400);
      throw new Error('Choose a supported quiz type.');
    }
    if (!['easy', 'medium', 'hard'].includes(difficulty)) {
      res.status(400);
      throw new Error('Choose an easy, medium, or hard difficulty.');
    }
    if (!Number.isInteger(count) || count < 1 || count > 30) {
      res.status(400);
      throw new Error('Question count must be between 1 and 30.');
    }

    const deck = await Deck.findOne({ _id: deckId, userId: req.user._id });
    if (!deck) {
      res.status(404);
      throw new Error('Deck not found.');
    }

    const allCards = await Flashcard.find({ deckId: deck._id }).select('question answer difficulty');
    const cards = allCards.filter((card) => (card.difficulty || 'medium') === difficulty);
    if (cards.length === 0) {
      res.status(400);
      throw new Error(`This deck has no ${difficulty} flashcards. Add or edit flashcards with this difficulty, or choose another level.`);
    }
    if (count > cards.length) {
      res.status(400);
      throw new Error(`This deck only has ${cards.length} flashcards. Choose a smaller question count.`);
    }

    const answerPool = [...new Map(cards.map((card) => [normalizeAnswer(card.answer), card.answer])).values()];
    if (quizType === 'multiple_choice' && answerPool.length < 4) {
      res.status(400);
      throw new Error('Multiple choice needs at least four flashcards with different answers. Try Short Answer or add more flashcards.');
    }

    const selectedCards = shuffle(cards).slice(0, count);
    const questions = selectedCards.map((card) => {
      let options = [];
      if (quizType === 'multiple_choice') {
        const distractors = shuffle(answerPool.filter((answer) => normalizeAnswer(answer) !== normalizeAnswer(card.answer))).slice(0, 3);
        options = shuffle([card.answer, ...distractors]);
      }
      return {
        flashcardId: card._id,
        question: card.question,
        expectedAnswer: card.answer,
        options,
      };
    });

    const attempt = await QuizAttempt.create({
      userId: req.user._id,
      deckId: deck._id,
      quizType,
      difficulty,
      questions,
      status: 'in_progress',
      expiresAt: attemptExpiry(),
    });

    res.status(201).json({
      attemptId: attempt._id,
      deck: { _id: deck._id, title: deck.title, category: deck.category },
      quizType,
      difficulty,
      totalQuestions: questions.length,
      questions: questions.map((question, questionIndex) => ({
        questionIndex,
        question: question.question,
        options: question.options,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/quizzes/:attemptId/answer
export const submitQuizAnswer = async (req, res, next) => {
  try {
    const { questionIndex, answer } = req.body;
    const index = Number(questionIndex);
    const attempt = await QuizAttempt.findOne({ _id: req.params.attemptId, userId: req.user._id });

    if (!attempt) {
      res.status(404);
      throw new Error('Quiz attempt not found.');
    }
    if (isAttemptExpired(attempt)) {
      res.status(410);
      throw new Error(EXPIRED_QUIZ_MESSAGE);
    }
    if (attempt.status !== 'in_progress') {
      res.status(409);
      throw new Error('This quiz has already been completed.');
    }
    if (!Number.isInteger(index) || index < 0 || index >= attempt.questions.length) {
      res.status(400);
      throw new Error('Invalid question number.');
    }
    if (typeof answer !== 'string' || !answer.trim() || answer.length > 1000) {
      res.status(400);
      throw new Error('Please submit an answer between 1 and 1000 characters.');
    }

    const question = attempt.questions[index];
    if (question.answeredAt) {
      res.status(409);
      throw new Error('You have already answered this question.');
    }

    if (attempt.quizType === 'multiple_choice' && !question.options.includes(answer)) {
      res.status(400);
      throw new Error('Choose one of the available answer options.');
    }

    const isCorrect = normalizeAnswer(answer) === normalizeAnswer(question.expectedAnswer);
    question.userAnswer = answer.trim();
    question.isCorrect = isCorrect;
    question.answeredAt = new Date();
    attempt.expiresAt = attemptExpiry();
    await attempt.save();

    res.json({
      questionIndex: index,
      isCorrect,
      correctAnswer: question.expectedAnswer,
      answeredCount: attempt.questions.filter((item) => item.answeredAt).length,
      totalQuestions: attempt.questions.length,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/quizzes/:attemptId/complete
export const completeQuiz = async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findOne({ _id: req.params.attemptId, userId: req.user._id });
    if (!attempt) {
      res.status(404);
      throw new Error('Quiz attempt not found.');
    }

    if (isAttemptExpired(attempt)) {
      res.status(410);
      throw new Error(EXPIRED_QUIZ_MESSAGE);
    }

    if (attempt.status === 'in_progress') {
      const answeredCount = attempt.questions.filter((question) => question.answeredAt).length;
      if (answeredCount !== attempt.questions.length) {
        res.status(400);
        throw new Error('Answer all questions before completing the quiz.');
      }
      const score = attempt.questions.filter((question) => question.isCorrect).length;
      attempt.score = score;
      attempt.scorePercentage = Math.round((score / attempt.questions.length) * 100);
      attempt.status = 'completed';
      attempt.expiresAt = null; // finished quizzes are kept forever
      attempt.completedAt = new Date();
      await attempt.save();
    }

    const deck = await Deck.findOne({ _id: attempt.deckId, userId: req.user._id }).select('title category');
    res.json({
      _id: attempt._id,
      deckId: attempt.deckId,
      deckTitle: deck?.title || 'Deleted deck',
      deckCategory: deck?.category || 'General',
      quizType: attempt.quizType,
      difficulty: attempt.difficulty || 'medium',
      score: attempt.score,
      totalQuestions: attempt.questions.length,
      scorePercentage: attempt.scorePercentage,
      completedAt: attempt.completedAt,
      questions: attempt.questions.map(toReviewQuestion),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/quizzes/history
export const getQuizHistory = async (req, res, next) => {
  try {
    const attempts = await QuizAttempt.find({ userId: req.user._id, status: 'completed' })
      .sort({ completedAt: -1 })
      .limit(12)
      .populate('deckId', 'title category');

    res.json(attempts.map(toHistoryItem));
  } catch (error) {
    next(error);
  }
};

// GET /api/quizzes/:attemptId/review
export const getQuizReview = async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findOne({
      _id: req.params.attemptId,
      userId: req.user._id,
      status: 'completed',
    }).populate('deckId', 'title category');

    if (!attempt) {
      res.status(404);
      throw new Error('Completed quiz review not found.');
    }

    res.json({
      _id: attempt._id,
      deckId: attempt.deckId?._id || attempt.deckId,
      deckTitle: attempt.deckId?.title || 'Deleted deck',
      deckCategory: attempt.deckId?.category || 'General',
      quizType: attempt.quizType,
      difficulty: attempt.difficulty || 'medium',
      score: attempt.score,
      totalQuestions: attempt.questions.length,
      scorePercentage: attempt.scorePercentage,
      completedAt: attempt.completedAt,
      questions: attempt.questions.map(toReviewQuestion),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/quizzes/active  (the user's newest unfinished quiz, or null)
export const getActiveQuiz = async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findOne({ userId: req.user._id, status: 'in_progress' })
      .sort({ createdAt: -1 })
      .populate('deckId', 'title category');

    if (!attempt || isAttemptExpired(attempt)) return res.json(null);

    const answeredCount = attempt.questions.filter((question) => question.answeredAt).length;
    const nextIndex = attempt.questions.findIndex((question) => !question.answeredAt);

    // Correct answers of unanswered questions are never sent
    res.json({
      attemptId: attempt._id,
      deck: {
        _id: attempt.deckId?._id || attempt.deckId,
        title: attempt.deckId?.title || 'Deleted deck',
        category: attempt.deckId?.category || 'General',
      },
      quizType: attempt.quizType,
      difficulty: attempt.difficulty || 'medium',
      totalQuestions: attempt.questions.length,
      answeredCount,
      nextQuestionIndex: nextIndex === -1 ? null : nextIndex,
      startedAt: attempt.createdAt,
      expiresAt: attempt.expiresAt,
      questions: attempt.questions.map((question, questionIndex) => ({
        questionIndex,
        question: question.question,
        options: question.options,
        answered: Boolean(question.answeredAt),
        isCorrect: question.answeredAt ? question.isCorrect : null,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/quizzes/:attemptId  (discard an UNFINISHED quiz; completed quizzes are never deleted here)
export const discardQuiz = async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findOne({ _id: req.params.attemptId, userId: req.user._id });
    if (!attempt) {
      res.status(404);
      throw new Error('Quiz attempt not found.');
    }
    if (attempt.status !== 'in_progress') {
      res.status(409);
      throw new Error('Completed quizzes are part of your history and cannot be discarded.');
    }
    await attempt.deleteOne();
    res.json({ message: 'Unfinished quiz discarded.' });
  } catch (error) {
    next(error);
  }
};
